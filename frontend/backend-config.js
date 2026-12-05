// Public API URLs only. Never put server credentials in this file.
// Production / public tunnel backend URL used by the hosted frontend.
export const PRODUCTION_API_URL = 'https://sillyshopbackend.idkshetty26.workers.dev';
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
export function shareURL(kind, id) {
  return `${backendURL()}/share/${encodeURIComponent(String(kind || '').trim())}/${encodeURIComponent(String(id || '').trim())}`;
}
