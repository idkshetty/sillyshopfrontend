// Project watermark: Vishnu Shetty | Silly Sensei
import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import {
  DEFAULT_SITE_ORIGIN,
  artistSlug,
  isVisibleProduct,
  normalizeArtists,
  normalizeProducts,
  renderArtistStaticHtml,
  renderLlmsFullTxt,
  renderMerchantFeedXml,
  renderProductStaticHtml,
  renderSitemapXml
} from './seo-builders.mjs';

const ROOT_DIR = path.resolve('frontend');
const SITE_ORIGIN = String(process.env.SITE_ORIGIN || DEFAULT_SITE_ORIGIN).replace(/\/+$/, '');
const STORE_API_URL = String(process.env.STORE_API_URL || 'https://sillyshopbackend.idkshetty26.workers.dev/public-store');
const NO_PRERENDER = process.argv.includes('--no-prerender');
const SAFE_SEGMENT = /^[A-Za-z0-9._-]+$/;

async function fetchPublicStore() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(STORE_API_URL, {
      headers: { Accept: 'application/json' },
      signal: controller.signal
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (!data || typeof data !== 'object') throw new Error('Invalid JSON payload');
    return { data, source: 'live' };
  } catch (err) {
    console.warn(`[build-seo-pages] Offline/fallback store data (${err?.message || 'fetch failed'}). Generating base routes & guides.`);
    return { data: { products: [], artists: [] }, source: 'fallback' };
  } finally {
    clearTimeout(timer);
  }
}

async function writeSafePage(baseDir, segment, html) {
  if (!SAFE_SEGMENT.test(segment)) return false;
  const targetDir = path.resolve(baseDir, segment);
  if (!targetDir.startsWith(baseDir + path.sep)) return false;
  await mkdir(targetDir, { recursive: true });
  await writeFile(path.join(targetDir, 'index.html'), html, 'utf8');
  return true;
}

async function main() {
  const { data: publicStore, source } = await fetchPublicStore();
  const products = normalizeProducts(publicStore).filter(isVisibleProduct);
  const rawArtists = normalizeArtists(publicStore);

  const sitemapXml = renderSitemapXml({ publicStore, siteOrigin: SITE_ORIGIN });
  const feedXml = renderMerchantFeedXml({ publicStore, siteOrigin: SITE_ORIGIN });
  const llmsFullTxt = renderLlmsFullTxt({ publicStore, siteOrigin: SITE_ORIGIN });

  await writeFile(path.join(ROOT_DIR, 'sitemap.xml'), sitemapXml, 'utf8');
  await writeFile(path.join(ROOT_DIR, 'feed.xml'), feedXml, 'utf8');
  await writeFile(path.join(ROOT_DIR, 'llms-full.txt'), llmsFullTxt, 'utf8');

  let productPages = 0;
  let artistPages = 0;

  if (!NO_PRERENDER) {
    const productRoot = path.join(ROOT_DIR, 'product');
    const artistRoot = path.join(ROOT_DIR, 'artist');
    await rm(productRoot, { recursive: true, force: true });
    await rm(artistRoot, { recursive: true, force: true });
    await mkdir(productRoot, { recursive: true });
    await mkdir(artistRoot, { recursive: true });

    const artistBySlug = new Map();
    for (const a of rawArtists) {
      const slug = artistSlug(a.id || a.name);
      if (slug) artistBySlug.set(slug, { ...a, slug });
    }
    for (const p of products) {
      if (!p.artist) continue;
      const slug = artistSlug(p.artist);
      if (!artistBySlug.has(slug)) {
        artistBySlug.set(slug, { id: slug, slug, name: p.artist });
      }
    }

    for (const p of products) {
      const slug = p.artist ? artistSlug(p.artist) : '';
      const artist = slug ? artistBySlug.get(slug) || null : null;
      const html = renderProductStaticHtml({ product: p, artist, siteOrigin: SITE_ORIGIN });
      if (await writeSafePage(productRoot, String(p.id), html)) productPages += 1;
    }

    for (const [slug, artist] of artistBySlug.entries()) {
      const html = renderArtistStaticHtml({ artist, slug, products, siteOrigin: SITE_ORIGIN });
      if (await writeSafePage(artistRoot, slug, html)) artistPages += 1;
    }
  }

  console.log(
    `[build-seo-pages] source=${source} products=${products.length} prerender=${!NO_PRERENDER} productPages=${productPages} artistPages=${artistPages}`
  );
}

main().catch(err => {
  console.error('[build-seo-pages] Fatal error:', err);
  process.exitCode = 1;
});
