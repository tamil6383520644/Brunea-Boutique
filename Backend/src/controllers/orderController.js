const mongoose = require('mongoose');
const Order = require('../models/Order');
const Customer = require('../models/Customer');
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/HttpError');
const { escapeRegex } = require('../utils/helpers');
const { getPagination, paged, getSort, dateRange } = require('../utils/pagination');
const { assertOwnerOrStaff } = require('../utils/access');
const { placeOrder, changeOrderStatus } = require('../services/orderService');
const Item = require('../models/Item');

/**
 * Orders as JSON where every line has an `image`. New orders store a snapshot of the photo;
 * for older ones it is looked up from the product (null when the product has no photo or is gone).
 */
const withLineImages = async (orders) => {
  const list = orders.map((o) => o.toJSON());
  const missing = new Set(
    list.flatMap((o) => o.items.filter((l) => !l.image).map((l) => String(l.item_id)))
  );
  const items = missing.size ? await Item.find({ _id: { $in: [...missing] } }).select('variants') : [];
  const byId = new Map(items.map((it) => [String(it._id), it]));
  list.forEach((o) =>
    o.items.forEach((l) => {
      if (!l.image) l.image = byId.get(String(l.item_id))?.primaryImage(l.color) ?? null;
    })
  );
  return list;
};

// POST /api/orders  { address_id, mode_of_payment, transaction_ref? } — places the order from the cart.
exports.createOrder = asyncHandler(async (req, res) => {
  const order = await placeOrder({
    customer: req.customer,
    addressId: req.body.address_id,
    modeOfPayment: req.body.mode_of_payment,
    transactionRef: req.body.transaction_ref,
  });
  res.status(201).json(order);
});

// GET /api/orders/my?status=
exports.getMyOrders = asyncHandler(async (req, res) => {
  const pg = getPagination(req.query, 10);
  const filter = { customer_id: req.customer._id };
  if (req.query.status) filter.order_status = String(req.query.status);

  const [orders, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip(pg.skip).limit(pg.limit),
    Order.countDocuments(filter),
  ]);
  res.json(paged(await withLineImages(orders), total, pg));
});

// GET /api/orders/:id
exports.getOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id)
    .populate('customer_id', 'customer_name customer_email customer_number')
    .populate('payment_id')
    .populate('delivery_id');
  if (!order) throw new HttpError(404, 'Order not found');
  assertOwnerOrStaff(req, order.customer_id);
  res.json((await withLineImages([order]))[0]);
});

// GET /api/orders?status=&customer_id=&from=&to=&search=
exports.getAllOrders = asyncHandler(async (req, res) => {
  const q = req.query;
  const pg = getPagination(q);
  const filter = await buildOrderFilter(q);
  if (q.status) filter.order_status = String(q.status);

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .sort(getSort(q, ['order_number', 'grand_total', 'order_status', 'createdAt']))
      .skip(pg.skip)
      .limit(pg.limit)
      .populate('customer_id', 'customer_name customer_email customer_number')
      .populate('payment_id', 'status mode_of_payment'),
    Order.countDocuments(filter),
  ]);
  res.json(paged(await withLineImages(orders), total, pg));
});

// GET /api/orders/stats — order count per status for the same filters as the list (minus status).
exports.getOrderStats = asyncHandler(async (req, res) => {
  const filter = await buildOrderFilter(req.query);
  const rows = await Order.aggregate([{ $match: filter }, { $group: { _id: '$order_status', count: { $sum: 1 } } }]);
  const counts = Object.fromEntries(Order.STATUSES.map((s) => [s, 0]));
  rows.forEach((r) => (counts[r._id] = r.count));
  res.json({ all: rows.reduce((n, r) => n + r.count, 0), ...counts });
});

// Shared by the list and the stats: customer, search (order number or customer), dates.
const buildOrderFilter = async (q) => {
  const filter = dateRange(q);
  if (q.from || q.to) {
    filter.createdAt = {};
    if (q.from) filter.createdAt.$gte = new Date(q.from);
    if (q.to) filter.createdAt.$lte = new Date(q.to);
  }
  if (q.customer_id && mongoose.isValidObjectId(q.customer_id)) {
    filter.customer_id = new mongoose.Types.ObjectId(String(q.customer_id));
  }
  if (q.search) {
    const rx = new RegExp(escapeRegex(q.search), 'i');
    const customers = await Customer.find({
      $or: [{ customer_name: rx }, { customer_email: rx }, { customer_number: rx }],
    }).distinct('_id');
    filter.$or = [{ order_number: rx }, { legacy_order_number: rx }, { customer_id: { $in: customers } }];
  }
  return filter;
};

// PUT /api/orders/:id/status  { status, note? }
exports.updateOrderStatus = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw new HttpError(404, 'Order not found');
  await changeOrderStatus(order, req.body.status, { by: req.user._id, note: req.body.note });
  res.json(order);
});

// PUT /api/orders/:id/cancel  { reason? } — customers can cancel until the order is processing.
exports.cancelOrder = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, customer_id: req.customer._id });
  if (!order) throw new HttpError(404, 'Order not found');
  if (!['placed', 'confirmed'].includes(order.order_status)) {
    throw new HttpError(400, 'This order can no longer be cancelled');
  }

  const reason = req.body.reason ? `Cancelled by customer: ${req.body.reason}` : 'Cancelled by customer';
  await changeOrderStatus(order, 'cancelled', { note: reason });
  res.json(order);
});
