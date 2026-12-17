import { rateLimit } from "express-rate-limit";
import { RedisStore } from "rate-limit-redis";
import redis from "../config/redis.js";

const makeLimiter = (windowMs, max, message, prefix, options = {}) =>
  rateLimit({
    windowMs,
    max,
    ...options,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message },
    // If Redis is down, let requests through instead of failing them all
    passOnStoreError: true,
    store: new RedisStore({
      // ioredis exposes raw commands via .call(command, ...args)
      sendCommand: (...args) => redis.call(...args),
      prefix,
    }),
  });

// Login per IP. Only failed logins count, so a shared wifi isn't blocked
// by people who type their password right.
export const loginLimiter = makeLimiter(
  10 * 60 * 1000, // 10 min
  10,
  "Too many login attempts. Try again later.",
  "rl:login:",
  { skipSuccessfulRequests: true },
);

// Login per account: stops someone guessing one person's password from
// many IPs. Runs after validate(), so the email is already lowercase.
export const accountLimiter = makeLimiter(
  15 * 60 * 1000, // 15 min
  5,
  "Too many failed logins for this account. Try again in 15 minutes.",
  "rl:account:",
  { skipSuccessfulRequests: true, keyGenerator: (req) => req.body.email },
);

// Signup per IP, counted apart from login
export const signupLimiter = makeLimiter(
  60 * 60 * 1000, // 1 hour
  5,
  "Too many accounts created. Try again later.",
  "rl:signup:",
);

// Strict — checkout / cancel, prevents hammering Bakong via your API
export const paymentLimiter = makeLimiter(
  60 * 1000, // 1 min
  10,
  "Too many payment requests. Please slow down.",
  "rl:payment:",
);

// Looser — general browsing/search
export const generalLimiter = makeLimiter(
  60 * 1000,
  100,
  "Too many requests. Please slow down.",
  "rl:general:",
);
