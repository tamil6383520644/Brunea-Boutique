// Test data covering every storefront and dashboard scenario.
//
//   npm run seed         remove previous seed data, then create it again
//   npm run seed:clean   only remove the seed data
//
// Seed records are recognisable and are the only ones touched:
//   - staff users, customers and contact messages use emails ending in @seed.boutique.test
//   - items are matched by the titles in ITEMS, coupons by the codes in COUPONS
// Categories, collections and materials are reused when they already exist (by name or slug)
// and are never deleted. Orders go through the real order service, so stock, coupon usage,
// GST, payments, deliveries and order history are all consistent; dates are then moved into
// the past so the dashboard charts have several months of data.
require('dotenv').config();
const mongoose = require('mongoose');

const User = require('../src/models/User');
const Customer = require('../src/models/Customer');
const Address = require('../src/models/Address');
const Category = require('../src/models/Category');
const Collection = require('../src/models/Collection');
const Material = require('../src/models/Material');
const Item = require('../src/models/Item');
const Cart = require('../src/models/Cart');
const Wishlist = require('../src/models/Wishlist');
const Coupon = require('../src/models/Coupon');
const CouponUsage = require('../src/models/CouponUsage');
const Order = require('../src/models/Order');
const OrderHistory = require('../src/models/OrderHistory');
const Payment = require('../src/models/Payment');
const Delivery = require('../src/models/Delivery');
const Review = require('../src/models/Review');
const ContactMessage = require('../src/models/ContactMessage');
const { placeOrder, changeOrderStatus } = require('../src/services/orderService');
const { evaluateCoupon } = require('../src/services/couponService');

const DOMAIN = 'seed.boutique.test';
const PASSWORD = 'Test@123';
const DAY = 24 * 60 * 60 * 1000;
const now = Date.now();
const daysAgo = (d) => new Date(now - d * DAY);
const daysAhead = (d) => new Date(now + d * DAY);

const img = (id) => `https://images.unsplash.com/${id}?w=900&h=1150&fit=crop&q=80&auto=format`;
const PHOTOS = {
  saree1: 'photo-1583391733956-6c78276477e2',
  saree2: 'photo-1610030469983-98e550d6193c',
  saree3: 'photo-1595777457583-95e059d581b8',
  saree4: 'photo-1515372039744-b8f02a3ae446',
  lehenga1: 'photo-1724856604254-f7cf4e9c8f72',
  lehenga2: 'photo-1509631179647-0177331693ae',
  suit1: 'photo-1496747611176-843222e1e57c',
  suit2: 'photo-1551163943-3f6a855d1153',
  bridal1: 'photo-1769500804057-ca1391bf4617',
  bridal2: 'photo-1485462537746-965f33f7f6a7',
  party1: 'photo-1544022613-e87ca75a784a',
  party2: 'photo-1515347619252-60a4bf4fff4f',
  jewel1: 'photo-1591369822096-ffd140ec948f',
  jewel2: 'photo-1543163521-1bf539c55dd2',
};
const images = (...keys) => keys.map((k, i) => ({ url: img(PHOTOS[k]), is_primary: i === 0, alt: `View ${i + 1}` }));
const stock = (obj) => Object.entries(obj).map(([size, qty]) => ({ size, stock: qty }));

// ---------------------------------------------------------------------------
// Catalogue

const CATEGORIES = [
  { key: 'sarees', category_name: 'Sarees', slug: 'sarees', image: img(PHOTOS.saree2) },
  { key: 'lehengas', category_name: 'Lehengas', slug: 'lehengas', image: img(PHOTOS.lehenga2) },
  { key: 'suits', category_name: 'Salwar Suits', slug: 'salwar-suits', image: img(PHOTOS.suit1) },
  { key: 'kurtis', category_name: 'Kurtis', slug: 'kurtis', image: img(PHOTOS.suit2) },
  { key: 'jewellery', category_name: 'Jewellery', slug: 'jewellery', image: img(PHOTOS.jewel1) },
  // Inactive: hidden from the website's category lists, visible in the dashboard.
  { key: 'dupattas', category_name: 'Dupattas', slug: 'dupattas', image: img(PHOTOS.party2), is_active: false },
];

const COLLECTIONS = [
  { key: 'bridal', collection_name: 'Bridal Collections', slug: 'bridal-collections', banner_image: img(PHOTOS.bridal1) },
  { key: 'festive', collection_name: 'Festive Collection', slug: 'festive-collection', banner_image: img(PHOTOS.party1) },
  { key: 'new', collection_name: 'New Arrivals', slug: 'new-arrivals', banner_image: img(PHOTOS.suit2) },
  // Dashboard collection states: scheduled, ended, inactive.
  {
    key: 'scheduled', collection_name: 'Wedding Season Preview', slug: 'wedding-season-preview',
    banner_image: img(PHOTOS.bridal2), start_date: daysAhead(20), end_date: daysAhead(80),
  },
  {
    key: 'ended', collection_name: 'Summer Clearance 2026', slug: 'summer-clearance-2026',
    banner_image: img(PHOTOS.saree4), start_date: daysAgo(120), end_date: daysAgo(10),
  },
  { key: 'archived', collection_name: 'Archived Capsule', slug: 'archived-capsule', is_active: false },
];

const MATERIALS = ['Silk', 'Banarasi Silk', 'Georgette', 'Chiffon', 'Net', 'Cotton', 'Pure Cotton', 'Linen', 'Brass Alloy'];

