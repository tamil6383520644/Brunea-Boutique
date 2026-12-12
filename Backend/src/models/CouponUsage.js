const mongoose = require('mongoose');

const couponUsageSchema = new mongoose.Schema({
  coupon_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Coupon', required: true },
  customer_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
  order_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
  discount_applied: { type: Number, required: true },
  used_at: { type: Date, default: Date.now },
});

couponUsageSchema.index({ coupon_id: 1, customer_id: 1 });

module.exports = mongoose.model('CouponUsage', couponUsageSchema);
