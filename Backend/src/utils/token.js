const jwt = require('jsonwebtoken');

// type is "user" (staff/admin) or "customer"; the auth middleware uses it to pick the model.
const signToken = (id, type) =>
  jwt.sign({ id, type }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

module.exports = { signToken };
