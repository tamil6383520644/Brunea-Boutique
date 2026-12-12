const CouponUsage = require('../models/CouponUsage');
const asyncHandler = require('../utils/asyncHandler');
const { getPagination, paged, getSort, dateRange } = require('../utils/pagination');

// Records are created automatically when an order with a coupon is placed.
// All lists accept created_from/created_to (on used_at) and sort_by=used_at|discount_applied.
const listUsage = (buildFilter) =>
  asyncHandler(async (req, res) => {
    const pg = getPagination(req.query);
    const filter = { ...dateRange(req.query, 'used_at'), ...buildFilter(req) };

    const [usage, total] = await Promise.all([
      CouponUsage.find(filter)
        .sort(getSort(req.query, ['used_at', 'discount_applied'], { used_at: -1 }))
        .skip(pg.skip)
        .limit(pg.limit)
        .populate('coupon_id', 'code discount_type discount_value')
        .populate('customer_id', 'customer_name customer_email customer_number')
        .populate('order_id', 'order_number grand_total order_status'),
      CouponUsage.countDocuments(filter),
    ]);
    res.json(paged(usage, total, pg));
  });

// GET /api/coupon-usage?coupon_id=&customer_id=
exports.getAllUsage = listUsage((req) => ({
  ...(req.query.coupon_id && { coupon_id: String(req.query.coupon_id) }),
  ...(req.query.customer_id && { customer_id: String(req.query.customer_id) }),
}));

// GET /api/coupon-usage/coupon/:couponId
exports.getUsageByCoupon = listUsage((req) => ({ coupon_id: req.params.couponId }));

// GET /api/coupon-usage/customer/:customerId
exports.getUsageByCustomer = listUsage((req) => ({ customer_id: req.params.customerId }));
