# hehe.cafe

Custom studio storefront for **hehe.cafe** — art prints, originals, DIY kits, artist profiles, checkout with Razorpay & India Post DIGIPIN delivery mapping, thermal/A4 shipping label studio, and live site administration.

## Project Structure

- `frontend/` — Static storefront SPA (`index.html`, `shop.html`, `404.html`, `sw.js`, `manifest.webmanifest`, `shop.js`, `store.js`, modular UI scripts under `frontend/modules/`, and `frontend/manager/`).
- `backend/` — Application backend:
  - **Primary production runtime (`backend/worker.js` -> `backend/worker-dist.js`)**: Cloudflare Worker + Cloudflare D1 SQLite (`backend/d1-firestore.js`) with RTDB auxiliary mirror, `/sitemap.xml`, SSR `/share/*` & `/p/:id` / `/a/:slug` previews, and scheduled maintenance (`markMailforgeHeartbeat`, `pruneExpiredTelemetry`, stock rotation).
  - **Standalone Node server (`backend/index.js` + `backend/http.js` -> `backend/payment.js`)**: Node 22 HTTP server used for local development (`npm --prefix backend start`), the local dev proxy (`scripts/serve.mjs`), and backend tests.
  - **Admin & Mailer modules**: `backend/admin-access.js` (dynamic Master Admin & co-admin email allowlist + notification prefs), `backend/email-status.js` + `backend/uptime.js` (MailForge bridge heartbeat & 8-subsystem deep health monitor), `backend/sitemap.js`, `backend/share-preview.js`, `backend/manager.js`, `backend/service.js`.
- `scripts/` — Static syntax check (`check.mjs`), local dev server (`serve.mjs`), Playwright browser suite (`playwright-suite.mjs`), asset helpers.
- `tests/` & `backend/tests/` — Automated Node test suites for frontend logic, SEO, consent, worker routing, HTTP security, MailForge queue, and uptime health.
- `docs/` — Architecture & roadmap docs including [`docs/PHASE_2_3_EXECUTION_REPORT.md`](docs/PHASE_2_3_EXECUTION_REPORT.md).

## Key Features & Configuration

- **Dynamic Admin Access**: Master Admin and co-admin emails and notification toggles are stored in `storeData/adminAccess` and managed in **Admin -> Team & access** (with bootstrap fallback from `MASTER_ADMIN_EMAIL` / `BOOTSTRAP_ADMIN_EMAILS`).
- **Emailer Queue & Delivery Status**: Real-time MailForge bridge status and per-user/per-order delivery events (`queued`, `sent`, `failed`) are visible in **Admin -> Emailer & queue** and inline on order cards.
- **Branded Share Links**: Configure **Custom share link domain** (`shareOrigin`, e.g. `https://share.hehe.cafe` or `https://hehe.cafe`) in Admin Settings once a Cloudflare Custom Domain or Worker Route is attached to the backend Worker.

## Local Development

```powershell
# Start local frontend (proxying /api, /health, /share, /sitemap.xml to local backend if running)
npm run serve

# Start standalone local Node backend (port 8080 by default)
npm --prefix backend start

# Build Worker bundle (backend/worker-dist.js) & shared modules
npm --prefix backend run build
```

## Verification & Tests

```powershell
npm --prefix backend run build
npm run check
npm test
npm --prefix backend test
npm run test:smoke
```

## Worker Deployment Secrets

Do not commit API keys or personal emails to `backend/wrangler.jsonc`. Set secrets with Wrangler:

```powershell
npx wrangler secret put MASTER_ADMIN_EMAIL --config backend/wrangler.jsonc
npx wrangler secret put FREEIMAGE_API_KEY --config backend/wrangler.jsonc
```
