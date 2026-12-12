// const Order = require('../models/Order');
// // Registered here because loadOrder() populates them.
// require('../models/Customer');
// require('../models/Payment');
// require('../models/Delivery');
// require('../models/Item');
// require('../models/Collection');
// const { sendWhatsApp, adminNumbers } = require('../utils/whatsapp');

// // WhatsApp notifications for the shop admin (new orders, enquiries) and for customers
// // (order status changes). They run after the request has been handled and never throw:
// // a WhatsApp outage must not fail an order or a status change, so errors are only logged.

// const SHOP_NAME = () => process.env.SHOP_NAME || 'FASHION Boutique';

// const PAYMENT_MODE_LABEL = { 0: 'Cash on Delivery', 1: 'UPI', 2: 'NEFT', 3: 'Bank Transfer' };

// const money = (n) =>
//   `₹${Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;

// const dateTime = (d) =>
//   new Date(d).toLocaleString('en-IN', {
//     timeZone: process.env.SHOP_TIMEZONE || 'Asia/Kolkata',
//     dateStyle: 'medium',
//     timeStyle: 'short',
//   });

// /** Link to a page of the admin panel (served by the website under /admin). */
// const adminLink = (path) => {
//   const base = (process.env.ADMIN_PANEL_URL || `${process.env.STOREFRONT_URL || ''}/admin`).replace(/\/+$/, '');
//   return base.startsWith('http') ? `${base}${path}` : null;
// };

// const lines = (...rows) => rows.flat().filter((r) => r !== null && r !== undefined && r !== false).join('\n');

// const formatAddress = (a = {}) =>
//   [a.line1, a.line2, [a.city, a.state].filter(Boolean).join(', '), a.pincode, a.country].filter(Boolean).join(', ');

// const safely = async (label, fn) => {
//   try {
//     await fn();
//   } catch (err) {
//     console.error(`[whatsapp] ${label} failed: ${err.message}`);
//   }
// };

// const sendToAdmins = async (label, text) => {
//   const numbers = adminNumbers();
//   if (!numbers.length) {
//     console.warn(`[whatsapp] ${label}: ADMIN_WHATSAPP_NUMBERS is not set, admin not notified`);
//     return;
//   }
//   await Promise.all(numbers.map((n) => safely(`${label} → +${n}`, () => sendWhatsApp(n, text))));
// };

// // Order with everything the messages mention: customer, payment, delivery and each item's collection.
// const loadOrder = (orderId) =>
//   Order.findById(orderId)
//     .populate('customer_id', 'customer_name customer_email customer_number')
//     .populate('payment_id', 'mode_of_payment status transaction_ref')
//     .populate('delivery_id', 'courier_name tracking_id estimated_delivery_date')
//     .populate({ path: 'items.item_id', select: 'collection_id', populate: { path: 'collection_id', select: 'collection_name' } });

// const collectionNames = (order) => [
//   ...new Set(order.items.map((l) => l.item_id?.collection_id?.collection_name).filter(Boolean)),
// ];

// const itemLines = (order) =>
//   order.items.map((l, i) => {
//     const variant = [l.color, l.size].filter(Boolean).join(' / ');
//     return `${i + 1}. ${l.title_name}${variant ? ` (${variant})` : ''} × ${l.qty} — ${money(l.line_subtotal)}`;
//   });

// // ----------------------------------------------------------------------
// // Admin: new order

// const adminOrderMessage = (order) => {
//   const c = order.customer_id || {};
//   const a = order.shipping_address || {};
//   const p = order.payment_id;
//   const collections = collectionNames(order);
//   const link = adminLink(`/orders/${order._id}`);

