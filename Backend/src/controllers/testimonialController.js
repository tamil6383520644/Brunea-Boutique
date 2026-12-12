const Testimonial = require('../models/Testimonial');
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/HttpError');
const { pick, escapeRegex } = require('../utils/helpers');
const { getPagination, paged, getSort, dateRange } = require('../utils/pagination');

const FIELDS = ['customer_name', 'designation', 'message', 'rating', 'image', 'is_active', 'sort_order'];

const findTestimonial = async (id) => {
  const testimonial = await Testimonial.findById(id);
  if (!testimonial) throw new HttpError(404, 'Testimonial not found');
  return testimonial;
};

// GET /api/testimonials/public?limit=  — active testimonials for the website, in display order.
exports.getPublicTestimonials = asyncHandler(async (req, res) => {
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 50, 1), 100);
  const testimonials = await Testimonial.find({ is_active: true })
    .select('customer_name designation message rating image')
    .sort({ sort_order: 1, createdAt: -1 })
    .limit(limit);
  res.json(testimonials);
});

// GET /api/testimonials?search=&is_active=&rating=&created_from=&created_to=&sort_by=&order=  (staff)
exports.getTestimonials = asyncHandler(async (req, res) => {
  const q = req.query;
  const pg = getPagination(q);
  const filter = dateRange(q);
  if (q.is_active !== undefined) filter.is_active = q.is_active === 'true';
  if (q.rating) filter.rating = Number(q.rating);
  if (q.search) {
    const rx = new RegExp(escapeRegex(q.search), 'i');
    filter.$or = [{ customer_name: rx }, { designation: rx }, { message: rx }];
  }
  const sort = getSort(
    q,
    ['customer_name', 'rating', 'is_active', 'sort_order', 'createdAt'],
    { sort_order: 1, createdAt: -1 }
  );

  const [testimonials, total] = await Promise.all([
    Testimonial.find(filter).sort(sort).skip(pg.skip).limit(pg.limit),
    Testimonial.countDocuments(filter),
  ]);
  res.json(paged(testimonials, total, pg));
});

// GET /api/testimonials/:id  (staff)
exports.getTestimonial = asyncHandler(async (req, res) => {
  res.json(await findTestimonial(req.params.id));
});

// POST /api/testimonials  (staff)
exports.createTestimonial = asyncHandler(async (req, res) => {
  res.status(201).json(await Testimonial.create(pick(req.body, FIELDS)));
});

// PUT /api/testimonials/:id  (staff)
exports.updateTestimonial = asyncHandler(async (req, res) => {
  const testimonial = await findTestimonial(req.params.id);
  testimonial.set(pick(req.body, FIELDS));
  await testimonial.save();
  res.json(testimonial);
});

// DELETE /api/testimonials/:id  (staff)
exports.deleteTestimonial = asyncHandler(async (req, res) => {
  const testimonial = await findTestimonial(req.params.id);
  await testimonial.deleteOne();
  res.json({ message: 'Testimonial deleted' });
});
