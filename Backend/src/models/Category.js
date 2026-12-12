const mongoose = require('mongoose');
const { slugify } = require('../utils/helpers');

const categorySchema = new mongoose.Schema(
  {
    category_name: { type: String, required: true, unique: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    image: String,
    is_active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Generate the slug from the name when one isn't supplied.
categorySchema.pre('validate', function () {
  if (!this.slug && this.category_name) this.slug = slugify(this.category_name);
});

module.exports = mongoose.model('Category', categorySchema);
