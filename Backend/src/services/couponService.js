const Coupon = require('../models/Coupon');
const CouponUsage = require('../models/CouponUsage');
const HttpError = require('../utils/HttpError');
const { round2 } = require('../utils/helpers');

const refId = (value) => String(value?._id ?? value);

// Whether the coupon's product rules (scope and exclusions) cover the item, ignoring sale status.
const inScope = (coupon, item) => {
  const id = refId(item._id);
  if (coupon.excluded_item_ids.some((x) => refId(x) === id)) return false;
  if (coupon.applicable_to === 'specific_categories') {
    return coupon.applicable_category_ids.some((x) => refId(x) === refId(item.category_id));
  }
  if (coupon.applicable_to === 'specific_items') {
    return coupon.applicable_item_ids.some((x) => refId(x) === id);
  }
  return true;
};

const isOnSale = (item) => item.is_on_discount || item.selling_price < item.mrp;

const isEligible = (coupon, item) =>
  inScope(coupon, item) && (coupon.stackable_with_item_discount || !isOnSale(item));

/**
 * Validate a coupon code against a set of cart lines and compute the discount.
 *
 * lines: [{ item: Item document, qty }]
 * customerId: optional; when given, the per-user usage limit is enforced.
 *
 * Returns { coupon, discount, eligibleSubtotal, lineDiscounts } where lineDiscounts[i]
 * is the share of the discount allocated to lines[i]. Throws HttpError(400) when invalid.
 */
const evaluateCoupon = async ({ code, customerId, lines }) => {
  if (!code) throw new HttpError(400, 'Coupon code is required');

  const coupon = await Coupon.findOne({ code: String(code).trim().toUpperCase() });
  if (!coupon) throw new HttpError(400, 'Invalid coupon code');
  if (!coupon.is_active) throw new HttpError(400, 'This coupon is no longer active');

  const now = new Date();
  if (coupon.valid_from && coupon.valid_from > now) throw new HttpError(400, 'This coupon is not active yet');
  if (coupon.valid_until && coupon.valid_until < now) throw new HttpError(400, 'This coupon has expired');
  if (coupon.total_usage_limit != null && coupon.used_count >= coupon.total_usage_limit) {
    throw new HttpError(400, 'This coupon has reached its usage limit');
  }

  if (customerId && coupon.usage_limit_per_user != null) {
    const used = await CouponUsage.countDocuments({ coupon_id: coupon._id, customer_id: customerId });
    if (used >= coupon.usage_limit_per_user) throw new HttpError(400, 'You have already used this coupon');
  }

  const lineTotals = lines.map((l) => l.item.selling_price * l.qty);
  const cartSubtotal = lineTotals.reduce((a, b) => a + b, 0);
  if (cartSubtotal < coupon.min_order_value) {
    throw new HttpError(400, `Minimum order value for this coupon is ₹${coupon.min_order_value}`);
  }

  const eligible = lines.map((l) => isEligible(coupon, l.item));
  const eligibleSubtotal = round2(lineTotals.reduce((sum, t, i) => (eligible[i] ? sum + t : sum), 0));
  if (eligibleSubtotal <= 0) {
    // Say why when the only obstacle is that the matching items are already discounted.
    const blockedBySale = lines.some((l) => inScope(coupon, l.item) && isOnSale(l.item));
    throw new HttpError(
      400,
      blockedBySale
        ? 'This coupon cannot be used on items that are already on sale'
        : 'This coupon is not applicable to the items in your cart'
    );
  }

  let discount =
    coupon.discount_type === 'percentage'
      ? (eligibleSubtotal * coupon.discount_value) / 100
      : coupon.discount_value;
  if (coupon.max_discount_amount != null) discount = Math.min(discount, coupon.max_discount_amount);
  discount = round2(Math.min(discount, eligibleSubtotal));

  // Spread the discount across eligible lines in proportion to their value
  // (needed for per-line GST); the last eligible line absorbs rounding.
  const lastEligible = eligible.lastIndexOf(true);
  let allocated = 0;
  const lineDiscounts = lineTotals.map((total, i) => {
    if (!eligible[i]) return 0;
    if (i === lastEligible) return round2(discount - allocated);
    const share = round2((discount * total) / eligibleSubtotal);
    allocated += share;
    return share;
  });

  return { coupon, discount, eligibleSubtotal, lineDiscounts };
};

module.exports = { evaluateCoupon };
