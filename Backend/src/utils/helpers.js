const mongoose = require('mongoose');

// Copy only the listed keys that are present in obj (used to whitelist request bodies).
const pick = (obj = {}, keys) =>
  keys.reduce((acc, key) => {
    if (obj[key] !== undefined) acc[key] = obj[key];
    return acc;
  }, {});

const slugify = (value) =>
  String(value)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

// Build a filter that matches either an ObjectId or a slug.
const idOrSlug = (value) =>
  mongoose.isValidObjectId(value) ? { _id: value } : { slug: String(value).toLowerCase() };

module.exports = { pick, slugify, escapeRegex, round2, idOrSlug };
