import User from "../models/user.model.js";
import {
  signUpService,
  signInService,
  refreshSessionService,
  endSessionService,
} from "../services/auth.service.js";

import toUserResponse from "../utils/responseHelper.js";
import { setAuthCookies, clearAuthCookies } from "../utils/authCookies.js";

// controller handle HTTP request/response of User
// req.body has already been checked by signUpSchema / signInSchema.
export const signUp = async (req, res) => {
  const userData = req.body;

  try {
    // Checking if user exited
    const existingUser = await User.findOne({ email: userData.email });
    if (existingUser) {
        return res
        .status(400)
        .json({ success: false, message: "User already existed!!" });
    }

    const { user, accessToken, refreshToken } = await signUpService(userData);
    setAuthCookies(res, accessToken, refreshToken);

    res.status(201).json({
      success: true,
      user: toUserResponse(user),
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: "User already existed!!" });
    }
    console.error("Error in creating user: ", error.message);
    res.status(500).json({ success: false, message: "Something went wrong. Please try again." });
  }
};

export const signIn = async (req, res) => {
    try{
        const { user, accessToken, refreshToken } = await signInService(req.body);
        setAuthCookies(res, accessToken, refreshToken);
        res.status(200).json({
          success: true,
          user: toUserResponse(user)
        });

    }catch (error){
      if(error.isOperational){
        // Known, safe error — show the real message
        res.status(error.statusCode).json({ success: false, message: error.message });
      }else{
        // Unknown/unexpected — log internally, show generic message
        console.error("Error in logging user: ", error.message); // for debugging
        res.status(500).json({ success: false, message: "Something went wrong. Please try again." });
      }
    }
}

export const logout = async (req, res) => {
  try {
    await endSessionService(req.cookies.refreshToken);
  } catch (error) {
    // Redis trouble shouldn't stop the browser from being logged out
    console.error("Error in logging out: ", error.message);
  }
  clearAuthCookies(res);
  res.status(200).json({ success: true, message: "Logged out successfully" });
}

export const refreshToken = async (req, res) => {
  const presentedToken = req.cookies.refreshToken;
  if (!presentedToken) {
    return res.status(401).json({ success: false, message: "No refresh token provided!" });
  }

  try {
    const { accessToken, refreshToken } = await refreshSessionService(presentedToken);
    setAuthCookies(res, accessToken, refreshToken);
    res.status(200).json({ success: true, message: "Token refresh successfully" });

  } catch (error) {
    const isAuthFailure =
      error.isOperational ||
      error.name === "JsonWebTokenError" ||
      error.name === "TokenExpiredError";

    if (isAuthFailure) {
      clearAuthCookies(res);
      return res.status(401).json({ success: false, message: "Invalid or expired refresh token" });
    }

    console.error("Error in refresh token controller", error.message);
    res.status(500).json({ success: false, message: "Something went wrong. Please try again." });
  }
}

export const getMe = async (req, res) => {
  const { user } = req;
  res.status(200).json({
    success: true,
    user: toUserResponse(user)}
  );
}
