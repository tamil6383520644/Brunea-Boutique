const mongoose = require('mongoose');
const passwordPlugin = require('./plugins/password');

// Shop staff / admin accounts.
const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    mobile: { type: String, required: true, unique: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6, select: false },
    role: { type: String, enum: ['admin', 'staff'], default: 'staff' },
    status: { type: Boolean, default: true },
  },
  { timestamps: true }
);

userSchema.plugin(passwordPlugin);

module.exports = mongoose.model('User', userSchema);
