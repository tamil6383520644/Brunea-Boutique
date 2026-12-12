const Material = require('../models/Material');
const Item = require('../models/Item');
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/HttpError');
const { escapeRegex } = require('../utils/helpers');
const { getPagination, paged, getSort, dateRange, wantsPage } = require('../utils/pagination');

/**
 * GET /api/materials
 * Without page/limit: every match as a plain array (for dropdowns).
 * With page/limit: { data, pagination }. Filters: search, created_from/created_to;
 * sort_by=material_name|createdAt|updatedAt&order=asc|desc.
 */
exports.getMaterials = asyncHandler(async (req, res) => {
  const q = req.query;
  const filter = dateRange(q);
  if (q.search) filter.material_name = new RegExp(escapeRegex(q.search), 'i');
  const sort = getSort(q, ['material_name', 'createdAt', 'updatedAt'], { material_name: 1 });

  if (!wantsPage(q)) return res.json(await Material.find(filter).sort(sort));

  const pg = getPagination(q);
  const [materials, total] = await Promise.all([
    Material.find(filter).sort(sort).skip(pg.skip).limit(pg.limit),
    Material.countDocuments(filter),
  ]);
  res.json(paged(materials, total, pg));
});

// POST /api/materials
exports.createMaterial = asyncHandler(async (req, res) => {
  const material = await Material.create({ material_name: req.body.material_name });
  res.status(201).json(material);
});

// PUT /api/materials/:id
exports.updateMaterial = asyncHandler(async (req, res) => {
  const material = await Material.findByIdAndUpdate(
    req.params.id,
    { material_name: req.body.material_name },
    { new: true, runValidators: true }
  );
  if (!material) throw new HttpError(404, 'Material not found');
  res.json(material);
});

// DELETE /api/materials/:id — blocked while items still use the material.
exports.deleteMaterial = asyncHandler(async (req, res) => {
  const material = await Material.findById(req.params.id);
  if (!material) throw new HttpError(404, 'Material not found');
  if (await Item.exists({ material_id: material._id })) {
    throw new HttpError(409, 'Material is used by items and cannot be deleted');
  }
  await material.deleteOne();
  res.json({ message: 'Material deleted' });
});
