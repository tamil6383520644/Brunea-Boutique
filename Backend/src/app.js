// const express = require("express");
// const fs = require("fs");
// const cors = require("cors");
// const morgan = require("morgan");
// const path = require("path");
// const { getWhatsAppQR } = require("./utils/whatsapp");

// const { notFound, errorHandler } = require("./middleware/errorMiddleware");
// const uploads = require("./routes/uploadRoutes");

// const app = express();

// // CLIENT_URL may list several origins separated by commas (e.g. admin panel + storefront).
// const allowedOrigins = (process.env.CLIENT_URL || "")
//   .split(",")
//   .map((o) => o.trim())
//   .filter(Boolean);

// app.use(cors({ origin: allowedOrigins.length ? allowedOrigins : "*" }));
// app.use(express.json({ limit: "1mb" }));
// if (process.env.NODE_ENV !== "production") app.use(morgan("dev"));

// // Uploaded images are public (product photos, banners).
// fs.mkdirSync(uploads.UPLOAD_DIR, { recursive: true });
// app.use(
//   "/uploads",
//   express.static(uploads.UPLOAD_DIR, { maxAge: "7d", index: false }),
// );

// app.get("/api/health", (req, res) => res.json({ status: "ok" }));

// // WhatsApp QR Image
// app.get("/whatsapp-qr", (req, res) => {
//   const secret = process.env.WHATSAPP_QR_SECRET;

//   if (!secret || req.query.token !== secret) {
//     return res.sendStatus(404);
//   }

//   const qrBuffer = getWhatsAppQR();

//   if (!qrBuffer) {
//     return res
//       .status(404)
//       .send("QR code not available. Please wait for QR generation.");
//   }

//   res.set({
//     "Content-Type": "image/png",
//     "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
//     Pragma: "no-cache",
//     Expires: "0",
//   });

//   return res.send(qrBuffer);
// });

// app.use("/api/users", require("./routes/userRoutes"));
// app.use("/api/customers", require("./routes/customerRoutes"));
// app.use("/api/addresses", require("./routes/addressRoutes"));
// app.use("/api/categories", require("./routes/categoryRoutes"));
// app.use("/api/collections", require("./routes/collectionRoutes"));
// app.use("/api/materials", require("./routes/materialRoutes"));
// app.use("/api/items", require("./routes/itemRoutes"));
// app.use("/api/wishlist", require("./routes/wishlistRoutes"));
// app.use("/api/cart", require("./routes/cartRoutes"));
// app.use("/api/coupons", require("./routes/couponRoutes"));
// app.use("/api/coupon-usage", require("./routes/couponUsageRoutes"));
// app.use("/api/orders", require("./routes/orderRoutes"));
// app.use("/api/order-history", require("./routes/orderHistoryRoutes"));
// app.use("/api/payments", require("./routes/paymentRoutes"));
// app.use("/api/delivery", require("./routes/deliveryRoutes"));
// app.use("/api/reviews", require("./routes/reviewRoutes"));
// app.use("/api/uploads", uploads.router);
// app.use("/api/dashboard", require("./routes/dashboardRoutes"));
// app.use("/api/contact", require("./routes/contactRoutes"));
// app.use("/api/testimonials", require("./routes/testimonialRoutes"));
// app.use("/api/pre-register", require("./routes/preRegisterRoutes"));

// app.use(notFound);
// app.use(errorHandler);

// module.exports = app;

const express = require("express");
const fs = require("fs");
const cors = require("cors");
const morgan = require("morgan");
const { getWebQrBuffer } = require("./utils/whatsapp");

const { notFound, errorHandler } = require("./middleware/errorMiddleware");
const uploads = require("./routes/uploadRoutes");

const app = express();

// CLIENT_URL may list several origins separated by commas.
const allowedOrigins = (process.env.CLIENT_URL || "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use(cors({ origin: allowedOrigins.length ? allowedOrigins : "*" }));
app.use(express.json({ limit: "1mb" }));

if (process.env.NODE_ENV !== "production") {
  app.use(morgan("dev"));
}

// Uploaded images are public (product photos, banners).
fs.mkdirSync(uploads.UPLOAD_DIR, { recursive: true });

app.use(
  "/uploads",
  express.static(uploads.UPLOAD_DIR, {
    maxAge: "7d",
    index: false,
  }),
);

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

// WhatsApp QR Image
app.get("/whatsapp-qr", (req, res) => {
  const secret = process.env.WHATSAPP_QR_SECRET;

  if (!secret || req.query.token !== secret) {
    return res.sendStatus(404);
  }

  const qrBuffer = getWebQrBuffer();

  if (!qrBuffer) {
    return res
      .status(404)
      .send("QR code not available. Please wait for QR generation.");
  }

  res.set({
    "Content-Type": "image/png",
    "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
    Pragma: "no-cache",
    Expires: "0",
  });

  return res.send(qrBuffer);
});

// API Routes
app.use("/api/users", require("./routes/userRoutes"));
app.use("/api/customers", require("./routes/customerRoutes"));
app.use("/api/addresses", require("./routes/addressRoutes"));
app.use("/api/categories", require("./routes/categoryRoutes"));
app.use("/api/collections", require("./routes/collectionRoutes"));
app.use("/api/materials", require("./routes/materialRoutes"));
app.use("/api/items", require("./routes/itemRoutes"));
app.use("/api/wishlist", require("./routes/wishlistRoutes"));
app.use("/api/cart", require("./routes/cartRoutes"));
app.use("/api/coupons", require("./routes/couponRoutes"));
app.use("/api/coupon-usage", require("./routes/couponUsageRoutes"));
app.use("/api/orders", require("./routes/orderRoutes"));
app.use("/api/order-history", require("./routes/orderHistoryRoutes"));
app.use("/api/payments", require("./routes/paymentRoutes"));
app.use("/api/delivery", require("./routes/deliveryRoutes"));
app.use("/api/reviews", require("./routes/reviewRoutes"));
app.use("/api/uploads", uploads.router);
app.use("/api/dashboard", require("./routes/dashboardRoutes"));
app.use("/api/contact", require("./routes/contactRoutes"));
app.use("/api/testimonials", require("./routes/testimonialRoutes"));
app.use("/api/pre-register", require("./routes/preRegisterRoutes"));

// Error handling
app.use(notFound);
app.use(errorHandler);

module.exports = app;
