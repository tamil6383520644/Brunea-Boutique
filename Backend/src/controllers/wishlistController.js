const Wishlist = require('../models/Wishlist');
const Item = require('../models/Item');
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/HttpError');
const { getPagination, paged, getSort, dateRange } = require('../utils/pagination');

// POST /api/wishlist  { item_id, color }
exports.addToWishlist = asyncHandler(async (req, res) => {
  const { item_id, color } = req.body;
  if (!item_id) throw new HttpError(400, 'item_id is required');

  const item = await Item.findById(item_id);
  if (!item || !item.is_active) throw new HttpError(404, 'Item not found');

  const entry = await Wishlist.findOneAndUpdate(
    { customer_id: req.customer._id, item_id: item._id },
    { $set: { color }, $setOnInsert: { added_at: new Date() } },
    { upsert: true, new: true }
  );
  res.status(201).json(entry);
});

// GET /api/wishlist
exports.getWishlist = asyncHandler(async (req, res) => {
  const entries = await Wishlist.find({ customer_id: req.customer._id })
    .sort({ added_at: -1 })
    .populate('item_id', 'title_name mrp selling_price discount_percentage availability variants is_active');
  res.json(entries);
});

// DELETE /api/wishlist/:itemId
exports.removeFromWishlist = asyncHandler(async (req, res) => {
  const { deletedCount } = await Wishlist.deleteOne({
    customer_id: req.customer._id,
    item_id: req.params.itemId,
  });
  if (!deletedCount) throw new HttpError(404, 'Item is not in your wishlist');
  res.json({ message: 'Removed from wishlist' });
});

// GET /api/wishlist/admin?customer_id=&item_id=&created_from=&created_to=  (staff, read-only)
exports.adminList = asyncHandler(async (req, res) => {
  const q = req.query;
  const pg = getPagination(q);
  const filter = dateRange(q, 'added_at');
  if (q.customer_id) filter.customer_id = String(q.customer_id);
  if (q.item_id) filter.item_id = String(q.item_id);

  const [entries, total] = await Promise.all([
    Wishlist.find(filter)
      .sort(getSort(q, ['added_at'], { added_at: -1 }))
      .skip(pg.skip)
      .limit(pg.limit)
      .populate('customer_id', 'customer_name customer_email customer_number')
      .populate('item_id', 'title_name selling_price mrp is_active availability variants'),
    Wishlist.countDocuments(filter),
  ]);
  res.json(paged(entries, total, pg));
});
