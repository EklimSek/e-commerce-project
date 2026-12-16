// Unknown /api route: answer in JSON like the rest of the API.
export const notFoundApi = (req, res) => {
  res.status(404).json({ success: false, message: "Not found" });
};

// Central error handler. Express 5 sends here any error a route throws or
// any rejected promise it doesn't catch. Clients get a safe message; the
// real error is only logged.
// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);

  // Body parser errors
  if (err.type === "entity.too.large") {
    return res.status(413).json({ success: false, message: "Request is too large" });
  }
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ success: false, message: "Request body is not valid JSON" });
  }

  // Mongoose: a malformed id or a value of the wrong type
  if (err.name === "CastError") {
    return res.status(400).json({ success: false, message: "Invalid value in request" });
  }
  if (err.name === "ValidationError") {
    return res.status(400).json({ success: false, message: "Invalid data" });
  }

  // Errors we created on purpose, with a message meant for users
  if (err.isOperational) {
    return res.status(err.statusCode || 400).json({ success: false, message: err.message });
  }

  console.error(`Unhandled error on ${req.method} ${req.originalUrl}:`, err);
  res.status(500).json({ success: false, message: "Something went wrong. Please try again." });
};
