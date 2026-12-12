const mongoose = require('mongoose');
const passwordPlugin = require('./plugins/password');

// Website users who place orders.
const customerSchema = new mongoose.Schema(
  {
    customer_name: { type: String, required: true, trim: true },
    customer_email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    customer_number: { type: String, required: true, unique: true, trim: true },
    password: { type: String, required: true, minlength: 6, select: false },
    is_verified: { type: Boolean, default: false },
    status: { type: Boolean, default: true },

    // Forgot password: only a SHA-256 hash of the emailed token is stored.
    password_reset_token: { type: String, select: false },
    password_reset_expires: { type: Date, select: false },
    // Logins (tokens) issued before this moment are rejected.
    password_changed_at: { type: Date, select: false },
  },
  { timestamps: true }
);

customerSchema.plugin(passwordPlugin);

// Changing the password (reset or profile) signs the customer out everywhere else.
customerSchema.pre('save', function () {
  if (this.isModified('password') && !this.isNew) {
    // 1 s earlier so a token issued right after the change is still valid.
    this.password_changed_at = new Date(Date.now() - 1000);
  }
});

module.exports = mongoose.model('Customer', customerSchema);
