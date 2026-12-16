// require("dotenv").config();

// const app = require("./app");
// const connectDB = require("./config/db");

// const PORT = process.env.PORT || 5000;

// connectDB().then(async () => {
//   // whatsapp-web.js: start client early so QR appears on boot
//   if (
//     String(process.env.WHATSAPP_PROVIDER || "")
//       .trim()
//       .toLowerCase() === "web"
//   ) {
//     try {
//       const { initWebClient } = require("./utils/whatsapp");
//       initWebClient().catch((err) =>
//         console.error("[whatsapp-web] init failed:", err.message),
//       );
//     } catch (err) {
//       console.error("[whatsapp-web] load failed:", err.message);
//     }
//   }

//   app.listen(PORT, () => {
//     console.log(`Server running on http://localhost:${PORT}`);
//   });
// });

require("dotenv").config();

const app = require("./app");
const connectDB = require("./config/db");

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    // Connect MongoDB first
    await connectDB();
    console.log("[server] MongoDB connected successfully");

    // Start WhatsApp Web client when configured
    if (
      String(process.env.WHATSAPP_PROVIDER || "")
        .trim()
        .toLowerCase() === "web"
    ) {
      const { initWebClient } = require("./utils/whatsapp");

      initWebClient().catch((error) => {
        console.error("[whatsapp-web] Initialization failed:", error.message);
      });
    }

    // Start Express server
    app.listen(PORT, () => {
      console.log(`[server] Running on port ${PORT}`);
    });
  } catch (error) {
    console.error("[server] Startup failed:", error);
    process.exit(1);
  }
};

startServer();
