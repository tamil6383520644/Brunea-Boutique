## Minimal UI ([Free version](https://free.minimals.cc/))

![license](https://img.shields.io/badge/license-MIT-blue.svg)

![preview](public/assets/images/minimal-free-preview.jpg)

> Free React Admin Dashboard made with Material-UI components and React + Vite.js.

## Pages

- [Dashboard](https://free.minimals.cc/)
- [Users](https://free.minimals.cc/user)
- [Products](https://free.minimals.cc/products)
- [Blog](https://free.minimals.cc/blog)
- [Sign in](https://free.minimals.cc/sign-in)
- [Not found](https://free.minimals.cc/404)

## Connecting to the boutique backend

```bash
cp .env.example .env   # VITE_API_URL=/api, VITE_API_PROXY_TARGET=http://localhost:5000
npm run dev            # http://localhost:3039 — /api is proxied to the backend
```

- `src/lib/api-client.ts` — fetch wrapper: base URL, Bearer token, JSON, errors (`ApiError`), 401 → sign out
- `src/auth/` — `AuthProvider`/`useAuth` (login, logout, session restore via `/api/users/me`), `AuthGuard`, `GuestGuard`
- `src/services/` — typed calls per resource (`userService`, `itemService`); add new resources here

### Admin CRUD pages

Products, Categories, Collections, Materials, Coupons and Users (admin only) each have a list + create/edit modal + delete.

- `src/sections/common/` — shared pieces: `CrudTable` (sort, select, row menu, confirm delete, bulk delete, pagination),
  `FormDialog` (modal form), `ListToolbar`, filter fields (`OptionFilter`, `SelectFilter`, `RangeFilter`, `DateRangeFilter`),
  `ActiveFilters` (chips), zod helpers
- `src/components/filters-drawer` — the "Filters" button + right drawer
- From the full Minimal kit: `custom-dialog`, `custom-popover`, `hook-form` (without editor/upload/phone/country fields),
  `custom-date-range-picker`, `filters-result`, `table`, `empty-content`, `snackbar`, `custom-breadcrumbs`, `number-input`
- To add a resource: a service in `src/services`, a `<name>-form-dialog.tsx` + `view/<name>-list-view.tsx` modelled on
  `sections/material` (all rows in memory) or `sections/coupon` (server-side paging/filtering), a page, a route and a nav entry.

Sign in with a staff/admin account (create one with `npm run create-admin` in `Backend`).
In production set `VITE_API_URL` to the full API URL and add the site origin to the backend's `CLIENT_URL`.

## Quick start

- Clone the repo: `git clone https://github.com/minimal-ui-kit/material-kit-react.git`
- Recommended: `Node.js v20.x`
- **Install:** `npm i` or `yarn install`
- **Start:** `npm run dev` or `yarn dev`
- **Build:** `npm run build` or `yarn build`
- Open browser: `http://localhost:3039`

## Upgrade to PRO Version

| Minimal Free                | [Minimal Pro](https://material-ui.com/store/items/minimal-dashboard/)                                   |
| :-------------------------- | :------------------------------------------------------------------------------------------------------ |
| **6** Pages                 | **70+** Pages                                                                                           |
| **Partial** theme customize | **Fully** theme customize                                                                               |
| -                           | **Next.js** version                                                                                     |
| -                           | **TypeScript** version (Standard Plus and Extended license)                                             |
| -                           | Design **Figma** file (Standard Plus and Extended license)                                              |
| -                           | Authentication with **Amplify**, **Auth0**, **JWT**, **Firebase** and **Supabase**                      |
| -                           | Light/dark mode, right-to-left, form validation... ([+more components](https://minimals.cc/components)) |
| -                           | Complete users flows                                                                                    |
| -                           | 1 year of free updates / 6 months of technical support                                                  |
| -                           | Learn more: [Package & license](https://docs.minimals.cc/package)                                       |

## License

Distributed under the [MIT](https://github.com/minimal-ui-kit/minimal.free/blob/main/LICENSE.md) license.

## Contact us

Email: support@minimals.cc
