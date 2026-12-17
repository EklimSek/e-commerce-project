import express from "express";
import { signUp, signIn, logout, refreshToken, getMe } from "../controller/auth.controller.js";
import { protect } from "../middleware/auth.middleware.js";
import { loginLimiter, accountLimiter, signupLimiter } from "../middleware/rateLimiter.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { signUpSchema, signInSchema } from "../validators/auth.schema.js";

const router = express.Router();

router.post("/signup", signupLimiter, validate(signUpSchema), signUp);
router.post("/signin", loginLimiter, validate(signInSchema), accountLimiter, signIn);

router.post("/logout", logout);
router.post("/refresh-token", refreshToken);
router.get("/me", protect, getMe)

export default router;