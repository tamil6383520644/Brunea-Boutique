const HttpError = require('./HttpError');

// Staff can access any record; customers only records that belong to them.
const assertOwnerOrStaff = (req, customerId) => {
  if (req.user) return;
  const ownerId = customerId?._id ?? customerId;
  if (req.customer && String(ownerId) === String(req.customer._id)) return;
  throw new HttpError(403, 'You do not have access to this resource');
};

module.exports = { assertOwnerOrStaff };
