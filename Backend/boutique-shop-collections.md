# Boutique Shop — Collections, Schema & CRUD Implementation

Stack: **Node.js + Express + MongoDB (Mongoose)**
Total Collections: **16**

---

## Table of Contents

1. [users](#1-users)
2. [customers](#2-customers)
3. [addresses](#3-addresses)
4. [category](#4-category)
5. [collection](#5-collection)
6. [material](#6-material)
7. [items](#7-items)
8. [wishlist](#8-wishlist)
9. [cart](#9-cart)
10. [coupon](#10-coupon)
11. [coupon_usage](#11-coupon_usage)
12. [order](#12-order)
13. [order_history](#13-order_history)
14. [payment](#14-payment)
15. [delivery](#15-delivery)
16. [review](#16-review)
17. [Global Relationship Map](#global-relationship-map)
18. [CRUD API Route Summary](#crud-api-route-summary-all-collections)

---

## 1. `users`

Shop staff / admin accounts.

```js
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    mobile: { type: String, required: true, unique: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ["admin", "staff"], default: "staff" },
    status: { type: Boolean, default: true },
  },
  { timestamps: true },
);

module.exports = mongoose.model("User", userSchema);
```

### CRUD — `/api/users` (admin only)

| Method | Route              | Description                      |
| ------ | ------------------ | -------------------------------- |
| POST   | `/api/users`       | Create staff/admin user          |
| GET    | `/api/users`       | List all users                   |
| GET    | `/api/users/:id`   | Get single user                  |
| PUT    | `/api/users/:id`   | Update user (name, role, status) |
| DELETE | `/api/users/:id`   | Delete/deactivate user           |
| POST   | `/api/users/login` | Staff login                      |

---

## 2. `customers`

Website users who place orders.

```js
const customerSchema = new mongoose.Schema(
  {
    customer_name: { type: String, required: true },
    customer_email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
    },
    customer_number: { type: String, required: true, unique: true },
    password: { type: String, required: true, select: false },
    is_verified: { type: Boolean, default: false },
    status: { type: Boolean, default: true },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Customer", customerSchema);
```

### CRUD — `/api/customers`

| Method | Route                       | Description                 |
| ------ | --------------------------- | --------------------------- |
| POST   | `/api/customers/register`   | Customer signup             |
| POST   | `/api/customers/login`      | Customer login              |
| GET    | `/api/customers/me`         | Get own profile (protected) |
| PUT    | `/api/customers/me`         | Update own profile          |
| GET    | `/api/customers`            | Admin — list all customers  |
| GET    | `/api/customers/:id`        | Admin — get one customer    |
| PUT    | `/api/customers/:id/status` | Admin — block/unblock       |

---

## 3. `addresses`

```js
const addressSchema = new mongoose.Schema(
  {
    customer_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
    },
    label: { type: String, default: "Home" },
    line1: { type: String, required: true },
    line2: String,
    city: { type: String, required: true },
    state: { type: String, required: true },
    pincode: { type: String, required: true },
    country: { type: String, default: "India" },
    phone: { type: String, required: true },
    is_default: { type: Boolean, default: false },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Address", addressSchema);
```

### CRUD — `/api/addresses` (protected, customer-scoped)

| Method | Route                        | Description        |
| ------ | ---------------------------- | ------------------ |
| POST   | `/api/addresses`             | Add new address    |
| GET    | `/api/addresses`             | List own addresses |
| PUT    | `/api/addresses/:id`         | Update address     |
| DELETE | `/api/addresses/:id`         | Remove address     |
| PUT    | `/api/addresses/:id/default` | Set as default     |

---

## 4. `category`

```js
const categorySchema = new mongoose.Schema(
  {
    category_name: { type: String, required: true, unique: true },
    slug: { type: String, required: true, unique: true, lowercase: true },
    image: String,
    is_active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Category", categorySchema);
```

### CRUD — `/api/categories`

| Method | Route                 | Description              |
| ------ | --------------------- | ------------------------ |
| POST   | `/api/categories`     | Admin — create category  |
| GET    | `/api/categories`     | Public — list categories |
| GET    | `/api/categories/:id` | Get one category         |
| PUT    | `/api/categories/:id` | Admin — update category  |
| DELETE | `/api/categories/:id` | Admin — delete category  |

---

## 5. `collection`

Marketing/theme grouping (Festive, Bridal, New Arrivals).

```js
const collectionSchema = new mongoose.Schema(
  {
    collection_name: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    banner_image: String,
    start_date: Date,
    end_date: Date,
    is_active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Collection", collectionSchema);
```

### CRUD — `/api/collections`

| Method | Route                  | Description                      |
| ------ | ---------------------- | -------------------------------- |
| POST   | `/api/collections`     | Admin — create collection        |
| GET    | `/api/collections`     | Public — list active collections |
| GET    | `/api/collections/:id` | Get one collection               |
| PUT    | `/api/collections/:id` | Admin — update                   |
| DELETE | `/api/collections/:id` | Admin — delete                   |

---

## 6. `material`

```js
const materialSchema = new mongoose.Schema(
  {
    material_name: { type: String, required: true, unique: true },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Material", materialSchema);
```

### CRUD — `/api/materials`

| Method | Route                | Description    |
| ------ | -------------------- | -------------- |
| POST   | `/api/materials`     | Admin — create |
| GET    | `/api/materials`     | List all       |
| PUT    | `/api/materials/:id` | Update         |
| DELETE | `/api/materials/:id` | Delete         |

---

## 7. `items` (Products)

```js
const imageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    is_primary: { type: Boolean, default: false },
    alt: String,
  },
  { _id: false },
);

const sizeStockSchema = new mongoose.Schema(
  {
    size: {
      type: String,
      enum: ["XS", "S", "M", "L", "XL", "XXL", "XXXL", "FREE SIZE"],
      required: true,
    },
    stock: { type: Number, default: 0, min: 0 },
    sku: String,
  },
  { _id: false },
);

const variantSchema = new mongoose.Schema(
  {
    color: { type: String, required: true },
    color_hex: String,
    images: [imageSchema],
    sizes: [sizeStockSchema],
  },
  { _id: false },
);

const itemSchema = new mongoose.Schema(
  {
    category_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },
    collection_id: { type: mongoose.Schema.Types.ObjectId, ref: "Collection" },
    material_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Material",
      required: true,
    },

    title_name: { type: String, required: true },
    description: { type: String, required: true },
    fit: String,
    availability: {
      type: String,
      enum: ["in_stock", "made_to_order", "out_of_stock"],
      default: "in_stock",
    },

    // Pricing
    mrp: { type: Number, required: true },
    selling_price: { type: Number, required: true },
    discount_amount: { type: Number, default: 0 }, // auto-calculated
    discount_percentage: { type: Number, default: 0 }, // auto-calculated
    is_on_discount: { type: Boolean, default: false },
    tax_rate: { type: Number, default: 5 }, // GST %

    available_sizes: [{ type: String }], // ["XS","S","M","L","XL"]
    variants: [variantSchema],

    ratings_average: { type: Number, default: 0 },
    ratings_count: { type: Number, default: 0 },

    is_active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

// auto-calculate discount before save
itemSchema.pre("save", function (next) {
  if (this.mrp && this.selling_price) {
    this.discount_amount = this.mrp - this.selling_price;
    this.discount_percentage = Math.round(
      (this.discount_amount / this.mrp) * 100,
    );
    this.is_on_discount = this.discount_amount > 0;
  }
  next();
});

itemSchema.index({ title_name: "text", description: "text" });

module.exports = mongoose.model("Item", itemSchema);
```

### CRUD — `/api/items`

| Method | Route                            | Description                                                        |
| ------ | -------------------------------- | ------------------------------------------------------------------ |
| POST   | `/api/items`                     | Admin — create product                                             |
| GET    | `/api/items`                     | Public — list (filters: category, price, search, sort, pagination) |
| GET    | `/api/items/:id`                 | Public — product detail                                            |
| PUT    | `/api/items/:id`                 | Admin — update product                                             |
| DELETE | `/api/items/:id`                 | Admin — delete product                                             |
| POST   | `/api/items/:id/variants`        | Admin — add a color variant                                        |
| PUT    | `/api/items/:id/variants/:color` | Admin — update variant images/stock                                |
| PUT    | `/api/items/:id/stock`           | Admin — update stock for size/color                                |

---

## 8. `wishlist`

```js
const wishlistSchema = new mongoose.Schema({
  customer_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Customer",
    required: true,
  },
  item_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Item",
    required: true,
  },
  color: String,
  added_at: { type: Date, default: Date.now },
});

wishlistSchema.index({ customer_id: 1, item_id: 1 }, { unique: true });

module.exports = mongoose.model("Wishlist", wishlistSchema);
```

### CRUD — `/api/wishlist` (protected)

| Method | Route                   | Description               |
| ------ | ----------------------- | ------------------------- |
| POST   | `/api/wishlist`         | Add item to wishlist      |
| GET    | `/api/wishlist`         | Get own wishlist          |
| DELETE | `/api/wishlist/:itemId` | Remove item from wishlist |

---

## 9. `cart`

```js
const cartItemSchema = new mongoose.Schema(
  {
    item_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Item",
      required: true,
    },
    color: String,
    size: String,
    qty: { type: Number, default: 1, min: 1 },
    price_at_add: { type: Number, required: true },
  },
  { _id: false },
);

const cartSchema = new mongoose.Schema(
  {
    customer_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
      unique: true,
    },
    items: [cartItemSchema],
    applied_coupon_code: String,
    coupon_discount_preview: { type: Number, default: 0 },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Cart", cartSchema);
```

### CRUD — `/api/cart` (protected)

| Method | Route                     | Description                |
| ------ | ------------------------- | -------------------------- |
| GET    | `/api/cart`               | Get own cart               |
| POST   | `/api/cart`               | Add item to cart           |
| PUT    | `/api/cart/:itemId`       | Update qty/size/color      |
| DELETE | `/api/cart/:itemId`       | Remove item from cart      |
| POST   | `/api/cart/apply-coupon`  | Apply promo code (preview) |
| DELETE | `/api/cart/remove-coupon` | Remove applied coupon      |

---

## 10. `coupon`

```js
const couponSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true },
    description: String,
    discount_type: {
      type: String,
      enum: ["percentage", "flat"],
      required: true,
    },
    discount_value: { type: Number, required: true },
    max_discount_amount: Number,
    min_order_value: { type: Number, default: 0 },

    applicable_to: {
      type: String,
      enum: ["all_items", "specific_categories", "specific_items"],
      default: "all_items",
    },
    applicable_category_ids: [
      { type: mongoose.Schema.Types.ObjectId, ref: "Category" },
    ],
    applicable_item_ids: [
      { type: mongoose.Schema.Types.ObjectId, ref: "Item" },
    ],
    excluded_item_ids: [{ type: mongoose.Schema.Types.ObjectId, ref: "Item" }],

    usage_limit_per_user: { type: Number, default: 1 },
    total_usage_limit: Number,
    used_count: { type: Number, default: 0 },

    stackable_with_item_discount: { type: Boolean, default: false },

    valid_from: Date,
    valid_until: Date,
    is_active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Coupon", couponSchema);
```

### CRUD — `/api/coupons`

| Method | Route                   | Description                                  |
| ------ | ----------------------- | -------------------------------------------- |
| POST   | `/api/coupons`          | Admin — create coupon                        |
| GET    | `/api/coupons`          | Admin — list all coupons                     |
| GET    | `/api/coupons/:id`      | Admin — get one                              |
| PUT    | `/api/coupons/:id`      | Admin — update                               |
| DELETE | `/api/coupons/:id`      | Admin — delete/deactivate                    |
| POST   | `/api/coupons/validate` | Public/customer — validate code against cart |

---

## 11. `coupon_usage`

```js
const couponUsageSchema = new mongoose.Schema({
  coupon_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Coupon",
    required: true,
  },
  customer_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Customer",
    required: true,
  },
  order_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Order",
    required: true,
  },
  discount_applied: { type: Number, required: true },
  used_at: { type: Date, default: Date.now },
});

module.exports = mongoose.model("CouponUsage", couponUsageSchema);
```

### CRUD — `/api/coupon-usage` (mostly internal, read-only for admin)

| Method | Route                                    | Description                  |
| ------ | ---------------------------------------- | ---------------------------- |
| GET    | `/api/coupon-usage`                      | Admin — list all redemptions |
| GET    | `/api/coupon-usage/coupon/:couponId`     | Admin — usage per coupon     |
| GET    | `/api/coupon-usage/customer/:customerId` | Admin — usage per customer   |

_(Create happens automatically inside order placement — no direct POST route.)_

---

## 12. `order`

```js
const orderItemSchema = new mongoose.Schema({
  item_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Item",
    required: true,
  },
  color: String,
  size: String,
  qty: { type: Number, required: true },
  mrp_at_order: Number,
  selling_price_at_order: { type: Number, required: true },
  item_discount_amount: { type: Number, default: 0 },
  tax_rate: Number,
  cgst_amt: { type: Number, default: 0 },
  sgst_amt: { type: Number, default: 0 },
  igst_amt: { type: Number, default: 0 },
  line_subtotal: { type: Number, required: true },
  delivered: { type: Boolean, default: false },
});

const orderSchema = new mongoose.Schema(
  {
    order_number: { type: String, required: true, unique: true },
    customer_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
    },
    shipping_address: { type: Object, required: true },

    items: [orderItemSchema],

    items_subtotal: { type: Number, required: true },

    coupon_id: { type: mongoose.Schema.Types.ObjectId, ref: "Coupon" },
    coupon_code: String,
    coupon_discount_amount: { type: Number, default: 0 },

    total_tax_amount: { type: Number, default: 0 },
    shipping_fee: { type: Number, default: 0 },
    grand_total: { type: Number, required: true },

    payment_id: { type: mongoose.Schema.Types.ObjectId, ref: "Payment" },
    delivery_id: { type: mongoose.Schema.Types.ObjectId, ref: "Delivery" },

    order_status: {
      type: String,
      enum: [
        "placed",
        "confirmed",
        "processing",
        "shipped",
        "delivered",
        "cancelled",
        "returned",
      ],
      default: "placed",
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Order", orderSchema);
```

### CRUD — `/api/orders`

| Method | Route                    | Description                                |
| ------ | ------------------------ | ------------------------------------------ |
| POST   | `/api/orders`            | Customer — place order (from cart)         |
| GET    | `/api/orders/my`         | Customer — own order list                  |
| GET    | `/api/orders/:id`        | Get order detail                           |
| GET    | `/api/orders`            | Admin — list all orders (filter by status) |
| PUT    | `/api/orders/:id/status` | Admin — update order status                |
| PUT    | `/api/orders/:id/cancel` | Customer — cancel order (if allowed)       |

---

## 13. `order_history`

```js
const orderHistorySchema = new mongoose.Schema({
  order_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Order",
    required: true,
  },
  status: { type: String, required: true },
  note: String,
  updated_by: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  updated_at: { type: Date, default: Date.now },
});

module.exports = mongoose.model("OrderHistory", orderHistorySchema);
```

### CRUD — `/api/order-history`

| Method | Route                         | Description                                                |
| ------ | ----------------------------- | ---------------------------------------------------------- |
| GET    | `/api/order-history/:orderId` | Get status timeline for an order                           |
| POST   | `/api/order-history`          | Admin — add status entry (auto-triggered on status update) |

---

## 14. `payment`

```js
const paymentSchema = new mongoose.Schema(
  {
    order_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: true,
    },
    customer_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
    },
    mode_of_payment: { type: Number, enum: [0, 1, 2, 3], required: true }, // 0 cash,1 upi,2 neft,3 bank transfer
    amount: { type: Number, required: true },
    status: {
      type: String,
      enum: ["pending", "paid", "failed", "refunded"],
      default: "pending",
    },
    transaction_ref: String,
    paid_at: Date,
  },
  { timestamps: true },
);

module.exports = mongoose.model("Payment", paymentSchema);
```

### CRUD — `/api/payments`

| Method | Route                          | Description                     |
| ------ | ------------------------------ | ------------------------------- |
| POST   | `/api/payments/create`         | Create payment record for order |
| POST   | `/api/payments/verify`         | Verify/confirm payment          |
| GET    | `/api/payments/:id`            | Get payment detail              |
| GET    | `/api/payments/order/:orderId` | Get payment by order            |
| PUT    | `/api/payments/:id/refund`     | Admin — mark refunded           |

---

## 15. `delivery`

```js
const statusUpdateSchema = new mongoose.Schema(
  {
    status: String,
    location: String,
    updated_at: { type: Date, default: Date.now },
  },
  { _id: false },
);

const deliverySchema = new mongoose.Schema(
  {
    order_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: true,
    },
    courier_name: String,
    tracking_id: String,
    status: {
      type: String,
      enum: [
        "pending",
        "packed",
        "shipped",
        "out_for_delivery",
        "delivered",
        "failed",
      ],
      default: "pending",
    },
    estimated_delivery_date: Date,
    delivered_at: Date,
    status_updates: [statusUpdateSchema],
  },
  { timestamps: true },
);

module.exports = mongoose.model("Delivery", deliverySchema);
```

### CRUD — `/api/delivery`

| Method | Route                    | Description                            |
| ------ | ------------------------ | -------------------------------------- |
| GET    | `/api/delivery/:orderId` | Get delivery/tracking info             |
| PUT    | `/api/delivery/:orderId` | Admin — update courier/tracking/status |

---

## 16. `review`

```js
const reviewSchema = new mongoose.Schema(
  {
    order_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: true,
    },
    order_item_id: { type: mongoose.Schema.Types.ObjectId, required: true },
    item_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Item",
      required: true,
    },
    customer_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
    },
    color: String,
    size: String,
    rating: { type: Number, min: 1, max: 5, required: true },
    title: String,
    comment: { type: String, required: true },
    images: [String],
    is_verified_purchase: { type: Boolean, default: true },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "approved",
    },
    admin_reply: String,
  },
  { timestamps: true },
);

reviewSchema.index({ order_item_id: 1 }, { unique: true });

module.exports = mongoose.model("Review", reviewSchema);
```

### CRUD — `/api/reviews`

| Method | Route                       | Description                                               |
| ------ | --------------------------- | --------------------------------------------------------- |
| POST   | `/api/reviews`              | Customer — submit review (only for delivered order items) |
| GET    | `/api/reviews/item/:itemId` | Public — list reviews for a product                       |
| PUT    | `/api/reviews/:id`          | Customer — edit own review                                |
| DELETE | `/api/reviews/:id`          | Customer/Admin — delete review                            |
| PUT    | `/api/reviews/:id/reply`    | Admin — add reply                                         |
| PUT    | `/api/reviews/:id/status`   | Admin — approve/reject                                    |

---

## Global Relationship Map

```
customers ──< addresses
customers ──< wishlist >── items
customers ──< cart >── items
customers ──< order ──< order_history
                    ├──< payment
                    ├──< delivery
                    └──< review >── items

items ──> category
items ──> collection
items ──> material

order ──> coupon ──< coupon_usage
```

---

## CRUD API Route Summary (all collections)

| Collection    | Base Route           |
| ------------- | -------------------- |
| users         | `/api/users`         |
| customers     | `/api/customers`     |
| addresses     | `/api/addresses`     |
| category      | `/api/categories`    |
| collection    | `/api/collections`   |
| material      | `/api/materials`     |
| items         | `/api/items`         |
| wishlist      | `/api/wishlist`      |
| cart          | `/api/cart`          |
| coupon        | `/api/coupons`       |
| coupon_usage  | `/api/coupon-usage`  |
| order         | `/api/orders`        |
| order_history | `/api/order-history` |
| payment       | `/api/payments`      |
| delivery      | `/api/delivery`      |
| review        | `/api/reviews`       |

---

## Suggested Build Order

1. `users`, `customers`, `addresses` — auth foundation
2. `category`, `collection`, `material` — master data
3. `items` — product catalog (depends on step 2)
4. `wishlist`, `cart` — customer shopping actions
5. `coupon`, `coupon_usage` — promo engine
6. `order`, `order_history` — checkout + tracking
7. `payment` — payment capture/verification
8. `delivery` — fulfillment tracking
9. `review` — post-delivery feedback loop
