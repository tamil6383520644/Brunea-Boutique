const mongoose = require('mongoose');

const materialSchema = new mongoose.Schema(
  {
    material_name: { type: String, required: true, unique: true, trim: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Material', materialSchema);
