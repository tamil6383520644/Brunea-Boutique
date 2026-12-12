const mongoose = require('mongoose');
const PreRegisterItem = require('../models/PreRegisterItem');
const PreRegistration = require('../models/PreRegistration');
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/HttpError');
const { pick, escapeRegex } = require('../utils/helpers');
const { getPagination, paged, getSort, dateRange, wantsPage } = require('../utils/pagination');
const { notifyAdminPreRegistration } = require('../services/notifications');

const ITEM_FIELDS = [
  'title_name',
  'description',
  'collection_id',
  'images',
  'variants',
  'sizes',
  'mrp',
  'price',
  'total_slots',
  'max_per_customer',
  'expected_date',
  'closes_at',
  'show_in_banner',
  'is_active',
  'sort_order',
];

// Which status a reservation may move to. Cancelled and delivered are final.
const NEXT_STATUSES = {
  pending: ['confirmed', 'arrived', 'delivered', 'cancelled'],
  confirmed: ['arrived', 'delivered', 'cancelled'],
  arrived: ['delivered', 'cancelled'],
  delivered: [],
  cancelled: [],
};

// Reservations that still hold slots.
const ACTIVE = { $ne: 'cancelled' };

const COLLECTION_FIELDS = 'collection_name slug';

// Item fields shown next to a reservation (photos for the chosen color, arrival date).
const REG_ITEM_FIELDS = 'images variants expected_date';

/** Open for pre-registration right now: active, slots left, not closed. */
const openFilter = (now = new Date()) => ({
  is_active: true,
  $expr: { $lt: ['$booked_count', '$total_slots'] },
  $or: [{ closes_at: null }, { closes_at: { $gt: now } }],
});

const findItem = async (id) => {
  const item = mongoose.isValidObjectId(id) && (await PreRegisterItem.findById(id));
  if (!item) throw new HttpError(404, 'Pre-register item not found');
  return item;
};

const findRegistration = async (id) => {
  const reg = mongoose.isValidObjectId(id) && (await PreRegistration.findById(id));
  if (!reg) throw new HttpError(404, 'Pre-registration not found');
  return reg;
};

// "" from a cleared form field means "no value".
const cleanItemBody = (body) => {
  const data = pick(body, ITEM_FIELDS);
  for (const key of ['collection_id', 'mrp', 'expected_date', 'closes_at', 'description']) {
    if (data[key] === '') data[key] = null;
  }
  if (Array.isArray(data.images)) data.images = data.images.map((s) => String(s).trim()).filter(Boolean);
  if (Array.isArray(data.variants)) {
    data.variants = data.variants.map((v) => ({
      color: String(v?.color ?? '').trim(),
      color_hex: v?.color_hex ? String(v.color_hex).trim() : undefined,
      images: (Array.isArray(v?.images) ? v.images : [])
        .filter((img) => img?.url)
        .map((img) => ({ url: String(img.url).trim(), alt: img.alt || undefined, is_primary: !!img.is_primary })),
    }));
  }
  if (Array.isArray(data.sizes)) {
    data.sizes = [...new Set(data.sizes.map((s) => String(s).trim().toUpperCase()).filter(Boolean))];
  }
  return data;
};

/** Frees the slots a reservation held. */
const releaseSlots = (reg) =>
  PreRegisterItem.updateOne({ _id: reg.item_id, booked_count: { $gte: reg.qty } }, { $inc: { booked_count: -reg.qty } });

// ----------------------------------------------------------------------
// Website

// GET /api/pre-register/items/public?banner=true&collection=&limit=
// Only items that can still be reserved; sold-out and closed items are left out.
exports.getPublicItems = asyncHandler(async (req, res) => {
  const filter = openFilter();
  if (req.query.banner === 'true') filter.show_in_banner = true;
  if (req.query.collection && mongoose.isValidObjectId(req.query.collection)) {
    filter.collection_id = req.query.collection;
  }
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 50, 1), 100);

  const items = await PreRegisterItem.find(filter)
    .select('-is_active -show_in_banner')
    .populate('collection_id', COLLECTION_FIELDS)
    .sort({ sort_order: 1, createdAt: -1 })
    .limit(limit);
  res.json(items);
});

// GET /api/pre-register/items/public/:id
// Any item shown on the website, including sold-out or closed ones so an old link still explains why.
exports.getPublicItem = asyncHandler(async (req, res) => {
  const item = await findItem(req.params.id);
  if (!item.is_active) throw new HttpError(404, 'Pre-register item not found');
  await item.populate('collection_id', COLLECTION_FIELDS);
  const now = new Date();
  res.json({
    ...item.toJSON(),
    is_active: undefined,
    show_in_banner: undefined,
    is_open: item.remaining > 0 && (!item.closes_at || item.closes_at > now),
  });
});

