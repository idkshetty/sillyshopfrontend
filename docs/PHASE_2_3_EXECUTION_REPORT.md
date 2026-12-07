# Phase 2 & Phase 3 Execution Report: From Single Storefront to Multi-Tenant Website Builder Framework

This report outlines the concrete architecture, data schemas, sprint roadmap, verification gates, and unit economics required to evolve the **hehe.cafe** storefront codebase into a full **no-code website builder** (Phase 2) and a **multi-tenant SaaS builder framework** (Phase 3), building on the security, performance, SEO, consent, and monitoring foundations completed in Phases 0 and 1.

---

## Executive Summary

| Phase | Goal | Primary Lever | Key Deliverable |
| :--- | :--- | :--- | :--- |
| **Phase 0 & 1** *(Complete)* | Hardened, fast, compliant single-storefront platform | Token revocation, App Check binding, IP anonymization, code-splitting, SSR sitemap & OG tags, consent & RUM | Production-ready `hehe.cafe` on Cloudflare Workers + D1 + GitHub Pages |
| **Phase 2** | **No-Code Visual Website Builder** | Declarative JSON block-tree renderer + live CSS design-token studio + draft/publish versioning + R2 media pipeline | Re-layout any page without code edits; safe instant rollback; zero-loss responsive media |
| **Phase 3** | **Multi-Tenant SaaS Framework** | Tenant-partitioned relational D1 schema + Cloudflare for SaaS Custom Hostnames + generalized commerce engine + BYO/sub-domain email routing | Launch isolated storefronts at `<slug>.builder.app` or merchant custom domains in seconds |

---

## Phase 2 — Visual Website Builder Engine & Storefront Customizability

Right now, `frontend/storefront-view.js` and `frontend/store-settings.js` combine fixed section renderers (`homeMarkup`, `storyMarkup`, `artistsPageMarkup`) with ordered section IDs (`homeSectionOrder`) and basic `promoBlocks`. Phase 2 elevates this into a composable block-tree builder without sacrificing sub-second load times.

### 2.1 Declarative JSON Block-Tree Schema (`pages[]`)

Replace rigid per-page templates with a normalized page tree stored in `storeData/pageLayouts` (draft vs published):

```json
{
  "version": 2,
  "pages": {
    "home": {
      "title": "Home",
      "seo": { "title": "", "description": "", "noindex": false },
      "blocks": [
        {
          "id": "blk_hero_01",
          "type": "hero-banner",
          "visible": true,
          "spacing": { "pt": "0", "pb": "lg" },
          "props": {
            "eyebrow": "Original artworks & prints",
            "heading": "Handcrafted in Bengaluru",
            "ctaLabel": "Explore artworks",
            "ctaHref": "/shop",
            "mediaId": "med_banner_01",
            "focalPoint": { "x": 50, "y": 42 }
          }
        },
        {
          "id": "blk_grid_02",
          "type": "product-grid",
          "visible": true,
          "props": {
            "source": "featured",
            "columnsDesktop": 4,
            "columnsMobile": 2,
            "showQuickAdd": true
          }
        }
      ]
    }
  }
}
```

#### Block Registry & Extensibility
Create `frontend/modules/blocks/registry.js` registering pure renderers and JSON-schema inspector definitions per `type`:
- `hero-banner`, `rich-text`, `split-media-text`, `product-grid`, `artist-spotlight`, `review-carousel`, `faq-accordion`, `newsletter-capture`, `custom-embed` (sanitized allowlist of iframe origins only), `spacer-divider`.
- Shared sanitizer (`validateBlockTree`) runs on both client preview and Worker save endpoint to guarantee no inline `<script>` / `javascript:` URLs can be stored.

### 2.2 Design-Token Theme Studio

Replace scattered color/font overrides with a single validated `themeTokens` object mapped directly to CSS custom properties on `:root` (`frontend/modules/theme-tokens.js`):