//   return lines(
//     `🛍️ *New order ${order.order_number}*`,
//     `Placed: ${dateTime(order.createdAt)}`,
//     '',
//     '*Customer*',
//     `Name: ${c.customer_name || a.name || '—'}`,
//     `Mobile: ${c.customer_number || '—'}`,
//     `Email: ${c.customer_email || '—'}`,
//     '',
//     `*Items* (${order.items.reduce((n, l) => n + l.qty, 0)} pcs)`,
//     itemLines(order),
//     collections.length ? `Collection: ${collections.join(', ')}` : null,
//     '',
//     `Subtotal: ${money(order.items_subtotal)}`,
//     order.coupon_discount_amount ? `Coupon ${order.coupon_code}: −${money(order.coupon_discount_amount)}` : null,
//     `Shipping: ${order.shipping_fee ? money(order.shipping_fee) : 'Free'}`,
//     `*Total: ${money(order.grand_total)}*`,
//     p ? `Payment: ${PAYMENT_MODE_LABEL[p.mode_of_payment] ?? '—'} (${p.status})` : null,
//     p?.transaction_ref ? `Transaction ref: ${p.transaction_ref}` : null,
//     '',
//     '*Ship to*',
//     `${a.name || ''}${a.label ? ` (${a.label})` : ''}`.trim() || null,
//     formatAddress(a),
//     a.phone ? `Phone: ${a.phone}` : null,
//     link ? `\nOpen in admin: ${link}` : null
//   );
// };

// /** Tell the admin(s) about a newly placed order. */
// const notifyAdminNewOrder = (orderId) =>
//   safely('new order (admin)', async () => {
//     const order = await loadOrder(orderId);
//     if (order) await sendToAdmins(`order ${order.order_number}`, adminOrderMessage(order));
//   });

// // ----------------------------------------------------------------------
// // Admin: website enquiry (contact form)

// const adminEnquiryMessage = (msg) => {
//   const link = adminLink('/contact-messages');
//   return lines(
//     `📩 *New enquiry from the website*`,
//     `Received: ${dateTime(msg.createdAt || Date.now())}`,
//     '',
//     `Name: ${msg.name}`,
//     `Mobile: ${msg.phone || '—'}`,
//     `Email: ${msg.email}`,
//     `Subject: ${msg.subject}`,
//     '',
//     '*Message*',
//     msg.message,
//     link ? `\nOpen in admin: ${link}` : null
//   );
// };

// /** Tell the admin(s) about a contact-form enquiry. */
// const notifyAdminEnquiry = (msg) =>
//   safely('enquiry (admin)', () => sendToAdmins('enquiry', adminEnquiryMessage(msg)));

// // ----------------------------------------------------------------------
// // Customer: order status changed

// const STATUS_TEXT = {
//   placed: 'has been placed',
//   confirmed: 'has been confirmed',
//   processing: 'is being prepared',
//   shipped: 'has been shipped',
//   delivered: 'has been delivered',
//   cancelled: 'has been cancelled',
//   returned: 'has been returned',
// };

// const STATUS_FOOTER = {
//   confirmed: 'We will let you know as soon as it ships.',
//   processing: 'Our team is packing your order with care.',
//   shipped: 'It is on its way to you.',
//   delivered: 'We hope you love it! Thank you for shopping with us.',
//   cancelled: 'If you paid online, any refund due will be processed shortly.',
//   returned: 'Your return has been received. Any refund due will be processed shortly.',
// };

// const customerStatusMessage = (order, status, note) => {
//   const c = order.customer_id || {};
//   const d = order.delivery_id;
//   const collections = collectionNames(order);
//   const name = c.customer_name || order.shipping_address?.name;

//   return lines(
//     `Hi ${name || 'there'},`,
//     '',
//     `Your order *${order.order_number}* ${STATUS_TEXT[status] || `is now ${status}`}.` +
//       (collections.length ? ` Collection: ${collections.join(', ')}.` : ''),
//     '',
//     '*Items*',
//     itemLines(order),
//     `Order total: ${money(order.grand_total)}`,
//     status === 'shipped' && d?.courier_name ? `Courier: ${d.courier_name}` : null,
//     status === 'shipped' && d?.tracking_id ? `Tracking no.: ${d.tracking_id}` : null,
//     status === 'shipped' && d?.estimated_delivery_date
//       ? `Expected delivery: ${new Date(d.estimated_delivery_date).toLocaleDateString('en-IN', { dateStyle: 'medium' })}`
//       : null,
//     note && !/^(payment received|order placed)$/i.test(note) ? `Note: ${note}` : null,
//     '',
//     STATUS_FOOTER[status] || null,
//     `— ${SHOP_NAME()}`
//   );
// };

