const bcrypt = require('bcryptjs');

// Shared by User and Customer: hashes `password` on save and hides it from JSON output.
module.exports = function passwordPlugin(schema) {
  schema.pre('save', async function () {
    if (!this.isModified('password')) return;
    this.password = await bcrypt.hash(this.password, 10);
  });

  schema.methods.matchPassword = function (candidate) {
    return bcrypt.compare(String(candidate), this.password);
  };

  schema.set('toJSON', {
    transform: (doc, ret) => {
      delete ret.password;
      delete ret.password_reset_token;
      delete ret.password_reset_expires;
      delete ret.password_changed_at;
      delete ret.__v;
      return ret;
    },
  });
};
