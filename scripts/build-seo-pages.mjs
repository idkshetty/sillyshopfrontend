// Project watermark: Vishnu Shetty | Silly Sensei
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import {
  DEFAULT_SITE_ORIGIN,
  INFO_PAGE_SPECS,
  artistSlug,
  isVisibleProduct,
  normalizeArtists,
  normalizeProducts,
  renderArtistStaticHtml,
  renderArtistsDirectoryStaticHtml,
  renderGuideCatalogGridHtml,
  renderHomePrerenderHtml,
  renderInfoStaticHtml,
  renderLlmsFullTxt,
  renderMerchantFeedXml,
  renderProductStaticHtml,
  renderShopShellHtml,
  renderSitemapXml
} from './seo-builders.mjs';

const GUIDE_CATALOG_TARGETS = [
  { file: 'clay-fridge-magnets-india.html', filter: 'magnets' },
  { file: 'handmade-art-gifts-india.html', filter: 'all' },
  { file: 'miniature-paintings-india.html', filter: 'paintings' },
  { file: 'handmade-gifts-under-500-india.html', filter: 'under500' },
  { file: 'cute-animal-fridge-magnets-india.html', filter: 'animals' }
];

async function injectMarkerBlock(filePath, startMarker, endMarker, replacementHtml) {
  let content;
  try { content = await readFile(filePath, 'utf8'); } catch { return false; }
  const startIdx = content.indexOf(startMarker);
  const endIdx = content.indexOf(endMarker);
  if (startIdx === -1 || endIdx === -1 || endIdx < startIdx) return false;
  const updated =
    content.slice(0, startIdx + startMarker.length) +
    '\n      ' + replacementHtml + '\n      ' +
    content.slice(endIdx);
  if (updated !== content) await writeFile(filePath, updated, 'utf8');
  return true;
}

const ROOT_DIR = path.resolve('frontend');
const SITE_ORIGIN = String(process.env.SITE_ORIGIN || DEFAULT_SITE_ORIGIN).replace(/\/+$/, '');
const STORE_API_URL = String(process.env.STORE_API_URL || 'https://api.hehe.cafe/public-store');
const FALLBACK_RTDB_URL = String(
  process.env.STORE_RTDB_URL ||
  'https://shopatsillysensei-default-rtdb.asia-southeast1.firebasedatabase.app/publicStore.json'
);
const NO_PRERENDER = process.argv.includes('--no-prerender');
const SAFE_SEGMENT = /^[A-Za-z0-9._-]+$/;

async function fetchJsonWithTimeout(url, { timeoutMs = 15000, headers = {} } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { headers, signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (!data || typeof data !== 'object') throw new Error('Invalid JSON payload');
    return data;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchPublicStore() {
  const reqHeaders = {
    Accept: 'application/json',
    'User-Agent': 'hehe-cafe-seo-builder/1.0 (+https://hehe.cafe)',
    Origin: SITE_ORIGIN
  };

  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      const data = await fetchJsonWithTimeout(STORE_API_URL, { timeoutMs: 15000, headers: reqHeaders });
      const visibleCount = normalizeProducts(data).filter(isVisibleProduct).length;
      if (visibleCount > 0) return { data, source: 'live-api' };
      console.warn(`[build-seo-pages] Attempt ${attempt} from API returned 0 visible products.`);
    } catch (err) {
      console.warn(`[build-seo-pages] Attempt ${attempt} failed for ${STORE_API_URL} (${err?.message || 'fetch failed'}).`);
    }
  }

  try {
    const rtdbData = await fetchJsonWithTimeout(FALLBACK_RTDB_URL, { timeoutMs: 15000, headers: reqHeaders });
    const visibleCount = normalizeProducts(rtdbData).filter(isVisibleProduct).length;
    if (visibleCount > 0) return { data: rtdbData, source: 'rtdb-fallback' };
    console.warn('[build-seo-pages] RTDB fallback returned 0 visible products.');
  } catch (err) {
    console.warn(`[build-seo-pages] RTDB fallback failed (${err?.message || 'fetch failed'}).`);
  }

  console.warn('[build-seo-pages] All live sources failed. Using empty fallback.');
  return { data: { products: [], artists: [] }, source: 'fallback' };
}

async function hasExistingPopulatedSitemap() {
  try {
    const existing = await readFile(path.join(ROOT_DIR, 'sitemap.xml'), 'utf8');
    return existing.includes('/product/');
  } catch {
    return false;
  }
}

async function writeSafePage(baseDir, segment, html) {
  if (!SAFE_SEGMENT.test(segment)) return false;
  await mkdir(baseDir, { recursive: true });
  const targetFile = path.resolve(baseDir, `${segment}.html`);
  if (!targetFile.startsWith(baseDir + path.sep)) return false;
  await writeFile(targetFile, html, 'utf8');
  return true;
}

