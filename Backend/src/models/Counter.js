const mongoose = require('mongoose');

// Named sequences (e.g. "order_number"), incremented atomically with $inc.
const counterSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  seq: { type: Number, default: 0 },
});

module.exports = mongoose.model('Counter', counterSchema);
