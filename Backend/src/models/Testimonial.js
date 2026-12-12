const mongoose = require('mongoose');

// Customer quotes shown on the website (home page section and /testimonials).
const testimonialSchema = new mongoose.Schema(
  {
    customer_name: { type: String, required: true, trim: true, maxlength: 100 },
    designation: { type: String, trim: true, maxlength: 100 }, // e.g. "Bridal client", "Chennai"
    message: { type: String, required: true, trim: true, maxlength: 1000 },
    rating: { type: Number, default: 5, min: 1, max: 5 },
    image: { type: String, trim: true }, // avatar: "/uploads/…" or a full URL
    is_active: { type: Boolean, default: true },
    sort_order: { type: Number, default: 0 }, // lower numbers are shown first
  },
  { timestamps: true }
);

testimonialSchema.index({ is_active: 1, sort_order: 1, createdAt: -1 });

module.exports = mongoose.model('Testimonial', testimonialSchema);
