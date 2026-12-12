const nodemailer = require('nodemailer');

// Sends email through SMTP when SMTP_HOST is set. Without it (local development) the
// message is printed to the console instead, so flows like "forgot password" still work.
let transporter;

const getTransporter = () => {
  if (!process.env.SMTP_HOST) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: process.env.SMTP_USER
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
        : undefined,
    });
  }
  return transporter;
};

const sendMail = async ({ to, subject, text, html }) => {
  const smtp = getTransporter();
  if (!smtp) {
    console.log(`\n[mail] (SMTP not configured — not sent)\nTo: ${to}\nSubject: ${subject}\n\n${text}\n`);
    return;
  }
  await smtp.sendMail({ from: process.env.MAIL_FROM || process.env.SMTP_USER, to, subject, text, html });
};

module.exports = { sendMail };
