# Naturique — Organic Food E-Commerce Platform

A mobile-first, bilingual (Bangla & English) organic food e-commerce platform built with **Next.js (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS v4**, and **SQLite** (with Cloudflare D1 migration schema ready for edge deployment).

> **Live Demo:** [https://naturique.jakariacd.workers.dev](https://naturique.jakariacd.workers.dev) *(Deployed on Cloudflare Workers + D1)*

---

## Key Features

- **Mobile-First Responsive Storefront:** Custom Forest & Golden Harvest palette (`#1B3F2F`, `#143024`, `#C85730`, `#D49A3A`, `#E3D4BC`, `#F1E8D8`) with touch-friendly navigation, 4×2 mobile category grids, auto-sliding swipeable hero carousel, and compact bottom navigation bar.
- **Shop, Filters & Instant Search:** Category filtering, discount/offers spotlight (`/offers`), sorting, header live search, and detailed product pages (`/product/[id]`).
- **Combo Builder & Pantry Packs (`/pantry`):** Ready-made family combo packs with automatic discount calculations and a custom combo builder.
- **Cart, Checkout & COD + WhatsApp Flow:** Slide-in cart drawer, `/cart`, `/checkout` with saved delivery addresses (up to 3), coupon validation, Cash on Delivery (COD), and pre-filled WhatsApp order confirmation.
- **Customer Accounts & Security:** Optional Google OAuth 2.0 1-click sign-in, OTP/password login, Cloudflare Turnstile human verification, `crypto.scryptSync` password hashing, and `HttpOnly; SameSite=Lax` sessions.
- **Full Admin Dashboard (`/admin`):**
  - Mobile-first hamburger menu, slim KPI summary cards, and zero-horizontal-scroll card views across all tabs.
  - Manage **Orders** (search, status filter, print invoice, CSV export), **Customers**, **Products** (category filter, inline price/stock edit, modal editor with image uploads), **Homepage Builder**, **Combos**, **Special Offers**, **Coupons**, **Messages**, **Complaints**, **Reviews**, **Team & Role Permissions Matrix**, **Settings**, and **Security Audit Logs**.
- **Customer Support Pages:** Order Tracking (`/track-order`), FAQ (`/faq`), Contact (`/contact` with image attachment), Complaint Center (`/complaint`), and Policy pages (`/privacy`, `/terms`, `/return-policy`).

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js `16.5.3` (App Router, Server Actions) |
| UI Library | React `19.3.1`, TypeScript `7.1.2` |
| Styling | Tailwind CSS `4.3.5` (`@tailwindcss/postcss`) |
| Motion & Icons | Framer Motion `15.0.3`, Lucide React `1.94.0` |
| Database | Local SQLite (`node:sqlite`), Cloudflare D1 schema (`db/schema.sql`) |
| Security | `crypto.scryptSync`, `HttpOnly` sessions, CSP headers, Cloudflare Turnstile |

---

## Folder Structure

```text
naturique/
├── assets/branding/       # Brand logo source files
├── data/                  # Product/category/config JSON data (local SQLite gitignored)
├── db/                    # SQLite / Cloudflare D1 schema & seed SQL
├── public/                # Static images and assets (uploads gitignored)
├── scripts/               # Database seed & SQL generator scripts
├── src/
│   ├── app/               # Next.js App Router pages & Server Actions (actions/)
│   ├── components/        # Modular UI components (admin, cart, checkout, home, shop, etc.)
│   ├── lib/               # DB helpers, auth, permissions, combos, i18n, formatting
│   └── types/             # Shared TypeScript types
├── .env.example           # Safe environment variable template
├── next.config.ts         # Next.js configuration & security headers
├── package.json           # Dependencies & npm scripts
└── wrangler.jsonc         # Cloudflare Workers / D1 configuration template
```

---

## Getting Started (Local Setup)

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and fill in your local values (never commit `.env.local`):
   ```bash
   cp .env.example .env.local
   ```

3. **Seed the local SQLite database:**
   ```bash
   ADMIN_EMAIL="admin@naturique.local" ADMIN_PASSWORD="your-strong-password" node scripts/seed-db.mjs
   ```

4. **Run the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start Next.js development server |
| `npm run build` | Build production bundle |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint checks |
| `node scripts/seed-db.mjs` | Seed local SQLite database |
| `node scripts/generate-seed-sql.mjs` | Generate `db/seed.sql` for Cloudflare D1 |

---

## Cloudflare D1 Preparation (Production)

Before deploying to **Cloudflare Workers**, migrate local file-based SQLite (`node:sqlite`) to **Cloudflare D1** and local uploads to **Cloudflare R2**:

```bash
npx wrangler d1 create naturique-db
npx wrangler d1 execute naturique-db --local --file=./db/schema.sql
npx wrangler d1 execute naturique-db --local --file=./db/seed.sql
```

---

## Author

**Jakaria Tanim**
- GitHub: [@jakariatanim](https://github.com/jakariatanim)
- LinkedIn: [linkedin.com/in/jakariatanim](https://www.linkedin.com/in/jakariatanim)
- Email: [jakaria.learn@gmail.com](mailto:jakaria.learn@gmail.com)
