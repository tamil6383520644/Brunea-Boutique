const mongoose = require('mongoose');

const ORDER_STATUSES = ['placed', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'returned'];

const orderItemSchema = new mongoose.Schema({
  item_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true },
  title_name: String, // snapshot so the order still reads correctly if the item changes
  image: String, // snapshot of the chosen color's main photo ("/uploads/…" or a full URL)
  color: String,
  size: String,
  qty: { type: Number, required: true },
  mrp_at_order: Number,
  selling_price_at_order: { type: Number, required: true },
  item_discount_amount: { type: Number, default: 0 },
  tax_rate: Number,
  cgst_amt: { type: Number, default: 0 },
  sgst_amt: { type: Number, default: 0 },
  igst_amt: { type: Number, default: 0 },
  line_subtotal: { type: Number, required: true },
  delivered: { type: Boolean, default: false },
  stock_reserved: { type: Boolean, default: false }, // true when stock was deducted for this line
});

const orderSchema = new mongoose.Schema(
  {
    order_number: { type: String, required: true, unique: true }, // Boutique-0001, see services/orderNumber
    legacy_order_number: String, // the old random number (BTQ-…) of orders renumbered by the migration
    customer_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
    shipping_address: { type: Object, required: true },

    items: [orderItemSchema],

    items_subtotal: { type: Number, required: true },

    coupon_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Coupon' },
    coupon_code: String,
    coupon_discount_amount: { type: Number, default: 0 },

    total_tax_amount: { type: Number, default: 0 },
    shipping_fee: { type: Number, default: 0 },
    grand_total: { type: Number, required: true },

    payment_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment' },
    delivery_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Delivery' },

    order_status: { type: String, enum: ORDER_STATUSES, default: 'placed' },
  },
  { timestamps: true }
);

orderSchema.index({ customer_id: 1, createdAt: -1 });
orderSchema.index({ order_status: 1, createdAt: -1 });

orderSchema.statics.STATUSES = ORDER_STATUSES;

module.exports = mongoose.model('Order', orderSchema);
