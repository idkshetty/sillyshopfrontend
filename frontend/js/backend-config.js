// Public API URLs only. Never put server credentials in this file.
// Production / public tunnel backend URL used by the hosted frontend.
export const PRODUCTION_API_URL = 'https://sillyshopbackend.idkshetty26.workers.dev';
export const TESTBENCH_API_URL = 'https://sillyshopbackendtestbench.idkshetty26.workers.dev';
export const ENV_MODE_STORAGE_KEY = 'hehe_env_mode';
export const STOREFRONT_ORIGIN = 'https://hehe.cafe';
// Optional branded origin for social share links once Cloudflare Worker Routes/Custom Domains are attached
// (e.g. 'https://hehe.cafe' with route hehe.cafe/share/*, or 'https://share.hehe.cafe').
export const CUSTOM_SHARE_ORIGIN = '';
export const LOCAL_API_PORT = 3000;

export function isTestbenchHost() {
  if (typeof globalThis.location !== 'object') return false;
  const host = String(globalThis.location.hostname || '').toLowerCase();
  const path = String(globalThis.location.pathname || '');
  if (host === 'test.hehe.cafe' || host === 'testbench.hehe.cafe') return true;
  if (host === 'idkshetty.github.io' && path.startsWith('/sillyshopfrontendtestbench')) return true;
  return false;
}

export function getEnvMode() {
  if (isTestbenchHost()) return 'test';
  try {
    if (typeof globalThis.localStorage === 'object' && globalThis.localStorage?.getItem(ENV_MODE_STORAGE_KEY) === 'test') {
      return 'test';
    }
  } catch {}
  return 'prod';
}

export function isTestMode() {
  return getEnvMode() === 'test';
}

export function setEnvMode(mode = 'prod') {
  const next = mode === 'test' ? 'test' : 'prod';
  try {
    if (typeof globalThis.localStorage === 'object') {
      if (next === 'test') globalThis.localStorage.setItem(ENV_MODE_STORAGE_KEY, 'test');
      else globalThis.localStorage.removeItem(ENV_MODE_STORAGE_KEY);
    }
  } catch {}
  return next;
}

export function backendURL() {
  if (typeof globalThis.location === 'object' && globalThis.location.origin && globalThis.location.origin !== 'null') {
    const host = globalThis.location.hostname || '';
    if (['localhost', '127.0.0.1', '[::1]'].includes(host) || /\.devtunnels\.ms$/i.test(host)) {
      return globalThis.location.origin;
    }
  }
  const activeUrl = isTestMode() ? TESTBENCH_API_URL : PRODUCTION_API_URL;
  if (!activeUrl) throw new Error('The studio service is not configured yet. Please contact the studio.');
  const url = new URL(activeUrl);
  if (url.protocol !== 'https:') throw new Error('The production service must use HTTPS.');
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
  const testMode = isTestMode();
  const custom = !isLocal && !testMode ? normalizeShareOrigin(shareOrigin || CUSTOM_SHARE_ORIGIN) : '';
  if (custom) return `${custom}/share/${k}/${v}`;
  const origin = (isLocal || testMode) && globalThis.location.origin && globalThis.location.origin !== 'null'
    ? globalThis.location.origin
    : STOREFRONT_ORIGIN;
  return `${origin}/#${k}/${v}`;
}
