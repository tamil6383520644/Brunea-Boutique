const Order = require('../models/Order');
const OrderHistory = require('../models/OrderHistory');
const Cart = require('../models/Cart');
const Address = require('../models/Address');
const Item = require('../models/Item');
const Coupon = require('../models/Coupon');
const CouponUsage = require('../models/CouponUsage');
const Payment = require('../models/Payment');
const Delivery = require('../models/Delivery');
const HttpError = require('../utils/HttpError');
const { round2 } = require('../utils/helpers');
const { availableStock, adjustStock } = require('./stockService');
const { evaluateCoupon } = require('./couponService');
const { shippingFee } = require('./pricing');
const { nextOrderNumber } = require('./orderNumber');
const { notifyAdminNewOrder, notifyCustomerOrderStatus } = require('./notifications');

const FLOW = ['placed', 'confirmed', 'processing', 'shipped', 'delivered'];

// Orders move forward through FLOW (steps may be skipped). They can be cancelled
// until they ship, and returned once shipped or delivered. cancelled/returned are final.
const canTransition = (from, to) => {
  if (from === to || from === 'cancelled' || from === 'returned') return false;
  if (to === 'cancelled') return FLOW.indexOf(from) <= FLOW.indexOf('processing');
  if (to === 'returned') return from === 'shipped' || from === 'delivered';
  return FLOW.indexOf(to) > FLOW.indexOf(from);
};

const restock = async (order) => {
  const lines = order.items.filter((l) => l.stock_reserved);
  for (const line of lines) {
    await adjustStock(line.item_id, line.color, line.size, line.qty);
  }
  await Item.refreshAvailability(lines.map((l) => l.item_id));
};

const releaseCoupon = async (order) => {
  if (!order.coupon_id) return;
  const { deletedCount } = await CouponUsage.deleteOne({ order_id: order._id });
  if (deletedCount) {
    await Coupon.updateOne({ _id: order.coupon_id, used_count: { $gt: 0 } }, { $inc: { used_count: -1 } });
  }
};

/**
 * Change an order's status and apply side effects: restock on cancel/return,
 * release the coupon on cancel, mark items delivered, sync the delivery record
 * and write an order_history entry.
 */
const changeOrderStatus = async (order, to, { by, note, syncDelivery = true } = {}) => {
  if (!Order.STATUSES.includes(to)) {
    throw new HttpError(400, `status must be one of: ${Order.STATUSES.join(', ')}`);
  }
  if (!canTransition(order.order_status, to)) {
    throw new HttpError(400, `Cannot change order from "${order.order_status}" to "${to}"`);
  }

  order.order_status = to;
  if (to === 'delivered') order.items.forEach((line) => (line.delivered = true));
  await order.save();

  if (to === 'cancelled' || to === 'returned') await restock(order);
  if (to === 'cancelled') await releaseCoupon(order);

  if (syncDelivery && (to === 'shipped' || to === 'delivered')) {
    await Delivery.updateOne(
      { order_id: order._id },
      {
        $set: { status: to, ...(to === 'delivered' && { delivered_at: new Date() }) },
        $push: { status_updates: { status: to } },
      }
    );
  }

  await OrderHistory.create({ order_id: order._id, status: to, note, updated_by: by });

  // WhatsApp the customer in the background (canTransition above guarantees the status really changed).
  notifyCustomerOrderStatus(order._id, to, { note });
  return order;
};

/**
 * Turn the customer's cart into an order. Prices, stock and the coupon are all
 * re-checked server-side. Creates the order, a pending payment, a delivery record,
 * the coupon usage and the first history entry, then empties the cart.
 */
