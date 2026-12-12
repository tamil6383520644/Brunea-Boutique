const Order = require('../models/Order');
const Customer = require('../models/Customer');
const Payment = require('../models/Payment');
const Review = require('../models/Review');
const Item = require('../models/Item');
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/HttpError');
const { round2 } = require('../utils/helpers');
const { TIME_ZONE, ymd, startOfLocalDay } = require('../utils/timezone');

const LOW_STOCK = Number(process.env.LOW_STOCK_THRESHOLD) || 3;

// Cancelled and returned orders don't count as sales.
const COUNTED = { order_status: { $nin: ['cancelled', 'returned'] } };

const RANGES = {
  '7d': { days: 7, bucket: 'day' },
  '30d': { days: 30, bucket: 'day' },
  '90d': { days: 90, bucket: 'day' },
  '12m': { months: 12, bucket: 'month' },
};

// Current period [from, to) plus the previous period of the same length, and the bucket keys.
const buildRange = (key) => {
  const cfg = RANGES[key];
  if (!cfg) throw new HttpError(400, `range must be one of: ${Object.keys(RANGES).join(', ')}`);

  const today = ymd(new Date());
  const [y, m, d] = today.split('-').map(Number);
  const to = startOfLocalDay(ymd(new Date(Date.UTC(y, m - 1, d + 1, 12))));

  const keys = [];
  let from;
  let prevFrom;
  if (cfg.bucket === 'day') {
    for (let i = cfg.days - 1; i >= 0; i -= 1) keys.push(ymd(new Date(Date.UTC(y, m - 1, d - i, 12))));
    from = startOfLocalDay(keys[0]);
    prevFrom = startOfLocalDay(ymd(new Date(Date.UTC(y, m - 1, d - 2 * cfg.days + 1, 12))));
  } else {
    for (let i = cfg.months - 1; i >= 0; i -= 1) {
      const dt = new Date(Date.UTC(y, m - 1 - i, 1, 12));
      keys.push(`${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}`);
    }
    from = startOfLocalDay(`${keys[0]}-01`);
    const p = new Date(Date.UTC(y, m - 1 - 2 * cfg.months + 1, 1, 12));
    prevFrom = startOfLocalDay(`${p.getUTCFullYear()}-${String(p.getUTCMonth() + 1).padStart(2, '0')}-01`);
  }
  return { from, to, prevFrom, prevTo: from, keys, bucket: cfg.bucket };
};

const pctChange = (now, prev) => (prev ? round2(((now - prev) / prev) * 100) : now ? 100 : 0);

