const mongoose = require('mongoose');

// 0 cash, 1 UPI, 2 NEFT, 3 bank transfer
const PAYMENT_MODES = [0, 1, 2, 3];

const paymentSchema = new mongoose.Schema(
  {
    order_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    customer_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
    mode_of_payment: { type: Number, enum: PAYMENT_MODES, required: true },
    amount: { type: Number, required: true },
    status: { type: String, enum: ['pending', 'paid', 'failed', 'refunded'], default: 'pending' },
    transaction_ref: String,
    paid_at: Date,
  },
  { timestamps: true }
);

paymentSchema.statics.MODES = PAYMENT_MODES;

module.exports = mongoose.model('Payment', paymentSchema);