- **Palette**: `--bg`, `--surface`, `--ink`, `--muted`, `--accent`, `--accent-ink`, `--border`, `--danger`, `--success` — plus automated **WCAG AA contrast validator** warning the merchant if `--ink` / `--bg` or `--accent-ink` / `--accent` drops below `4.5:1`.
- **Typography**: curated self-hosted / variable-font pairings (`headingFont`, `bodyFont`, `baseSizePx`, `typeScale` ratio `1.125`–`1.333`).
- **Shape & Rhythm**: `radiusSm/Md/Lg`, `buttonStyle` (`solid` | `outline` | `pill`), `cardShadow` (`none` | `subtle` | `elevated`), `containerMaxWidth`.
- **Theme Presets**: 4–6 starter presets (*Gallery Editorial*, *Warm Ceramic*, *Minimal Monochrome*, *Vibrant Pop*) that populate `themeTokens` cleanly.

### 2.3 Draft vs Published Staging, Undo/Redo & Instant Rollback

Currently saving in the admin dashboard mutates live state immediately. Upgrade storage to split live from work-in-progress:
1. **`draft` vs `published` snapshots**: Store `storeData/draftState` alongside `storeData/publishedState` + `storeData/releaseHistory` (last 10–20 immutable snapshots keyed by timestamp + `actorEmail`).
2. **Command-pattern Undo/Redo stack** in the visual editor (`live-site-editor.js` / `content-editor.js`): `50`-step in-memory history (`Ctrl+Z` / `Ctrl+Shift+Z`) backed by `localStorage` crash recovery.
3. **Preview Token URL**: Worker endpoint `GET /api/preview?token=...` issues a short-lived signed preview token allowing admins to test `?preview=draft` on real mobile devices before clicking **Publish**.
4. **One-click Rollback**: Restores any prior snapshot in `releaseHistory` to `publishedState` atomically.

### 2.4 Cloudflare R2 Media Pipeline & Responsive Srcset

Move away from inline Base64 data URLs and third-party image hosts toward a dedicated **Cloudflare R2** bucket bound to the Worker (`R2_MEDIA`):
- **Upload Endpoint (`POST /api/media/upload`)**: Validates MIME magic bytes (JPEG/PNG/WebP/AVIF), strips EXIF GPS privacy metadata, stores master object in R2 under `tenants/<tenantId>/media/<uuid>.<ext>`.
- **Edge Resizing & Caching**: Serve via `/media/<key>?w=400|800|1400&f=webp` using Cloudflare Images/Transformations (or pre-generated WebP variants on upload via client `<canvas>` + Worker validation) with `Cache-Control: public, max-age=31536000, immutable`.
- **Media Picker UI (`frontend/modules/media-library-ui.js`)**: Searchable grid showing dimensions, file size, focal-point selector (`object-position`), `alt` text enforcement, and reference count ("Used on 2 artworks").

---

## Phase 3 — Multi-Tenant SaaS Framework & Edge Infrastructure

To turn `hehe.cafe` into a builder framework hosting **N independent merchant stores** from one deployment, isolate tenant state at every layer: database, domain routing, checkout keys, media, and transactional email.

### 3.1 Normalized Relational D1 Schema (Migrating off Blob Documents)

In `backend/d1-firestore.js`, store documents currently behave like coarse JSON blobs in a single document store. Under multi-tenancy, heavy queries (filtering orders, counting inventory, analytics rollups) must move to indexed SQL tables partitioned by `tenant_id`:

| Table | Primary Key & Indexes | Purpose |
| :--- | :--- | :--- |
| `tenants` | `id` (PK), `slug` (UNIQUE), `custom_domain` (UNIQUE), `status`, `plan_tier` | Tenant identity, billing tier, domain binding |
| `tenant_members` | `(tenant_id, user_uid)` (PK), `email`, `role` (`owner`, `admin`, `editor`) | Per-store RBAC & notification preferences |
| `store_revisions` | `id` (PK), `(tenant_id, status, created_at)` | `draft`, `published`, and `archived` layout/theme/settings JSON |
| `products` | `(tenant_id, id)` (PK), `(tenant_id, visible, display_order)`, `(tenant_id, artist_slug)` | Indexed catalog queries & atomic `UPDATE products SET stock = stock - ? WHERE tenant_id = ? AND id = ? AND stock >= ?` |
| `artists` | `(tenant_id, id)` (PK), `(tenant_id, slug)` | Creator profiles per store |
| `orders` | `(tenant_id, id)` (PK), `(tenant_id, customer_uid, created_at)`, `(tenant_id, status)` | Orders, quotes, Razorpay IDs, refund state |
| `email_events` | `id` (PK), `(tenant_id, order_id, created_at)`, `(tenant_id, status)` | Per-tenant transactional mail queue & audit log |
| `site_events` | `id` (PK), `(tenant_id, occurred_at)`, `(tenant_id, visitor_id)` | Anonymized traffic & RUM with 90-day SQL `DELETE` pruning |
| `audit_log` | `id` (PK), `(tenant_id, created_at)` | Immutable security & content audit trail |