async function main() {
  const { data: publicStore, source } = await fetchPublicStore();
  const products = normalizeProducts(publicStore).filter(isVisibleProduct);
  const rawArtists = normalizeArtists(publicStore);

  const preserveExisting = source === 'fallback' && products.length === 0 && await hasExistingPopulatedSitemap();

  if (preserveExisting) {
    console.warn('[build-seo-pages] Preserving existing populated sitemap.xml, feed.xml, llms-full.txt, product/, and artist/.');
  } else {
    const sitemapXml = renderSitemapXml({ publicStore, siteOrigin: SITE_ORIGIN });
    const feedXml = renderMerchantFeedXml({ publicStore, siteOrigin: SITE_ORIGIN });
    const llmsFullTxt = renderLlmsFullTxt({ publicStore, siteOrigin: SITE_ORIGIN });

    await writeFile(path.join(ROOT_DIR, 'sitemap.xml'), sitemapXml, 'utf8');
    await writeFile(path.join(ROOT_DIR, 'feed.xml'), feedXml, 'utf8');
    await writeFile(path.join(ROOT_DIR, 'llms-full.txt'), llmsFullTxt, 'utf8');
  }

  let productPages = 0;
  let artistPages = 0;
  let infoPages = 0;

  if (!NO_PRERENDER) {
    const appShellHtml = await readFile(path.join(ROOT_DIR, 'index.html'), 'utf8');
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

    if (!preserveExisting) {
      const productRoot = path.join(ROOT_DIR, 'product');
      const artistRoot = path.join(ROOT_DIR, 'artist');
      await rm(productRoot, { recursive: true, force: true });
      await rm(artistRoot, { recursive: true, force: true });
      await mkdir(productRoot, { recursive: true });
      await mkdir(artistRoot, { recursive: true });

      for (const p of products) {
        const slug = p.artist ? artistSlug(p.artist) : '';
        const artist = slug ? artistBySlug.get(slug) || null : null;
        const html = renderProductStaticHtml({ product: p, artist, allProducts: products, siteOrigin: SITE_ORIGIN, appShellHtml });
        if (await writeSafePage(productRoot, String(p.id), html)) productPages += 1;
      }

      for (const [slug, artist] of artistBySlug.entries()) {
        const html = renderArtistStaticHtml({ artist, slug, products, siteOrigin: SITE_ORIGIN, appShellHtml });
        if (await writeSafePage(artistRoot, slug, html)) artistPages += 1;
      }

      await writeFile(
        path.join(ROOT_DIR, 'artists.html'),
        renderArtistsDirectoryStaticHtml({ artists: rawArtists, products, siteOrigin: SITE_ORIGIN, appShellHtml }),
        'utf8'
      );

      await writeFile(
        path.join(ROOT_DIR, 'shop.html'),
        renderShopShellHtml({ appShellHtml, siteOrigin: SITE_ORIGIN }),
        'utf8'
      );

      for (const target of GUIDE_CATALOG_TARGETS) {
        const gridHtml = renderGuideCatalogGridHtml({ products, filter: target.filter, siteOrigin: SITE_ORIGIN });
        if (gridHtml) {
          await injectMarkerBlock(
            path.join(ROOT_DIR, target.file),
            '<!-- SEO-LIVE-CATALOG-START -->',
            '<!-- SEO-LIVE-CATALOG-END -->',
            gridHtml
          );
        }
      }

      const homeHtml = renderHomePrerenderHtml({ products, artists: [...artistBySlug.values()], siteOrigin: SITE_ORIGIN });
      await injectMarkerBlock(
        path.join(ROOT_DIR, 'index.html'),
        '<!-- SEO-HOME-PRERENDER-START -->',
        '<!-- SEO-HOME-PRERENDER-END -->',
        homeHtml
      );
    }

    const infoRoot = path.join(ROOT_DIR, 'info');
    await mkdir(infoRoot, { recursive: true });
    for (const slug of Object.keys(INFO_PAGE_SPECS)) {
      const html = renderInfoStaticHtml({ slug, siteOrigin: SITE_ORIGIN, appShellHtml });
      if (await writeSafePage(infoRoot, slug, html)) infoPages += 1;
    }
  }

  console.log(
    `[build-seo-pages] source=${source} preserved=${preserveExisting} products=${products.length} prerender=${!NO_PRERENDER} productPages=${productPages} artistPages=${artistPages} infoPages=${infoPages}`
  );
}

main().catch(err => {
  console.error('[build-seo-pages] Fatal error:', err);
  process.exitCode = 1;
});
