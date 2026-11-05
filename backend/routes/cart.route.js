import express from "express";
import { protect } from "../middleware/auth.middleware.js";
import { getSessionData, addToCart, removeFromCart, updateQuantity, removeAllFromCart, mergeCart } from "../controller/cart.controller.js";


const router = express.Router();

router.get("/", protect, getSessionData);
router.post("/", protect, addToCart);
router.put("/:id", protect, updateQuantity)
router.delete("/", protect, removeAllFromCart)
router.delete("/:id", protect, removeFromCart);
router.post("/merge", protect, mergeCart);


export default router;