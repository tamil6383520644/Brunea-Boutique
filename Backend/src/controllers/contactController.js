const ContactMessage = require("../models/ContactMessage");
const asyncHandler = require("../utils/asyncHandler");
const HttpError = require("../utils/HttpError");
const { pick, escapeRegex } = require("../utils/helpers");
const {
  getPagination,
  paged,
  getSort,
  dateRange,
} = require("../utils/pagination");
const { notifyAdminEnquiry } = require("../services/notifications");

// Simple per-IP limit for the public form: 5 messages per 10 minutes (resets on restart).
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const recent = new Map();

const tooMany = (ip) => {
  const now = Date.now();
  const hits = (recent.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  hits.push(now);
  recent.set(ip, hits);
  if (recent.size > 10000) recent.clear(); // keep memory bounded
  return hits.length > MAX_PER_WINDOW;
};

const findMessage = async (id) => {
  const msg = await ContactMessage.findById(id);
  if (!msg) throw new HttpError(404, "Message not found");
  return msg;
};

// POST /api/contact  { name, email, phone?, subject, message }  (public — the website's contact form)
exports.createMessage = asyncHandler(async (req, res) => {
  // "website" is a hidden honeypot field: people leave it empty, bots fill it in.
  if (req.body.website)
    return res
      .status(201)
      .json({ message: "Thanks! We will get back to you soon." });
  if (tooMany(req.ip))
    throw new HttpError(
      429,
      "Too many messages. Please try again in a few minutes.",
    );

  const data = pick(req.body, ["name", "email", "phone", "subject", "message"]);
  if (!String(data.phone ?? "").trim()) delete data.phone;
  for (const field of ["name", "email", "subject", "message"]) {
    if (!String(data[field] ?? "").trim())
      throw new HttpError(400, `${field} is required`);
  }

  const msg = await ContactMessage.create(data);
  notifyAdminEnquiry(msg); // WhatsApp the shop in the background
  res.status(201).json({ message: "Thanks! We will get back to you soon." });
});

// GET /api/contact?search=&is_read=&created_from=&created_to=&sort_by=&order=  (staff)
exports.getMessages = asyncHandler(async (req, res) => {
  const q = req.query;
  const pg = getPagination(q);
  const filter = dateRange(q);
  if (q.is_read !== undefined) filter.is_read = q.is_read === "true";
  if (q.search) {
    const rx = new RegExp(escapeRegex(q.search), "i");
    filter.$or = [
      { name: rx },
      { email: rx },
      { phone: rx },
      { subject: rx },
      { message: rx },
    ];
  }

  const [messages, total] = await Promise.all([
    ContactMessage.find(filter)
      .sort(getSort(q, ["name", "email", "subject", "is_read", "createdAt"]))
      .skip(pg.skip)
      .limit(pg.limit),
    ContactMessage.countDocuments(filter),
  ]);
  res.json(paged(messages, total, pg));
});

// GET /api/contact/unread-count  (staff) — for the sidebar badge
exports.getUnreadCount = asyncHandler(async (req, res) => {
  res.json({ unread: await ContactMessage.countDocuments({ is_read: false }) });
});

// GET /api/contact/:id  (staff)
exports.getMessage = asyncHandler(async (req, res) => {
  res.json(await findMessage(req.params.id));
});

// PUT /api/contact/:id  { is_read }  (staff) — mark read / unread
exports.updateMessage = asyncHandler(async (req, res) => {
  if (typeof req.body.is_read !== "boolean")
    throw new HttpError(400, "is_read must be true or false");
  const msg = await findMessage(req.params.id);
  msg.is_read = req.body.is_read;
  msg.read_at = req.body.is_read ? new Date() : undefined;
  await msg.save();
  res.json(msg);
});

// DELETE /api/contact/:id  (staff)
exports.deleteMessage = asyncHandler(async (req, res) => {
  const msg = await findMessage(req.params.id);
  await msg.deleteOne();
  res.json({ message: "Message deleted" });
});
