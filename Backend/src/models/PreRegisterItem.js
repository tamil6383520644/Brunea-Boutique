const mongoose = require("mongoose");

// Same shape as a product's photos and colors (models/Item.js), without per-size stock:
// pre-register slots are counted for the item as a whole.
const imageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, trim: true },
    is_primary: { type: Boolean, default: false },
    alt: String,
  },
  { _id: false },
);

const variantSchema = new mongoose.Schema(
  {
    color: { type: String, required: true, trim: true },
    color_hex: String,
    images: [imageSchema],
  },
  { _id: false },
);

// A piece that is not in stock yet: customers reserve one of a limited number of slots
// and staff send it when the stock arrives. Hidden from the website once every slot is taken.
const preRegisterItemSchema = new mongoose.Schema(
  {
    title_name: { type: String, required: true, trim: true, maxlength: 150 },
    description: { type: String, trim: true, maxlength: 2000 },
    collection_id: { type: mongoose.Schema.Types.ObjectId, ref: "Collection" },
    images: [{ type: String, trim: true }], // "/uploads/…" or full URLs; used when no color has photos
    variants: [variantSchema], // colors the customer can choose; empty = one color
    sizes: [{ type: String, trim: true, uppercase: true }], // empty = one size / FREE SIZE

    mrp: { type: Number, min: 0 },
    price: { type: Number, required: true, min: 0 }, // GST-inclusive

    total_slots: { type: Number, required: true, min: 1 }, // how many pieces can be reserved
    booked_count: { type: Number, default: 0, min: 0 }, // maintained by the booking service
    max_per_customer: { type: Number, default: 2, min: 1 },

    expected_date: Date, // when the stock is expected
    closes_at: Date, // last moment to pre-register (optional)

    show_in_banner: { type: Boolean, default: false }, // featured in the home page banner
    is_active: { type: Boolean, default: true },
    sort_order: { type: Number, default: 0 }, // lower numbers are shown first
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

preRegisterItemSchema.virtual("remaining").get(function () {
  return Math.max((this.total_slots || 0) - (this.booked_count || 0), 0);
});

// Main photo: the first color's main photo, else the first plain image.
preRegisterItemSchema.virtual("cover").get(function () {
  const photos = (this.variants || []).flatMap((v) => v.images || []);
  return (
    (photos.find((img) => img.is_primary) || photos[0])?.url ||
    this.images?.[0] ||
    null
  );
});

preRegisterItemSchema.methods.findVariant = function (color) {
  if (!color) return undefined;
  const wanted = String(color).toLowerCase();
  return this.variants.find((v) => v.color.toLowerCase() === wanted);
};

preRegisterItemSchema.pre("validate", function () {
  if (this.mrp != null && this.price != null && this.price > this.mrp) {
    this.invalidate("price", "price cannot be greater than mrp");
  }
  const colors = this.variants.map((v) => v.color.toLowerCase());
  if (new Set(colors).size !== colors.length) {
    this.invalidate("variants", "Each color can be added only once");
  }
  if (this.total_slots != null && this.total_slots < this.booked_count) {
    this.invalidate(
      "total_slots",
      `total_slots cannot be less than the ${this.booked_count} already booked`,
    );
  }
});

preRegisterItemSchema.index({ is_active: 1, sort_order: 1, createdAt: -1 });

module.exports = mongoose.model("PreRegisterItem", preRegisterItemSchema);
