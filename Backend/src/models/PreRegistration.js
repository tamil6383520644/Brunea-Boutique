const mongoose = require('mongoose');

const STATUSES = ['pending', 'confirmed', 'arrived', 'delivered', 'cancelled'];

// One customer's reservation of a pre-register item.
// pending → confirmed (shop accepted) → arrived (stock received) → delivered; cancelled frees the slots.
const preRegistrationSchema = new mongoose.Schema(
  {
    item_id: { type: mongoose.Schema.Types.ObjectId, ref: 'PreRegisterItem', required: true },
    customer_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },

    qty: { type: Number, required: true, min: 1 },
    color: { type: String, trim: true },
    size: { type: String, trim: true, uppercase: true },
    notes: { type: String, trim: true, maxlength: 500 },

    // Snapshots, so the record still reads correctly if the item or account changes.
    title_name: { type: String, required: true },
    price: { type: Number, required: true },
    contact_name: { type: String, required: true },
    contact_mobile: { type: String, required: true },

    status: { type: String, enum: STATUSES, default: 'pending' },
    staff_note: { type: String, trim: true, maxlength: 500 },
    cancelled_at: Date,
  },
  { timestamps: true }
);

preRegistrationSchema.index({ item_id: 1, status: 1 });
preRegistrationSchema.index({ customer_id: 1, createdAt: -1 });

preRegistrationSchema.statics.STATUSES = STATUSES;

module.exports = mongoose.model('PreRegistration', preRegistrationSchema);
