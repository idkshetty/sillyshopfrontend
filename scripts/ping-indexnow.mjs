// Project watermark: Vishnu Shetty | Silly Sensei
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const FRONTEND_DIR = path.resolve('frontend');
const SITE_ORIGIN = String(process.env.SITE_ORIGIN || 'https://hehe.cafe').replace(/\/+$/, '');
const KEY_FILE = 'hehe-cafe-indexnow-2026.txt';
const DRY_RUN = process.argv.includes('--dry-run');

export function extractSitemapUrls(xml = '') {
  const urls = [];
  const regex = /<loc>([^<]+)<\/loc>/gi;
  let match;
  while ((match = regex.exec(xml)) !== null) {
    const raw = match[1].trim()
      .replaceAll('&amp;', '&')
      .replaceAll('&lt;', '<')
      .replaceAll('&gt;', '>')
      .replaceAll('&quot;', '"')
      .replaceAll('&apos;', "'");
    if (raw && !urls.includes(raw)) urls.push(raw);
  }
  return urls;
}

async function main() {
  try {
    const key = (await readFile(path.join(FRONTEND_DIR, KEY_FILE), 'utf8')).trim();
    const xml = await readFile(path.join(FRONTEND_DIR, 'sitemap.xml'), 'utf8');
    const urlList = extractSitemapUrls(xml).slice(0, 10000);
    if (!key || !urlList.length) {
      console.log('[ping-indexnow] Nothing to submit.');
      return;
    }
    const host = new URL(SITE_ORIGIN).hostname;
    const payload = {
      host,
      key,
      keyLocation: `${SITE_ORIGIN}/${KEY_FILE}`,
      urlList
    };
    if (DRY_RUN) {
      console.log(`[ping-indexnow] Dry run: ${urlList.length} URLs prepared for ${host}.`);
      return;
    }
    const res = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify(payload)
    });
    console.log(`[ping-indexnow] Submitted ${urlList.length} URLs -> HTTP ${res.status}`);
  } catch (err) {
    console.warn(`[ping-indexnow] Non-fatal skip: ${err?.message || err}`);
  }
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` || process.argv[1]?.endsWith('ping-indexnow.mjs')) {
  main();
}
