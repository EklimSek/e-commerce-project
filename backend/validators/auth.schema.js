import { z } from "zod";

// z.string() also blocks objects like { "$ne": null }, which would
// otherwise turn User.findOne({ email }) into a NoSQL injection.
const email = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email").max(254));

export const signUpSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required").max(50),
  lastName:  z.string().trim().min(1, "Last name is required").max(50),
  email,
  // 6 matches the minimum in user.model.js; 72 is bcrypt's input limit
  password:  z.string().min(6, "Password must be at least 6 characters").max(72),
});

export const signInSchema = z.object({
  email,
  password: z.string().min(1, "Password is required").max(72),
});