const placeOrder = async ({ customer, addressId, modeOfPayment, transactionRef }) => {
  const mode = Number(modeOfPayment);
  if (!Payment.MODES.includes(mode)) {
    throw new HttpError(400, 'mode_of_payment must be 0 (cash), 1 (UPI), 2 (NEFT) or 3 (bank transfer)');
  }

  const cart = await Cart.findOne({ customer_id: customer._id }).populate('items.item_id');
  if (!cart || cart.items.length === 0) throw new HttpError(400, 'Your cart is empty');

  if (!addressId) throw new HttpError(400, 'address_id is required');
  const address = await Address.findOne({ _id: addressId, customer_id: customer._id });
  if (!address) throw new HttpError(400, 'Address not found');

  for (const line of cart.items) {
    const item = line.item_id;
    if (!item || !item.is_active) {
      throw new HttpError(400, 'An item in your cart is no longer available. Please remove it and try again.');
    }
    const stock = availableStock(item, line.color, line.size);
    if (stock < line.qty) {
      throw new HttpError(400, `Only ${stock} left for ${item.title_name} (${line.color} / ${line.size})`);
    }
  }

  const lines = cart.items.map((l) => ({ item: l.item_id, qty: l.qty }));
  let couponResult = null;
  if (cart.applied_coupon_code) {
    try {
      couponResult = await evaluateCoupon({ code: cart.applied_coupon_code, customerId: customer._id, lines });
    } catch (err) {
      if (!err.statusCode) throw err;
      throw new HttpError(
        400,
        `Coupon ${cart.applied_coupon_code} can no longer be applied: ${err.message}. Remove it to place your order.`
      );
    }
  }

  // GST: prices are tax-inclusive. Same state as the shop → CGST + SGST, otherwise IGST.
  const shopState = (process.env.SHOP_STATE || '').trim().toLowerCase();
  const intraState = !shopState || address.state.trim().toLowerCase() === shopState;

  const orderItems = cart.items.map((line, i) => {
    const item = line.item_id;
    const lineSubtotal = round2(item.selling_price * line.qty);
    const taxableInclusive = lineSubtotal - (couponResult ? couponResult.lineDiscounts[i] : 0);
    const rate = item.tax_rate || 0;
    const tax = round2(taxableInclusive - taxableInclusive / (1 + rate / 100));
    const half = round2(tax / 2);
    return {
      item_id: item._id,
      title_name: item.title_name,
      image: item.primaryImage(line.color) ?? undefined,
      color: line.color,
      size: line.size,
      qty: line.qty,
      mrp_at_order: item.mrp,
      selling_price_at_order: item.selling_price,
      item_discount_amount: round2((item.mrp - item.selling_price) * line.qty),
      tax_rate: rate,
      cgst_amt: intraState ? half : 0,
      sgst_amt: intraState ? round2(tax - half) : 0,
      igst_amt: intraState ? 0 : tax,
      line_subtotal: lineSubtotal,
    };
  });

  const itemsSubtotal = round2(orderItems.reduce((sum, l) => sum + l.line_subtotal, 0));
  const couponDiscount = couponResult ? couponResult.discount : 0;
  const totalTax = round2(orderItems.reduce((sum, l) => sum + l.cgst_amt + l.sgst_amt + l.igst_amt, 0));
  const afterCoupon = round2(itemsSubtotal - couponDiscount);
  const shipping = shippingFee(afterCoupon);
  const grandTotal = round2(afterCoupon + shipping);

  // Reserve stock and claim the coupon, undoing everything if any step fails.
  const reserved = [];
  let couponClaimed = false;
  let order;
  try {
    for (const [i, oi] of orderItems.entries()) {
      if (availableStock(cart.items[i].item_id, oi.color, oi.size) === Infinity) continue;
      const ok = await adjustStock(oi.item_id, oi.color, oi.size, -oi.qty);
      if (!ok) throw new HttpError(409, `${oi.title_name} (${oi.color} / ${oi.size}) just went out of stock`);
      oi.stock_reserved = true;
      reserved.push(oi);
    }

    if (couponResult) {
      const claim = await Coupon.updateOne(
        {
          _id: couponResult.coupon._id,
          $or: [{ total_usage_limit: null }, { $expr: { $lt: ['$used_count', '$total_usage_limit'] } }],
        },
        { $inc: { used_count: 1 } }
      );
      if (!claim.modifiedCount) throw new HttpError(409, 'This coupon has reached its usage limit');
      couponClaimed = true;
    }

    order = await Order.create({
      order_number: await nextOrderNumber(),
      customer_id: customer._id,
      shipping_address: {
        name: customer.customer_name,
        label: address.label,
        line1: address.line1,
        line2: address.line2,
        city: address.city,
        state: address.state,
        pincode: address.pincode,
        country: address.country,
        phone: address.phone,
      },
      items: orderItems,
      items_subtotal: itemsSubtotal,
      coupon_id: couponResult?.coupon._id,
      coupon_code: couponResult?.coupon.code,
      coupon_discount_amount: couponDiscount,
      total_tax_amount: totalTax,
      shipping_fee: shipping,
      grand_total: grandTotal,
    });

    const payment = await Payment.create({
      order_id: order._id,
      customer_id: customer._id,
      mode_of_payment: mode,
      amount: grandTotal,
      transaction_ref: transactionRef,
    });
    const delivery = await Delivery.create({ order_id: order._id, status_updates: [{ status: 'pending' }] });

    order.payment_id = payment._id;
    order.delivery_id = delivery._id;
    await order.save();

    if (couponResult) {
      await CouponUsage.create({
        coupon_id: couponResult.coupon._id,
        customer_id: customer._id,
        order_id: order._id,
        discount_applied: couponDiscount,
      });
    }
    await OrderHistory.create({ order_id: order._id, status: 'placed', note: 'Order placed' });
  } catch (err) {
    for (const oi of reserved) await adjustStock(oi.item_id, oi.color, oi.size, oi.qty);
    if (couponClaimed) await Coupon.updateOne({ _id: couponResult.coupon._id }, { $inc: { used_count: -1 } });
    if (order) {
      await Promise.all([
        Order.deleteOne({ _id: order._id }),
        Payment.deleteMany({ order_id: order._id }),
        Delivery.deleteMany({ order_id: order._id }),
        CouponUsage.deleteMany({ order_id: order._id }),
        OrderHistory.deleteMany({ order_id: order._id }),
      ]);
    }
    throw err;
  }

  await Item.refreshAvailability(reserved.map((r) => r.item_id));

  cart.items = [];
  cart.applied_coupon_code = undefined;
  cart.coupon_discount_preview = 0;
  await cart.save();

  notifyAdminNewOrder(order._id); // WhatsApp the shop in the background
  return order;
};

module.exports = { placeOrder, changeOrderStatus, canTransition };
