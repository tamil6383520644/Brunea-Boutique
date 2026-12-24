const mongoose = require("mongoose");
const Item = require("../models/Item");
const Category = require("../models/Category");
const Collection = require("../models/Collection");
const Material = require("../models/Material");
const Order = require("../models/Order");
const Cart = require("../models/Cart");
const Wishlist = require("../models/Wishlist");
const asyncHandler = require("../utils/asyncHandler");
const HttpError = require("../utils/HttpError");
const { pick, escapeRegex } = require("../utils/helpers");
const {
  getPagination,
  paged,
  getSort,
  dateRange,
} = require("../utils/pagination");
const cloudinary = require("../config/cloudinary");

const FIELDS = [
  "category_id",
  "collection_id",
  "material_id",
  "title_name",
  "description",
  "fit",
  "availability",
  "mrp",
  "selling_price",
  "tax_rate",
  "available_sizes",
  "variants",
  "is_active",
];

const SORTS = {
  newest: { createdAt: -1 },
  price_asc: { selling_price: 1 },
  price_desc: { selling_price: -1 },
  rating: { ratings_average: -1, ratings_count: -1 },
  discount: { discount_percentage: -1 },
};

const POPULATE = [
  { path: "category_id", select: "category_name slug" },
  { path: "collection_id", select: "collection_name slug" },
  { path: "material_id", select: "material_name" },
];

// Accept an ObjectId or a slug for category/collection filters.
const resolveRef = async (Model, value) => {
  if (mongoose.isValidObjectId(value)) return value;
  const doc = await Model.findOne({ slug: String(value).toLowerCase() }).select(
    "_id",
  );
  return doc?._id ?? null;
};

const assertRefs = async (data) => {
  if (data.collection_id === "") data.collection_id = null;
  const checks = [
    [Category, data.category_id, "category_id"],
    [Material, data.material_id, "material_id"],
    [Collection, data.collection_id, "collection_id"],
  ];
  for (const [Model, id, field] of checks) {
    if (id && !(await Model.exists({ _id: id })))
      throw new HttpError(400, `${field} does not exist`);
  }
};

const findItem = async (id) => {
  const item = await Item.findById(id);
  if (!item) throw new HttpError(404, "Item not found");
  return item;
};

// Extract Cloudinary public_id only from this project's image URLs.
const getCloudinaryPublicId = (imageUrl) => {
  try {
    const parsedUrl = new URL(imageUrl);

    if (parsedUrl.hostname !== "res.cloudinary.com") return null;

    const parts = parsedUrl.pathname.split("/").filter(Boolean);
    const uploadIndex = parts.indexOf("upload");

    if (uploadIndex === -1) return null;

    let publicIdParts = parts.slice(uploadIndex + 1);

    // Remove Cloudinary version segment (example: v1798117757).
    if (/^v\d+$/.test(publicIdParts[0] || "")) {
      publicIdParts = publicIdParts.slice(1);
    }

    const publicId = publicIdParts.join("/").replace(/\.[^/.]+$/, "");

    // Only delete images uploaded to the BRUNEA folder.
    if (!publicId.startsWith("brunea/")) return null;

    return publicId;
  } catch {
    return null;
  }
};

/**
 * GET /api/items
 * Filters: category, collection (id or slug), material, min_price, max_price, size, color
 * (both comma-separated lists), min_rating, on_discount, availability, search. sort: newest | price_asc | price_desc | rating | discount.
 * Staff can pass include_inactive=true or status=active|inactive, created_from/created_to,
 * and sort_by/order to sort by a column instead of a preset.
 */