// Each item covers a storefront case: discounts, several colors, per-size stock,
// low stock, sold out, made to order, untracked stock (no sizes) and inactive.
const ITEMS = [
  {
    key: 'kanjivaram', title_name: 'Kanjivaram Silk Saree — Emerald Zari', category: 'sarees', collection: 'festive', material: 'Silk',
    description: 'Woven on traditional looms with pure mulberry silk, finished with an intricate zari border that catches light with every drape. Comes with an unstitched blouse piece.',
    fit: 'Saree 5.5 m + blouse 0.8 m; size = blouse size', mrp: 18999, selling_price: 15999,
    variants: [
      { color: 'Emerald', color_hex: '#0f6b4e', images: images('saree2', 'saree1'), sizes: stock({ S: 5, M: 8, L: 6, XL: 2 }) },
      { color: 'Maroon', color_hex: '#6b1029', images: images('saree1', 'saree2'), sizes: stock({ M: 4, L: 3 }) },
    ],
  },
  {
    key: 'banarasi', title_name: 'Banarasi Handloom Saree — Regal Gold', category: 'sarees', collection: 'bridal', material: 'Banarasi Silk',
    description: 'A heritage Banarasi weave featuring hand-worked gold zari motifs, passed down through generations of master artisans in Varanasi.',
    fit: 'Saree 6 m with blouse piece', mrp: 24500, selling_price: 24500,
    variants: [{ color: 'Gold', color_hex: '#c9a15a', images: images('saree3', 'saree4'), sizes: stock({ S: 3, M: 5, L: 4 }) }],
  },
  {
    key: 'organza', title_name: 'Organza Sequin Saree — Ivory Bloom', category: 'sarees', collection: 'new', material: 'Net',
    description: 'Delicate hand-embellished sequin work on flowing organza, striking the perfect balance between ethereal and statement-making.',
    mrp: 12999, selling_price: 9999, // low stock: 3 pieces in total
    variants: [{ color: 'Ivory', color_hex: '#f5f0e6', images: images('saree4', 'saree3'), sizes: stock({ M: 2, L: 1 }) }],
  },
  {
    key: 'chiffon', title_name: 'Chiffon Party Saree — Champagne Shimmer', category: 'sarees', collection: 'festive', material: 'Chiffon',
    description: 'Featherlight chiffon with all-over shimmer embroidery, designed to move beautifully across the dance floor.',
    mrp: 8999, selling_price: 6999, // sold out
    variants: [{ color: 'Champagne', color_hex: '#e8d3a9', images: images('party1', 'party2'), sizes: stock({ S: 0, M: 0, L: 0 }) }],
  },
  {
    key: 'paithani', title_name: 'Paithani Silk Saree — Peacock Blue', category: 'sarees', collection: 'festive', material: 'Silk',
    description: 'Handwoven Paithani with a peacock pallu in real zari. Each saree takes six weeks on the loom.',
    mrp: 28999, selling_price: 22999,
    variants: [{ color: 'Peacock Blue', color_hex: '#0b5c7a', images: images('saree1', 'saree3'), sizes: stock({ S: 2, M: 3, L: 2 }) }],
  },
  {
    key: 'bridalLehenga', title_name: 'Bridal Zardozi Lehenga — Crimson Gold', category: 'lehengas', collection: 'bridal', material: 'Silk',
    description: 'A bridal centerpiece finished with hand-embroidered zardozi work, layered dupatta, and a fitted blouse for a regal silhouette.',
    fit: 'Semi-stitched; free alteration within 2 sizes', mrp: 68000, selling_price: 59999,
    variants: [
      { color: 'Crimson', color_hex: '#a4161a', images: images('bridal1', 'bridal2'), sizes: stock({ S: 2, M: 3, L: 2 }) },
      { color: 'Maroon', color_hex: '#6b1029', images: images('bridal2', 'bridal1'), sizes: stock({ M: 1 }) },
    ],
  },
  {
    key: 'mirrorLehenga', title_name: 'Mirror Work Lehenga — Dusty Rose', category: 'lehengas', collection: 'festive', material: 'Georgette',
    description: 'Dusty rose lehenga adorned with hand-placed mirror work, designed to catch candlelight at every twirl.',
    mrp: 32000, selling_price: 27500,
    variants: [
      { color: 'Dusty Rose', color_hex: '#c98b93', images: images('lehenga2', 'lehenga1'), sizes: stock({ XS: 2, S: 4, M: 5, L: 3 }) },
      { color: 'Mint', color_hex: '#98d7c2', images: images('lehenga1', 'lehenga2'), sizes: stock({ S: 2, M: 2 }) },
    ],
  },
  {
    key: 'velvetLehenga', title_name: 'Velvet Party Lehenga — Midnight Wine', category: 'lehengas', collection: 'new', material: 'Net',
    description: 'Deep wine velvet lehenga with gold thread embroidery, made for winter wedding season and evening celebrations. Stitched to your measurements.',
    fit: 'Made to order in 3 weeks', mrp: 38500, selling_price: 38500, availability: 'made_to_order',
    variants: [{ color: 'Midnight Wine', color_hex: '#3d0f1e', images: images('party2', 'party1'), sizes: stock({ S: 0, M: 0, L: 0, XL: 0 }) }],
  },
  {
    key: 'chikankari', title_name: 'Chikankari Salwar Suit — Powder Blue', category: 'suits', collection: 'new', material: 'Cotton',
    description: 'Traditional Lucknawi chikankari hand-embroidery on breathable cotton — effortless elegance for daytime celebrations.',
    fit: 'Regular fit, 3-piece set', mrp: 6499, selling_price: 5199,
    variants: [
      { color: 'Powder Blue', color_hex: '#a7c7e7', images: images('suit1', 'suit2'), sizes: stock({ S: 20, M: 25, L: 20, XL: 10 }) },
      { color: 'White', color_hex: '#ffffff', images: images('suit2', 'suit1'), sizes: stock({ M: 5, L: 5 }) },
    ],
  },
  {
    key: 'anarkali', title_name: 'Anarkali Silk Suit — Saffron Bloom', category: 'suits', collection: 'festive', material: 'Silk',
    description: 'A saffron Anarkali silhouette with hand-block printing and a flowing silk dupatta, tailored for festive gatherings.',
    mrp: 11999, selling_price: 11999,
    variants: [{ color: 'Saffron', color_hex: '#e08a2c', images: images('suit2', 'party1'), sizes: stock({ S: 3, M: 4, L: 4, XL: 2, XXL: 1 }) }],
  },
  {
    key: 'palazzo', title_name: 'Georgette Palazzo Suit — Teal', category: 'suits', material: 'Georgette',
    description: 'Flowy georgette kurta with palazzo pants and a printed dupatta. No collection assigned.',
    mrp: 7499, selling_price: 5999,
    variants: [{ color: 'Teal', color_hex: '#127c7c', images: images('suit1'), sizes: stock({ M: 3 }) }],
  },
  {
    key: 'kurti', title_name: 'Handblock Cotton Kurti — Indigo', category: 'kurtis', collection: 'new', material: 'Pure Cotton',
    description: 'Hand-block printed indigo kurti in soft cotton. An everyday favourite.',
    fit: 'Straight fit, knee length', mrp: 1899, selling_price: 1499,
    variants: [
      { color: 'Indigo', color_hex: '#2e3a87', images: images('suit2', 'suit1'), sizes: stock({ XS: 15, S: 30, M: 40, L: 30, XL: 15, XXL: 8 }) },
      { color: 'Rust', color_hex: '#b7410e', images: images('suit1', 'suit2'), sizes: stock({ S: 10, M: 10, L: 10 }) },
    ],
  },
  {
    key: 'linenKurti', title_name: 'Linen Straight Kurti — Sage', category: 'kurtis', material: 'Linen',
    description: 'Breathable linen kurti with mother-of-pearl buttons. Full price, no discount.',
    mrp: 2299, selling_price: 2299,
    variants: [{ color: 'Sage', color_hex: '#9caf88', images: images('suit2'), sizes: stock({ S: 4, M: 6, L: 6 }) }],
  },
  {
    key: 'kundan', title_name: 'Kundan Choker & Jhumka Set — Antique Gold', category: 'jewellery', collection: 'bridal', material: 'Brass Alloy',
    description: 'A statement choker and jhumka set in antique gold finish, hand-set with kundan stones and cultured pearls. One size (stock not tracked by size).',
    mrp: 8499, selling_price: 6799, tax_rate: 3,
    variants: [{ color: 'Antique Gold', color_hex: '#b08d57', images: images('jewel1', 'jewel2'), sizes: [] }],
  },
  {
    key: 'jhumkas', title_name: 'Pearl Drop Jhumkas — Ivory', category: 'jewellery', collection: 'new', material: 'Brass Alloy',
    description: 'Lightweight temple jhumkas with freshwater pearl drops.',
    mrp: 2499, selling_price: 1999, tax_rate: 3,
    variants: [{ color: 'Ivory', color_hex: '#f5f0e6', images: images('jewel2', 'jewel1'), sizes: [] }],
  },
  {
    key: 'temple', title_name: 'Temple Jewellery Necklace — Ruby', category: 'jewellery', collection: 'festive', material: 'Brass Alloy',
    description: 'Traditional temple necklace with ruby-red stones and a Lakshmi pendant. Excluded from WELCOME10.',
    mrp: 12999, selling_price: 12999, tax_rate: 3,
    variants: [{ color: 'Ruby', color_hex: '#9b111e', images: images('jewel1'), sizes: [] }],
  },
  {
    key: 'phulkari', title_name: 'Phulkari Dupatta — Mustard', category: 'dupattas', material: 'Cotton',
    description: 'Hand-embroidered phulkari dupatta. Its category is inactive.',
    mrp: 1599, selling_price: 1299,
    variants: [{ color: 'Mustard', color_hex: '#e1ad01', images: images('party2'), sizes: [] }],
  },
  {
    key: 'tissue', title_name: 'Discontinued Tissue Saree — Silver', category: 'sarees', collection: 'archived', material: 'Silk',
    description: 'Inactive item: hidden from the website, visible in the dashboard.',
    mrp: 9999, selling_price: 7999, is_active: false,
    variants: [{ color: 'Silver', color_hex: '#c0c0c0', images: images('saree4'), sizes: stock({ M: 5 }) }],
  },
];

