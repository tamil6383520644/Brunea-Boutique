const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Customer = require('../models/Customer');
const HttpError = require('../utils/HttpError');
const asyncHandler = require('../utils/asyncHandler');

// Resolves the bearer token to req.user (staff/admin) or req.customer.
// Returns the token type, or null when no token was sent.
const resolveToken = async (req) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return null;

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    throw new HttpError(401, 'Invalid or expired token');
  }

  if (decoded.type === 'user') {
    const user = await User.findById(decoded.id);
    if (!user || !user.status) throw new HttpError(401, 'Account not found or disabled');
    req.user = user;
  } else if (decoded.type === 'customer') {
    const customer = await Customer.findById(decoded.id).select('+password_changed_at');
    if (!customer || !customer.status) throw new HttpError(401, 'Account not found or blocked');
    if (customer.password_changed_at && decoded.iat * 1000 < customer.password_changed_at.getTime()) {
      throw new HttpError(401, 'Your password was changed. Please sign in again.');
    }
    req.customer = customer; // password_changed_at is stripped from JSON output
  } else {
    throw new HttpError(401, 'Invalid token');
  }
  return decoded.type;
};

const requireType = (expected, label) =>
  asyncHandler(async (req, res, next) => {
    const type = await resolveToken(req);
    if (!type) throw new HttpError(401, 'Not authorized, no token');
    if (type !== expected) throw new HttpError(403, `${label} account required`);
    next();
  });

// Customer (website user) routes.
const protectCustomer = requireType('customer', 'Customer');

// Back-office routes: any active admin or staff user.
const protectStaff = requireType('user', 'Staff');

// Must come after protectStaff.
const adminOnly = (req, res, next) => {
  if (req.user?.role === 'admin') return next();
  next(new HttpError(403, 'Admin access required'));
};

// Either a customer or a staff user.
const protectAny = asyncHandler(async (req, res, next) => {
  if (!(await resolveToken(req))) throw new HttpError(401, 'Not authorized, no token');
  next();
});

// Public routes that behave differently for logged-in callers (e.g. staff see inactive records).
const optionalAuth = asyncHandler(async (req, res, next) => {
  try {
    await resolveToken(req);
  } catch {
    // An invalid token on a public route is treated as anonymous.
  }
  next();
});

module.exports = { protectCustomer, protectStaff, adminOnly, protectAny, optionalAuth };
