// Base URL of the boutique backend (shared with the admin panel). The default "/api" is proxied
// to the backend by Vite in development; set VITE_API_URL in .env when the API is on another domain.
const API_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');

/** Uploaded images are stored as "/uploads/…" on the backend; other URLs are used as they are. */
export function mediaUrl(url) {
  if (!url) return null;
  if (!url.startsWith('/uploads/')) return url;
  try {
    return new URL(url, new URL(API_URL, window.location.origin)).href;
  } catch {
    return url;
  }
}

/** Error carrying the HTTP status (0 = network problem). */
export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const toQuery = (params = {}) => {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    qs.set(key, Array.isArray(value) ? value.join(',') : String(value));
  });
  const str = qs.toString();
  return str ? `?${str}` : '';
};

/**
 * JSON request to the backend. Resolves with the response body; throws ApiError whose
 * message is the backend's `message` (or a friendly fallback).
 */
export async function request(path, { method = 'GET', body, token, query } = {}) {
  let response;
  try {
    response = await fetch(`${API_URL}${path}${toQuery(query)}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(
      0,
      "We couldn't reach the server. Please check your connection and try again."
    );
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(response.status, data.message || 'Something went wrong. Please try again.');
  }
  return data;
}

export const postJson = (path, body, token) => request(path, { method: 'POST', body, token });

/** Contact form → saved as a message for the shop staff. */
export function sendContactMessage({ name, email, phone, subject, message, website }) {
  return postJson('/contact', { name, email, phone, subject, message, website });
}

// ---------------------------------------------------------------------------
// Customer accounts

export const customerApi = {
  register: ({ name, email, mobile, password, confirmPassword }) =>
    postJson('/customers/register', {
      customer_name: name,
      customer_email: email,
      customer_number: mobile,
      password,
      confirm_password: confirmPassword,
    }),

  login: ({ email, password }) => postJson('/customers/login', { customer_email: email, password }),

  me: (token) => request('/customers/me', { token }),

  // { customer_name?, customer_email?, customer_number?, password?, current_password? }
  update: (token, body) => request('/customers/me', { method: 'PUT', body, token }),

  forgotPassword: (email) => postJson('/customers/forgot-password', { customer_email: email }),

  resetPassword: ({ token, password, confirmPassword }) =>
    postJson('/customers/reset-password', { token, password, confirm_password: confirmPassword }),
};

// ---------------------------------------------------------------------------
// Catalogue (public)

export const catalogApi = {
  // { category, collection, min_price, max_price, size, color, min_rating, on_discount, availability, search, sort, page, limit }
  items: (query) => request('/items', { query }),
  item: (id) => request(`/items/${encodeURIComponent(id)}`),
  filters: () => request('/items/filters'),
  categories: () => request('/categories'),
  collections: () => request('/collections'),
  collection: (slug) => request(`/collections/${encodeURIComponent(slug)}`),
  reviews: (itemId, query) => request(`/reviews/item/${encodeURIComponent(itemId)}`, { query }),
  offers: () => request('/coupons/public'),
  testimonials: (limit) => request('/testimonials/public', { query: { limit } }),
};

// ---------------------------------------------------------------------------
// Pre-register: reserve pieces that are not in stock yet (limited count per item)

export const preRegisterApi = {
  // { banner: true, collection, limit } — only items that still have slots left
  items: (query) => request('/pre-register/items/public', { query }),
  // One item, also when sold out or closed (is_open tells which)
  item: (id) => request(`/pre-register/items/public/${encodeURIComponent(id)}`),
  mine: (token) => request('/pre-register/mine', { token }),
  create: (token, { itemId, qty, color, size, notes }) =>
    request('/pre-register', {
      method: 'POST',
      token,
      body: { item_id: itemId, qty, color, size, notes },
    }),
  cancel: (token, id) => request(`/pre-register/mine/${id}/cancel`, { method: 'PUT', token }),
};

// ---------------------------------------------------------------------------
// Shopping (signed-in customer)

export const cartApi = {
  get: (token) => request('/cart', { token }),
  add: (token, { itemId, color, size, qty }) =>
    request('/cart', { method: 'POST', token, body: { item_id: itemId, color, size, qty } }),
  update: (token, lineId, body) => request(`/cart/${lineId}`, { method: 'PUT', token, body }),
  remove: (token, lineId) => request(`/cart/${lineId}`, { method: 'DELETE', token }),
  applyCoupon: (token, code) =>
    request('/cart/apply-coupon', { method: 'POST', token, body: { code } }),
  removeCoupon: (token) => request('/cart/remove-coupon', { method: 'DELETE', token }),
};

/** Coupon check for guests: items = [{ item_id, qty }]. */
export const validateCoupon = (code, items) => postJson('/coupons/validate', { code, items });

export const wishlistApi = {
  list: (token) => request('/wishlist', { token }),
  add: (token, itemId, color) =>
    request('/wishlist', { method: 'POST', token, body: { item_id: itemId, color } }),
  remove: (token, itemId) => request(`/wishlist/${itemId}`, { method: 'DELETE', token }),
};

export const addressApi = {
  list: (token) => request('/addresses', { token }),
  create: (token, body) => request('/addresses', { method: 'POST', token, body }),
  update: (token, id, body) => request(`/addresses/${id}`, { method: 'PUT', token, body }),
  remove: (token, id) => request(`/addresses/${id}`, { method: 'DELETE', token }),
  setDefault: (token, id) => request(`/addresses/${id}/default`, { method: 'PUT', token }),
};

// 0 cash on delivery, 1 UPI, 2 NEFT, 3 bank transfer (same codes as the backend)
export const PAYMENT_MODES = [
  { value: 0, label: 'UPI & QR Scan', icon: 'bi-phone', disabled: false },
  { value: 1, label: 'Cash on Delivery', icon: 'bi-cash-coin', disabled: true  },
  // { value: 2, label: 'NEFT', icon: 'bi-bank' },
  { value: 2, label: 'Bank Transfer', icon: 'bi-building', disabled: true  },
];
export const paymentModeLabel = (mode) => PAYMENT_MODES.find((m) => m.value === mode)?.label ?? '—';

export const orderApi = {
  place: (token, { addressId, mode, transactionRef }) =>
    request('/orders', {
      method: 'POST',
      token,
      body: {
        address_id: addressId,
        mode_of_payment: mode,
        transaction_ref: transactionRef || undefined,
      },
    }),
  mine: (token, query) => request('/orders/my', { token, query }),
  get: (token, id) => request(`/orders/${id}`, { token }),
  history: (token, id) => request(`/order-history/${id}`, { token }),
  cancel: (token, id, reason) =>
    request(`/orders/${id}/cancel`, { method: 'PUT', token, body: { reason } }),
  // Retry or change a pending payment (e.g. after a failed UPI payment).
  pay: (token, id, { mode, transactionRef }) =>
    postJson(
      '/payments/create',
      { order_id: id, mode_of_payment: mode, transaction_ref: transactionRef || undefined },
      token
    ),
};

export const reviewApi = {
  // { order_id, order_item_id, rating, title?, comment }
  create: (token, body) => postJson('/reviews', body, token),
  mine: (token, orderId) => request('/reviews/my', { token, query: { order_id: orderId } }),
};