// GET /api/pre-register/mine  (customer)
exports.getMyRegistrations = asyncHandler(async (req, res) => {
  const regs = await PreRegistration.find({ customer_id: req.customer._id })
    .populate('item_id', REG_ITEM_FIELDS)
    .sort({ createdAt: -1 });
  res.json(regs);
});

// POST /api/pre-register  { item_id, qty, color?, size?, notes? }  (customer)
exports.createRegistration = asyncHandler(async (req, res) => {
  const { item_id: itemId, color, size, notes } = req.body;
  const qty = Number(req.body.qty ?? 1);
  if (!Number.isInteger(qty) || qty < 1) throw new HttpError(400, 'qty must be a whole number of at least 1');

  const item = await findItem(itemId);
  if (!item.is_active || (item.closes_at && item.closes_at <= new Date())) {
    throw new HttpError(400, 'Pre-registration for this item is closed');
  }
  if (item.remaining < 1) throw new HttpError(409, 'All pre-register slots for this item are taken');

  const sizeValue = size ? String(size).trim().toUpperCase() : undefined;
  if (item.sizes.length && !item.sizes.includes(sizeValue)) {
    throw new HttpError(400, `Choose a size: ${item.sizes.join(', ')}`);
  }
  const variant = item.findVariant(color);
  if (item.variants.length && !variant) {
    throw new HttpError(400, `Choose a color: ${item.variants.map((v) => v.color).join(', ')}`);
  }

  const [mine] = await PreRegistration.aggregate([
    { $match: { item_id: item._id, customer_id: req.customer._id, status: ACTIVE } },
    { $group: { _id: null, qty: { $sum: '$qty' } } },
  ]);
  const alreadyBooked = mine?.qty || 0;
  if (alreadyBooked + qty > item.max_per_customer) {
    const left = item.max_per_customer - alreadyBooked;
    throw new HttpError(
      400,
      left > 0
        ? `You can pre-register ${left} more of this item`
        : `You have already pre-registered the maximum (${item.max_per_customer}) for this item`
    );
  }

  // Reserve atomically: only succeeds while enough slots are left, so two customers can't take the last one.
  const reserved = await PreRegisterItem.findOneAndUpdate(
    { _id: item._id, ...openFilter(), $expr: { $lte: [{ $add: ['$booked_count', qty] }, '$total_slots'] } },
    { $inc: { booked_count: qty } },
    { new: true }
  );
  if (!reserved) {
    const left = (await PreRegisterItem.findById(item._id))?.remaining ?? 0;
    throw new HttpError(409, left > 0 ? `Only ${left} slot${left > 1 ? 's' : ''} left` : 'All pre-register slots for this item are taken');
  }

  let reg;
  try {
    reg = await PreRegistration.create({
      item_id: item._id,
      customer_id: req.customer._id,
      qty,
      color: variant?.color,
      size: sizeValue,
      notes: notes ? String(notes).trim() : undefined,
      title_name: item.title_name,
      price: item.price,
      contact_name: req.customer.customer_name,
      contact_mobile: req.customer.customer_number,
    });
  } catch (err) {
    await PreRegisterItem.updateOne({ _id: item._id }, { $inc: { booked_count: -qty } });
    throw err;
  }

  notifyAdminPreRegistration(reg, reserved.remaining); // WhatsApp the shop in the background
  res.status(201).json(reg);
});

// PUT /api/pre-register/mine/:id/cancel  (customer) — only while the shop hasn't confirmed it
exports.cancelMyRegistration = asyncHandler(async (req, res) => {
  const reg = await findRegistration(req.params.id);
  if (!reg.customer_id.equals(req.customer._id)) throw new HttpError(404, 'Pre-registration not found');
  if (reg.status !== 'pending') throw new HttpError(400, 'Only pending pre-registrations can be cancelled. Please contact us.');

  reg.status = 'cancelled';
  reg.cancelled_at = new Date();
  await reg.save();
  await releaseSlots(reg);
  res.json(reg);
});

// ----------------------------------------------------------------------
// Staff: items

