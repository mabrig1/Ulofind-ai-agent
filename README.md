# UloFind v2.0

**Find Verified Housing & Shops in Nsukka** — student lodges, flats, UNN campus shops, and town commercial spaces in Enugu State, protected by **Ada Multimodal AI Fraud Detection**.

## What's Upgraded in v2.0

| Area | Upgrade Details |
|---|---|
| **Next.js 16 & React 19** | Upgraded from EOL Next.js 14 / React 18 to **Next.js 16.5 (Active LTS)** and **React 19.2**, migrated async `params` across pages/routes, and added ESLint 9 flat config (`eslint.config.mjs`). |
| **Ada Multimodal AI (`claude-sonnet-5-5`)** | Upgraded `@anthropic-ai/sdk` to `v1.22` and `claude-sonnet-5-5`. Ada now **visually inspects uploaded PDFs and images** (tenancy agreements, receipts, UNN allocation letters) via Base64 document/vision blocks instead of only receiving URL strings. |
| **Full Search, Location & Sort Engine** | Wired keyword search (`?q=`), location filtering (`Hilltop`, `Odim`, `Onuiyi`, etc.), budget range, verified filter, sorting (`featured`, `newest`, `price-asc`, `price-desc`, `popular`), and pagination end-to-end from `HomeSearch` to `/api/listings`. |
| **Complete Admin Console (`/dashboard`)** | Built a full Admin Dashboard protected by `ADMIN_SECRET` with KPI analytics, Verify/Feature/Taken toggles, spam deletion, Buyer Lead management, and Ada Fraud Report monitoring. |
| **Student Shortlist (`/saved`) & Lightbox Gallery** | Added persistent local shortlist/bookmarking with navbar counter, interactive thumbnail/fullscreen photo gallery, dynamic OpenGraph metadata, and Nigerian WhatsApp (`080...` → `23480...`) number normalization. |
| **Cloudflare-native data** | MongoDB and Cloudinary replaced by **Cloudflare D1** (listings, leads, fraud reports; schema in `migrations/`) and **Cloudflare R2** (photos and documents, served from `/api/files/*`). The app runs on Cloudflare Workers via OpenNext. |
| **Security Hardening** | Protected `PATCH`/`DELETE` routes with timing-safe `ADMIN_SECRET` auth, added HTML escaping on email templates (XSS fix), SSRF host validation on document fetches, 10 MB + MIME validation on `/api/upload`, and ReDoS-safe regex search. |

---

## Local Setup

### 1. Install dependencies (Node.js 20.9+ required)

```bash
npm install
```

### 2. Configure environment variables

```bash
cp .env.example .env.local
```

Populate `.env.local`:

| Variable | Description |
|---|---|
| `ANTHROPIC_API_KEY` | Anthropic API key |
| `ANTHROPIC_MODEL` | Defaults to `claude-sonnet-5-5` |
| `RESEND_API_KEY` | Resend API key (optional in local dev) |
| `RESEND_FROM_EMAIL` | Verified sender address in Resend |
| `ADMIN_EMAIL` | Email address for new listing & inquiry alerts |
| `ADMIN_SECRET` | Passphrase used to unlock `/dashboard` and admin APIs |
| `NEXT_PUBLIC_SITE_URL` | Public site origin (e.g. `https://ulofind.fintigen.com`) |

The database (D1, binding `DB`) and file storage (R2, binding `UPLOADS`) are configured in `wrangler.jsonc`. In local development Wrangler simulates both on disk under `.wrangler/`.

### 3. Create the local database and seed sample listings

```bash
npm run db:migrate:local
npm run db:seed:local   # optional: 10 sample Nsukka listings
```

### 4. Run development server

```bash
npm run dev
```

Visit `http://localhost:3000` (marketplace) or `http://localhost:3000/dashboard` (admin console).

To run the app in the Workers runtime locally, use `npm run preview`.

---

## Deploying to Cloudflare

One-time setup:

1. Create the D1 database and put its id in `wrangler.jsonc` (`d1_databases[0].database_id`):
   ```bash
   npx wrangler d1 create ulofind-db
   ```
2. Create the R2 bucket:
   ```bash
   npx wrangler r2 bucket create ulofind-uploads
   ```
3. Create the tables (and optionally seed):
   ```bash
   npm run db:migrate:remote
   npm run db:seed:remote
   ```
4. Add the variables above as **Variables and Secrets** on the `ulofind-ai-agent` Worker in the Cloudflare dashboard.

Cloudflare Workers Builds then deploys on every push with `npx wrangler deploy`, which runs the OpenNext build first (see `build` in `wrangler.jsonc`). New migrations in `migrations/` must be applied with `npm run db:migrate:remote` before deploying code that needs them.
