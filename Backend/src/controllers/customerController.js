const crypto = require('crypto');
const Customer = require('../models/Customer');
const Address = require('../models/Address');
const Order = require('../models/Order');
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/HttpError');
const { pick, escapeRegex } = require('../utils/helpers');
const { getPagination, paged, getSort, dateRange } = require('../utils/pagination');
const { signToken } = require('../utils/token');
const { sendMail } = require('../utils/mailer');

const MIN_PASSWORD = 6;

// Password + confirm_password must be present, long enough and equal.
const checkNewPassword = (password, confirm) => {
  if (!password) throw new HttpError(400, 'Password is required');
  if (String(password).length < MIN_PASSWORD) {
    throw new HttpError(400, `Password must be at least ${MIN_PASSWORD} characters`);
  }
  if (confirm === undefined || confirm === '') throw new HttpError(400, 'Please confirm your password');
  if (String(password) !== String(confirm)) throw new HttpError(400, 'Passwords do not match');
};

// POST /api/customers/register  { customer_name, customer_email, customer_number, password, confirm_password }
exports.register = asyncHandler(async (req, res) => {
  const data = pick(req.body, ['customer_name', 'customer_email', 'customer_number', 'password']);
  if (!data.customer_name || !data.customer_email || !data.customer_number) {
    throw new HttpError(400, 'Name, email and mobile number are required');
  }
  checkNewPassword(data.password, req.body.confirm_password);

  const customer = await Customer.create(data);
  res.status(201).json({ customer, token: signToken(customer._id, 'customer') });
});

// ----------------------------------------------------------------------
// Forgot / reset password

const RESET_TTL_MIN = Number(process.env.RESET_TOKEN_TTL_MINUTES) || 30;
const hashToken = (token) => crypto.createHash('sha256').update(String(token)).digest('hex');

// At most 5 reset emails per IP per 15 minutes (in memory; resets on restart).
const resetHits = new Map();
const tooManyResets = (ip) => {
  const now = Date.now();
  const hits = (resetHits.get(ip) || []).filter((t) => now - t < 15 * 60 * 1000);
  hits.push(now);
  resetHits.set(ip, hits);
  if (resetHits.size > 10000) resetHits.clear();
  return hits.length > 5;
};

// Same reply whether or not the email exists, so the form can't be used to find accounts.
const RESET_SENT = 'If an account exists for that email, a password reset link has been sent.';

// POST /api/customers/forgot-password  { customer_email }
exports.forgotPassword = asyncHandler(async (req, res) => {
  const email = String(req.body.customer_email || '').toLowerCase().trim();
  if (!email) throw new HttpError(400, 'Email is required');
  if (tooManyResets(req.ip)) throw new HttpError(429, 'Too many requests. Please try again in a few minutes.');

  const customer = await Customer.findOne({ customer_email: email });
  if (customer && customer.status) {
    const token = crypto.randomBytes(32).toString('hex');
    customer.password_reset_token = hashToken(token);
    customer.password_reset_expires = new Date(Date.now() + RESET_TTL_MIN * 60 * 1000);
    await customer.save();

    const base = (process.env.STOREFRONT_URL || 'http://localhost:3000').replace(/\/+$/, '');
    const link = `${base}/reset-password?token=${token}`;
    try {
      await sendMail({
        to: customer.customer_email,
        subject: 'Reset your password',
        text:
          `Hi ${customer.customer_name},\n\n` +
          `We received a request to reset your password. Open this link to choose a new one:\n${link}\n\n` +
          `The link expires in ${RESET_TTL_MIN} minutes. If you didn't ask for this, you can ignore this email.`,
      });
    } catch (err) {
      // Don't reveal delivery problems to the requester; log them for the shop.
      console.error('[mail] password reset email failed:', err.message);
    }
  }

  res.json({ message: RESET_SENT });
});

// POST /api/customers/reset-password  { token, password, confirm_password }
exports.resetPassword = asyncHandler(async (req, res) => {
  const { token, password, confirm_password: confirm } = req.body;
  if (!token) throw new HttpError(400, 'Reset token is required');
  checkNewPassword(password, confirm);

  const customer = await Customer.findOne({
    password_reset_token: hashToken(token),
    password_reset_expires: { $gt: new Date() },
  }).select('+password +password_reset_token +password_reset_expires');
  if (!customer) throw new HttpError(400, 'This reset link is invalid or has expired. Please request a new one.');
  if (!customer.status) throw new HttpError(403, 'This account has been blocked');

  customer.password = password;
  customer.password_reset_token = undefined;
  customer.password_reset_expires = undefined;
  await customer.save(); // also signs out other sessions (password_changed_at)

  res.json({
    message: 'Your password has been reset.',
    customer,
    token: signToken(customer._id, 'customer'),
  });
});