exports.getItems = asyncHandler(async (req, res) => {
  const q = req.query;
  const pg = getPagination(q, 12);
  const filter = req.user ? dateRange(q) : {};

  if (req.user && (q.status === "active" || q.status === "inactive"))
    filter.is_active = q.status === "active";
  else if (!(req.user && q.include_inactive === "true"))
    filter.is_active = true;

  for (const [param, Model, field] of [
    ["category", Category, "category_id"],
    ["collection", Collection, "collection_id"],
  ]) {
    if (!q[param]) continue;
    const id = await resolveRef(Model, String(q[param]));
    if (!id) return res.json(paged([], 0, pg));
    filter[field] = id;
  }
  if (q.material) filter.material_id = String(q.material);

  if (q.min_price || q.max_price) {
    filter.selling_price = {};
    if (q.min_price) filter.selling_price.$gte = Number(q.min_price);
    if (q.max_price) filter.selling_price.$lte = Number(q.max_price);
  }
  // size and color accept a comma-separated list ("S,M") and match any of them.
  const list = (value) =>
    String(value)
      .split(",")
      .map((v) => v.trim())
      .filter(Boolean);
  if (q.size)
    filter.available_sizes = { $in: list(q.size).map((s) => s.toUpperCase()) };
  if (q.color)
    filter["variants.color"] = {
      $in: list(q.color).map((c) => new RegExp(`^${escapeRegex(c)}$`, "i")),
    };
  if (q.min_rating)
    filter.ratings_average = { $gte: Number(q.min_rating) || 0 };
  if (q.on_discount === "true") filter.is_on_discount = true;
  if (q.availability) filter.availability = String(q.availability);
  // Partial, case-insensitive match ("kanchi" finds "Kanchipuram Silk Saree").
  if (q.search) {
    const rx = new RegExp(escapeRegex(String(q.search)), "i");
    filter.$or = [{ title_name: rx }, { description: rx }];
  }

  const [items, total] = await Promise.all([
    Item.find(filter)
      .populate(POPULATE)
      .sort(
        getSort(
          q,
          [
            "title_name",
            "selling_price",
            "mrp",
            "availability",
            "ratings_average",
            "is_active",
            "createdAt",
          ],
          SORTS[q.sort] || SORTS.newest,
        ),
      )
      .skip(pg.skip)
      .limit(pg.limit),
    Item.countDocuments(filter),
  ]);
  res.json(paged(items, total, pg));
});

// GET /api/items/filters — choices for the storefront filters, from active items only.
exports.getFilterOptions = asyncHandler(async (req, res) => {
  const [colors, [prices]] = await Promise.all([
    Item.aggregate([
      { $match: { is_active: true } },
      { $unwind: "$variants" },
      {
        $group: {
          _id: { $toLower: "$variants.color" },
          name: { $first: "$variants.color" },
          hex: { $first: "$variants.color_hex" },
        },
      },
      { $sort: { name: 1 } },
    ]),
    Item.aggregate([
      { $match: { is_active: true } },
      {
        $group: {
          _id: null,
          min: { $min: "$selling_price" },
          max: { $max: "$selling_price" },
        },
      },
    ]),
  ]);
  const sizes = await Item.distinct("available_sizes", { is_active: true });
  res.json({
    colors: colors.map((c) => ({ name: c.name, hex: c.hex || null })),
    sizes: Item.SIZES.filter((s) => sizes.includes(s)),
    min_price: prices?.min ?? 0,
    max_price: prices?.max ?? 0,
  });
});

// GET /api/items/:id
exports.getItem = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.id).populate(POPULATE);
  if (!item || (!req.user && !item.is_active))
    throw new HttpError(404, "Item not found");
  res.json(item);
});

// POST /api/items
exports.createItem = asyncHandler(async (req, res) => {
  const data = pick(req.body, FIELDS);
  await assertRefs(data);
  const item = await Item.create(data);
  res.status(201).json(item);
});

// PUT /api/items/:id
exports.updateItem = asyncHandler(async (req, res) => {
  const item = await findItem(req.params.id);
  const data = pick(req.body, FIELDS);
  await assertRefs(data);
  item.set(data);
  await item.save();
  res.json(item);
});

// // DELETE /api/items/:id — items that appear in orders are deactivated instead of deleted.
// exports.deleteItem = asyncHandler(async (req, res) => {
//   const item = await findItem(req.params.id);

//   if (await Order.exists({ "items.item_id": item._id })) {
//     item.is_active = false;
//     await item.save();
//     return res.json({
//       message: "Item has orders, so it was deactivated instead of deleted",
//       item,
//     });
//   }

//   await item.deleteOne();
//   await Promise.all([
//     Cart.updateMany({}, { $pull: { items: { item_id: item._id } } }),
//     Wishlist.deleteMany({ item_id: item._id }),
//   ]);
//   res.json({ message: "Item deleted" });
// });

