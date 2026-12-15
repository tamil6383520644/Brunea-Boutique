// require('dotenv').config();

// const app = require('./app');
// const connectDB = require('./config/db');

// const PORT = process.env.PORT || 5000;

// connectDB().then(() => {
//   app.listen(PORT, () => {
//     console.log(`Server running on http://localhost:${PORT}`);
//   });
// });

require("dotenv").config();

const app = require("./app");
const connectDB = require("./config/db");

const PORT = process.env.PORT || 5000;

const path = require("path");
const fs = require("fs");

app.get("/whatsapp-qr", (req, res) => {
  const secret = process.env.WHATSAPP_QR_SECRET;

  if (!secret || req.query.token !== secret) {
    return res.sendStatus(404);
  }

  const qrPath = path.join(__dirname, "../whatsapp-qr.png");

  if (!fs.existsSync(qrPath)) {
    return res.status(404).send("QR code not available");
  }

  res.sendFile(qrPath);
});

connectDB().then(async () => {
  // whatsapp-web.js: start client early so QR appears on boot
  if (
    String(process.env.WHATSAPP_PROVIDER || "")
      .trim()
      .toLowerCase() === "web"
  ) {
    try {
      const { initWebClient } = require("./utils/whatsapp");
      initWebClient().catch((err) =>
        console.error("[whatsapp-web] init failed:", err.message),
      );
    } catch (err) {
      console.error("[whatsapp-web] load failed:", err.message);
    }
  }

  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
});