// ---------------------------------------------------------------------------
// Coupons — one per coupon rule / error message.

const COUPONS = [
  {
    code: 'WELCOME10', description: '10% off everything, sale items included (max ₹1,000). Once per customer.',
    discount_type: 'percentage', discount_value: 10, max_discount_amount: 1000, stackable_with_item_discount: true,
    excluded: ['temple'], valid_from: daysAgo(200), valid_until: daysAhead(90),
  },
  {
    code: 'FESTIVE500', description: '₹500 off orders above ₹5,000 (full-price items only).',
    discount_type: 'flat', discount_value: 500, min_order_value: 5000, usage_limit_per_user: 3, total_usage_limit: 200,
    valid_from: daysAgo(200), valid_until: daysAhead(60),
  },
  {
    code: 'SAREE15', description: '15% off all sarees (max ₹3,000).',
    discount_type: 'percentage', discount_value: 15, max_discount_amount: 3000, applicable_to: 'specific_categories',
    categories: ['sarees'], stackable_with_item_discount: true, usage_limit_per_user: 2, valid_until: daysAhead(45),
  },
  {
    code: 'BRIDAL20', description: '20% off the bridal lehenga and kundan set on orders above ₹20,000 (max ₹10,000).',
    discount_type: 'percentage', discount_value: 20, max_discount_amount: 10000, min_order_value: 20000,
    applicable_to: 'specific_items', items: ['bridalLehenga', 'kundan'], stackable_with_item_discount: true,
    valid_until: daysAhead(120),
  },
  {
    code: 'LUCKY1000', description: '₹1,000 off — only one use in total (already used by a seed order).',
    discount_type: 'flat', discount_value: 1000, min_order_value: 3000, total_usage_limit: 1, stackable_with_item_discount: true,
  },
  {
    code: 'MONSOON25', description: 'Expired coupon.',
    discount_type: 'percentage', discount_value: 25, valid_from: daysAgo(90), valid_until: daysAgo(5),
  },
  {
    code: 'NEWYEAR30', description: 'Not started yet.',
    discount_type: 'percentage', discount_value: 30, max_discount_amount: 2000, valid_from: daysAhead(30), valid_until: daysAhead(60),
  },
  {
    code: 'STAFF40', description: 'Inactive coupon.',
    discount_type: 'percentage', discount_value: 40, is_active: false,
  },
];

