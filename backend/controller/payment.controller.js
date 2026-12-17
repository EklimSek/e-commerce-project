import { BakongKHQR, khqrData, IndividualInfo } from "bakong-khqr";
import Order from "../models/order.model.js";
import User from "../models/user.model.js";
import axios from "axios";
import crypto from "crypto";
import mongoose from "mongoose";
import cron from "node-cron";
import { populateCart } from "../utils/cart.utils.js";

const QR_LIFETIME_MS = 2 * 60 * 1000; // 2 min
const RECHECK_WINDOW_MS = 5 * 60 * 1000; // keep checking cancelled/expired orders for 5 min

const generateKHQR = (amount) => {
  // Random part, so two orders in the same millisecond never get the same QR
  const billNumber = `BILL-${Date.now()}-${crypto.randomBytes(2).toString("hex")}`;

  const optionalData = {
    currency: khqrData.currency.usd,
    amount,
    billNumber,
    storeLabel: process.env.BAKONG_MERCHANT_NAME,
    terminalLabel: "Web-01",
    expirationTimestamp: Date.now() + QR_LIFETIME_MS,
  };

  const individualInfo = new IndividualInfo(
    process.env.BAKONG_ACCOUNT_ID,
    process.env.BAKONG_MERCHANT_NAME,
    process.env.BAKONG_MERCHANT_CITY,
    optionalData,
  );

  const khqr = new BakongKHQR();
  return khqr.generateIndividual(individualInfo);
};

const toCents = (amount) => Math.round(Number(amount) * 100);

// Adds up in whole cents, so 3 x 12.90 gives 38.7, not 38.699999...
const cartTotal = (cartItems) => {
  const cents = cartItems.reduce((sum, item) => {
    return sum + toCents(item.product.price) * item.quantity;
  }, 0);
  return cents / 100;
};

// True if the order has the same products, quantities and prices as the cart
const sameAsCart = (order, cartItems) =>
  order.products.length === cartItems.length &&
  cartItems.every((item) =>
    order.products.some(
      (p) =>
        String(p.product) === String(item.product._id) &&
        p.quantity === item.quantity &&
        p.price === item.product.price,
    ),
  );

const orderData = (order) => ({
  orderId: order._id,
  qr: order.qr,
  qrExpiresAt: order.qrExpiresAt,
  totalAmount: order.totalAmount,
});

// Returns why a Bakong transaction doesn't match the order, or null if it does.
const paymentMismatch = (txn, order) => {
  if (txn.toAccountId && txn.toAccountId !== process.env.BAKONG_ACCOUNT_ID) {
    return "paid to a different account";
  }
  if (String(txn.currency).toUpperCase() !== order.currency) {
    return `currency ${txn.currency} instead of ${order.currency}`;
  }
  if (!Number.isFinite(Number(txn.amount)) || toCents(txn.amount) < toCents(order.totalAmount)) {
    return `amount ${txn.amount} is less than ${order.totalAmount}`;
  }
  return null;
};

// Asks Bakong about the order. Returns "paid", "mismatch", "unpaid",
// or "unknown" if the request failed (never treat that as unpaid).
const checkBakong = async (order) => {
  try {
    const res = await axios.post(
      `${process.env.BAKONG_API_URL}/check_transaction_by_md5`,
      { md5: order.md5 },
      { headers: { Authorization: `Bearer ${process.env.BAKONG_TOKEN}` } },
    );
    if (res.data.responseCode !== 0) return "unpaid";

    const txn = res.data.data || {};
    const problem = paymentMismatch(txn, order);
    if (problem) {
      console.error(`Order ${order._id}: payment rejected, ${problem}`);
      return "mismatch";
    }
    return "paid";
  } catch (error) {
    console.log("Bakong check error:", error.message);
    return "unknown";
  }
};

// Marks the order paid and takes the paid items out of the cart.
// The status check in the query makes sure this only happens once.
const markPaid = async (order) => {
  const updated = await Order.findOneAndUpdate(
    { _id: order._id, status: { $ne: "paid" } },
    { status: "paid" },
  );
  if (!updated) return;

  const user = await User.findById(order.user);
  if (!user) return;

  // Only remove what was paid for, not items added after checkout
  for (const item of order.products) {
    const cartItem = user.cartItems.find((c) => String(c.product) === String(item.product));
    if (cartItem) cartItem.quantity -= item.quantity;
  }
  user.cartItems = user.cartItems.filter((c) => c.quantity > 0);
  await user.save();
};

// Asks Bakong and saves the result if it's paid or failed
const checkOrder = async (order) => {
  const result = await checkBakong(order);
  if (result === "paid") await markPaid(order);
  if (result === "mismatch") {
    await Order.updateOne({ _id: order._id, status: { $ne: "paid" } }, { status: "failed" });
  }
  return result;
};

// Cancels or expires a pending order, after one last check with Bakong.
// Returns the order's new status.
const closeOrder = async (order, status) => {
  const result = await checkOrder(order);
  if (result === "paid") return "paid";
  if (result === "mismatch") return "failed";

  await Order.updateOne({ _id: order._id, status: "pending" }, { status });
  return status;
};