// POST /api/customers/login  { customer_email | customer_number, password }
exports.login = asyncHandler(async (req, res) => {
  const { customer_email, customer_number, password } = req.body;
  if ((!customer_email && !customer_number) || !password) {
    throw new HttpError(400, 'Email or mobile number, and password are required');
  }

  const filter = customer_email
    ? { customer_email: String(customer_email).toLowerCase().trim() }
    : { customer_number: String(customer_number).trim() };
  const customer = await Customer.findOne(filter).select('+password');
  if (!customer || !(await customer.matchPassword(password))) {
    throw new HttpError(401, 'Invalid credentials');
  }
  if (!customer.status) throw new HttpError(403, 'This account has been blocked');

  res.json({ customer, token: signToken(customer._id, 'customer') });
});

// GET /api/customers/me
exports.getMe = asyncHandler(async (req, res) => {
  res.json(req.customer);
});

// PUT /api/customers/me  — changing the password requires current_password.
exports.updateMe = asyncHandler(async (req, res) => {
  const customer = await Customer.findById(req.customer._id).select('+password');
  const data = pick(req.body, ['customer_name', 'customer_email', 'customer_number']);

  if (req.body.password) {
    if (!req.body.current_password || !(await customer.matchPassword(req.body.current_password))) {
      throw new HttpError(400, 'current_password is incorrect');
    }
    data.password = req.body.password;
  }

  if (data.customer_email && data.customer_email.toLowerCase().trim() !== customer.customer_email) {
    data.is_verified = false;
  }

  customer.set(data);
  await customer.save();
  res.json(customer);
});

// GET /api/customers?search=&status=&created_from=&created_to=&sort_by=&order=
exports.getCustomers = asyncHandler(async (req, res) => {
  const pg = getPagination(req.query);
  const filter = dateRange(req.query);
  if (req.query.status !== undefined) filter.status = req.query.status === 'true';
  if (req.query.search) {
    const rx = new RegExp(escapeRegex(req.query.search), 'i');
    filter.$or = [{ customer_name: rx }, { customer_email: rx }, { customer_number: rx }];
  }

  const [customers, total] = await Promise.all([
    Customer.find(filter).sort(
      getSort(req.query, ['customer_name', 'customer_email', 'customer_number', 'status', 'createdAt'])
    ).skip(pg.skip).limit(pg.limit),
    Customer.countDocuments(filter),
  ]);

  const stats = await orderStats(customers.map((c) => c._id));
  res.json(paged(customers.map((c) => ({ ...c.toJSON(), ...statsFor(stats, c._id) })), total, pg));
});

// GET /api/customers/:id — profile, addresses and order totals (staff).
exports.getCustomer = asyncHandler(async (req, res) => {
  const customer = await Customer.findById(req.params.id);
  if (!customer) throw new HttpError(404, 'Customer not found');
  const [addresses, stats] = await Promise.all([
    Address.find({ customer_id: customer._id }).sort({ is_default: -1, createdAt: 1 }),
    orderStats([customer._id]),
  ]);
  res.json({ ...customer.toJSON(), ...statsFor(stats, customer._id), addresses });
});

// Orders per customer; cancelled/returned orders don't count towards the amount spent.
const orderStats = (customerIds) =>
  Order.aggregate([
    { $match: { customer_id: { $in: customerIds } } },
    {
      $group: {
        _id: '$customer_id',
        orders_count: { $sum: 1 },
        total_spent: {
          $sum: { $cond: [{ $in: ['$order_status', ['cancelled', 'returned']] }, 0, '$grand_total'] },
        },
        last_order_at: { $max: '$createdAt' },
      },
    },
  ]);

const statsFor = (stats, id) => {
  const s = stats.find((x) => x._id.equals(id));
  return {
    orders_count: s?.orders_count ?? 0,
    total_spent: s?.total_spent ?? 0,
    last_order_at: s?.last_order_at ?? null,
  };
};

// PUT /api/customers/:id/status  { status: true | false }
exports.updateStatus = asyncHandler(async (req, res) => {
  if (typeof req.body.status !== 'boolean') throw new HttpError(400, 'status must be true or false');

  const customer = await Customer.findByIdAndUpdate(
    req.params.id,
    { status: req.body.status },
    { new: true }
  );
  if (!customer) throw new HttpError(404, 'Customer not found');
  res.json(customer);
});
