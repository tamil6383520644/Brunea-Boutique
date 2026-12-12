const mongoose = require('mongoose');

const DELIVERY_STATUSES = ['pending', 'packed', 'shipped', 'out_for_delivery', 'delivered', 'failed'];

const statusUpdateSchema = new mongoose.Schema(
  {
    status: String,
    location: String,
    updated_at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const deliverySchema = new mongoose.Schema(
  {
    order_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    courier_name: String,
    tracking_id: String,
    status: { type: String, enum: DELIVERY_STATUSES, default: 'pending' },
    estimated_delivery_date: Date,
    delivered_at: Date,
    status_updates: [statusUpdateSchema],
  },
  { timestamps: true }
);

deliverySchema.statics.STATUSES = DELIVERY_STATUSES;

module.exports = mongoose.model('Delivery', deliverySchema);
