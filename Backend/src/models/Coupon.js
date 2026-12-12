const mongoose = require('mongoose');

const couponSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    description: String,
    discount_type: { type: String, enum: ['percentage', 'flat'], required: true },
    discount_value: { type: Number, required: true, min: 0 },
    max_discount_amount: { type: Number, min: 0 },
    min_order_value: { type: Number, default: 0, min: 0 },

    applicable_to: {
      type: String,
      enum: ['all_items', 'specific_categories', 'specific_items'],
      default: 'all_items',
    },
    applicable_category_ids: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Category' }],
    applicable_item_ids: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Item' }],
    excluded_item_ids: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Item' }],

    usage_limit_per_user: { type: Number, default: 1, min: 1 },
    total_usage_limit: { type: Number, min: 1 },
    used_count: { type: Number, default: 0 },

    // false = only full-price items (selling_price = mrp) get the coupon discount.
    stackable_with_item_discount: { type: Boolean, default: true },

    valid_from: Date,
    valid_until: Date,
    is_active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

couponSchema.pre('validate', function () {
  if (this.discount_type === 'percentage' && this.discount_value > 100) {
    this.invalidate('discount_value', 'Percentage discount cannot exceed 100');
  }
  if (this.valid_from && this.valid_until && this.valid_until < this.valid_from) {
    this.invalidate('valid_until', 'valid_until must be after valid_from');
  }
});

module.exports = mongoose.model('Coupon', couponSchema);
