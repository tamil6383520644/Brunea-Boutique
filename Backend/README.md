# Boutique Backend

REST API for a boutique shop — Node.js, Express and MongoDB (Mongoose).
Schema and routes follow [`boutique-shop-collections.md`](./boutique-shop-collections.md) (16 collections).

## Setup

```bash
npm install
cp .env.example .env     # set MONGO_URI, JWT_SECRET and the ADMIN_* values
npm run create-admin     # creates the first admin account
npm run seed             # optional: test data for every scenario (see below)
npm run dev              # http://localhost:5000
```

## Test data

`npm run seed` adds catalogue items, coupons, customers, orders in every status, payments, deliveries,
reviews, carts, wishlists and contact messages, spread over the last six months so the dashboard charts
have data. Running it again replaces its own records; `npm run seed:clean` removes them. Nothing else in
the database is touched (seed accounts use `@seed.boutique.test` emails; items and coupons are matched by
the names/codes in `scripts/seed.js`). Every seed account's password is `Test@123`.

| Account | Use it to test |
|---|---|
| `admin@seed.boutique.test` / `staff@…` / `disabled.staff@…` | dashboard as admin, as staff, disabled login |
| `priya@…` | orders in every state, reviews (approved / pending), an unreviewed delivered order, wishlist |
| `arjun@…` | out-of-state address (IGST), shipped order, cart with a price change and too little stock |
| `divya@…` | abandoned cart with `WELCOME10` applied, processing/confirmed orders |
| `meera@…` | cancelled, returned and failed-payment orders |
| `kavya@…` | first-time shopper: items in cart, no address, no orders |
| `blocked@…` | blocked account (login refused) |

Coupons: `WELCOME10`, `FESTIVE500`, `SAREE15`, `BRIDAL20` work; `LUCKY1000` is used up, `MONSOON25` expired,
`NEWYEAR30` not started, `STAFF40` inactive.

MongoDB can be local or a MongoDB Atlas connection string.

## Project structure

```
scripts/createAdmin.js    first admin account
src/
  app.js, server.js
  config/db.js
  models/                 16 Mongoose models (+ plugins/password.js)
  controllers/            one per collection
  routes/                 one per collection
  services/               cross-collection logic
    orderService.js       place order, status changes (restock, coupon release, delivery sync, history)
    couponService.js      coupon rules + discount calculation
    stockService.js       atomic per-color/size stock
    pricing.js            shipping fee
  middleware/             auth + errors
  utils/
```

## Authentication

There are two kinds of accounts, each with its own login:

| Account | Login | Token used for |
|---|---|---|
| Staff / admin (`users`) | `POST /api/users/login` `{ email or mobile, password }` | back-office routes |
| Customer (`customers`) | `POST /api/customers/login` `{ customer_email or customer_number, password }` | shopping routes |

Send the token as `Authorization: Bearer <token>`. `GET /api/users/me` returns the signed-in staff/admin account.

`CLIENT_URL` is the CORS allow-list and accepts several comma-separated origins
(in development the website and its admin panel, `/admin`, both run on `http://localhost:3000` and reach the API through the Vite proxy).

- **Admin only:** managing `/api/users`.
- **Staff (admin or staff):** every other route the plan marks "Admin".

## Endpoints

All base routes from the plan are mounted: `/api/users`, `/api/customers`, `/api/addresses`, `/api/categories`,
`/api/collections`, `/api/materials`, `/api/items`, `/api/wishlist`, `/api/cart`, `/api/coupons`,
`/api/coupon-usage`, `/api/orders`, `/api/order-history`, `/api/payments`, `/api/delivery`, `/api/reviews`.
See the plan for the full route list. Notes on behaviour:

**Lists** that paginate take `?page=&limit=` and return `{ data, pagination: { page, limit, total, pages } }`.
For staff, the paginated lists (users, customers, coupons, items) also take `created_from` / `created_to`
(`YYYY-MM-DD`, inclusive) and `sort_by` + `order=asc|desc` (whitelisted columns; unknown columns fall back to newest first).
Coupons also filter by `discount_type`; items by `status=active|inactive`.

