const { startOfLocalDay } = require('./timezone');

const getPagination = (query, defaultLimit = 20) => {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || defaultLimit, 1), 100);
  return { page, limit, skip: (page - 1) * limit };
};

const paged = (data, total, { page, limit }) => ({
  data,
  pagination: { page, limit, total, pages: Math.ceil(total / limit) },
});

// ?sort_by=<field>&order=asc|desc — only whitelisted fields; falls back to the given default.
const getSort = (query, allowed, fallback = { createdAt: -1 }) => {
  const field = String(query.sort_by || '');
  if (!allowed.includes(field)) return fallback;
  return { [field]: query.order === 'asc' ? 1 : -1, _id: 1 };
};

// ?created_from=YYYY-MM-DD&created_to=YYYY-MM-DD (both inclusive) on the given date field.
// Plain dates are whole days in the shop time zone; full ISO timestamps are used as given.
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

const dateRange = (query, field = 'createdAt') => {
  const range = {};
  const fromRaw = query.created_from ? String(query.created_from) : '';
  const toRaw = query.created_to ? String(query.created_to) : '';

  const from = DATE_ONLY.test(fromRaw) ? startOfLocalDay(fromRaw) : fromRaw && new Date(fromRaw);
  if (from && !Number.isNaN(from.getTime())) range.$gte = from;

  if (DATE_ONLY.test(toRaw)) {
    const [y, m, d] = toRaw.split('-').map(Number);
    const next = new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10);
    range.$lt = startOfLocalDay(next);
  } else if (toRaw) {
    const to = new Date(toRaw);
    if (!Number.isNaN(to.getTime())) range.$lte = to;
  }
  return Object.keys(range).length ? { [field]: range } : {};
};

// Lists that also serve dropdowns return a plain array unless the caller asks for a page.
const wantsPage = (query) => query.page !== undefined || query.limit !== undefined;

module.exports = { getPagination, paged, getSort, dateRange, wantsPage };
