// // Sends WhatsApp text messages through the provider chosen by WHATSAPP_PROVIDER:
// //   meta   — WhatsApp Business Cloud API (graph.facebook.com)
// //   twilio — Twilio's WhatsApp API
// // Without a provider (local development) the message is printed to the console instead,
// // like the mailer does, so every notification flow can still be tested.

// const DEFAULT_COUNTRY_CODE = () => String(process.env.WHATSAPP_DEFAULT_COUNTRY_CODE || '91').replace(/\D/g, '');

// /**
//  * Normalise a phone number to international digits without "+", e.g. "98765 43210" → "919876543210".
//  * 10-digit numbers get WHATSAPP_DEFAULT_COUNTRY_CODE; a leading 0 is treated as a trunk prefix.
//  * Returns null for anything that can't be a phone number.
//  */
// const normalizeNumber = (raw) => {
//   if (!raw) return null;
//   const hadPlus = String(raw).trim().startsWith('+');
//   let digits = String(raw).replace(/\D/g, '');
//   if (!hadPlus) {
//     if (digits.startsWith('00')) digits = digits.slice(2);
//     else if (digits.length === 11 && digits.startsWith('0')) digits = DEFAULT_COUNTRY_CODE() + digits.slice(1);
//     else if (digits.length === 10) digits = DEFAULT_COUNTRY_CODE() + digits;
//   }
//   return digits.length >= 10 && digits.length <= 15 ? digits : null;
// };

// /** ADMIN_WHATSAPP_NUMBERS: one or more numbers separated by commas. */
// const adminNumbers = () =>
//   (process.env.ADMIN_WHATSAPP_NUMBERS || process.env.ADMIN_WHATSAPP_NUMBER || '')
//     .split(',')
//     .map(normalizeNumber)
//     .filter(Boolean);

// const providerError = async (res, provider) => {
//   const body = await res.text().catch(() => '');
//   return new Error(`${provider} WhatsApp API ${res.status}: ${body.slice(0, 500)}`);
// };

// // Meta Cloud API. Business-initiated messages outside the 24-hour customer service window must use an
// // approved template: set WHATSAPP_META_TEMPLATE to a template whose body has one {{1}} variable and the
// // whole message is sent as that variable (WhatsApp does not allow line breaks there, so they become " | ").
// const sendViaMeta = async (to, text) => {
//   const { WHATSAPP_META_TOKEN, WHATSAPP_META_PHONE_NUMBER_ID, WHATSAPP_META_TEMPLATE } = process.env;
//   if (!WHATSAPP_META_TOKEN || !WHATSAPP_META_PHONE_NUMBER_ID) {
//     throw new Error('Set WHATSAPP_META_TOKEN and WHATSAPP_META_PHONE_NUMBER_ID');
//   }
//   const version = process.env.WHATSAPP_META_API_VERSION || 'v21.0';

//   const message = WHATSAPP_META_TEMPLATE
//     ? {
//         type: 'template',
//         template: {
//           name: WHATSAPP_META_TEMPLATE,
//           language: { code: process.env.WHATSAPP_META_TEMPLATE_LANG || 'en' },
//           components: [
//             {
//               type: 'body',
//               parameters: [{ type: 'text', text: text.replace(/\s*\n+\s*/g, ' | ').replace(/ {4,}/g, ' ').slice(0, 1000) }],
//             },
//           ],
//         },
//       }
//     : { type: 'text', text: { preview_url: false, body: text.slice(0, 4096) } };

//   const res = await fetch(`https://graph.facebook.com/${version}/${WHATSAPP_META_PHONE_NUMBER_ID}/messages`, {
//     method: 'POST',
//     headers: { Authorization: `Bearer ${WHATSAPP_META_TOKEN}`, 'Content-Type': 'application/json' },
//     body: JSON.stringify({ messaging_product: 'whatsapp', recipient_type: 'individual', to, ...message }),
//   });
//   if (!res.ok) throw await providerError(res, 'Meta');
// };

// const sendViaTwilio = async (to, text) => {
//   const { TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_WHATSAPP_FROM } = process.env;
//   if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN || !TWILIO_WHATSAPP_FROM) {
//     throw new Error('Set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN and TWILIO_WHATSAPP_FROM');
//   }
//   const from = TWILIO_WHATSAPP_FROM.startsWith('whatsapp:') ? TWILIO_WHATSAPP_FROM : `whatsapp:${TWILIO_WHATSAPP_FROM}`;

//   const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${TWILIO_ACCOUNT_SID}/Messages.json`, {
//     method: 'POST',
//     headers: {
//       Authorization: `Basic ${Buffer.from(`${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`).toString('base64')}`,
//       'Content-Type': 'application/x-www-form-urlencoded',
//     },
//     body: new URLSearchParams({ From: from, To: `whatsapp:+${to}`, Body: text.slice(0, 1600) }),
//   });
//   if (!res.ok) throw await providerError(res, 'Twilio');
// };

