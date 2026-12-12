# BRUNEA — Boutique website and admin panel

One project (Vite + React) for both the customer website and the staff admin panel. Both run on
the boutique backend (`../Backend`): catalogue, cart, coupons, checkout, orders, testimonials,
reviews and accounts are all live.

| Page             | URLs                                                     | Source                    | UI                       |
| ---------------- | -------------------------------------------------------- | ------------------------- | ------------------------ |
| Customer website | `/`, `/collections`, `/cart`, …                          | `src/` (JavaScript)       | Bootstrap 5 + custom CSS |
| Admin panel      | `/admin/login`, `/admin` (dashboard), `/admin/orders`, … | `src/admin/` (TypeScript) | MUI                      |

The two are separate entry pages of the same build (`index.html` and `admin/index.html`), so their
styles never mix. Every `/admin/*` URL serves the admin page; signed-out visitors are sent to
`/admin/login` and return to the page they asked for after signing in.

## Getting Started

```bash
# Start the backend first: npm run dev in ../Backend (optionally npm run seed for test data)

cp .env.example .env   # API settings; the defaults work for local development
npm install
npm run dev            # http://localhost:3000   admin: http://localhost:3000/admin/login
npm run build          # type-checks the admin panel, then builds both pages into /build
npm run preview        # serve the production build locally
npm run lint
```

In development Vite proxies `/api` and `/uploads` to the backend (`VITE_API_PROXY_TARGET`).

## Deploying

Serve `/build` as static files with two fallbacks: `/admin` and `/admin/*` → `/admin/index.html`,
everything else → `/index.html` (`vercel.json` does this on Vercel). If the API is on another
domain, set `VITE_API_URL` before building and add the site's origin to the backend's `CLIENT_URL`.

## Project Structure

```
index.html            # website entry → src/index.jsx
admin/index.html      # admin entry   → src/admin/main.tsx
public/assets/        # admin panel icons and images
src/
├── admin/            # the admin panel (pages, sections, services, layouts, theme, ...)
├── components/       # website: layout, home, products, common, account
├── pages/            # website: one folder per route
├── context/          # ThemeContext, CartContext, WishlistContext, AuthContext
├── hooks/            # useApi, useTestimonials, useScrollReveal, ...
├── services/         # api.js (backend calls)
├── utils/  data/  styles/
├── App.jsx
└── index.jsx
```

## Design System & Theme Customization

The luxury boutique palette is centralized in **`src/styles/variables.css`**:

```css
:root {
  --ink: #17130f;       /* base dark */
  --ivory: #fbf6ee;      /* base light */
  --gold: #c9a15a;        /* primary accent */
  --wine: #6b1029;         /* secondary accent */
  --primary-color: #00fff0; /* original signature accent, used sparingly */
  --secondary-color: #ffffff;
  ...
}
```

Typography pairs **Cormorant Garamond** (display/editorial headings) with
**Poppins** (UI/body text). Dark mode overrides live in the same file under
`[data-theme="dark"]`.

## Image Resilience

Every product, hero, and gallery image renders through the `SmartImage`
component (`src/components/common/SmartImage.js`). If a source image fails
to load for any reason (network, hotlink restrictions, etc.), it gracefully
falls back to an elegant on-brand gradient placeholder instead of a broken
image icon — the layout never breaks. Swap in your own licensed photography
by updating the URLs in `src/data/products.js` and `src/data/siteData.js`.

## Key Features

- Full-screen editorial hero with autoplay/looped/muted background video,
  a static image fallback layer (so the hero never breaks if video fails
  to load), animated entrance content, and a mouse-driven 3D tilt ornament.
- Scroll-reveal animations, a real-time 3D tilt hook (`useTilt3D`), a
  scroll-parallax hook (`useParallax`), animated count-up statistics, a
  clip-path image curtain reveal, and a marquee ticker — visible, meaningful
  motion rather than decorative-only CSS. `prefers-reduced-motion` is
  respected throughout.
- Homepage sections: Hero, Marquee, Category Showcase, Featured Collection,
  Bridal Feature (editorial split), Best Sellers & Trending (tabbed), Our
  Story, Seasonal Collection, Why Choose Us (with animated stats), Client
  Testimonials, Style Gallery (masonry), Newsletter.
- Catalogue organized around Sarees, Designer Sarees, Lehengas, Salwar
  Suits, Bridal Collection, Party Wear, and Accessories, with search,
  category/price/size/color/rating filters, and sort.
- Light/Dark theme toggle, persisted to `localStorage`.
- Cart, Wishlist, and Auth state managed via React Context +
  `localStorage` persistence.
- Multi-step Checkout UI (Shipping → Payment → Review) with a mock order
  confirmation flow.
- Admin Dashboard at **`/admin`** (login at `/admin/login`):
  - Demo credentials: `admin@boutique.com` / `admin123`
  - Dashboard stats & charts, Product/Category/Order/Customer/Inventory/
    Coupon/Review/Enquiry/User management, Settings, Admin Profile.
- SEO: per-page `<title>`, meta description/keywords/robots, canonical URL,
  Open Graph & Twitter Card tags (via the lightweight `SEO` component),
  semantic HTML5 elements, and descriptive image `alt` text throughout.
- Performance: route-level code-splitting via `React.lazy`/`Suspense`,
  lazy-loaded images, optimized animations.

## Notes on Mock Data

Product, order, customer, and review data in `src/data/` is illustrative
sample content (including stock photography) meant to demonstrate the UI.
Swap in real product data, your own photography, and a backend/API layer
(via `src/services/`) when ready for production use.

## Browser Support

Modern evergreen browsers (Chrome, Firefox, Safari, Edge). Responsive from
360px mobile widths up through large desktop monitors.