**Items** — `GET /api/items` filters: `category`, `collection` (id or slug), `material`, `min_price`, `max_price`,
`size`, `color` (both accept comma-separated lists), `min_rating`, `on_discount=true`, `availability`, `search`;
`sort=newest|price_asc|price_desc|rating|discount`. `GET /api/items/filters` returns the colors, sizes and price range
of active items for the website's filters.
Discount fields, `available_sizes` and `availability` are calculated automatically from
prices and variant stock (`made_to_order` is never overridden). Deleting an item that has orders deactivates it.

**Cart** — `:itemId` in `PUT/DELETE /api/cart/:itemId` is the **cart line `_id`** (returned in `GET /api/cart`),
so the same product can be in the cart in several sizes/colors. The cart response includes a `summary` with
subtotal, coupon discount, shipping and total, all at current prices.

**Placing an order** — `POST /api/orders { address_id, mode_of_payment, transaction_ref? }` converts the cart.
Prices, stock and the coupon are re-checked on the server; stock is reserved atomically. The same request
creates a pending payment, a delivery record, the coupon usage and the first history entry.

- `mode_of_payment`: 0 cash, 1 UPI, 2 NEFT, 3 bank transfer
- Prices are **GST-inclusive**. Tax is split out per line: CGST+SGST when the address is in `SHOP_STATE`, otherwise IGST.

**Order status** — moves forward `placed → confirmed → processing → shipped → delivered` (steps can be skipped).
It can be cancelled before shipping and returned after shipping.

- Cancel/return put the stock back.
- Cancel releases the coupon.
- Every change is written to `order_history`.
- Customers can cancel while the order is `placed` or `confirmed`.

**Payments** — staff confirm with `POST /api/payments/verify { payment_id, status: "paid"|"failed" }`.
A paid payment moves a `placed` order to `confirmed`.

**Delivery** — `PUT /api/delivery/:orderId` with `status` `packed`/`shipped`/`delivered` also moves the order
to `processing`/`shipped`/`delivered`.

**Reviews** — allowed only for delivered order items, one per order item. Item ratings are recalculated from
approved reviews. `GET /api/reviews` (staff) lists reviews for moderation.

**Coupons** — rules for which items qualify, minimum order value, maximum discount, per-user and total limits,
validity dates, and "not stackable with item discount" (the coupon skips items already on sale).
`POST /api/coupons/validate` works for guests (send `items`) or logged-in customers (uses the cart).
`GET /api/coupons/public` lists the coupons the website can show (active, in date, not used up).
A coupon that has been used is deactivated rather than deleted.

**Uploads** — `POST /api/uploads` (staff, multipart field `files`, up to 10 JPG/PNG/WEBP/GIF images of 5 MB each)
returns `{ files: [{ url, name, size }] }`. Files are saved in `uploads/` (git-ignored) and served publicly at `/uploads/<file>`;
store the returned `/uploads/…` path in item/category/collection image fields. Back up this folder with the database.

**Pre-register** — `/api/pre-register` handles pieces that are not in stock yet. Staff add items with a limited
count (`total_slots`) and a per-customer limit. Customers reserve slots (`POST /api/pre-register`), and staff move
each reservation through `pending → confirmed → arrived → delivered`.

- `GET /api/pre-register/items/public` (`?banner=true` for the home banner) lists only items that still have slots
  and haven't passed `closes_at`. An item disappears from the website once its count runs out.
- Slots are reserved atomically, so two customers can't take the last one.
- Cancelling a reservation (customers while it is `pending`, staff any time before delivery) frees its slots.
- Staff routes: `GET/POST /items`, `GET/PUT/DELETE /items/:id`, `GET /registrations`, `PUT /registrations/:id`.
  Customer routes: `GET /mine`, `PUT /mine/:id/cancel`.
