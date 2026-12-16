import express from "express";
import { createProduct, deleteProduct, getProductbyId, getProducts, updateProduct } from "../controller/product.controller.js";
import { protect, adminOnly } from "../middleware/auth.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { createProductSchema, updateProductSchema } from "../validators/product.schema.js";

const router = express.Router();

// Product images are sent as base64, so these two routes accept bigger
// bodies. The parser runs after protect/adminOnly, so only an admin can
// send a large body.
const imageJson = express.json({ limit: "10mb" });

// Protected
router.post("/", protect, adminOnly, imageJson, validate(createProductSchema), createProduct);
router.delete("/:id", protect, adminOnly, deleteProduct);
router.put("/:id", protect, adminOnly, imageJson, validate(updateProductSchema), updateProduct);

// Public
router.get("/", getProducts)
router.get("/:id", getProductbyId)

export default router;