// GET /api/dashboard?range=7d|30d|90d|12m  (staff)
exports.getDashboard = asyncHandler(async (req, res) => {
  const r = buildRange(String(req.query.range || '30d'));
  const inRange = { createdAt: { $gte: r.from, $lt: r.to } };
  const inPrev = { createdAt: { $gte: r.prevFrom, $lt: r.prevTo } };
  const bucketFormat = r.bucket === 'day' ? '%Y-%m-%d' : '%Y-%m';
  const bucketExpr = { $dateToString: { format: bucketFormat, date: '$createdAt', timezone: TIME_ZONE } };

  const [
    salesSeries,
    prevSales,
    customerSeries,
    prevCustomers,
    statusRows,
    paymentRows,
    topProducts,
    categorySales,
    recentOrders,
    lowStock,
    pendingPayments,
    toShip,
    pendingReviews,
  ] = await Promise.all([
    Order.aggregate([
      { $match: { ...inRange, ...COUNTED } },
      { $group: { _id: bucketExpr, revenue: { $sum: '$grand_total' }, orders: { $sum: 1 } } },
    ]),
    Order.aggregate([
      { $match: { ...inPrev, ...COUNTED } },
      { $group: { _id: null, revenue: { $sum: '$grand_total' }, orders: { $sum: 1 } } },
    ]),
    Customer.aggregate([{ $match: inRange }, { $group: { _id: bucketExpr, count: { $sum: 1 } } }]),
    Customer.countDocuments(inPrev),
    Order.aggregate([{ $match: inRange }, { $group: { _id: '$order_status', count: { $sum: 1 } } }]),
    Payment.aggregate([
      { $match: { ...inRange, status: { $in: ['paid', 'pending'] } } },
      { $group: { _id: '$mode_of_payment', count: { $sum: 1 }, amount: { $sum: '$amount' } } },
    ]),
    Order.aggregate([
      { $match: { ...inRange, ...COUNTED } },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.item_id',
          title_name: { $first: '$items.title_name' },
          qty: { $sum: '$items.qty' },
          revenue: { $sum: '$items.line_subtotal' },
        },
      },
      { $sort: { revenue: -1 } },
      { $limit: 5 },
    ]),
    Order.aggregate([
      { $match: { ...inRange, ...COUNTED } },
      { $unwind: '$items' },
      { $group: { _id: '$items.item_id', qty: { $sum: '$items.qty' }, revenue: { $sum: '$items.line_subtotal' } } },
      { $lookup: { from: 'items', localField: '_id', foreignField: '_id', as: 'item' } },
      { $unwind: { path: '$item', preserveNullAndEmptyArrays: true } },
      { $lookup: { from: 'categories', localField: 'item.category_id', foreignField: '_id', as: 'category' } },
      { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } },
      {
        $group: {
          _id: { $ifNull: ['$category.category_name', 'Uncategorised'] },
          qty: { $sum: '$qty' },
          revenue: { $sum: '$revenue' },
        },
      },
      { $sort: { revenue: -1 } },
      { $limit: 8 },
    ]),
    Order.find()
      .sort({ createdAt: -1 })
      .limit(6)
      .select('order_number grand_total order_status createdAt customer_id items.qty')
      .populate('customer_id', 'customer_name'),
    Item.aggregate([
      { $match: { is_active: true, availability: { $ne: 'made_to_order' } } },
      { $unwind: '$variants' },
      { $unwind: '$variants.sizes' },
      { $match: { 'variants.sizes.stock': { $lte: LOW_STOCK } } },
      { $sort: { 'variants.sizes.stock': 1, title_name: 1 } },
      {
        $project: {
          _id: 0,
          item_id: '$_id',
          title_name: 1,
          color: '$variants.color',
          size: '$variants.sizes.size',
          stock: '$variants.sizes.stock',
          image: { $first: '$variants.images.url' },
        },
      },
    ]),
    Payment.countDocuments({ status: 'pending' }),
    Order.countDocuments({ order_status: { $in: ['confirmed', 'processing'] } }),
    Review.countDocuments({ status: 'pending' }),
  ]);

  const byKey = (rows, field) => {
    const map = new Map(rows.map((row) => [row._id, row[field]]));
    return r.keys.map((k) => round2(map.get(k) ?? 0));
  };

  const revenueSeries = byKey(salesSeries, 'revenue');
  const ordersSeries = byKey(salesSeries, 'orders');
  const customersSeries = byKey(customerSeries, 'count');
  const aovSeries = revenueSeries.map((rev, i) => (ordersSeries[i] ? round2(rev / ordersSeries[i]) : 0));

  const sum = (arr) => arr.reduce((a, b) => a + b, 0);
  const revenue = round2(sum(revenueSeries));
  const orders = sum(ordersSeries);
  const customers = sum(customersSeries);
  const aov = orders ? round2(revenue / orders) : 0;

  const prev = prevSales[0] ?? { revenue: 0, orders: 0 };
  const prevAov = prev.orders ? prev.revenue / prev.orders : 0;

  res.json({
    range: { key: req.query.range || '30d', bucket: r.bucket, from: r.from, to: r.to, labels: r.keys, time_zone: TIME_ZONE },
    kpis: {
      revenue: { value: revenue, change: pctChange(revenue, prev.revenue), series: revenueSeries },
      orders: { value: orders, change: pctChange(orders, prev.orders), series: ordersSeries },
      customers: { value: customers, change: pctChange(customers, prevCustomers), series: customersSeries },
      avg_order_value: { value: aov, change: pctChange(aov, prevAov), series: aovSeries },
    },
    orders_by_status: Object.fromEntries(Order.STATUSES.map((s) => [s, statusRows.find((x) => x._id === s)?.count ?? 0])),
    payment_modes: paymentRows
      .map((p) => ({ mode: p._id, count: p.count, amount: round2(p.amount) }))
      .sort((a, b) => b.amount - a.amount),
    top_products: topProducts.map((p) => ({
      item_id: p._id,
      title_name: p.title_name,
      qty: p.qty,
      revenue: round2(p.revenue),
    })),
    category_sales: categorySales.map((c) => ({ category: c._id, qty: c.qty, revenue: round2(c.revenue) })),
    recent_orders: recentOrders.map((o) => ({
      _id: o._id,
      order_number: o.order_number,
      customer_name: o.customer_id?.customer_name ?? null,
      items: o.items.reduce((n, l) => n + l.qty, 0),
      grand_total: o.grand_total,
      order_status: o.order_status,
      createdAt: o.createdAt,
    })),
    low_stock: { threshold: LOW_STOCK, total: lowStock.length, items: lowStock.slice(0, 8) },
    attention: {
      pending_payments: pendingPayments,
      orders_to_ship: toShip,
      pending_reviews: pendingReviews,
      low_stock: lowStock.length,
    },
  });
});
