const mongoose = require('mongoose');

// Cart lines keep their own _id so one product can appear in several size/color
// combinations and each line can be updated or removed individually.
const cartItemSchema = new mongoose.Schema({
  item_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true },
  color: String,
  size: String,
  qty: { type: Number, default: 1, min: 1 },
  price_at_add: { type: Number, required: true },
});

const cartSchema = new mongoose.Schema(
  {
    customer_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true, unique: true },
    items: [cartItemSchema],
    applied_coupon_code: String,
    coupon_discount_preview: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Cart', cartSchema);
