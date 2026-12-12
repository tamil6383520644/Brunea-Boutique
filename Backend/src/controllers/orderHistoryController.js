const Order = require('../models/Order');
const OrderHistory = require('../models/OrderHistory');
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/HttpError');
const { assertOwnerOrStaff } = require('../utils/access');
const { escapeRegex } = require('../utils/helpers');
const { getPagination, paged, getSort, dateRange } = require('../utils/pagination');

// GET /api/order-history/:orderId — status timeline, oldest first.
exports.getOrderHistory = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.orderId).select('customer_id');
  if (!order) throw new HttpError(404, 'Order not found');
  assertOwnerOrStaff(req, order.customer_id);

  const history = await OrderHistory.find({ order_id: order._id })
    .sort({ updated_at: 1 })
    .populate('updated_by', 'name');
  res.json(history);
});

// POST /api/order-history  { order_id, status, note }
// Adds a manual timeline entry. Status changes themselves go through PUT /api/orders/:id/status,
// which records history automatically.
exports.addHistoryEntry = asyncHandler(async (req, res) => {
  const { order_id, status, note } = req.body;
  if (!order_id || !status) throw new HttpError(400, 'order_id and status are required');
  if (!(await Order.exists({ _id: order_id }))) throw new HttpError(404, 'Order not found');

  const entry = await OrderHistory.create({ order_id, status, note, updated_by: req.user._id });
  res.status(201).json(entry);
});

// GET /api/order-history?status=&search=&created_from=&created_to=  (staff activity log, newest first)
// search matches the order number.
exports.getAllHistory = asyncHandler(async (req, res) => {
  const q = req.query;
  const pg = getPagination(q);
  const filter = dateRange(q, 'updated_at');
  if (q.status) filter.status = String(q.status);
  if (q.search) {
    const rx = new RegExp(escapeRegex(q.search), 'i');
    const orders = await Order.find({ $or: [{ order_number: rx }, { legacy_order_number: rx }] }).distinct('_id');
    filter.order_id = { $in: orders };
  }

  const [entries, total] = await Promise.all([
    OrderHistory.find(filter)
      .sort(getSort(q, ['updated_at', 'status'], { updated_at: -1 }))
      .skip(pg.skip)
      .limit(pg.limit)
      .populate({
        path: 'order_id',
        select: 'order_number order_status customer_id',
        populate: { path: 'customer_id', select: 'customer_name' },
      })
      .populate('updated_by', 'name'),
    OrderHistory.countDocuments(filter),
  ]);
  res.json(paged(entries, total, pg));
});