// ---------------------------------------------------------------------------
// People

const USERS = [
  { name: 'Seed Admin', email: `admin@${DOMAIN}`, mobile: '7000000001', role: 'admin' },
  { name: 'Seed Staff', email: `staff@${DOMAIN}`, mobile: '7000000002', role: 'staff' },
  { name: 'Disabled Staff', email: `disabled.staff@${DOMAIN}`, mobile: '7000000003', role: 'staff', status: false },
];

const TN = { state: 'Tamil Nadu', country: 'India' };
const CUSTOMERS = [
  {
    key: 'priya', customer_name: 'Priya Raman', email: 'priya', mobile: '7000000101', joined: 170, is_verified: true,
    addresses: [
      { label: 'Home', line1: '12, 3rd Cross Street', line2: 'Besant Nagar', city: 'Chennai', pincode: '600090', phone: '7000000101', ...TN },
      { label: 'Office', line1: '5th Floor, Tidel Park', line2: 'Taramani', city: 'Chennai', pincode: '600113', phone: '7000000101', ...TN },
    ],
  },
  {
    key: 'arjun', customer_name: 'Arjun Mehta', email: 'arjun', mobile: '7000000102', joined: 150,
    addresses: [
      // Outside SHOP_STATE → IGST instead of CGST + SGST
      { label: 'Home', line1: '42, Carter Road', line2: 'Bandra West', city: 'Mumbai', state: 'Maharashtra', pincode: '400050', country: 'India', phone: '7000000102' },
    ],
  },
  {
    key: 'divya', customer_name: 'Divya Krishnan', email: 'divya', mobile: '7000000103', joined: 90,
    addresses: [{ label: 'Home', line1: '8, Race Course Road', city: 'Coimbatore', pincode: '641018', phone: '7000000103', ...TN }],
  },
  {
    key: 'meera', customer_name: 'Meera Iyer', email: 'meera', mobile: '7000000104', joined: 120,
    addresses: [
      { label: 'Home', line1: '221, 12th Main', line2: 'Indiranagar', city: 'Bengaluru', state: 'Karnataka', pincode: '560038', country: 'India', phone: '7000000104' },
    ],
  },
  // Signed up, never ordered, no saved address: tests the first checkout.
  { key: 'kavya', customer_name: 'Kavya Nair', email: 'kavya', mobile: '7000000105', joined: 2, addresses: [] },
  // Blocked by staff: login is refused.
  {
    key: 'blocked', customer_name: 'Rahul Verma', email: 'blocked', mobile: '7000000106', joined: 60, status: false,
    addresses: [{ label: 'Home', line1: '17, MG Road', city: 'Madurai', pincode: '625001', phone: '7000000106', ...TN }],
  },
];

// Extra shoppers so the dashboard charts and customer lists have volume.
const FILLER_NAMES = [
  ['Lakshmi Sundaram', 'Chennai', 'Tamil Nadu', '600017'],
  ['Anitha Rajesh', 'Madurai', 'Tamil Nadu', '625002'],
  ['Sneha Kapoor', 'New Delhi', 'Delhi', '110017'],
  ['Revathi Mohan', 'Tiruchirappalli', 'Tamil Nadu', '620017'],
  ['Farah Khan', 'Hyderabad', 'Telangana', '500034'],
  ['Deepa Subramanian', 'Salem', 'Tamil Nadu', '636007'],
  ['Nisha Menon', 'Kochi', 'Kerala', '682020'],
  ['Pooja Sharma', 'Pune', 'Maharashtra', '411001'],
];
FILLER_NAMES.forEach(([name, city, state, pincode], i) => {
  const mobile = `70000002${String(i + 1).padStart(2, '0')}`;
  CUSTOMERS.push({
    key: `filler${i}`, customer_name: name, email: name.split(' ')[0].toLowerCase(), mobile, joined: 175 - i * 18,
    addresses: [{ label: 'Home', line1: `${10 + i}, Main Road`, city, state, pincode, country: 'India', phone: mobile }],
  });
});

const MESSAGES = [
  { name: 'Priya Raman', email: `priya@${DOMAIN}`, subject: 'Blouse stitching for Kanjivaram saree', message: 'Do you offer blouse stitching for the Emerald Kanjivaram? I would need it within 10 days.', is_read: false, ago: 0.2 },
  { name: 'Guest Shopper', email: `guest@${DOMAIN}`, subject: 'Bridal appointment', message: 'I would like to book a bridal styling appointment next Saturday for my sister.', is_read: false, ago: 1 },
  { name: 'Arjun Mehta', email: `arjun@${DOMAIN}`, subject: 'Delivery to Mumbai', message: 'How many days does delivery to Mumbai usually take?', is_read: true, ago: 6 },
  { name: 'Meera Iyer', email: `meera@${DOMAIN}`, subject: 'Return pickup', message: 'Please arrange the pickup for my returned lehenga.', is_read: true, ago: 25 },
];

// ---------------------------------------------------------------------------
// Helpers

const log = (...args) => console.log('  ', ...args);
const email = (local) => `${local}@${DOMAIN}`;
const domainRx = new RegExp(`@${DOMAIN.replace(/\./g, '\\.')}$`, 'i');

// Deterministic "random" so each run creates the same data.
let rngState = 20260928;
const rand = () => {
  rngState = (rngState * 1664525 + 1013904223) % 4294967296;
  return rngState / 4294967296;
};
const pick = (list) => list[Math.floor(rand() * list.length)];

// Set timestamps directly (Mongoose treats createdAt as immutable).
const setDates = (Model, id, fields) => Model.collection.updateOne({ _id: id }, { $set: fields });

const findOrCreate = async (Model, query, data, label) => {
  const existing = await Model.findOne(query);
  if (existing) return { doc: existing, created: false };
  const doc = await Model.create(data);
  log(`created ${label}`);
  return { doc, created: true };
};

// ---------------------------------------------------------------------------
// Clean

