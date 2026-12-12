const Collection = require('../models/Collection');
const Item = require('../models/Item');
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/HttpError');
const { pick, idOrSlug, escapeRegex } = require('../utils/helpers');
const { getPagination, paged, getSort, dateRange, wantsPage } = require('../utils/pagination');

const FIELDS = ['collection_name', 'slug', 'banner_image', 'start_date', 'end_date', 'is_active'];

// Active and inside its start/end window (missing dates mean "no limit").
const isLive = (c, now = new Date()) =>
  c.is_active && (!c.start_date || c.start_date <= now) && (!c.end_date || c.end_date >= now);

// Mongo filter for a collection's state at `now` (same rules as isLive).
const STATE_FILTERS = {
  live: (now) => ({
    is_active: true,
    $and: [
      { $or: [{ start_date: null }, { start_date: { $lte: now } }] },
      { $or: [{ end_date: null }, { end_date: { $gte: now } }] },
    ],
  }),
  scheduled: (now) => ({ is_active: true, start_date: { $gt: now } }),
  ended: (now) => ({ is_active: true, end_date: { $lt: now } }),
  inactive: () => ({ is_active: false }),
};

/**
 * GET /api/collections — public sees live collections; staff see all.
 * Without page/limit: every match as a plain array (for dropdowns).
 * With page/limit: { data, pagination }. Filters: search (name or slug), state=live|scheduled|ended|inactive
 * (staff), created_from/created_to; sort_by=collection_name|slug|start_date|end_date|createdAt&order=asc|desc.
 */
exports.getCollections = asyncHandler(async (req, res) => {
  const q = req.query;
  const now = new Date();
  const conditions = [dateRange(q)];
  if (!req.user) conditions.push(STATE_FILTERS.live(now));
  else if (STATE_FILTERS[q.state]) conditions.push(STATE_FILTERS[q.state](now));
  if (q.search) {
    const rx = new RegExp(escapeRegex(q.search), 'i');
    conditions.push({ $or: [{ collection_name: rx }, { slug: rx }] });
  }
  const filter = { $and: conditions };
  const sort = getSort(
    q,
    ['collection_name', 'slug', 'start_date', 'end_date', 'createdAt'],
    { start_date: -1, createdAt: -1 }
  );

  if (!wantsPage(q)) return res.json(await Collection.find(filter).sort(sort));

  const pg = getPagination(q);
  const [collections, total] = await Promise.all([
    Collection.find(filter).sort(sort).skip(pg.skip).limit(pg.limit),
    Collection.countDocuments(filter),
  ]);
  res.json(paged(collections, total, pg));
});

// GET /api/collections/:id  (id or slug)
exports.getCollection = asyncHandler(async (req, res) => {
  const collection = await Collection.findOne(idOrSlug(req.params.id));
  if (!collection || (!req.user && !isLive(collection))) throw new HttpError(404, 'Collection not found');
  res.json(collection);
});

// POST /api/collections
exports.createCollection = asyncHandler(async (req, res) => {
  res.status(201).json(await Collection.create(pick(req.body, FIELDS)));
});

// PUT /api/collections/:id
exports.updateCollection = asyncHandler(async (req, res) => {
  const collection = await Collection.findById(req.params.id);
  if (!collection) throw new HttpError(404, 'Collection not found');
  collection.set(pick(req.body, FIELDS));
  await collection.save();
  res.json(collection);
});

// DELETE /api/collections/:id — items in it are kept, just unlinked.
exports.deleteCollection = asyncHandler(async (req, res) => {
  const collection = await Collection.findById(req.params.id);
  if (!collection) throw new HttpError(404, 'Collection not found');
  await Item.updateMany({ collection_id: collection._id }, { $unset: { collection_id: 1 } });
  await collection.deleteOne();
  res.json({ message: 'Collection deleted' });
});
