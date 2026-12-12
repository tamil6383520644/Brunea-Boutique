const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    order_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
    order_item_id: { type: mongoose.Schema.Types.ObjectId, required: true },
    item_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true },
    customer_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
    color: String,
    size: String,
    rating: { type: Number, min: 1, max: 5, required: true },
    title: String,
    comment: { type: String, required: true },
    images: [String],
    is_verified_purchase: { type: Boolean, default: true },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'approved' },
    admin_reply: String,
  },
  { timestamps: true }
);

reviewSchema.index({ order_item_id: 1 }, { unique: true });
reviewSchema.index({ item_id: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model('Review', reviewSchema);
