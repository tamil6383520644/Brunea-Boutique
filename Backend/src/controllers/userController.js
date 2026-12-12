const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/HttpError');
const { pick, escapeRegex } = require('../utils/helpers');
const { getPagination, paged, getSort, dateRange } = require('../utils/pagination');
const { signToken } = require('../utils/token');

const FIELDS = ['name', 'mobile', 'email', 'password', 'role', 'status'];

// POST /api/users/login  { email | mobile, password }
exports.login = asyncHandler(async (req, res) => {
  const { email, mobile, password } = req.body;
  if ((!email && !mobile) || !password) {
    throw new HttpError(400, 'Email or mobile, and password are required');
  }

  const filter = email ? { email: String(email).toLowerCase().trim() } : { mobile: String(mobile).trim() };
  const user = await User.findOne(filter).select('+password');
  if (!user || !(await user.matchPassword(password))) throw new HttpError(401, 'Invalid credentials');
  if (!user.status) throw new HttpError(403, 'This account is disabled');

  res.json({ user, token: signToken(user._id, 'user') });
});

// GET /api/users/me — the signed-in staff/admin account.
exports.getMe = asyncHandler(async (req, res) => {
  res.json(req.user);
});

// POST /api/users
exports.createUser = asyncHandler(async (req, res) => {
  const user = await User.create(pick(req.body, FIELDS));
  res.status(201).json(user);
});

// GET /api/users?search=&role=&status=&created_from=&created_to=&sort_by=&order=
exports.getUsers = asyncHandler(async (req, res) => {
  const pg = getPagination(req.query);
  const filter = dateRange(req.query);
  if (req.query.role) filter.role = String(req.query.role);
  if (req.query.status !== undefined) filter.status = req.query.status === 'true';
  if (req.query.search) {
    const rx = new RegExp(escapeRegex(req.query.search), 'i');
    filter.$or = [{ name: rx }, { email: rx }, { mobile: rx }];
  }

  const [users, total] = await Promise.all([
    User.find(filter).sort(getSort(req.query, ['name', 'email', 'mobile', 'role', 'status', 'createdAt'])).skip(pg.skip).limit(pg.limit),
    User.countDocuments(filter),
  ]);
  res.json(paged(users, total, pg));
});

const findUser = async (id) => {
  const user = await User.findById(id);
  if (!user) throw new HttpError(404, 'User not found');
  return user;
};

// GET /api/users/:id
exports.getUser = asyncHandler(async (req, res) => {
  res.json(await findUser(req.params.id));
});

// PUT /api/users/:id
exports.updateUser = asyncHandler(async (req, res) => {
  const user = await findUser(req.params.id);
  const data = pick(req.body, FIELDS);

  const isSelf = user._id.equals(req.user._id);
  if (isSelf && ((data.role && data.role !== 'admin') || data.status === false)) {
    throw new HttpError(400, 'You cannot demote or disable your own account');
  }

  user.set(data);
  await user.save();
  res.json(user);
});

// DELETE /api/users/:id — deactivates rather than deletes, so history keeps its references.
exports.deleteUser = asyncHandler(async (req, res) => {
  const user = await findUser(req.params.id);
  if (user._id.equals(req.user._id)) throw new HttpError(400, 'You cannot deactivate your own account');

  user.status = false;
  await user.save();
  res.json({ message: 'User deactivated', user });
});
