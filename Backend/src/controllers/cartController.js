const Cart = require('../models/Cart');
const Item = require('../models/Item');
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/HttpError');
const { round2 } = require('../utils/helpers');
const { getPagination, paged, getSort, dateRange } = require('../utils/pagination');
const { availableStock } = require('../services/stockService');
const { evaluateCoupon } = require('../services/couponService');
const { shippingFee } = require('../services/pricing');

const getOrCreateCart = async (customerId) =>
  (await Cart.findOne({ customer_id: customerId })) || Cart.create({ customer_id: customerId });

// Validate a color/size choice for an item and return the normalized values.
const resolveSelection = (item, color, size) => {
  if (!item || !item.is_active) throw new HttpError(404, 'Item not found');
  if (item.availability === 'out_of_stock') throw new HttpError(400, 'This item is out of stock');

  const sizeKey = size ? String(size).toUpperCase() : undefined;

  if (item.variants.length) {
    if (!color) throw new HttpError(400, 'Please choose a color');
    const variant = item.findVariant(color);
    if (!variant) throw new HttpError(400, 'Selected color is not available');
    if (variant.sizes.length) {
      if (!sizeKey) throw new HttpError(400, 'Please choose a size');
      if (!variant.sizes.some((s) => s.size === sizeKey)) {
        throw new HttpError(400, 'Selected size is not available in this color');
      }
    }
    return { color: variant.color, size: sizeKey };
  }

  if (sizeKey && item.available_sizes.length && !item.available_sizes.includes(sizeKey)) {
    throw new HttpError(400, 'Selected size is not available');
  }
  return { color: color ? String(color) : undefined, size: sizeKey };
};

const assertStock = (item, color, size, qty) => {
  const stock = availableStock(item, color, size);
  if (stock < qty) {
    throw new HttpError(400, stock > 0 ? `Only ${stock} left in stock` : 'This size is out of stock');
  }
};

const parseQty = (value, fallback) => {
  const qty = value === undefined ? fallback : Number(value);
  if (!Number.isInteger(qty) || qty < 1) throw new HttpError(400, 'qty must be a whole number of at least 1');
  return qty;
};

// Cart with current prices, stock flags and a totals summary. Re-checks any applied coupon.
const buildCartResponse = async (cart) => {
  await cart.populate('items.item_id');

  const lines = cart.items.map((line) => {
    const item = line.item_id;
    if (!item || !item.is_active) {
      return { _id: line._id, item: null, color: line.color, size: line.size, qty: line.qty, unavailable: true };
    }
    const stock = availableStock(item, line.color, line.size);
    return {
      _id: line._id,
      item: {
        _id: item._id,
        title_name: item.title_name,
        image: item.primaryImage(line.color),
        mrp: item.mrp,
        selling_price: item.selling_price,
      },
      color: line.color,
      size: line.size,
      qty: line.qty,
      price_at_add: line.price_at_add,
      price_changed: line.price_at_add !== item.selling_price,
      in_stock: stock >= line.qty,
      available_stock: Number.isFinite(stock) ? stock : null,
      line_total: round2(item.selling_price * line.qty),
      unavailable: false,
    };
  });

  const active = cart.items.filter((l) => l.item_id && l.item_id.is_active);
  const itemsSubtotal = round2(active.reduce((sum, l) => sum + l.item_id.selling_price * l.qty, 0));

  let couponDiscount = 0;
  let couponError = null;
  if (cart.applied_coupon_code) {
    try {
      const result = await evaluateCoupon({
        code: cart.applied_coupon_code,
        customerId: cart.customer_id,
        lines: active.map((l) => ({ item: l.item_id, qty: l.qty })),
      });
      couponDiscount = result.discount;
    } catch (err) {
      if (!err.statusCode) throw err;
      couponError = err.message;
    }
    if (couponDiscount !== cart.coupon_discount_preview) {
      await Cart.updateOne({ _id: cart._id }, { coupon_discount_preview: couponDiscount });
    }
  }

  const afterCoupon = round2(itemsSubtotal - couponDiscount);
  const shipping = active.length ? shippingFee(afterCoupon) : 0;

  return {
    _id: cart._id,
    items: lines,
    summary: {
      items_count: active.reduce((n, l) => n + l.qty, 0),
      items_subtotal: itemsSubtotal,
      coupon_code: cart.applied_coupon_code || null,
      coupon_discount: couponDiscount,
      coupon_error: couponError,
      shipping_fee: shipping,
      total: round2(afterCoupon + shipping),
    },
  };
};