// /**
//  * Send one WhatsApp message. Throws when the number is invalid or the provider rejects it;
//  * callers that must never fail (order placement, status changes) should use notifications.js.
//  */
// const sendWhatsApp = async (rawTo, text) => {
//   const to = normalizeNumber(rawTo);
//   if (!to) throw new Error(`Invalid WhatsApp number: "${rawTo}"`);

//   const provider = String(process.env.WHATSAPP_PROVIDER || '').trim().toLowerCase();
//   if (provider === 'meta') return sendViaMeta(to, text);
//   if (provider === 'twilio') return sendViaTwilio(to, text);

//   console.log(`\n[whatsapp] (WHATSAPP_PROVIDER not configured — not sent)\nTo: +${to}\n\n${text}\n`);
// };

// module.exports = { sendWhatsApp, normalizeNumber, adminNumbers };

// Sends WhatsApp text messages through the provider chosen by WHATSAPP_PROVIDER:
//   meta   — WhatsApp Business Cloud API (graph.facebook.com)
//   twilio — Twilio's WhatsApp API
//   web    — whatsapp-web.js (unofficial, free, uses your phone's WhatsApp)
// Without a provider (local development) the message is printed to the console instead.

const DEFAULT_COUNTRY_CODE = () =>
  String(process.env.WHATSAPP_DEFAULT_COUNTRY_CODE || "91").replace(/\D/g, "");

const normalizeNumber = (raw) => {
  if (!raw) return null;
  const hadPlus = String(raw).trim().startsWith("+");
  let digits = String(raw).replace(/\D/g, "");
  if (!hadPlus) {
    if (digits.startsWith("00")) digits = digits.slice(2);
    else if (digits.length === 11 && digits.startsWith("0"))
      digits = DEFAULT_COUNTRY_CODE() + digits.slice(1);
    else if (digits.length === 10) digits = DEFAULT_COUNTRY_CODE() + digits;
  }
  return digits.length >= 10 && digits.length <= 15 ? digits : null;
};

const adminNumbers = () =>
  (
    process.env.ADMIN_WHATSAPP_NUMBERS ||
    process.env.ADMIN_WHATSAPP_NUMBER ||
    ""
  )
    .split(",")
    .map(normalizeNumber)
    .filter(Boolean);

const providerError = async (res, provider) => {
  const body = await res.text().catch(() => "");
  return new Error(
    `${provider} WhatsApp API ${res.status}: ${body.slice(0, 500)}`,
  );
};

// ---------- Meta ----------
const sendViaMeta = async (to, text) => {
  const {
    WHATSAPP_META_TOKEN,
    WHATSAPP_META_PHONE_NUMBER_ID,
    WHATSAPP_META_TEMPLATE,
  } = process.env;
  if (!WHATSAPP_META_TOKEN || !WHATSAPP_META_PHONE_NUMBER_ID) {
    throw new Error(
      "Set WHATSAPP_META_TOKEN and WHATSAPP_META_PHONE_NUMBER_ID",
    );
  }
  const version = process.env.WHATSAPP_META_API_VERSION || "v21.0";

  const message = WHATSAPP_META_TEMPLATE
    ? {
        type: "template",
        template: {
          name: WHATSAPP_META_TEMPLATE,
          language: { code: process.env.WHATSAPP_META_TEMPLATE_LANG || "en" },
          components: [
            {
              type: "body",
              parameters: [
                {
                  type: "text",
                  text: text
                    .replace(/\s*\n+\s*/g, " | ")
                    .replace(/ {4,}/g, " ")
                    .slice(0, 1000),
                },
              ],
            },
          ],
        },
      }
    : { type: "text", text: { preview_url: false, body: text.slice(0, 4096) } };

  const res = await fetch(
    `https://graph.facebook.com/${version}/${WHATSAPP_META_PHONE_NUMBER_ID}/messages`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${WHATSAPP_META_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to,
        ...message,
      }),
    },
  );
  if (!res.ok) throw await providerError(res, "Meta");
};

// ---------- Twilio ----------
const sendViaTwilio = async (to, text) => {
  const { TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_WHATSAPP_FROM } =
    process.env;
  if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN || !TWILIO_WHATSAPP_FROM) {
    throw new Error(
      "Set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN and TWILIO_WHATSAPP_FROM",
    );
  }
  const from = TWILIO_WHATSAPP_FROM.startsWith("whatsapp:")
    ? TWILIO_WHATSAPP_FROM
    : `whatsapp:${TWILIO_WHATSAPP_FROM}`;

  const res = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${TWILIO_ACCOUNT_SID}/Messages.json`,
    {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`).toString("base64")}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        From: from,
        To: `whatsapp:+${to}`,
        Body: text.slice(0, 1600),
      }),
    },
  );
  if (!res.ok) throw await providerError(res, "Twilio");
};

