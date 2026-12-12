const Coupon = require('../models/Coupon');
const Cart = require('../models/Cart');
const Item = require('../models/Item');
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/HttpError');
const { pick, escapeRegex } = require('../utils/helpers');
const { getPagination, paged, getSort, dateRange } = require('../utils/pagination');
const { evaluateCoupon } = require('../services/couponService');

const FIELDS = [
  'code', 'description', 'discount_type', 'discount_value', 'max_discount_amount', 'min_order_value',
  'applicable_to', 'applicable_category_ids', 'applicable_item_ids', 'excluded_item_ids',
  'usage_limit_per_user', 'total_usage_limit', 'stackable_with_item_discount',
  'valid_from', 'valid_until', 'is_active',
];

const findCoupon = async (id) => {
  const coupon = await Coupon.findById(id);
  if (!coupon) throw new HttpError(404, 'Coupon not found');
  return coupon;
};

const duplicateCode = (err) => {
  if (err.code === 11000) throw new HttpError(409, 'A coupon with this code already exists');
  throw err;
};

// POST /api/coupons
exports.createCoupon = asyncHandler(async (req, res) => {
  res.status(201).json(await Coupon.create(pick(req.body, FIELDS)).catch(duplicateCode));
});

// GET /api/coupons?search=&is_active=&discount_type=&created_from=&created_to=&sort_by=&order=
exports.getCoupons = asyncHandler(async (req, res) => {
  const pg = getPagination(req.query);
  const filter = dateRange(req.query);
  if (req.query.discount_type) filter.discount_type = String(req.query.discount_type);
  if (req.query.is_active !== undefined) filter.is_active = req.query.is_active === 'true';
  if (req.query.search) filter.code = new RegExp(escapeRegex(req.query.search), 'i');

  const [coupons, total] = await Promise.all([
    Coupon.find(filter).sort(
      getSort(req.query, ['code', 'discount_value', 'used_count', 'valid_from', 'valid_until', 'is_active', 'createdAt'])
    ).skip(pg.skip).limit(pg.limit),
    Coupon.countDocuments(filter),
  ]);
  res.json(paged(coupons, total, pg));
});

// GET /api/coupons/:id
exports.getCoupon = asyncHandler(async (req, res) => {
  res.json(await findCoupon(req.params.id));
});

// PUT /api/coupons/:id
exports.updateCoupon = asyncHandler(async (req, res) => {
  const coupon = await findCoupon(req.params.id);
  coupon.set(pick(req.body, FIELDS));
  await coupon.save().catch(duplicateCode);
  res.json(coupon);
});

// DELETE /api/coupons/:id — coupons that have been used are deactivated instead of deleted.
exports.deleteCoupon = asyncHandler(async (req, res) => {
  const coupon = await findCoupon(req.params.id);
  if (coupon.used_count > 0) {
    coupon.is_active = false;
    await coupon.save();
    return res.json({ message: 'Coupon has been used, so it was deactivated instead of deleted', coupon });
  }
  await coupon.deleteOne();
  res.json({ message: 'Coupon deleted' });
});

// GET /api/coupons/public — offers the website can show: active, within dates and not used up.
exports.getPublicCoupons = asyncHandler(async (req, res) => {
  const now = new Date();
  const coupons = await Coupon.find({
    is_active: true,
    $and: [
      { $or: [{ valid_from: null }, { valid_from: { $lte: now } }] },
      { $or: [{ valid_until: null }, { valid_until: { $gte: now } }] },
      { $or: [{ total_usage_limit: null }, { $expr: { $lt: ['$used_count', '$total_usage_limit'] } }] },
    ],
  })
    .select('code description discount_type discount_value max_discount_amount min_order_value applicable_to stackable_with_item_discount valid_until')
    .populate('applicable_category_ids', 'category_name slug')
    .sort({ valid_until: 1, createdAt: -1 });
  res.json(coupons);
});

/**
 * POST /api/coupons/validate  { code, items?: [{ item_id, qty }] }
 * Logged-in customers are checked against their cart (unless items are given)
 * and their per-user limit; guests must send items.
 */
exports.validateCoupon = asyncHandler(async (req, res) => {
  let lines;

  if (Array.isArray(req.body.items) && req.body.items.length) {
    const ids = req.body.items.map((i) => i.item_id);
    const items = await Item.find({ _id: { $in: ids }, is_active: true });
    const byId = new Map(items.map((it) => [String(it._id), it]));
    lines = req.body.items
      .filter((i) => byId.has(String(i.item_id)))
      .map((i) => ({ item: byId.get(String(i.item_id)), qty: Math.max(parseInt(i.qty, 10) || 1, 1) }));
  } else if (req.customer) {
    const cart = await Cart.findOne({ customer_id: req.customer._id }).populate('items.item_id');
    lines = (cart?.items || [])
      .filter((l) => l.item_id && l.item_id.is_active)
      .map((l) => ({ item: l.item_id, qty: l.qty }));
  } else {
    throw new HttpError(400, 'Send items, or log in to validate against your cart');
  }

  if (!lines.length) throw new HttpError(400, 'No valid items to apply the coupon to');

  const { coupon, discount, eligibleSubtotal } = await evaluateCoupon({
    code: req.body.code,
    customerId: req.customer?._id,
    lines,
  });

  res.json({
    valid: true,
    code: coupon.code,
    description: coupon.description,
    discount,
    eligible_subtotal: eligibleSubtotal,
  });
});
