const mongoose = require('mongoose');
const { slugify } = require('../utils/helpers');

// Marketing/theme grouping (Festive, Bridal, New Arrivals).
const collectionSchema = new mongoose.Schema(
  {
    collection_name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    banner_image: String,
    start_date: Date,
    end_date: Date,
    is_active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

collectionSchema.pre('validate', function () {
  if (!this.slug && this.collection_name) this.slug = slugify(this.collection_name);
  if (this.start_date && this.end_date && this.end_date < this.start_date) {
    this.invalidate('end_date', 'end_date must be after start_date');
  }
});

module.exports = mongoose.model('Collection', collectionSchema);
