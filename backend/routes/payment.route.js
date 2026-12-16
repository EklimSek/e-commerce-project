import express from "express";

import { checkout, checkPaymentStatus, cancelPayment} from "../controller/payment.controller.js";
import { protect } from "../middleware/auth.middleware.js";
import { paymentLimiter } from "../middleware/rateLimiter.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { checkoutSchema } from "../validators/payment.schema.js";

const router = express.Router();

router.post("/checkout", paymentLimiter, protect, validate(checkoutSchema), checkout);
router.post("/cancel/:orderId", paymentLimiter, protect, cancelPayment);

router.get("/status/:orderId", protect, checkPaymentStatus);

export default router;