// GET /api/cart
exports.getCart = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.customer._id);
  res.json(await buildCartResponse(cart));
});

// POST /api/cart  { item_id, color, size, qty }
exports.addToCart = asyncHandler(async (req, res) => {
  const qty = parseQty(req.body.qty, 1);
  const item = req.body.item_id ? await Item.findById(req.body.item_id) : null;
  const { color, size } = resolveSelection(item, req.body.color, req.body.size);

  const cart = await getOrCreateCart(req.customer._id);
  const existing = cart.items.find(
    (l) => l.item_id.equals(item._id) && l.color === color && l.size === size
  );

  const newQty = (existing?.qty || 0) + qty;
  assertStock(item, color, size, newQty);

  if (existing) {
    existing.qty = newQty;
    existing.price_at_add = item.selling_price;
  } else {
    cart.items.push({ item_id: item._id, color, size, qty, price_at_add: item.selling_price });
  }
  await cart.save();
  res.status(201).json(await buildCartResponse(cart));
});

// PUT /api/cart/:itemId  { qty?, color?, size? } — :itemId is the cart line _id.
exports.updateCartItem = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.customer._id);
  const line = cart.items.id(req.params.itemId);
  if (!line) throw new HttpError(404, 'Cart item not found');

  const item = await Item.findById(line.item_id);
  const { color, size } = resolveSelection(item, req.body.color ?? line.color, req.body.size ?? line.size);
  const qty = parseQty(req.body.qty, line.qty);

  // Switching to a color/size that's already in the cart merges the two lines.
  const duplicate = cart.items.find(
    (l) => !l._id.equals(line._id) && l.item_id.equals(item._id) && l.color === color && l.size === size
  );
  if (duplicate) {
    assertStock(item, color, size, duplicate.qty + qty);
    duplicate.qty += qty;
    duplicate.price_at_add = item.selling_price;
    cart.items.pull(line._id);
  } else {
    assertStock(item, color, size, qty);
    line.set({ color, size, qty, price_at_add: item.selling_price });
  }

  await cart.save();
  res.json(await buildCartResponse(cart));
});

// DELETE /api/cart/:itemId — :itemId is the cart line _id.
exports.removeCartItem = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.customer._id);
  if (!cart.items.id(req.params.itemId)) throw new HttpError(404, 'Cart item not found');
  cart.items.pull(req.params.itemId);
  await cart.save();
  res.json(await buildCartResponse(cart));
});

// POST /api/cart/apply-coupon  { code }
exports.applyCoupon = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.customer._id);
  await cart.populate('items.item_id');

  const lines = cart.items
    .filter((l) => l.item_id && l.item_id.is_active)
    .map((l) => ({ item: l.item_id, qty: l.qty }));
  if (!lines.length) throw new HttpError(400, 'Your cart is empty');

  const { coupon, discount } = await evaluateCoupon({
    code: req.body.code,
    customerId: req.customer._id,
    lines,
  });

  cart.applied_coupon_code = coupon.code;
  cart.coupon_discount_preview = discount;
  await cart.save();
  res.json(await buildCartResponse(cart));
});

// DELETE /api/cart/remove-coupon
exports.removeCoupon = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.customer._id);
  cart.applied_coupon_code = undefined;
  cart.coupon_discount_preview = 0;
  await cart.save();
  res.json(await buildCartResponse(cart));
});

// GET /api/cart/admin?customer_id=&created_from=&created_to=  (staff, read-only)
// Non-empty carts, most recently updated first (dates filter on the last update).
exports.adminList = asyncHandler(async (req, res) => {
  const q = req.query;
  const pg = getPagination(q);
  const filter = { ...dateRange(q, 'updatedAt'), 'items.0': { $exists: true } };
  if (q.customer_id) filter.customer_id = String(q.customer_id);

  const [carts, total] = await Promise.all([
    Cart.find(filter)
      .sort(getSort(q, ['updatedAt'], { updatedAt: -1 }))
      .skip(pg.skip)
      .limit(pg.limit)
      .populate('customer_id', 'customer_name customer_email customer_number')
      .populate('items.item_id', 'title_name selling_price is_active variants'),
    Cart.countDocuments(filter),
  ]);

  const data = carts.map((cart) => ({
    ...cart.toJSON(),
    items_count: cart.items.reduce((n, line) => n + line.qty, 0),
    value: round2(cart.items.reduce((sum, line) => sum + line.qty * line.price_at_add, 0)),
  }));
  res.json(paged(data, total, pg));
});
