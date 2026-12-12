const mongoose = require('mongoose');

const wishlistSchema = new mongoose.Schema({
  customer_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
  item_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true },
  color: String,
  added_at: { type: Date, default: Date.now },
});

wishlistSchema.index({ customer_id: 1, item_id: 1 }, { unique: true });

module.exports = mongoose.model('Wishlist', wishlistSchema);