// ---------- whatsapp-web.js (free / unofficial) ----------
let webClient = null;
let webReady = false;
let webInitPromise = null;

const initWebClient = () => {
  if (webInitPromise) return webInitPromise;

  webInitPromise = (async () => {
    const { Client, LocalAuth } = require("whatsapp-web.js");
    const qrcode = require("qrcode-terminal");
    const QRCode = require("qrcode");
    const puppeteer = require("puppeteer");
    const path = require("path");

    const executablePath = await puppeteer.executablePath();

    console.log("[whatsapp-web] Chrome path:", executablePath);
    console.log(
      "[whatsapp-web] Chrome exists:",
      require("fs").existsSync(executablePath),
    );

    const qrImagePath = path.join(__dirname, "../../whatsapp-qr.png");

    await QRCode.toFile(qrImagePath, qr, {
      width: 700,
      margin: 4,
      errorCorrectionLevel: "H",
    });

    console.log("[whatsapp-web] QR PNG saved:", qrImagePath);

    webClient = new Client({
      authStrategy: new LocalAuth({
        dataPath: process.env.WWEBJS_AUTH_PATH || "./.wwebjs_auth",
      }),
      // puppeteer: {
      //   headless: true,
      //   args: [
      //     "--no-sandbox",
      //     "--disable-setuid-sandbox",
      //     "--disable-dev-shm-usage",
      //   ],
      // },

      puppeteer: {
        headless: true,
        executablePath,
        args: [
          "--no-sandbox",
          "--disable-setuid-sandbox",
          "--disable-dev-shm-usage",
        ],
      },
    });

    // webClient.on("qr", (qr) => {
    //   console.log(
    //     "\n[whatsapp-web] Scan this QR with your phone WhatsApp → Linked Devices:\n",
    //   );
    //   qrcode.generate(qr, { small: true });
    // });

    webClient.on("qr", async (qr) => {
      console.log(
        "\n[whatsapp-web] Scan this QR with your phone WhatsApp → Linked Devices:\n",
      );

      qrcode.generate(qr, { small: true });

      try {
        const qrImagePath = path.join(__dirname, "../../whatsapp-qr.png");

        await QRCode.toFile(qrImagePath, qr, {
          width: 700,
          margin: 4,
          errorCorrectionLevel: "H",
        });

        console.log("[whatsapp-web] QR PNG saved:", qrImagePath);
      } catch (error) {
        console.error("[whatsapp-web] QR PNG error:", error.message);
      }
    });

    webClient.on("ready", () => {
      webReady = true;
      console.log("[whatsapp-web] Client is ready");
    });

    webClient.on("authenticated", () => {
      console.log("[whatsapp-web] Authenticated (session saved)");
    });

    webClient.on("auth_failure", (msg) => {
      webReady = false;
      console.error("[whatsapp-web] Auth failure:", msg);
    });

    webClient.on("disconnected", (reason) => {
      webReady = false;
      console.warn("[whatsapp-web] Disconnected:", reason);
    });

    console.log("[whatsapp-web] Starting browser initialization...");
    await webClient.initialize();
    return webClient;
  })();

  return webInitPromise;
};

const sendViaWeb = async (to, text) => {
  if (!webClient || !webReady) {
    await initWebClient();
    // wait until ready (max ~60s)
    const start = Date.now();
    while (!webReady && Date.now() - start < 60000) {
      await new Promise((r) => setTimeout(r, 500));
    }
    if (!webReady)
      throw new Error(
        "whatsapp-web.js client not ready. Scan QR in server terminal first.",
      );
  }

  const chatId = `${to}@c.us`;
  await webClient.sendMessage(chatId, text.slice(0, 4096));
};

/**
 * Send one WhatsApp message.
 */
const sendWhatsApp = async (rawTo, text) => {
  const to = normalizeNumber(rawTo);
  if (!to) throw new Error(`Invalid WhatsApp number: "${rawTo}"`);

  const provider = String(process.env.WHATSAPP_PROVIDER || "")
    .trim()
    .toLowerCase();
  if (provider === "meta") return sendViaMeta(to, text);
  if (provider === "twilio") return sendViaTwilio(to, text);
  if (provider === "web") return sendViaWeb(to, text);

  console.log(
    `\n[whatsapp] (WHATSAPP_PROVIDER not configured — not sent)\nTo: +${to}\n\n${text}\n`,
  );
};

module.exports = { sendWhatsApp, normalizeNumber, adminNumbers, initWebClient };