async function clean() {
  console.log('Removing previous seed data…');
  const customers = await Customer.find({ customer_email: domainRx }).select('_id');
  const customerIds = customers.map((c) => c._id);
  const orders = await Order.find({ customer_id: { $in: customerIds } }).select('_id');
  const orderIds = orders.map((o) => o._id);

  const reviewedItems = await Review.distinct('item_id', { customer_id: { $in: customerIds } });

  await Promise.all([
    Payment.deleteMany({ order_id: { $in: orderIds } }),
    Delivery.deleteMany({ order_id: { $in: orderIds } }),
    OrderHistory.deleteMany({ order_id: { $in: orderIds } }),
    CouponUsage.deleteMany({ customer_id: { $in: customerIds } }),
    Review.deleteMany({ customer_id: { $in: customerIds } }),
    Cart.deleteMany({ customer_id: { $in: customerIds } }),
    Wishlist.deleteMany({ customer_id: { $in: customerIds } }),
    Address.deleteMany({ customer_id: { $in: customerIds } }),
  ]);
  await Order.deleteMany({ _id: { $in: orderIds } });
  await Customer.deleteMany({ _id: { $in: customerIds } });
  const users = await User.deleteMany({ email: domainRx });
  const messages = await ContactMessage.deleteMany({ email: domainRx });

  // Seed items and coupons go too, unless someone outside the seed has used them.
  let itemsRemoved = 0;
  let itemsKept = 0;
  const seedItems = await Item.find({ title_name: { $in: ITEMS.map((i) => i.title_name) } });
  for (const item of seedItems) {
    if (await Order.exists({ 'items.item_id': item._id })) {
      itemsKept += 1;
      continue;
    }
    await item.deleteOne();
    await Promise.all([
      Cart.updateMany({}, { $pull: { items: { item_id: item._id } } }),
      Wishlist.deleteMany({ item_id: item._id }),
      Review.deleteMany({ item_id: item._id }),
    ]);
    itemsRemoved += 1;
  }

  let couponsRemoved = 0;
  for (const coupon of await Coupon.find({ code: { $in: COUPONS.map((c) => c.code) } })) {
    if (await CouponUsage.exists({ coupon_id: coupon._id })) continue;
    await coupon.deleteOne();
    couponsRemoved += 1;
  }

  // Ratings of non-seed items that seed customers had reviewed.
  for (const id of reviewedItems) await recalcRatings(id);

  log(`${customerIds.length} customers, ${orderIds.length} orders, ${users.deletedCount} staff users, ${messages.deletedCount} messages`);
  log(`${itemsRemoved} items, ${couponsRemoved} coupons${itemsKept ? ` (${itemsKept} items kept: ordered by non-seed customers)` : ''}`);
}