> **Security invariant**: Every SQL query helper in `backend/` must accept a mandatory validated `tenantId` context derived from the **request hostname**, never trusting a `tenantId` passed blindly in a request body for unauthenticated routes, and checking `tenant_members` on authenticated admin routes.

### 3.2 Host-Based Routing & Cloudflare for SaaS Custom Domains

Eliminate static GitHub Pages limitations where dynamic routes and crawlers rely on hash URLs or `workers.dev`:
1. **Single Edge Origin (Cloudflare Pages + Worker OR Full-Stack Worker Assets)**: Serve both static storefront assets and `/api/*`, `/sitemap.xml`, `/robots.txt`, `/p/:id`, `/a/:slug` from the same apex origin so cookies, service workers, canonical tags, and share URLs share one domain with zero CORS preflights.
2. **Subdomain Provisioning**: `*.yourbuilder.app` wildcard CNAME resolves to the edge Worker; Worker extracts `<slug>` from `Host` header.
3. **Custom Merchant Domains (Cloudflare for SaaS)**:
   - Merchant clicks **"Connect Domain"** in Admin → Worker creates a Custom Hostname via Cloudflare API → UI displays single `CNAME` + TXT verification record.
   - Cloudflare issues automatic DV TLS certificates per custom domain (`SSL for SaaS` includes 100 free custom hostnames; `\$0.10/month` per hostname thereafter).
4. **Edge SSR Shell Injection**: When HTML is served for `/product/:id` or `/p/:id`, the Worker streams `index.html` through `HTMLRewriter` to inject per-tenant `<title>`, OG/Twitter meta tags, `<link rel="canonical">`, JSON-LD, and preloaded `window.__INITIAL_STATE__` (theme + critical product) so LCP & social unfurls work natively with zero extra RTT.

### 3.3 Generalized Commerce & Plugin Engine

Decouple `hehe.cafe`-specific art defaults from the core commerce engine:
- **Catalog Schema Modes**: Parameterize product attributes via `tenant.catalogSchema` (`art_prints` with `dimensions`/`material`/`backAttachment` vs `apparel` with `size`/`color` variants vs `digital` with instant download URLs).
- **Variant & Inventory Matrix**: Replace single-integer `product.stock` with `product_variants` (`sku`, `options_json`, `price_paise`, `stock`) when variants are enabled.
- **Shipping Calculators**: Abstract `shippingPaiseForQuantity()` into pluggable strategies (`flat_per_order`, `per_item`, `weight_tier`, `free_above_threshold`, `carrier_rate`).
- **Payment Provider Abstraction (`PaymentAdapter`)**: Extract Razorpay logic out of `backend/service.js` into adapters (`razorpay`, `stripe`, `cashfree`) where each tenant stores encrypted API credentials (`AES-GCM` encrypted with Worker `TENANT_SECRET_KEY` in D1) + webhook signing secret at `/webhooks/:provider/:tenantId`.
- **Tax & Invoicing Templates**: Configurable GST/VAT rules, invoice numbering sequence per tenant, and custom store logo/address on generated PDFs (`downloads.js`).

### 3.4 Multi-Tenant Transactional Email

Upgrade single-sender MailForge/Apps Script bridge for N tenants:
- **Standard Path**: Integrate **Resend / Postmark / Amazon SES API** with per-tenant `From` identity (`"Studio Name <orders@tenant-domain.com>"` verified via DKIM CNAME records shown in the Admin `Emailer & queue` tab), falling back cleanly to `orders+<tenantSlug>@mail.yourbuilder.app` when the merchant hasn't verified a custom domain.
- **Per-Tenant Email Queue**: Keep the **D1-backed retry queue** and **Emailer & Queue** dashboard introduced in Step 2, scoped by `tenant_id` so every merchant sees bounce rates, retry backoff status, and one-click manual resend per order.

