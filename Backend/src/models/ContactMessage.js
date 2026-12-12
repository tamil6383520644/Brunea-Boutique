const mongoose = require('mongoose');

// Messages sent from the website's contact form.
const contactMessageSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Enter a valid email address'],
    },
    phone: {
      type: String,
      trim: true,
      maxlength: 20,
      match: [/^\+?[0-9\s-]{10,18}$/, 'Enter a valid mobile number'],
    },
    subject: { type: String, required: true, trim: true, maxlength: 200 },
    message: { type: String, required: true, trim: true, maxlength: 5000 },
    is_read: { type: Boolean, default: false },
    read_at: Date,
  },
  { timestamps: true }
);

contactMessageSchema.index({ is_read: 1, createdAt: -1 });

module.exports = mongoose.model('ContactMessage', contactMessageSchema);