// Same calculation as the review controller.
async function recalcRatings(itemId) {
  const [stats] = await Review.aggregate([
    { $match: { item_id: new mongoose.Types.ObjectId(String(itemId)), status: 'approved' } },
    { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  await Item.updateOne(
    { _id: itemId },
    { ratings_average: stats ? Math.round(stats.avg * 10) / 10 : 0, ratings_count: stats?.count ?? 0 }
  );
}

// ---------------------------------------------------------------------------
// Seed

async function seedCatalogue() {
  console.log('Catalogue…');
  const categories = {};
  for (const { key, ...data } of CATEGORIES) {
    const { doc } = await findOrCreate(
      Category,
      { $or: [{ slug: data.slug }, { category_name: data.category_name }] },
      data,
      `category ${data.category_name}`
    );
    categories[key] = doc;
  }

  const collections = {};
  for (const { key, ...data } of COLLECTIONS) {
    const { doc } = await findOrCreate(
      Collection,
      { $or: [{ slug: data.slug }, { collection_name: data.collection_name }] },
      data,
      `collection ${data.collection_name}`
    );
    collections[key] = doc;
  }

  const materials = {};
  for (const name of MATERIALS) {
    const { doc } = await findOrCreate(
      Material,
      { material_name: new RegExp(`^${name}$`, 'i') },
      { material_name: name },
      `material ${name}`
    );
    materials[name] = doc;
  }

  const items = {};
  for (const { key, category, collection, material, ...data } of ITEMS) {
    const fields = {
      tax_rate: 5,
      availability: 'in_stock',
      is_active: true,
      fit: '',
      ...data,
      category_id: categories[category]._id,
      collection_id: collection ? collections[collection]._id : null,
      material_id: materials[material]._id,
    };
    // Kept items (see clean) are refreshed in place; the rest are new.
    let item = await Item.findOne({ title_name: data.title_name });
    if (item) item.set(fields);
    else item = new Item(fields);
    await item.save();
    items[key] = item;
  }
  log(`${ITEMS.length} items`);

  // Spread "created" dates so "newest" sorting and the New badge have something to show.
  const ages = { kurti: 3, velvetLehenga: 5, organza: 8, jhumkas: 12, chikankari: 20 };
  for (const [key, item] of Object.entries(items)) {
    const age = ages[key] ?? 60 + Math.floor(rand() * 120);
    await setDates(Item, item._id, { createdAt: daysAgo(age) });
  }

  return { categories, items };
}

async function seedCoupons({ categories, items }) {
  console.log('Coupons…');
  const coupons = {};
  for (const { excluded = [], categories: cats = [], items: its = [], ...data } of COUPONS) {
    const fields = {
      min_order_value: 0,
      applicable_to: 'all_items',
      usage_limit_per_user: 1,
      stackable_with_item_discount: false,
      is_active: true,
      max_discount_amount: undefined,
      total_usage_limit: undefined,
      valid_from: undefined,
      valid_until: undefined,
      ...data,
      applicable_category_ids: cats.map((k) => categories[k]._id),
      applicable_item_ids: its.map((k) => items[k]._id),
      excluded_item_ids: excluded.map((k) => items[k]._id),
    };
    let coupon = await Coupon.findOne({ code: data.code });
    if (coupon) coupon.set(fields);
    else coupon = new Coupon(fields);
    coupon.used_count = await CouponUsage.countDocuments({ coupon_id: coupon._id });
    await coupon.save();
    coupons[data.code] = coupon;
  }
  log(`${COUPONS.length} coupons`);
  return coupons;
}

async function seedPeople() {
  console.log('Staff and customers…');
  const users = {};
  for (const data of USERS) {
    users[data.role === 'admin' ? 'admin' : data.email.split('@')[0]] = await User.create({ ...data, password: PASSWORD });
  }

  const customers = {};
  for (const { key, email: local, mobile, joined, addresses, ...data } of CUSTOMERS) {
    const taken = await Customer.findOne({ customer_number: mobile }).select('customer_email');
    if (taken) throw new Error(`Mobile ${mobile} is already used by ${taken.customer_email}; change it in scripts/seed.js`);

    const customer = await Customer.create({
      ...data,
      customer_email: email(local),
      customer_number: mobile,
      password: PASSWORD,
    });
    await setDates(Customer, customer._id, { createdAt: daysAgo(joined), updatedAt: daysAgo(joined) });

    const saved = [];
    for (const [i, address] of addresses.entries()) {
      saved.push(await Address.create({ ...address, customer_id: customer._id, is_default: i === 0 }));
    }
    customers[key] = { doc: customer, addresses: saved, joined };
  }
  log(`${USERS.length} staff users, ${CUSTOMERS.length} customers`);
  return { users, customers };
}

/**
 * Place an order through the real service, move it through `steps`, then shift all of its
 * dates so it was placed `ago` days back with one day between steps.
 *
 * steps: order statuses, plus 'paid' | 'failed' | 'refunded' for the payment and
 * { delivery: {...} } to fill in courier details.
 */
async function createOrder(ctx, { customer, lines, coupon, mode = 0, ref, address = 0, ago, steps = [], review }) {
  const { doc: c, addresses } = ctx.customers[customer];
  await Cart.findOneAndUpdate(
    { customer_id: c._id },
    {
      customer_id: c._id,
      items: lines.map(([key, color, size, qty = 1]) => ({
        item_id: ctx.items[key]._id, color, size, qty, price_at_add: ctx.items[key].selling_price,
      })),
      applied_coupon_code: coupon,
      coupon_discount_preview: 0,
    },
    { upsert: true }
  );

  const order = await placeOrder({ customer: c, addressId: addresses[address]._id, modeOfPayment: mode, transactionRef: ref });
  const by = ctx.users.admin._id;

  for (const step of steps) {
    if (step === 'paid' || step === 'failed') {
      await Payment.updateOne({ order_id: order._id }, { status: step, ...(step === 'paid' && { paid_at: new Date() }) });
      if (step === 'paid' && order.order_status === 'placed') {
        await changeOrderStatus(order, 'confirmed', { by, note: 'Payment received' });
      } else {
        await OrderHistory.create({ order_id: order._id, status: order.order_status, note: `Payment ${step}`, updated_by: by });
      }
    } else if (step === 'refunded') {
      await Payment.updateOne({ order_id: order._id }, { status: 'refunded' });
      await OrderHistory.create({ order_id: order._id, status: order.order_status, note: 'Payment refunded', updated_by: by });
    } else if (step.delivery) {
      await Delivery.updateOne(
        { order_id: order._id },
        {
          $set: { ...step.delivery, ...(step.delivery.status && { status: step.delivery.status }) },
          ...(step.delivery.status && { $push: { status_updates: { status: step.delivery.status, location: step.delivery.location } } }),
        }
      );
    } else if (step.cancel) {
      await changeOrderStatus(order, 'cancelled', { note: step.cancel });
    } else {
      await changeOrderStatus(order, step, { by });
    }
  }

  await backdate(order._id, ago);

  if (review) {
    for (const [i, r] of [].concat(review).entries()) {
      const line = order.items[i];
      const created = new Date(now - ago * DAY + (steps.length + 2) * DAY);
      const doc = await Review.create({
        order_id: order._id,
        order_item_id: line._id,
        item_id: line.item_id,
        customer_id: c._id,
        color: line.color,
        size: line.size,
        ...r,
      });
      await setDates(Review, doc._id, { createdAt: created, updatedAt: created });
    }
  }
  return order;
}

// Placed `ago` days back; each later event one day after the previous one (never in the future).
async function backdate(orderId, ago) {
  const start = now - ago * DAY;
  const at = (i) => new Date(Math.min(start + i * DAY, now - (10 - Math.min(i, 9)) * 60 * 1000));

  const history = await OrderHistory.find({ order_id: orderId }).sort({ _id: 1 });
  for (const [i, h] of history.entries()) await setDates(OrderHistory, h._id, { updated_at: at(i) });
  const last = history.length ? at(history.length - 1) : at(0);

  await setDates(Order, orderId, { createdAt: at(0), updatedAt: last });

  const payment = await Payment.findOne({ order_id: orderId });
  if (payment) {
    const paidIdx = history.findIndex((h) => /Payment (received|paid)/.test(h.note || ''));
    await setDates(Payment, payment._id, {
      createdAt: at(0),
      updatedAt: last,
      ...(payment.paid_at && { paid_at: at(paidIdx >= 0 ? paidIdx : history.length - 1) }),
    });
  }

  const delivery = await Delivery.findOne({ order_id: orderId });
  if (delivery) {
    const updates = delivery.status_updates.map((u, i) => ({ ...u.toObject(), updated_at: at(i) }));
    await setDates(Delivery, delivery._id, {
      createdAt: at(0),
      updatedAt: last,
      status_updates: updates,
      ...(delivery.delivered_at && { delivered_at: last }),
    });
  }

  const usage = await CouponUsage.findOne({ order_id: orderId });
  if (usage) await setDates(CouponUsage, usage._id, { used_at: at(0) });
}

async function seedOrders(ctx) {
  console.log('Orders, payments, deliveries, reviews…');
  const courier = (days, extra = {}) => ({
    delivery: {
      courier_name: pick(['Blue Dart', 'Delhivery', 'DTDC', 'India Post']),
      tracking_id: `TRK${Math.floor(100000000 + rand() * 899999999)}`,
      estimated_delivery_date: daysAgo(-days),
      ...extra,
    },
  });
  const orders = [];
  const add = async (spec) => orders.push(await createOrder(ctx, spec));

  // --- One order per status / payment case -------------------------------
  // Delivered, paid by UPI, SAREE15 coupon; two reviews: approved with a staff reply, and pending.
  await add({
    customer: 'priya', ago: 140, mode: 1, ref: 'UPI-4411902231', coupon: 'SAREE15',
    lines: [['kanjivaram', 'Emerald', 'M'], ['kundan', 'Antique Gold', undefined]],
    steps: ['paid', 'processing', courier(5), 'shipped', 'delivered'],
    review: [
      { rating: 5, title: 'Stunning drape', comment: 'The zari catches the light beautifully and the colour is exactly as shown.', admin_reply: 'Thank you Priya! We are so glad you loved it.' },
      { rating: 4, title: 'Lovely set', comment: 'Beautiful finish, the jhumkas are a little heavy for all-day wear.', status: 'pending' },
    ],
  });
  // Delivered COD, paid on delivery; approved review.
  await add({
    customer: 'priya', ago: 75, mode: 0,
    lines: [['chikankari', 'Powder Blue', 'M', 2]],
    steps: ['confirmed', 'processing', courier(4), 'shipped', 'delivered', 'paid'],
    review: { rating: 5, title: 'Perfect for summer', comment: 'Soft cotton and very fine embroidery. Ordered a second one for my mother.' },
  });
  // Delivered and not reviewed yet: "Write a review" on the website.
  await add({
    customer: 'priya', ago: 35, mode: 1, ref: 'UPI-6612009981',
    lines: [['jhumkas', 'Ivory', undefined], ['linenKurti', 'Sage', 'M']],
    steps: ['paid', 'processing', courier(3), 'shipped', 'delivered'],
  });
  // Delivered to another state (IGST); one rejected review.
  await add({
    customer: 'arjun', ago: 110, mode: 2, ref: 'NEFT-88213', address: 0,
    lines: [['mirrorLehenga', 'Dusty Rose', 'S'], ['jhumkas', 'Ivory', undefined]],
    steps: ['paid', 'processing', courier(6), 'shipped', 'delivered'],
    review: [{ rating: 1, title: 'Spam', comment: 'Visit my site for cheap deals!!!', status: 'rejected' }],
  });
  // Shipped with tracking (IGST) — customer cannot cancel.
  await add({
    customer: 'arjun', ago: 4, mode: 1, ref: 'UPI-5520019844',
    lines: [['anarkali', 'Saffron', 'L']],
    steps: ['paid', 'processing', courier(3, { location: 'Chennai hub' }), 'shipped'],
  });
  // Processing (packed), paid by bank transfer, FESTIVE500 coupon on a full-price item.
  await add({
    customer: 'divya', ago: 3, mode: 3, ref: 'IMPS-771200', coupon: 'FESTIVE500',
    lines: [['banarasi', 'Gold', 'M']],
    steps: ['paid', { delivery: { status: 'packed', location: 'Coimbatore store' } }, 'processing'],
  });
  // Confirmed (paid) — customer can still cancel.
  await add({
    customer: 'divya', ago: 1, mode: 1, ref: 'UPI-9001188820',
    lines: [['kurti', 'Indigo', 'M', 2], ['kurti', 'Rust', 'S']],
    steps: ['paid'],
  });
  // Placed today, cash on delivery, payment pending — staff can verify it.
  await add({
    customer: 'priya', ago: 0, mode: 0, address: 1,
    lines: [['paithani', 'Peacock Blue', 'M'], ['linenKurti', 'Sage', 'L']],
  });
  // Placed, UPI payment failed — waiting for the customer to pay again.
  await add({
    customer: 'meera', ago: 0.5, mode: 1, ref: 'UPI-FAILED-0021',
    lines: [['palazzo', 'Teal', 'M']],
    steps: ['failed'],
  });
  // Cancelled by the customer while placed; WELCOME10 was released and stock put back.
  await add({
    customer: 'meera', ago: 30, mode: 0, coupon: 'WELCOME10',
    lines: [['organza', 'Ivory', 'M']],
    steps: [{ cancel: 'Cancelled by customer: Ordered the wrong colour' }],
  });
  // Cancelled by staff after payment, refunded.
  await add({
    customer: 'arjun', ago: 45, mode: 1, ref: 'UPI-3319920011',
    lines: [['kanjivaram', 'Maroon', 'L']],
    steps: ['paid', 'cancelled', 'refunded'],
  });
  // Returned after delivery, refunded; bridal lehenga with BRIDAL20.
  await add({
    customer: 'meera', ago: 60, mode: 2, ref: 'NEFT-66120', coupon: 'BRIDAL20',
    lines: [['bridalLehenga', 'Crimson', 'M']],
    steps: ['paid', 'processing', courier(5), 'shipped', 'delivered', 'returned', 'refunded'],
  });
  // Uses LUCKY1000's single allowed use, so the coupon now shows "usage limit reached".
  await add({
    customer: 'divya', ago: 20, mode: 1, ref: 'UPI-7781200931', coupon: 'LUCKY1000',
    lines: [['chikankari', 'White', 'L']],
    steps: ['paid', 'processing', courier(4), 'shipped', 'delivered'],
  });
  // Made-to-order item (stock not reserved).
  await add({
    customer: 'priya', ago: 9, mode: 3, ref: 'IMPS-420019',
    lines: [['velvetLehenga', 'Midnight Wine', 'M']],
    steps: ['paid', 'processing'],
  });

  // --- Volume for charts: delivered orders spread over the last 6 months ---
  const fillerKeys = Object.keys(ctx.customers).filter((k) => k.startsWith('filler'));
  const baskets = [
    [['kurti', 'Indigo', 'S']],
    [['kurti', 'Indigo', 'L', 2]],
    [['chikankari', 'Powder Blue', 'S']],
    [['chikankari', 'Powder Blue', 'L'], ['jhumkas', 'Ivory', undefined]],
    [['jhumkas', 'Ivory', undefined, 2]],
    [['kundan', 'Antique Gold', undefined]],
    [['kanjivaram', 'Emerald', 'S']],
    [['temple', 'Ruby', undefined]],
    [['chikankari', 'Powder Blue', 'XL'], ['kurti', 'Rust', 'M']],
  ];
  let filler = 0;
  for (let ago = 172; ago > 2; ago -= 5 + Math.floor(rand() * 5)) {
    const key = fillerKeys[filler % fillerKeys.length];
    if (ctx.customers[key].joined < ago) continue; // not signed up yet
    filler += 1;
    const recent = ago < 8;
    const flow = recent
      ? pick([['paid'], ['paid', 'processing'], []])
      : ['paid', 'processing', courier(4), 'shipped', 'delivered'];
    await add({
      customer: key, ago, mode: pick([0, 1, 1, 2]), ref: `REF-${1000 + filler}`,
      lines: pick(baskets),
      steps: flow,
      review: !recent && rand() < 0.4
        ? { rating: pick([4, 5, 5, 3]), comment: pick([
          'Beautiful quality, exactly as pictured.',
          'Fast delivery and lovely packaging.',
          'Colour slightly different from the photo but still very nice.',
          'Great fit. Will order again.',
        ]) }
        : undefined,
    });
  }
  log(`${orders.length} orders (${filler} filler)`);
}

async function seedShopperState(ctx) {
  console.log('Carts, wishlists, messages…');
  const { items, customers } = ctx;
  const line = (key, color, size, qty = 1, price) => ({
    item_id: items[key]._id, color, size, qty, price_at_add: price ?? items[key].selling_price,
  });

  // Divya: abandoned cart with WELCOME10 applied.
  const divyaLines = [line('chikankari', 'Powder Blue', 'M'), line('mirrorLehenga', 'Mint', 'S')];
  const { discount } = await evaluateCoupon({
    code: 'WELCOME10',
    customerId: customers.divya.doc._id,
    lines: divyaLines.map((l) => ({ item: Object.values(items).find((i) => i._id.equals(l.item_id)), qty: l.qty })),
  });
  await Cart.findOneAndUpdate(
    { customer_id: customers.divya.doc._id },
    { items: divyaLines, applied_coupon_code: 'WELCOME10', coupon_discount_preview: discount },
    { upsert: true }
  );
  // Arjun: price dropped since it was added (price_changed), and more than the stock left (in_stock: false).
  await Cart.findOneAndUpdate(
    { customer_id: customers.arjun.doc._id },
    { items: [line('kanjivaram', 'Emerald', 'L', 1, 17499), line('organza', 'Ivory', 'L', 3)], applied_coupon_code: undefined, coupon_discount_preview: 0 },
    { upsert: true }
  );
  // Kavya: first-time shopper with a cart and no saved address.
  await Cart.findOneAndUpdate(
    { customer_id: customers.kavya.doc._id },
    { items: [line('kurti', 'Indigo', 'S'), line('jhumkas', 'Ivory', undefined)] },
    { upsert: true }
  );
  await setDates(Cart, (await Cart.findOne({ customer_id: customers.divya.doc._id }))._id, { updatedAt: daysAgo(2) });

  const wish = [
    ['priya', ['bridalLehenga', 'Crimson'], ['chiffon', 'Champagne'], ['velvetLehenga', 'Midnight Wine']],
    ['kavya', ['kanjivaram', 'Emerald'], ['paithani', 'Peacock Blue']],
    ['arjun', ['temple', 'Ruby']],
    ['filler0', ['kundan', 'Antique Gold']],
  ];
  for (const [who, ...entries] of wish) {
    for (const [i, [key, color]] of entries.entries()) {
      await Wishlist.create({ customer_id: customers[who].doc._id, item_id: items[key]._id, color, added_at: daysAgo(10 - i) });
    }
  }

  for (const { ago, ...m } of MESSAGES) {
    const msg = await ContactMessage.create({ ...m, ...(m.is_read && { read_at: daysAgo(ago - 0.1) }) });
    await setDates(ContactMessage, msg._id, { createdAt: daysAgo(ago), updatedAt: daysAgo(ago) });
  }
}

async function finish(ctx) {
  // Ratings from the approved reviews, availability from the stock left after orders.
  for (const item of Object.values(ctx.items)) {
    await recalcRatings(item._id);
    await Item.refreshAvailability([item._id]);
  }
}

// ---------------------------------------------------------------------------

(async () => {
  const cleanOnly = process.argv.includes('--clean');
  await mongoose.connect(process.env.MONGO_URI);
  console.log(`Connected to ${mongoose.connection.name}`);

  await clean();
  if (!cleanOnly) {
    const catalogue = await seedCatalogue();
    const coupons = await seedCoupons(catalogue);
    const people = await seedPeople();
    const ctx = { ...catalogue, coupons, ...people };
    await seedOrders(ctx);
    await seedShopperState(ctx);
    await finish(ctx);

    console.log(`
Done. Every seed account uses the password ${PASSWORD}

Dashboard (staff)   admin@${DOMAIN} (admin) · staff@${DOMAIN} (staff) · disabled.staff@${DOMAIN} (disabled)
Website (customers) priya@${DOMAIN}   orders in every state, reviews, wishlist
                    arjun@${DOMAIN}   Maharashtra address (IGST), cart with a price change and too little stock
                    divya@${DOMAIN}   abandoned cart with WELCOME10 applied
                    meera@${DOMAIN}   cancelled / returned / failed-payment orders
                    kavya@${DOMAIN}   new: no orders, no address, items in cart
                    blocked@${DOMAIN} blocked account (login refused)
Coupons             WELCOME10 FESTIVE500 SAREE15 BRIDAL20 work · LUCKY1000 used up · MONSOON25 expired
                    NEWYEAR30 not started · STAFF40 inactive`);
  }

  await mongoose.disconnect();
})().catch(async (err) => {
  console.error(err);
  await mongoose.disconnect();
  process.exit(1);
});