---

## Sequenced Sprint Roadmap & Verification Gates

| Sprint | Scope | Key Exit / Verification Gate |
| :--- | :--- | :--- |
| **Sprint 1 (2 wks)** | JSON Block-Tree Schema + Block Registry (`home`, `about`, custom pages) | All existing `hehe.cafe` homepage sections render identically from seeded v2 block tree; XSS payload rejected by schema validator tests |
| **Sprint 2 (2 wks)** | Theme Token Studio + Draft/Publish Staging + Release History + R2 Media Uploader | Visual diff 0 regressions on mobile/desktop; WCAG AA contrast warnings block unreadable token saves; rollback restores prior snapshot in <1s |
| **Sprint 3 (2 wks)** | Unified Cloudflare Origin (`HTMLRewriter` SSR + Clean URLs) + Schema Migration (`tenant_id` tables) | Lighthouse Performance >=95, SEO 100 on `/product/:id`; zero cross-tenant data leakage in automated isolation test suite |
| **Sprint 4 (2 wks)** | Tenant Onboarding Wizard + Cloudflare for SaaS Custom Domains + Generalized Shipping/Payments | New tenant store created, verified on test custom domain, completes sandbox checkout & webhook fulfillment end-to-end |
| **Sprint 5 (1 wk)** | Multi-Tenant Email (SES/Resend DKIM + Queue) + Billing Tier Quotas + Chaos Testing | D1 backup/restore drill verified; load test at 500 req/s passes p95 < 120ms Worker CPU time |

---

## Infrastructure Cost & Quota Model (Cloudflare + Firebase Auth)

| Component | Free / Baseline Tier | Scale Unit Cost | Notes |
| :--- | :--- | :--- | :--- |
| **Cloudflare Workers + Assets** | `\$5/mo` Workers Paid plan (10M reqs included) | `\$0.30` per additional 1M requests | Covers API, SSR OG injection, cron jobs, and static assets under one origin |
| **Cloudflare D1** | 5 GB storage, 25B rows read, 50M rows written/mo included | `\$0.75`/GB storage, `\$1.00`/M writes | Partition `site_events` with 90-day TTL pruning (`pruneExpiredTelemetry`) to keep row count small |
| **Cloudflare R2** | 10 GB storage, zero egress fees | `\$0.015`/GB-month | Eliminates Firebase Base64 document bloat and external host outage risk |
| **Cloudflare for SaaS** | 100 custom hostnames free | `\$0.10`/hostname/month | Automates SSL certificates & routing for merchant domains |
| **Firebase Auth (Identity)** | Free up to 50k MAUs (email/password + Google OAuth) | Usage-based above 50k MAUs | Keep for identity or swap to tenant-scoped OIDC/JWT when onboarding enterprise tiers |
| **Transactional Email (SES / Resend)** | Free / minimal starter | ~`\$0.10`–`\$0.90` per 1,000 emails | Keeps MailForge as optional zero-cost fallback bridge |

---

## Top Technical Risks & Mitigations

1. **Cross-Tenant Data Leak (IDOR)** — *Mitigation*: Enforce `tenant_id` extraction exclusively from verified request `Host` + JWT `tenant_id`/membership lookup in D1; wrap all SQL queries in a `scopedDb(tenantId)` helper that rejects raw un-scoped SQL in CI lint checks.
2. **Stored XSS via Custom Blocks / CSS Studio** — *Mitigation*: Strictly validate CSS token values against regex allowlists (colors/units/font slugs), strip `<script>`, `on*=` attributes, and unsafe URLs via shared isomorphic sanitizer before DB write and render.
3. **Overselling Inventory Under Flash Traffic** — *Mitigation*: Use atomic conditional SQL `UPDATE products SET stock = stock - ?1 WHERE tenant_id = ?2 AND id = ?3 AND stock >= ?1` (already proven in `d1-firestore.js` transactions) with idempotency keys on checkout.
4. **Migration Downtime** — *Mitigation*: Dual-read compatibility layer reads `v1` `storeData/*` blobs and transforms in-memory to `v2` block tree until every tenant row is backfilled and verified.
