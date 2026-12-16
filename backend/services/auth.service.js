import crypto from "crypto";
import User from "../models/user.model.js";
import jwt from "jsonwebtoken";
import redis from "../config/redis.js";

import { AppError } from '../utils/app.error.js';

// ── Sessions ───────────────────────────────────────────────────────────
// Every sign in starts its own session (sid), stored in Redis at
// refresh_token:<userId>:<sid>. Several devices can be signed in at once.
//
// Each refresh rotates the refresh token: a new one replaces the old one.
// The old token is kept for a short grace period, so two requests that
// refresh at the same moment (two tabs) both succeed. Any later use of an
// old token means it was copied, so that session is ended.

const REFRESH_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days
const ROTATION_GRACE_SECONDS = 30;

const sessionKey = (userId, sid) => `refresh_token:${userId}:${sid}`;
const previousKey = (userId, sid) => `refresh_token_prev:${userId}:${sid}`;

const signAccessToken = (userId, role) =>
  jwt.sign({ id: userId, role }, process.env.JWT_ACCESS_SECRET, { expiresIn: "15m" });

// jwtid makes every refresh token unique, even two signed in the same second
const signRefreshToken = (userId, sid) =>
  jwt.sign({ id: userId, sid }, process.env.JWT_REFRESH_SECRET, {
    expiresIn: "7d",
    jwtid: crypto.randomUUID(),
  });

const startSession = async (user) => {
  const sid = crypto.randomUUID();
  const accessToken = signAccessToken(user._id, user.role);
  const refreshToken = signRefreshToken(user._id, sid);
  await redis.set(sessionKey(user._id, sid), refreshToken, "EX", REFRESH_TTL_SECONDS);
  return { accessToken, refreshToken };
};

export const signUpService = async (userData) => {

  const { firstName, lastName, email, password } = userData;
  const newUser = new User({ firstName, lastName, email, password, role: "customer" });
  const savedUser = await newUser.save();

  const { accessToken, refreshToken } = await startSession(savedUser);
  return { user: savedUser, accessToken, refreshToken };

};

export const signInService = async (userData) => {
  const { email, password } = userData;
  const existingUser = await User.findOne({ email });

  // Checking if user exist and if the password correct!
  if (existingUser && (await existingUser.comparePassword(password))){

    const { accessToken, refreshToken } = await startSession(existingUser);
    return { user: existingUser, accessToken, refreshToken };

  }else{
    throw new AppError("Incorrect email or password", 401);
  }
};

// Returns { accessToken, refreshToken } for a valid refresh token, or
// throws a 401 AppError. jwt errors (expired, bad signature) are thrown
// as they are and turned into 401 by the controller.
export const refreshSessionService = async (presentedToken) => {
  const { id: userId, sid } = jwt.verify(presentedToken, process.env.JWT_REFRESH_SECRET);
  if (!sid) {
    // Token from before sessions existed: sign in again
    throw new AppError("Session expired, please sign in again", 401);
  }

  const user = await User.findById(userId).select("role");
  if (!user) throw new AppError("Session expired, please sign in again", 401);

  const current = await redis.get(sessionKey(userId, sid));

  if (current && current === presentedToken) {
    // Normal case: rotate
    const refreshToken = signRefreshToken(userId, sid);
    await redis
      .multi()
      .set(sessionKey(userId, sid), refreshToken, "EX", REFRESH_TTL_SECONDS)
      .set(previousKey(userId, sid), presentedToken, "EX", ROTATION_GRACE_SECONDS)
      .exec();
    return { accessToken: signAccessToken(userId, user.role), refreshToken };
  }

  const previous = await redis.get(previousKey(userId, sid));
  if (current && previous === presentedToken) {
    // A parallel request rotated a moment ago: hand back the current token
    return { accessToken: signAccessToken(userId, user.role), refreshToken: current };
  }

  // An old token used after the grace period (or a session already ended):
  // treat it as stolen and end the session.
  await redis.del(sessionKey(userId, sid), previousKey(userId, sid));
  throw new AppError("Session expired, please sign in again", 401);
};

// Ends the session the refresh token belongs to. Never throws for a bad
// or expired token, because logging out should always succeed.
export const endSessionService = async (presentedToken) => {
  if (!presentedToken) return;
  let decoded;
  try {
    // Expired is fine (the session key may still be in Redis); a forged
    // signature is not.
    decoded = jwt.verify(presentedToken, process.env.JWT_REFRESH_SECRET, { ignoreExpiration: true });
  } catch {
    return;
  }
  if (decoded?.id && decoded?.sid) {
    await redis.del(sessionKey(decoded.id, decoded.sid), previousKey(decoded.id, decoded.sid));
  }
};
