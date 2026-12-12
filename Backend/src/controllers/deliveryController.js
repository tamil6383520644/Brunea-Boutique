const Order = require('../models/Order');
const Delivery = require('../models/Delivery');
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/HttpError');
const { pick } = require('../utils/helpers');
const { assertOwnerOrStaff } = require('../utils/access');
const { changeOrderStatus, canTransition } = require('../services/orderService');

// Delivery statuses that move the order forward.
const ORDER_STATUS_FOR = { packed: 'processing', shipped: 'shipped', delivered: 'delivered' };

const loadOrderAndDelivery = async (req) => {
  const order = await Order.findById(req.params.orderId);
  if (!order) throw new HttpError(404, 'Order not found');
  assertOwnerOrStaff(req, order.customer_id);

  const delivery = await Delivery.findOne({ order_id: order._id });
  if (!delivery) throw new HttpError(404, 'No delivery record for this order');
  return { order, delivery };
};

// GET /api/delivery/:orderId
exports.getDelivery = asyncHandler(async (req, res) => {
  const { delivery } = await loadOrderAndDelivery(req);
  res.json(delivery);
});

/**
 * PUT /api/delivery/:orderId
 * { courier_name?, tracking_id?, estimated_delivery_date?, status?, location?, note? }
 * A status or location change is added to status_updates; packed/shipped/delivered
 * also advance the order status (and its history).
 */
exports.updateDelivery = asyncHandler(async (req, res) => {
  const { order, delivery } = await loadOrderAndDelivery(req);
  const { status, location, note } = req.body;

  if (['cancelled', 'returned'].includes(order.order_status)) {
    throw new HttpError(400, `Order is ${order.order_status}`);
  }
  if (status && !Delivery.STATUSES.includes(status)) {
    throw new HttpError(400, `status must be one of: ${Delivery.STATUSES.join(', ')}`);
  }

  delivery.set(pick(req.body, ['courier_name', 'tracking_id', 'estimated_delivery_date']));

  const statusChanged = status && status !== delivery.status;
  if (statusChanged) {
    delivery.status = status;
    if (status === 'delivered') delivery.delivered_at = new Date();
  }
  if (statusChanged || location) {
    delivery.status_updates.push({ status: delivery.status, location });
  }
  await delivery.save();

  const orderStatus = statusChanged && ORDER_STATUS_FOR[status];
  if (orderStatus && canTransition(order.order_status, orderStatus)) {
    await changeOrderStatus(order, orderStatus, { by: req.user._id, note, syncDelivery: false });
  }

  res.json(delivery);
});
