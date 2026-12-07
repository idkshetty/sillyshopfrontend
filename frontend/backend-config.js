// Public API URLs only. Never put server credentials in this file.
// Production / public tunnel backend URL used by the hosted frontend.
export const PRODUCTION_API_URL = 'https://sillyshopbackend.idkshetty26.workers.dev';
export const STOREFRONT_ORIGIN = 'https://hehe.cafe';
// Optional branded origin for social share links once Cloudflare Worker Routes/Custom Domains are attached
// (e.g. 'https://hehe.cafe' with route hehe.cafe/share/*, or 'https://share.hehe.cafe').
export const CUSTOM_SHARE_ORIGIN = '';
export const LOCAL_API_PORT = 3000;
export function backendURL() {
  if (typeof globalThis.location === 'object' && globalThis.location.origin && globalThis.location.origin !== 'null') {
    const host = globalThis.location.hostname || '';
    if (['localhost', '127.0.0.1', '[::1]'].includes(host) || /\.devtunnels\.ms$/i.test(host)) {
      return globalThis.location.origin;
    }
  }
  if(!PRODUCTION_API_URL)throw new Error('The studio service is not configured yet. Please contact the studio.');
  const url=new URL(PRODUCTION_API_URL);
  if(url.protocol!=='https:')throw new Error('The production service must use HTTPS.');
  return url.origin;
}
function normalizeShareOrigin(raw = '') {
  const clean = String(raw || '').trim();
  if (!clean) return '';
  try {
    const u = new URL(clean);
    if (u.protocol === 'https:') return u.origin;
  } catch {}
  return '';
}
export function shareURL(kind, id, { shareOrigin = '' } = {}) {
  const k = encodeURIComponent(String(kind || '').trim());
  const v = encodeURIComponent(String(id || '').trim());
  const host = typeof globalThis.location === 'object' ? (globalThis.location.hostname || '') : '';
  const isLocal = ['localhost', '127.0.0.1', '[::1]'].includes(host);
  const custom = !isLocal ? normalizeShareOrigin(shareOrigin || CUSTOM_SHARE_ORIGIN) : '';
  if (custom) return `${custom}/share/${k}/${v}`;
  const origin = isLocal && globalThis.location.origin && globalThis.location.origin !== 'null'
    ? globalThis.location.origin
    : STOREFRONT_ORIGIN;
  return `${origin}/#${k}/${v}`;
}