// GET /api/pre-register/items?search=&is_active=&state=open|sold_out|closed&collection=&page=&limit=
// Without page/limit: every item as a plain array (for dropdowns).
exports.getItems = asyncHandler(async (req, res) => {
  const q = req.query;
  const now = new Date();
  const filter = dateRange(q);
  if (q.is_active !== undefined) filter.is_active = q.is_active === 'true';
  if (q.collection && mongoose.isValidObjectId(q.collection)) filter.collection_id = q.collection;
  if (q.search) filter.title_name = new RegExp(escapeRegex(q.search), 'i');
  if (q.state === 'open') Object.assign(filter, openFilter(now));
  if (q.state === 'sold_out') filter.$expr = { $gte: ['$booked_count', '$total_slots'] };
  if (q.state === 'closed') filter.closes_at = { $lte: now };

  if (!wantsPage(q)) {
    return res.json(await PreRegisterItem.find(filter).select('title_name').sort({ title_name: 1 }));
  }

  const pg = getPagination(q);
  const sort = getSort(
    q,
    ['title_name', 'price', 'total_slots', 'booked_count', 'expected_date', 'sort_order', 'is_active', 'createdAt'],
    { sort_order: 1, createdAt: -1 }
  );
  const [items, total] = await Promise.all([
    PreRegisterItem.find(filter).populate('collection_id', COLLECTION_FIELDS).sort(sort).skip(pg.skip).limit(pg.limit),
    PreRegisterItem.countDocuments(filter),
  ]);
  res.json(paged(items, total, pg));
});

// GET /api/pre-register/items/:id  (staff)
exports.getItem = asyncHandler(async (req, res) => {
  const item = await findItem(req.params.id);
  await item.populate('collection_id', COLLECTION_FIELDS);
  res.json(item);
});

// POST /api/pre-register/items  (staff)
exports.createItem = asyncHandler(async (req, res) => {
  const item = await PreRegisterItem.create(cleanItemBody(req.body));
  res.status(201).json(item);
});

// PUT /api/pre-register/items/:id  (staff) — booked_count is never set directly
exports.updateItem = asyncHandler(async (req, res) => {
  const item = await findItem(req.params.id);
  item.set(cleanItemBody(req.body));
  await item.save();
  res.json(item);
});

// DELETE /api/pre-register/items/:id  (staff) — items with reservations are hidden instead
exports.deleteItem = asyncHandler(async (req, res) => {
  const item = await findItem(req.params.id);
  if (await PreRegistration.exists({ item_id: item._id })) {
    item.is_active = false;
    item.show_in_banner = false;
    await item.save();
    return res.json({ message: 'Item has pre-registrations, so it was hidden instead of deleted' });
  }
  await item.deleteOne();
  res.json({ message: 'Pre-register item deleted' });
});

// ----------------------------------------------------------------------
// Staff: reservations

// GET /api/pre-register/registrations?item_id=&status=&search=&customer_id=&page=&limit=&sort_by=&order=
exports.getRegistrations = asyncHandler(async (req, res) => {
  const q = req.query;
  const pg = getPagination(q);
  const filter = dateRange(q);
  if (q.item_id && mongoose.isValidObjectId(q.item_id)) filter.item_id = q.item_id;
  if (q.customer_id && mongoose.isValidObjectId(q.customer_id)) filter.customer_id = q.customer_id;
  if (q.status && PreRegistration.STATUSES.includes(q.status)) filter.status = q.status;
  if (q.search) {
    const rx = new RegExp(escapeRegex(q.search), 'i');
    filter.$or = [{ title_name: rx }, { contact_name: rx }, { contact_mobile: rx }];
  }
  const sort = getSort(q, ['title_name', 'contact_name', 'qty', 'status', 'createdAt']);

  const [regs, total] = await Promise.all([
    PreRegistration.find(filter)
      .populate('customer_id', 'customer_name customer_email customer_number')
      .populate('item_id', REG_ITEM_FIELDS)
      .sort(sort)
      .skip(pg.skip)
      .limit(pg.limit),
    PreRegistration.countDocuments(filter),
  ]);
  res.json(paged(regs, total, pg));
});

// PUT /api/pre-register/registrations/:id  { status?, staff_note? }  (staff)
exports.updateRegistration = asyncHandler(async (req, res) => {
  const reg = await findRegistration(req.params.id);
  const { status, staff_note: staffNote } = req.body;

  if (staffNote !== undefined) reg.staff_note = String(staffNote).trim();

  if (status !== undefined && status !== reg.status) {
    if (!NEXT_STATUSES[reg.status]?.includes(status)) {
      throw new HttpError(400, `A ${reg.status} pre-registration can't be moved to ${status}`);
    }
    reg.status = status;
    if (status === 'cancelled') reg.cancelled_at = new Date();
  }

  const wasCancelled = reg.isModified('status') && reg.status === 'cancelled';
  await reg.save();
  if (wasCancelled) await releaseSlots(reg);

  await reg.populate([
    { path: 'customer_id', select: 'customer_name customer_email customer_number' },
    { path: 'item_id', select: REG_ITEM_FIELDS },
  ]);
  res.json(reg);
});
