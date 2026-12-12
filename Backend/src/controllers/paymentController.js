const Order = require('../models/Order');
const OrderHistory = require('../models/OrderHistory');
const Payment = require('../models/Payment');
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/HttpError');
const { assertOwnerOrStaff } = require('../utils/access');
const { changeOrderStatus } = require('../services/orderService');

const findPayment = async (id) => {
  const payment = await Payment.findById(id);
  if (!payment) throw new HttpError(404, 'Payment not found');
  return payment;
};

/**
 * POST /api/payments/create  { order_id, mode_of_payment, transaction_ref? }
 * A pending payment is created when the order is placed. This updates it (e.g. the
 * customer switches to UPI and submits a reference), or starts a new attempt after a failure.
 */
exports.createPayment = asyncHandler(async (req, res) => {
  const { order_id, transaction_ref } = req.body;
  const mode = Number(req.body.mode_of_payment);
  if (!Payment.MODES.includes(mode)) {
    throw new HttpError(400, 'mode_of_payment must be 0 (cash), 1 (UPI), 2 (NEFT) or 3 (bank transfer)');
  }

  const order = await Order.findById(order_id);
  if (!order) throw new HttpError(404, 'Order not found');
  assertOwnerOrStaff(req, order.customer_id);
  if (['cancelled', 'returned'].includes(order.order_status)) {
    throw new HttpError(400, `Order is ${order.order_status}`);
  }

  const latest = await Payment.findOne({ order_id: order._id }).sort({ createdAt: -1 });
  if (latest?.status === 'paid') throw new HttpError(409, 'This order is already paid');

  if (latest?.status === 'pending') {
    latest.set({ mode_of_payment: mode, transaction_ref, amount: order.grand_total });
    await latest.save();
    return res.json(latest);
  }

  const payment = await Payment.create({
    order_id: order._id,
    customer_id: order.customer_id,
    mode_of_payment: mode,
    amount: order.grand_total,
    transaction_ref,
  });
  order.payment_id = payment._id;
  await order.save();
  res.status(201).json(payment);
});

/**
 * POST /api/payments/verify  { payment_id, status: "paid" | "failed", transaction_ref? }
 * Staff confirm a pending payment. A paid payment moves a "placed" order to "confirmed".
 */
exports.verifyPayment = asyncHandler(async (req, res) => {
  const { payment_id, status, transaction_ref } = req.body;
  if (!['paid', 'failed'].includes(status)) throw new HttpError(400, 'status must be "paid" or "failed"');

  const payment = await findPayment(payment_id);
  if (payment.status !== 'pending') throw new HttpError(400, `Payment is already ${payment.status}`);

  payment.status = status;
  if (transaction_ref) payment.transaction_ref = transaction_ref;
  if (status === 'paid') payment.paid_at = new Date();
  await payment.save();

  const order = await Order.findById(payment.order_id);
  if (order) {
    if (status === 'paid' && order.order_status === 'placed') {
      await changeOrderStatus(order, 'confirmed', { by: req.user._id, note: 'Payment received' });
    } else {
      await OrderHistory.create({
        order_id: order._id,
        status: order.order_status,
        note: `Payment ${status}`,
        updated_by: req.user._id,
      });
    }
  }
  res.json(payment);
});

// GET /api/payments/order/:orderId — latest payment attempt for the order.
exports.getPaymentByOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.orderId).select('customer_id');
  if (!order) throw new HttpError(404, 'Order not found');
  assertOwnerOrStaff(req, order.customer_id);

  const payment = await Payment.findOne({ order_id: order._id }).sort({ createdAt: -1 });
  if (!payment) throw new HttpError(404, 'No payment found for this order');
  res.json(payment);
});

// GET /api/payments/:id
exports.getPayment = asyncHandler(async (req, res) => {
  const payment = await findPayment(req.params.id);
  assertOwnerOrStaff(req, payment.customer_id);
  res.json(payment);
});

// PUT /api/payments/:id/refund  { note? }
exports.refundPayment = asyncHandler(async (req, res) => {
  const payment = await findPayment(req.params.id);
  if (payment.status !== 'paid') throw new HttpError(400, 'Only paid payments can be refunded');

  payment.status = 'refunded';
  await payment.save();

  const order = await Order.findById(payment.order_id).select('order_status');
  if (order) {
    await OrderHistory.create({
      order_id: order._id,
      status: order.order_status,
      note: req.body.note ? `Payment refunded: ${req.body.note}` : 'Payment refunded',
      updated_by: req.user._id,
    });
  }
  res.json(payment);
});