// Every 20s, check pending orders and recently cancelled/expired ones.
// It reads from the database, so a server restart doesn't lose any order.
let jobRunning = false;

export const startPaymentJob = () => {
  cron.schedule("*/20 * * * * *", async () => {
    if (jobRunning) return; // last run hasn't finished yet
    jobRunning = true;

    try {
      const orders = await Order.find({
        $or: [
          { status: "pending" },
          {
            status: { $in: ["cancelled", "expired"] },
            createdAt: { $gt: new Date(Date.now() - RECHECK_WINDOW_MS) },
          },
        ],
      });

      for (const order of orders) {
        if (order.status === "pending" && order.qrExpiresAt <= new Date()) {
          await closeOrder(order, "expired");
        } else {
          await checkOrder(order);
        }
      }
    } catch (error) {
      console.log("Payment job error:", error.message);
    } finally {
      jobRunning = false;
    }
  });
};

export const checkout = async (req, res) => {
  const user = req.user;
  // Delivery details were checked by checkoutSchema. Name and email come
  // from the account, not the browser.
  const shippingData = {
    ...req.body.shippingData,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
  };

  try {
    // Drops products deleted since they were added, so the total below
    // never reads the price of a null product
    await populateCart(user);

    if (user.cartItems.length === 0) {
      return res.status(400).json({ success: false, message: "Cart is empty" });
    }

    const existingOrder = await Order.findOne({
      user: user._id,
      status: "pending",
    });

    if (existingOrder) {
      const stillValid = existingOrder.qrExpiresAt > new Date();

      // Reuse the QR only if it's still valid and the cart hasn't changed
      if (stillValid && sameAsCart(existingOrder, user.cartItems)) {
        return res.status(200).json({ success: true, data: orderData(existingOrder) });
      }

      const status = await closeOrder(existingOrder, stillValid ? "cancelled" : "expired");
      if (status === "paid") {
        return res.status(409).json({
          success: false,
          message: "Your last payment just went through. Please check your cart before paying again.",
        });
      }
    }

    const totalAmount = cartTotal(user.cartItems);

    const result = generateKHQR(totalAmount);
    if (result.status.code !== 0) {
      return res.status(500).json({ success: false, message: "Failed to generate KHQR" });
    }
    const { qr, md5 } = result.data;

    let newOrder;
    try {
      newOrder = await Order.create({
        user: user._id,
        products: user.cartItems.map((item) => ({
          product: item.product._id,
          quantity: item.quantity,
          price: item.product.price,
        })),
        totalAmount,
        qr,
        md5,
        qrExpiresAt: new Date(Date.now() + QR_LIFETIME_MS),
        status: "pending",
        shippingData,
        currency: "USD",
      });

    } catch (err) {
      if (err.code === 11000) {
        // a concurrent request beat us to creating the order — fetch
        // and return THAT one, not the failed `newOrder`
        const raceOrder = await Order.findOne({
          user: user._id,
          status: "pending",
        });
        if (raceOrder) {
          return res.status(200).json({ success: true, data: orderData(raceOrder) });
        }
      }
      throw err;
    }

    // The payment job picks the new order up from the database
    return res.status(200).json({ success: true, data: orderData(newOrder) });
  } catch (error) {
    console.error("Payment error:", error.message);
    res.status(500).json({ success: false, message: "Something went wrong. Please try again." });
  }
};

export const checkPaymentStatus = async (req, res) => {
  try {
    const { orderId } = req.params;
    if (!mongoose.isValidObjectId(orderId)) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }
    const order = await Order.findById(orderId);

    if (!order) {
      return res
        .status(404)
        .json({ success: false, message: "Order not found" });
    }

    if (order.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: "Unauthorized" });
    }

    res.status(200).json({
      success: true,
      status: order.status, // "pending" | "paid" | "failed" | "cancelled" | "expired"
    });
  } catch (error) {
    console.error("Payment error:", error.message);
    res.status(500).json({ success: false, message: "Something went wrong. Please try again." });
  }
};

export const cancelPayment = async (req, res) => {
  try {
    const { orderId } = req.params;
    if (!mongoose.isValidObjectId(orderId)) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }
    const order = await Order.findById(orderId);

    if (!order) {
      return res
        .status(404)
        .json({ success: false, message: "Order not found" });
    }
    if (order.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: "Unauthorized" });
    }

    // Already paid or closed (by the payment job or another tab): just report it
    if (order.status !== "pending") {
      return res.status(200).json({ success: true, status: order.status });
    }

    // Never delete: the customer may have paid a moment ago, so
    // closeOrder asks Bakong first and the order is kept either way
    const expired = order.qrExpiresAt <= new Date();
    const status = await closeOrder(order, expired ? "expired" : "cancelled");

    res.status(200).json({ success: true, status });
  } catch (error) {
    console.error("Payment error:", error.message);
    res.status(500).json({ success: false, message: "Something went wrong. Please try again." });
  }
};
