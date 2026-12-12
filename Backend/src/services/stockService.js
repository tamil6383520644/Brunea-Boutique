const Item = require('../models/Item');

// Stock available for a color/size. Infinity means the item isn't stock-tracked
// (made to order, or no size-level stock defined for that variant).
const availableStock = (item, color, size) => {
  if (item.availability === 'made_to_order' || item.variants.length === 0) return Infinity;
  const variant = item.findVariant(color);
  if (!variant) return 0;
  if (variant.sizes.length === 0) return Infinity;
  const entry = variant.sizes.find((s) => s.size === size);
  return entry ? entry.stock : 0;
};

// Atomically change stock for one color/size. A negative delta only applies when
// enough stock remains, so concurrent orders can't oversell. Returns true on success.
const adjustStock = async (itemId, color, size, delta) => {
  const sizeFilter = { 's.size': size };
  if (delta < 0) sizeFilter['s.stock'] = { $gte: -delta };

  const result = await Item.updateOne(
    { _id: itemId },
    { $inc: { 'variants.$[v].sizes.$[s].stock': delta } },
    { arrayFilters: [{ 'v.color': color }, sizeFilter] }
  );
  return result.modifiedCount === 1;
};

module.exports = { availableStock, adjustStock };
