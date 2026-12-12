const mongoose = require('mongoose');
const Review = require('../models/Review');
const Order = require('../models/Order');
const Item = require('../models/Item');
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/HttpError');
const { pick, escapeRegex } = require('../utils/helpers');
const { getPagination, paged, getSort, dateRange } = require('../utils/pagination');

const EDITABLE = ['rating', 'title', 'comment', 'images'];

// Keep Item.ratings_average / ratings_count in sync with approved reviews.
const recalcRatings = async (itemId) => {
  const [stats] = await Review.aggregate([
    { $match: { item_id: new mongoose.Types.ObjectId(String(itemId)), status: 'approved' } },
    { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  await Item.updateOne(
    { _id: itemId },
    { ratings_average: stats ? Math.round(stats.avg * 10) / 10 : 0, ratings_count: stats?.count ?? 0 }
  );
};

const findReview = async (id) => {
  const review = await Review.findById(id);
  if (!review) throw new HttpError(404, 'Review not found');
  return review;
};

// POST /api/reviews  { order_id, order_item_id, rating, title?, comment, images? }
exports.createReview = asyncHandler(async (req, res) => {
  const { order_id, order_item_id } = req.body;
  if (!order_id || !order_item_id) throw new HttpError(400, 'order_id and order_item_id are required');

  const order = await Order.findOne({ _id: order_id, customer_id: req.customer._id });
  if (!order) throw new HttpError(404, 'Order not found');

  const line = order.items.id(order_item_id);
  if (!line) throw new HttpError(404, 'Order item not found');
  if (!line.delivered) throw new HttpError(400, 'You can review an item only after it has been delivered');
  if (await Review.exists({ order_item_id: line._id })) {
    throw new HttpError(409, 'You have already reviewed this item');
  }

  const review = await Review.create({
    ...pick(req.body, EDITABLE),
    order_id: order._id,
    order_item_id: line._id,
    item_id: line.item_id,
    customer_id: req.customer._id,
    color: line.color,
    size: line.size,
  });
  await recalcRatings(review.item_id);
  res.status(201).json(review);
});

// GET /api/reviews?status=&item_id=&customer_id=&rating=&search=&created_from=&created_to=&sort_by=&order=
// (staff moderation list)
exports.getReviews = asyncHandler(async (req, res) => {
  const q = req.query;
  const pg = getPagination(q);
  const filter = dateRange(q);
  if (q.status) filter.status = String(q.status);
  if (q.item_id) filter.item_id = String(q.item_id);
  if (q.customer_id) filter.customer_id = String(q.customer_id);
  if (q.rating) filter.rating = Number(q.rating);
  if (q.search) {
    const rx = new RegExp(escapeRegex(q.search), 'i');
    filter.$or = [{ title: rx }, { comment: rx }];
  }

  const [reviews, total] = await Promise.all([
    Review.find(filter)
      .sort(getSort(q, ['rating', 'status', 'createdAt']))
      .skip(pg.skip)
      .limit(pg.limit)
      .populate('customer_id', 'customer_name customer_email')
      .populate('item_id', 'title_name'),
    Review.countDocuments(filter),
  ]);
  res.json(paged(reviews, total, pg));
});

// GET /api/reviews/item/:itemId — approved reviews plus a star breakdown.
exports.getItemReviews = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.itemId)) throw new HttpError(400, 'Invalid item id');
  const pg = getPagination(req.query, 10);
  const itemId = new mongoose.Types.ObjectId(String(req.params.itemId));
  const filter = { item_id: itemId, status: 'approved' };

  const [reviews, total, breakdown] = await Promise.all([
    Review.find(filter)
      .sort({ createdAt: -1 })
      .skip(pg.skip)
      .limit(pg.limit)
      .populate('customer_id', 'customer_name'),
    Review.countDocuments(filter),
    Review.aggregate([{ $match: filter }, { $group: { _id: '$rating', count: { $sum: 1 } } }]),
  ]);

  const stars = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  breakdown.forEach((b) => (stars[b._id] = b.count));
  res.json({ ...paged(reviews, total, pg), rating_breakdown: stars });
});

// GET /api/reviews/my?order_id= — the signed-in customer's reviews (any status).
exports.getMyReviews = asyncHandler(async (req, res) => {
  const filter = { customer_id: req.customer._id };
  if (req.query.order_id) filter.order_id = String(req.query.order_id);
  res.json(await Review.find(filter).sort({ createdAt: -1 }).populate('item_id', 'title_name'));
});

// PUT /api/reviews/:id — customers edit their own review.
exports.updateReview = asyncHandler(async (req, res) => {
  const review = await findReview(req.params.id);
  if (!review.customer_id.equals(req.customer._id)) throw new HttpError(403, 'You can only edit your own review');

  review.set(pick(req.body, EDITABLE));
  await review.save();
  await recalcRatings(review.item_id);
  res.json(review);
});

// DELETE /api/reviews/:id — owner or staff.
exports.deleteReview = asyncHandler(async (req, res) => {
  const review = await findReview(req.params.id);
  if (!req.user && !review.customer_id.equals(req.customer._id)) {
    throw new HttpError(403, 'You can only delete your own review');
  }
  await review.deleteOne();
  await recalcRatings(review.item_id);
  res.json({ message: 'Review deleted' });
});

// PUT /api/reviews/:id/reply  { admin_reply }
exports.replyToReview = asyncHandler(async (req, res) => {
  const review = await findReview(req.params.id);
  review.admin_reply = req.body.admin_reply;
  await review.save();
  res.json(review);
});

// PUT /api/reviews/:id/status  { status: pending | approved | rejected }
exports.updateReviewStatus = asyncHandler(async (req, res) => {
  if (!['pending', 'approved', 'rejected'].includes(req.body.status)) {
    throw new HttpError(400, 'status must be pending, approved or rejected');
  }
  const review = await findReview(req.params.id);
  review.status = req.body.status;
  await review.save();
  await recalcRatings(review.item_id);
  res.json(review);
});
