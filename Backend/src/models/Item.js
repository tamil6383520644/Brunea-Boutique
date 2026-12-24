const mongoose = require("mongoose");

const SIZES = ["XS", "S", "M", "L", "XL", "XXL", "XXXL", "FREE SIZE"];

const imageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    is_primary: { type: Boolean, default: false },
    alt: String,
  },
  { _id: false },
);

const sizeStockSchema = new mongoose.Schema(
  {
    size: { type: String, enum: SIZES, required: true, uppercase: true },
    stock: { type: Number, default: 0, min: 0 },
    sku: String,
  },
  { _id: false },
);

const variantSchema = new mongoose.Schema(
  {
    color: { type: String, required: true, trim: true },
    color_hex: String,
    images: [imageSchema],
    sizes: [sizeStockSchema],
  },
  { _id: false },
);

const itemSchema = new mongoose.Schema(
  {
    category_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },
    collection_id: { type: mongoose.Schema.Types.ObjectId, ref: "Collection" },
    material_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Material",
      required: true,
    },

    title_name: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    fit: String,
    availability: {
      type: String,
      enum: ["in_stock", "made_to_order", "out_of_stock"],
      default: "in_stock",
    },

    // Pricing (prices are GST-inclusive)
    mrp: { type: Number, required: true, min: 0 },
    selling_price: { type: Number, required: true, min: 0 },
    discount_amount: { type: Number, default: 0 }, // auto-calculated
    discount_percentage: { type: Number, default: 0 }, // auto-calculated
    is_on_discount: { type: Boolean, default: false }, // auto-calculated
    tax_rate: { type: Number, default: 5, min: 0 }, // GST %

    available_sizes: [{ type: String, uppercase: true }],
    variants: [variantSchema],

    ratings_average: { type: Number, default: 0 },
    ratings_count: { type: Number, default: 0 },

    is_active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

itemSchema.index({ title_name: "text", description: "text" });
itemSchema.index({ category_id: 1, is_active: 1 });

itemSchema.pre("validate", function () {
  if (
    this.mrp != null &&
    this.selling_price != null &&
    this.selling_price > this.mrp
  ) {
    this.invalidate(
      "selling_price",
      "selling_price cannot be greater than mrp",
    );
  }
  const colors = this.variants.map((v) => v.color.toLowerCase());
  if (new Set(colors).size !== colors.length) {
    this.invalidate("variants", "Each variant must have a unique color");
  }
});

itemSchema.pre("save", function () {
  // Discount fields
  if (this.mrp && this.selling_price != null) {
    this.discount_amount = this.mrp - this.selling_price;
    this.discount_percentage = Math.round(
      (this.discount_amount / this.mrp) * 100,
    );
    this.is_on_discount = this.discount_amount > 0;
  }

  // When variants carry size-level stock, sizes and availability are derived from them.
  const sized = this.variants.filter((v) => v.sizes.length > 0);
  if (sized.length) {
    const sizes = new Set(sized.flatMap((v) => v.sizes.map((s) => s.size)));
    this.available_sizes = SIZES.filter((s) => sizes.has(s));

    if (this.availability !== "made_to_order") {
      const total = sized.reduce(
        (sum, v) => sum + v.sizes.reduce((n, s) => n + s.stock, 0),
        0,
      );
      this.availability = total > 0 ? "in_stock" : "out_of_stock";
    }
  }
});

itemSchema.methods.findVariant = function (color) {
  if (!color) return undefined;
  const wanted = String(color).toLowerCase();
  return this.variants.find((v) => v.color.toLowerCase() === wanted);
};

// Main photo for a color (falls back to any variant's photos); null when the item has none.
itemSchema.methods.primaryImage = function (color) {
  const own = this.findVariant(color)?.images;
  const images = own?.length ? own : this.variants.flatMap((v) => v.images);
  return (images.find((img) => img.is_primary) || images[0])?.url ?? null;
};

// Re-save items so the pre-save hook recalculates availability after stock changes.
itemSchema.statics.refreshAvailability = async function (ids) {
  for (const id of new Set(ids.map(String))) {
    const item = await this.findById(id);
    if (item) await item.save();
  }
};

itemSchema.statics.SIZES = SIZES;

module.exports = mongoose.model("Item", itemSchema);
