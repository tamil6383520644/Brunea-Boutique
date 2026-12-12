import { mediaUrl } from "../services/api";

const NEW_FOR_DAYS = 30;
const MONGO_ID = /^[a-f0-9]{24}$/i;

/** True for backend ids; old mock-data ids ("prod-3") saved in the browser are not. */
export const isItemId = (id) => MONGO_ID.test(String(id || ""));

const variantImages = (variant) => {
  const imgs = [...(variant.images || [])].sort((a, b) => Number(b.is_primary) - Number(a.is_primary));
  return imgs.map((i) => mediaUrl(i.url)).filter(Boolean);
};

/** Stock left for one color/size. Infinity = not tracked (made to order, or no sizes). */
export const stockFor = (product, color, size) => {
  if (product.madeToOrder || !product.variants.length) return Infinity;
  const variant = product.variants.find((v) => v.color === color);
  if (!variant) return 0;
  if (!variant.sizes.length) return Infinity;
  return variant.sizes.find((s) => s.size === size)?.stock ?? 0;
};

/** First color/size combination that can be bought (used by "Quick Add"). */
export const defaultSelection = (product) => {
  for (const v of product.variants) {
    if (!v.sizes.length) return { color: v.color, size: undefined };
    const size = v.sizes.find((s) => product.madeToOrder || s.stock > 0);
    if (size) return { color: v.color, size: size.size };
  }
  return null;
};

/**
 * Backend item → the product shape the storefront components use.
 * Works with partially populated items too (wishlist entries only carry a few fields).
 */
export function toProduct(item) {
  const variants = (item.variants || []).map((v) => ({
    color: v.color,
    hex: v.color_hex || null,
    images: variantImages(v),
    sizes: (v.sizes || []).map((s) => ({ size: s.size, stock: s.stock })),
  }));
  const images = [...new Set(variants.flatMap((v) => v.images))];
  const madeToOrder = item.availability === "made_to_order";
  const tracked = variants.flatMap((v) => v.sizes);
  const onSale = item.mrp > item.selling_price;

  return {
    id: item._id,
    name: item.title_name,
    description: item.description || "",
    fit: item.fit || "",
    category: item.category_id?.category_name || "",
    categorySlug: item.category_id?.slug || "",
    categoryId: item.category_id?._id || item.category_id || null,
    collection: item.collection_id?.collection_name
      ? { name: item.collection_id.collection_name, slug: item.collection_id.slug }
      : null,
    material: item.material_id?.material_name || "",
    price: item.mrp,
    discountPrice: onSale ? item.selling_price : null,
    sellingPrice: item.selling_price,
    images,
    variants,
    colors: variants.map((v) => v.color),
    sizes: item.available_sizes || [],
    availability: item.availability,
    madeToOrder,
    inStock: item.availability !== "out_of_stock" && item.is_active !== false,
    stockCount: madeToOrder || !tracked.length ? null : tracked.reduce((n, s) => n + s.stock, 0),
    rating: item.ratings_average || 0,
    reviewsCount: item.ratings_count || 0,
    isNew: item.createdAt ? Date.now() - new Date(item.createdAt).getTime() < NEW_FOR_DAYS * 864e5 : false,
    createdAt: item.createdAt,
  };
}
