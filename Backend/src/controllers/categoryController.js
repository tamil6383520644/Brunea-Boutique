const Category = require('../models/Category');
const Item = require('../models/Item');
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/HttpError');
const { pick, idOrSlug, escapeRegex } = require('../utils/helpers');
const { getPagination, paged, getSort, dateRange, wantsPage } = require('../utils/pagination');

const FIELDS = ['category_name', 'slug', 'image', 'is_active'];

/**
 * GET /api/categories — public sees active only; staff see all.
 * Without page/limit: every match as a plain array (for dropdowns).
 * With page/limit: { data, pagination }. Filters: search (name or slug), status=active|inactive (staff),
 * created_from/created_to; sort_by=category_name|slug|is_active|createdAt&order=asc|desc.
 */
exports.getCategories = asyncHandler(async (req, res) => {
  const q = req.query;
  const filter = dateRange(q);
  if (!req.user) filter.is_active = true;
  else if (q.status === 'active' || q.status === 'inactive') filter.is_active = q.status === 'active';
  if (q.search) {
    const rx = new RegExp(escapeRegex(q.search), 'i');
    filter.$or = [{ category_name: rx }, { slug: rx }];
  }
  const sort = getSort(q, ['category_name', 'slug', 'is_active', 'createdAt'], { category_name: 1 });

  if (!wantsPage(q)) return res.json(await Category.find(filter).sort(sort));

  const pg = getPagination(q);
  const [categories, total] = await Promise.all([
    Category.find(filter).sort(sort).skip(pg.skip).limit(pg.limit),
    Category.countDocuments(filter),
  ]);
  res.json(paged(categories, total, pg));
});

// GET /api/categories/:id  (id or slug)
exports.getCategory = asyncHandler(async (req, res) => {
  const category = await Category.findOne(idOrSlug(req.params.id));
  if (!category || (!req.user && !category.is_active)) throw new HttpError(404, 'Category not found');
  res.json(category);
});

// POST /api/categories
exports.createCategory = asyncHandler(async (req, res) => {
  res.status(201).json(await Category.create(pick(req.body, FIELDS)));
});

// PUT /api/categories/:id
exports.updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw new HttpError(404, 'Category not found');
  category.set(pick(req.body, FIELDS));
  await category.save();
  res.json(category);
});

// DELETE /api/categories/:id — blocked while items still use the category.
exports.deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw new HttpError(404, 'Category not found');
  if (await Item.exists({ category_id: category._id })) {
    throw new HttpError(409, 'Category has items. Move them or deactivate the category instead.');
  }
  await category.deleteOne();
  res.json({ message: 'Category deleted' });
});
