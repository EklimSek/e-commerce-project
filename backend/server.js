import path from "path";
import { fileURLToPath } from "url";

import express from "express";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import helmet from "helmet";

import { connectDB } from "./config/db.js";

import productRoutes from "./routes/product.route.js";
import authRoutes from "./routes/auth.route.js"
import cartRoutes from "./routes/cart.route.js"
import paymentRoutes from "./routes/payment.route.js"
import { startPaymentJob } from "./controller/payment.controller.js";

import { generalLimiter } from "./middleware/rateLimiter.middleware.js";
import { notFoundApi, errorHandler } from "./middleware/error.middleware.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);


dotenv.config();
const app = express();
app.set("trust proxy", 1);
const PORT = process.env.PORT || 5000;

// Render sits behind a single reverse proxy hop — needed for req.ip to
// reflect the real client IP instead of Render's internal proxy IP,
// which is what the rate limiter keys requests by.

// Security headers. The Content Security Policy lists the outside hosts
// the page really uses: Google Fonts, the Font Awesome kit, and https
// images (Cloudinary product photos and others).
app.use(
    helmet({
        contentSecurityPolicy: {
            directives: {
                "script-src": ["'self'", "https://kit.fontawesome.com"],
                "style-src": ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://ka-f.fontawesome.com"],
                "font-src": ["'self'", "data:", "https://fonts.gstatic.com", "https://ka-f.fontawesome.com"],
                "img-src": ["'self'", "data:", "blob:", "https:"],
                "connect-src": ["'self'", "https://ka-f.fontawesome.com"],
            },
        },
    })
);

// JSON bodies are capped at 100kb, except admin product create/update,
// which carry a base64 image and get their own 10mb parser in
// product.route.js, after the admin check.
const smallJson = express.json({ limit: "100kb" });
const isProductWrite = (req) =>
    req.path.startsWith("/api/products") && (req.method === "POST" || req.method === "PUT");
app.use((req, res, next) => (isProductWrite(req) ? next() : smallJson(req, res, next)));
app.use(cookieParser());

app.use("/api", generalLimiter);
// Products
app.use("/api/products", productRoutes)
// Auth 
app.use("/api/auth", authRoutes)
// Cart
app.use("/api/cart", cartRoutes)

// Payment
app.use("/api/payment", paymentRoutes)

// Unknown /api routes get a JSON 404 instead of the SPA's index.html
app.use("/api", notFoundApi);


if (process.env.NODE_ENV === "production") {
    const frontendDist = path.join(__dirname, "../frontend/dist");
    app.use(express.static(frontendDist));

    app.get(/^(?!\/api).*/, (req, res) => {
        res.sendFile(path.join(frontendDist, "index.html"));
    });
} else {
    app.get("/", (req, res) => {
        res.send("Welcome to the Product API");
    });
}

// Must come after every route: catches anything a route didn't handle
app.use(errorHandler);

// Connect to MongoDB first, so no request arrives before the database is
// ready. connectDB exits the process if it can't connect.
await connectDB();
startPaymentJob();
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
    console.log(`http://localhost:` + PORT);
});