// DELETE /api/items/:id
// Items that appear in orders are deactivated instead of deleted.
exports.deleteItem = asyncHandler(async (req, res) => {
  const item = await findItem(req.params.id);

  // Products already included in orders must not be deleted.
  if (await Order.exists({ "items.item_id": item._id })) {
    item.is_active = false;
    await item.save();

    return res.json({
      message: "Item has orders, so it was deactivated instead of deleted",
      item,
    });
  }

  // Collect all variant image URLs before deleting the item.
  const imageUrls = [
    ...new Set(
      item.variants.flatMap((variant) =>
        variant.images.map((image) => image.url).filter(Boolean),
      ),
    ),
  ];

  // Delete the item from MongoDB.
  await item.deleteOne();

  // Remove the item from carts and wishlists.
  await Promise.all([
    Cart.updateMany({}, { $pull: { items: { item_id: item._id } } }),
    Wishlist.deleteMany({ item_id: item._id }),
  ]);

  try {
    // Find Cloudinary images belonging to this item.
    const publicIds = imageUrls.map(getCloudinaryPublicId).filter(Boolean);

    if (publicIds.length) {
      // Check whether another product still uses these image URLs.
      const remainingItems = await Item.find({
        "variants.images.url": { $in: imageUrls },
      }).select("variants.images.url");

      const usedUrls = new Set(
        remainingItems.flatMap((remainingItem) =>
          remainingItem.variants.flatMap((variant) =>
            variant.images.map((image) => image.url),
          ),
        ),
      );

      // Delete only images that are not used by other products.
      const safeToDelete = publicIds.filter((publicId) => {
        const imageUrl = imageUrls.find(
          (url) => getCloudinaryPublicId(url) === publicId,
        );

        return imageUrl && !usedUrls.has(imageUrl);
      });

      const results = await Promise.allSettled(
        safeToDelete.map((publicId) =>
          cloudinary.uploader.destroy(publicId, {
            resource_type: "image",
          }),
        ),
      );

      results.forEach((result, index) => {
        if (result.status === "rejected") {
          console.error(
            `Cloudinary image deletion failed: ${safeToDelete[index]}`,
            result.reason,
          );
        }
      });
    }
  } catch (error) {
    // The product is already deleted; log cleanup errors without
    // reporting the successful database deletion as a failure.
    console.error("Cloudinary cleanup error:", error);
  }

  res.json({ message: "Item deleted" });
});

// POST /api/items/:id/variants  { color, color_hex, images, sizes }
exports.addVariant = asyncHandler(async (req, res) => {
  const item = await findItem(req.params.id);
  const data = pick(req.body, ["color", "color_hex", "images", "sizes"]);
  if (!data.color) throw new HttpError(400, "color is required");
  if (item.findVariant(data.color))
    throw new HttpError(409, `Variant "${data.color}" already exists`);

  item.variants.push(data);
  await item.save();
  res.status(201).json(item);
});

// PUT /api/items/:id/variants/:color  { color?, color_hex?, images?, sizes? }
exports.updateVariant = asyncHandler(async (req, res) => {
  const item = await findItem(req.params.id);
  const variant = item.findVariant(req.params.color);
  if (!variant)
    throw new HttpError(404, `Variant "${req.params.color}" not found`);

  variant.set(pick(req.body, ["color", "color_hex", "images", "sizes"]));
  await item.save();
  res.json(item);
});

// PUT /api/items/:id/stock  { color, size, stock } — sets the stock for one color/size.
exports.updateStock = asyncHandler(async (req, res) => {
  const { color, size } = req.body;
  const stock = Number(req.body.stock);
  if (!color || !size || !Number.isInteger(stock) || stock < 0) {
    throw new HttpError(
      400,
      "color, size and a non-negative whole number stock are required",
    );
  }

  const item = await findItem(req.params.id);
  const variant = item.findVariant(color);
  if (!variant) throw new HttpError(404, `Variant "${color}" not found`);

  const sizeKey = String(size).toUpperCase();
  const entry = variant.sizes.find((s) => s.size === sizeKey);
  if (entry) entry.stock = stock;
  else variant.sizes.push({ size: sizeKey, stock });

  await item.save();
  res.json(item);
});