// /** Tell the customer their order moved to a new status (call only when the status really changed). */
// const notifyCustomerOrderStatus = (orderId, status, { note } = {}) =>
//   safely(`status "${status}" (customer)`, async () => {
//     const order = await loadOrder(orderId);
//     if (!order) return;
//     const number = order.customer_id?.customer_number || order.shipping_address?.phone;
//     if (!number) {
//       console.warn(`[whatsapp] order ${order.order_number}: customer has no mobile number`);
//       return;
//     }
//     await sendWhatsApp(number, customerStatusMessage(order, status, note));
//   });

// module.exports = {
//   notifyAdminNewOrder,
//   notifyAdminEnquiry,
//   notifyCustomerOrderStatus,
//   // exported for tests / previews
//   adminOrderMessage,
//   adminEnquiryMessage,
//   customerStatusMessage,
// };

const Order = require("../models/Order");
const User = require("../models/User");
// Registered here because loadOrder() populates them.
require("../models/Customer");
require("../models/Payment");
require("../models/Delivery");
require("../models/Item");
require("../models/Collection");
const {
  sendWhatsApp,
  adminNumbers,
  normalizeNumber,
} = require("../utils/whatsapp");

// WhatsApp notifications for the shop admin (new orders, enquiries) and for customers
// (order status changes). They run after the request has been handled and never throw:
// a WhatsApp outage must not fail an order or a status change, so errors are only logged.

const SHOP_NAME = () => process.env.SHOP_NAME || "BRUNEA Boutique House";

const PAYMENT_MODE_LABEL = {
  0: "Cash on Delivery",
  1: "UPI",
  2: "NEFT",
  3: "Bank Transfer",
};

