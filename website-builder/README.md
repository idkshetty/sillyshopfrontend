# SiteFrame Studio — Multi-Page Website Builder & URL Cloner

A Shopify Theme Editor–inspired website builder skeleton with **multi-page storefront templates**, **3-layer background color/gradient/image + procedural texture controls**, **section entrance animations**, and a built-in **Clone Website from URL** engine that preserves stylesheets and `@keyframes` animations.

## Quick Start

Start the built-in zero-dependency Node server (enables both the builder UI and the `/api/clone-url` backend):

```bash
node website-builder/server.js
```

Then open **http://localhost:4173** in your browser.

## Included Features

- **5 Prebuilt Storefront Pages + Custom Pages**:
  - **Home** (`/`), **Products** (`/collections/all`), **Product Detail** (`/products/pour-over-set`), **About Us** (`/pages/about`), and **Contact** (`/pages/contact`).
  - Switch pages from the topbar dropdown, the **Pages** rail tab, or by clicking Header links in Preview mode.
  - Create new custom pages or delete pages anytime.
- **Clone Website from URL (with Animations)**:
  - Click **Clone URL** in the topbar (or Pages tab) and paste any public website URL.
  - `server.js` fetches the page HTML, downloads linked external `<link rel="stylesheet">` CSS files, resolves relative asset/font/image URLs to absolute URLs, and preserves all `@keyframes` animations and CSS transitions.
  - Opens as a dedicated **Cloned Page** where you can inspect animation/stylesheet counts, toggle **Custom Background & Texture** overrides on top of the cloned page, and export the standalone HTML.
- **Motion & Section Animations**:
  - Every section supports configurable entrance animations (`Fade In`, `Slide Up`, `Slide from Left`, `Slide from Right`, `Zoom In`, `Blur Reveal`) with Duration & Delay controls and a **Replay Animations** button.
- **Shopify-Style Color Schemes + 3-Layer Background & Texture Engine**:
  - 4 reusable Color Schemes + 1-click Theme Presets (*Dawn Minimal*, *Atelier Editorial*, *Noir Luxury*, *Botanical Craft*).
  - Solid, Linear Gradient, Radial Gradient, or Image background + Overlay Scrim + optional procedural SVG textures or custom uploaded tileable textures.
