import { z } from "zod";

export const CATEGORIES = ["cleanser", "toner", "serum", "moisturizer", "mask"];

// Only these fields can be written by the admin API. Anything else in the
// body (imagePublicId, _id, createdAt...) is dropped by validate().
export const createProductSchema = z.object({
  name:     z.string().trim().min(1, "Name is required").max(120),
  price:    z.number().positive("Price must be more than 0").max(10000),
  // A base64 data URL for a new upload, or an existing https URL
  image:    z.string().min(1, "Image is required"),
  category: z.enum(CATEGORIES),
});

export const updateProductSchema = createProductSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, "Nothing to update");
