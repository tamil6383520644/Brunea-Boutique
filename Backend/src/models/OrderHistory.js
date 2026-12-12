const mongoose = require('mongoose');

const orderHistorySchema = new mongoose.Schema({
  order_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
  status: { type: String, required: true },
  note: String,
  updated_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  updated_at: { type: Date, default: Date.now },
});

module.exports = mongoose.model('OrderHistory', orderHistorySchema);