const money = (n) =>
  `₹${Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;

const dateTime = (d) =>
  new Date(d).toLocaleString("en-IN", {
    timeZone: process.env.SHOP_TIMEZONE || "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
  });

/** Link to a page of the admin panel (served by the website under /admin). */
const adminLink = (path) => {
  const base = (
    process.env.ADMIN_PANEL_URL || `${process.env.STOREFRONT_URL || ""}/admin`
  ).replace(/\/+$/, "");
  return base.startsWith("http") ? `${base}${path}` : null;
};

const lines = (...rows) =>
  rows
    .flat()
    .filter((r) => r !== null && r !== undefined && r !== false)
    .join("\n");

const formatAddress = (a = {}) =>
  [
    a.line1,
    a.line2,
    [a.city, a.state].filter(Boolean).join(", "),
    a.pincode,
    a.country,
  ]
    .filter(Boolean)
    .join(", ");

const safely = async (label, fn) => {
  try {
    await fn();
  } catch (err) {
    console.error(`[whatsapp] ${label} failed: ${err.message}`);
  }
};

/**
 * Admin numbers from:
 * 1) User collection — role === 'admin' && status true (mobile field)
 * 2) ENV ADMIN_WHATSAPP_NUMBERS (fallback / extra)
 * Duplicates removed after normalisation.
 */
const getAdminWhatsAppNumbers = async () => {
  const fromDb = await User.find({ role: "admin", status: true })
    .select("mobile")
    .lean();
  const dbNumbers = fromDb
    .map((u) => normalizeNumber(u.mobile))
    .filter(Boolean);
  const envNumbers = adminNumbers();
  return [...new Set([...dbNumbers, ...envNumbers])];
};

const sendToAdmins = async (label, text) => {
  const numbers = await getAdminWhatsAppNumbers();
  if (!numbers.length) {
    console.warn(
      `[whatsapp] ${label}: no admin numbers found (User role=admin or ADMIN_WHATSAPP_NUMBERS). Admin not notified`,
    );
    return;
  }
  await Promise.all(
    numbers.map((n) => safely(`${label} → +${n}`, () => sendWhatsApp(n, text))),
  );
};

// Order with everything the messages mention: customer, payment, delivery and each item's collection.
const loadOrder = (orderId) =>
  Order.findById(orderId)
    .populate("customer_id", "customer_name customer_email customer_number")
    .populate("payment_id", "mode_of_payment status transaction_ref")
    .populate("delivery_id", "courier_name tracking_id estimated_delivery_date")
    .populate({
      path: "items.item_id",
      select: "collection_id",
      populate: { path: "collection_id", select: "collection_name" },
    });

const collectionNames = (order) => [
  ...new Set(
    order.items
      .map((l) => l.item_id?.collection_id?.collection_name)
      .filter(Boolean),
  ),
];

const itemLines = (order) =>
  order.items.map((l, i) => {
    const variant = [l.color, l.size].filter(Boolean).join(" / ");
    return `${i + 1}. ${l.title_name}${variant ? ` (${variant})` : ""} × ${l.qty} — ${money(l.line_subtotal)}`;
  });

// ----------------------------------------------------------------------
// Admin: new order

const adminOrderMessage = (order) => {
  const c = order.customer_id || {};
  const a = order.shipping_address || {};
  const p = order.payment_id;
  const collections = collectionNames(order);
  const link = adminLink(`/orders/${order._id}`);

  return lines(
    `🛍️ *New order ${order.order_number}*`,
    `Placed: ${dateTime(order.createdAt)}`,
    "",
    "*Customer*",
    `Name: ${c.customer_name || a.name || "—"}`,
    `Mobile: ${c.customer_number || "—"}`,
    `Email: ${c.customer_email || "—"}`,
    "",
    `*Items* (${order.items.reduce((n, l) => n + l.qty, 0)} pcs)`,
    itemLines(order),
    collections.length ? `Collection: ${collections.join(", ")}` : null,
    "",
    `Subtotal: ${money(order.items_subtotal)}`,
    order.coupon_discount_amount
      ? `Coupon ${order.coupon_code}: −${money(order.coupon_discount_amount)}`
      : null,
    `Shipping: ${order.shipping_fee ? money(order.shipping_fee) : "Free"}`,
    `*Total: ${money(order.grand_total)}*`,
    p
      ? `Payment: ${PAYMENT_MODE_LABEL[p.mode_of_payment] ?? "—"} (${p.status})`
      : null,
    p?.transaction_ref ? `Transaction ref: ${p.transaction_ref}` : null,
    "",
    "*Ship to*",
    `${a.name || ""}${a.label ? ` (${a.label})` : ""}`.trim() || null,
    formatAddress(a),
    a.phone ? `Phone: ${a.phone}` : null,
    link ? `\nOpen in admin: ${link}` : null,
  );
};

/** Tell the admin(s) about a newly placed order. */
const notifyAdminNewOrder = (orderId) =>
  safely("new order (admin)", async () => {
    const order = await loadOrder(orderId);
    if (order)
      await sendToAdmins(
        `order ${order.order_number}`,
        adminOrderMessage(order),
      );
  });

// ----------------------------------------------------------------------
// Admin: website enquiry (contact form)

const adminEnquiryMessage = (msg) => {
  const link = adminLink("/contact-messages");
  return lines(
    `📩 *New enquiry from the website*`,
    `Received: ${dateTime(msg.createdAt || Date.now())}`,
    "",
    `Name: ${msg.name}`,
    `Mobile: ${msg.phone || "—"}`,
    `Email: ${msg.email}`,
    `Subject: ${msg.subject}`,
    "",
    "*Message*",
    msg.message,
    link ? `\nOpen in admin: ${link}` : null,
  );
};

/** Tell the admin(s) about a contact-form enquiry. */
const notifyAdminEnquiry = (msg) =>
  safely("enquiry (admin)", () =>
    sendToAdmins("enquiry", adminEnquiryMessage(msg)),
  );

// ----------------------------------------------------------------------
// Admin: pre-registration (reservation of an item that is not in stock yet)

const adminPreRegistrationMessage = (reg, remaining) => {
  const link = adminLink("/pre-registrations");
  return lines(
    `🕒 *New pre-registration*`,
    `Received: ${dateTime(reg.createdAt || Date.now())}`,
    "",
    `Item: ${reg.title_name}${[reg.color, reg.size].some(Boolean) ? ` (${[reg.color, reg.size].filter(Boolean).join(" / ")})` : ""}`,
    `Qty: ${reg.qty} × ${money(reg.price)}`,
    `Slots left: ${remaining}`,
    "",
    `Customer: ${reg.contact_name}`,
    `Mobile: ${reg.contact_mobile}`,
    reg.notes ? `Notes: ${reg.notes}` : null,
    link ? `\nOpen in admin: ${link}` : null,
  );
};

/** Tell the admin(s) about a new pre-registration. */
const notifyAdminPreRegistration = (reg, remaining) =>
  safely("pre-registration (admin)", () =>
    sendToAdmins("pre-registration", adminPreRegistrationMessage(reg, remaining)),
  );

// ----------------------------------------------------------------------
// Customer: order status changed

const STATUS_TEXT = {
  placed: "has been placed",
  confirmed: "has been confirmed",
  processing: "is being prepared",
  shipped: "has been shipped",
  delivered: "has been delivered",
  cancelled: "has been cancelled",
  returned: "has been returned",
};

const STATUS_FOOTER = {
  confirmed: "We will let you know as soon as it ships.",
  processing: "Our team is packing your order with care.",
  shipped: "It is on its way to you.",
  delivered: "We hope you love it! Thank you for shopping with us.",
  cancelled: "If you paid online, any refund due will be processed shortly.",
  returned:
    "Your return has been received. Any refund due will be processed shortly.",
};

const customerStatusMessage = (order, status, note) => {
  const c = order.customer_id || {};
  const d = order.delivery_id;
  const collections = collectionNames(order);
  const name = c.customer_name || order.shipping_address?.name;

  return lines(
    `Hi ${name || "there"},`,
    "",
    `Your order *${order.order_number}* ${STATUS_TEXT[status] || `is now ${status}`}.` +
      (collections.length ? ` Collection: ${collections.join(", ")}.` : ""),
    "",
    "*Items*",
    itemLines(order),
    `Order total: ${money(order.grand_total)}`,
    status === "shipped" && d?.courier_name
      ? `Courier: ${d.courier_name}`
      : null,
    status === "shipped" && d?.tracking_id
      ? `Tracking no.: ${d.tracking_id}`
      : null,
    status === "shipped" && d?.estimated_delivery_date
      ? `Expected delivery: ${new Date(d.estimated_delivery_date).toLocaleDateString("en-IN", { dateStyle: "medium" })}`
      : null,
    note && !/^(payment received|order placed)$/i.test(note)
      ? `Note: ${note}`
      : null,
    "",
    STATUS_FOOTER[status] || null,
    `— ${SHOP_NAME()}`,
  );
};

/** Tell the customer their order moved to a new status (call only when the status really changed). */
const notifyCustomerOrderStatus = (orderId, status, { note } = {}) =>
  safely(`status "${status}" (customer)`, async () => {
    const order = await loadOrder(orderId);
    if (!order) return;
    const number =
      order.customer_id?.customer_number || order.shipping_address?.phone;
    if (!number) {
      console.warn(
        `[whatsapp] order ${order.order_number}: customer has no mobile number`,
      );
      return;
    }
    await sendWhatsApp(number, customerStatusMessage(order, status, note));
  });

module.exports = {
  notifyAdminNewOrder,
  notifyAdminEnquiry,
  notifyAdminPreRegistration,
  notifyCustomerOrderStatus,
  // exported for tests / previews
  adminOrderMessage,
  adminEnquiryMessage,
  customerStatusMessage,
};
