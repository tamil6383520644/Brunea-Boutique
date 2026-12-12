const Address = require('../models/Address');
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/HttpError');
const { pick, escapeRegex } = require('../utils/helpers');
const { getPagination, paged, getSort, dateRange } = require('../utils/pagination');

const FIELDS = ['label', 'line1', 'line2', 'city', 'state', 'pincode', 'country', 'phone', 'is_default'];

const clearOtherDefaults = (customerId, keepId) =>
  Address.updateMany({ customer_id: customerId, _id: { $ne: keepId } }, { is_default: false });

const findOwn = async (req) => {
  const address = await Address.findOne({ _id: req.params.id, customer_id: req.customer._id });
  if (!address) throw new HttpError(404, 'Address not found');
  return address;
};

// POST /api/addresses — the first address becomes the default automatically.
exports.createAddress = asyncHandler(async (req, res) => {
  const data = { ...pick(req.body, FIELDS), customer_id: req.customer._id };
  if (!(await Address.exists({ customer_id: req.customer._id }))) data.is_default = true;

  const address = await Address.create(data);
  if (address.is_default) await clearOtherDefaults(req.customer._id, address._id);
  res.status(201).json(address);
});

// GET /api/addresses
exports.getAddresses = asyncHandler(async (req, res) => {
  const addresses = await Address.find({ customer_id: req.customer._id }).sort({ is_default: -1, createdAt: -1 });
  res.json(addresses);
});

// PUT /api/addresses/:id
exports.updateAddress = asyncHandler(async (req, res) => {
  const address = await findOwn(req);
  address.set(pick(req.body, FIELDS));
  await address.save();
  if (address.is_default) await clearOtherDefaults(req.customer._id, address._id);
  res.json(address);
});

// DELETE /api/addresses/:id — if the default is removed, the newest remaining one takes over.
exports.deleteAddress = asyncHandler(async (req, res) => {
  const address = await findOwn(req);
  await address.deleteOne();

  if (address.is_default) {
    await Address.findOneAndUpdate(
      { customer_id: req.customer._id },
      { is_default: true },
      { sort: { createdAt: -1 } }
    );
  }
  res.json({ message: 'Address removed' });
});

// PUT /api/addresses/:id/default
exports.setDefault = asyncHandler(async (req, res) => {
  const address = await findOwn(req);
  address.is_default = true;
  await address.save();
  await clearOtherDefaults(req.customer._id, address._id);
  res.json(address);
});

// GET /api/addresses/admin?customer_id=&search=&page=&limit=  (staff, read-only)
// search matches city, state, pincode, phone or the first address line.
exports.adminList = asyncHandler(async (req, res) => {
  const q = req.query;
  const pg = getPagination(q);
  const filter = dateRange(q);
  if (q.customer_id) filter.customer_id = String(q.customer_id);
  if (q.search) {
    const rx = new RegExp(escapeRegex(q.search), 'i');
    filter.$or = [{ city: rx }, { state: rx }, { pincode: rx }, { phone: rx }, { line1: rx }];
  }

  const [addresses, total] = await Promise.all([
    Address.find(filter)
      .sort(getSort(q, ['city', 'state', 'pincode', 'createdAt']))
      .skip(pg.skip)
      .limit(pg.limit)
      .populate('customer_id', 'customer_name customer_email customer_number'),
    Address.countDocuments(filter),
  ]);
  res.json(paged(addresses, total, pg));
});
