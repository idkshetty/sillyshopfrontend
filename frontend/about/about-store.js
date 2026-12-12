import { backendURL } from '../js/backend-config.js';
import { firebaseConfig } from '../js/firebase-config.js';
import { safeImage, money } from '../js/commerce.js';
import { mountRollingHehe, setRollingHeheEnabled, setRollingHeheAreas, setHeheBrandColor, setLoaderRollActive } from '../js/modules/brand-roll.js';

mountRollingHehe();
setLoaderRollActive(true);
setTimeout(() => setLoaderRollActive(false), 1800);

const ABOUT_CACHE_KEY = 'hehe_about_payload_v1';
const FROM_ABOUT_KEY = 'hehe_from_about_ts';

function readCache() {
  for (const store of [window.sessionStorage, window.localStorage]) {
    try {
      const raw = store?.getItem(ABOUT_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {}
  }
  return null;
}

function writeCache(envelope) {
  let raw = '';
  try {
    raw = JSON.stringify(envelope);
  } catch {
    return;
  }
  try {
    window.sessionStorage?.setItem(ABOUT_CACHE_KEY, raw);
  } catch {}
  try {
    window.localStorage?.setItem(ABOUT_CACHE_KEY, raw);
  } catch {}
}

function clearCachedAdminHint() {
  for (const store of [window.sessionStorage, window.localStorage]) {
    try {
      const raw = store?.getItem(ABOUT_CACHE_KEY);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && parsed.isAdminHint) {
        parsed.isAdminHint = false;
        store.setItem(ABOUT_CACHE_KEY, JSON.stringify(parsed));
      }
    } catch {}
  }
}

async function verifySignedInAdmin({ fallbackCachedAdmin = false } = {}) {
  try {
    const storeMod = await import('../js/store.js');
    const { auth } = await storeMod.backend();
    await auth.authStateReady();
    const user = auth.currentUser;
    if (!user || user.isAnonymous) return false;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const me = await Promise.race([
          storeMod.callBackend('currentUser'),
          new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 8000))
        ]);
        return Boolean(me?.admin);
      } catch {
        if (attempt === 0) await new Promise((resolve) => setTimeout(resolve, 500));
      }
    }
    const tok = await user.getIdTokenResult().catch(() => null);
    return tok?.claims?.admin === true || Boolean(fallbackCachedAdmin);
  } catch {
    return false;
  }
}

function toList(raw) {
  if (Array.isArray(raw)) {
    return raw.filter((v) => v && typeof v === 'object');
  }
  if (raw && typeof raw === 'object') {
    return Object.entries(raw)
      .map(([id, v]) => (v && typeof v === 'object' ? { id: v.id || id, ...v } : null))
      .filter(Boolean);
  }
  return [];
}

function buildPayloadFromPublicStore(raw = {}) {
  const products = toList(raw?.products)
    .filter((p) => p && p.visible !== false && !p.archived)
    .map((p) => ({
      id: String(p.id || ''),
      title: String(p.title || 'Artwork'),
      artist: String(p.artist || 'Suprita Chatterjee'),
      productType: String(p.productType || 'Handmade Art'),
      tag: String(p.tag || ''),
      category: String(p.category || ''),
      price: Number(p.price) || 0,
      priceFormatted: money(p.price || 0),
      stock: Number(p.stock) || 0,
      featured: Boolean(p.featured),
      bgColor: String(p.bgColor || ''),
      image: safeImage(p.images?.[0] || '', ''),
      backupImage: safeImage(p.backupImages?.[0] || '', '')
    }))
    .sort((a, b) => Number(Boolean(b.image)) - Number(Boolean(a.image)));

  const artists = toList(raw?.artists)
    .filter((a) => a && a.visible !== false)
    .map((a) => ({
      id: String(a.id || ''),
      name: String(a.name || 'Artist'),
      style: String(a.style || ''),
      location: String(a.location || ''),
      oneLiner: String(a.oneLiner || ''),
      photo: safeImage(a.photo || a.coverImage || '', '')
    }));

  const content = raw?.content || {};
  return {
    brandName: String(content?.brand?.name || 'hehe.cafe'),
    story: {
      eyebrow: String(content?.story?.eyebrow || ''),
      heading: String(content?.story?.heading || ''),
      text1: String(content?.story?.text1 || ''),
      text2: String(content?.story?.text2 || '')
    },
    products,
    artists
  };
}

function applyPayload(payload) {
  if (!payload || typeof payload !== 'object') return;
  window.__HEHE_ABOUT_DATA__ = payload;
  if (typeof window.hydrateHeheCatalog === 'function') {
    window.hydrateHeheCatalog(payload);
  }
}

async function fetchPublicStoreData() {
  try {
    const res = await fetch(`${backendURL()}/public-store`, {
      cache: 'no-cache',
      signal: AbortSignal.timeout(9000)
    });
    if (res.ok) return await res.json();
  } catch {}
  try {
    const baseUrl = String(firebaseConfig?.databaseURL || '').replace(/\/+$/, '');
    if (!baseUrl) return null;
    const res = await fetch(`${baseUrl}/publicStore.json`, {
      cache: 'no-cache',
      signal: AbortSignal.timeout(9000)
    });
    if (res.ok) return await res.json();
  } catch {}
  return null;
}

const cached = readCache();
if (cached?.payload?.products?.length) {
  applyPayload(cached.payload);
}

void (async () => {
  const live = await fetchPublicStoreData();
  if (!live || typeof live !== 'object') return;
  const isCachedAdmin = Boolean(cached?.isAdminHint && Date.now() - Number(cached.updatedAt || 0) < 30 * 60 * 1000);
  const settings = live.settings && typeof live.settings === 'object' ? live.settings : null;
  if (settings && Object.prototype.hasOwnProperty.call(settings, 'rollingBrandAreas')) {
    setRollingHeheAreas(settings.rollingBrandAreas);
  }
  if (settings && Object.prototype.hasOwnProperty.call(settings, 'rollingBrandEnabled')) {
    setRollingHeheEnabled(settings.rollingBrandEnabled !== false);
  }
  if (settings && Object.prototype.hasOwnProperty.call(settings, 'heheColor')) {
    setHeheBrandColor(settings.heheColor || '');
  }
  const aboutVisible = settings?.aboutVisible === true;
  const aboutAdminOnly = settings?.aboutAdminOnly === true;
  if (settings) {
    if (!aboutVisible && !aboutAdminOnly) {
      clearCachedAdminHint();
      window.location.replace('/#not-found');
      return;
    }
    if (aboutAdminOnly) {
      const verifiedAdmin = await verifySignedInAdmin({ fallbackCachedAdmin: isCachedAdmin });
      if (!verifiedAdmin) {
        clearCachedAdminHint();
        window.location.replace('/#not-found');
        return;
      }
    }
  }
  const payload = buildPayloadFromPublicStore(live);
  applyPayload(payload);
  writeCache({
    updatedAt: Date.now(),
    aboutVisible,
    aboutAdminOnly,
    isAdminHint: aboutAdminOnly ? true : isCachedAdmin,
    payload
  });
})();

// Standalone menu drawer controller
let menuOpen = false;

function getMenuEls() {
  return {
    menu: document.getElementById('hehe-about-menu'),
    backdrop: document.getElementById('hehe-about-menu-backdrop'),
    triggers: document.querySelectorAll('[data-hehe-menu-toggle]')
  };
}

function openAboutMenu() {
  const { menu, backdrop, triggers } = getMenuEls();
  if (!menu || menuOpen) return;
  menu.querySelectorAll('.hehe-about-menu__nav > a').forEach((link, idx) => {
    link.style.setProperty('--hehe-menu-idx', String(idx));
  });
  menuOpen = true;
  menu.setAttribute('aria-hidden', 'false');
  menu.removeAttribute('inert');
  if (backdrop) backdrop.setAttribute('aria-hidden', 'false');
  document.documentElement.classList.add('is-hehe-menu-open');
  triggers.forEach((btn) => btn.setAttribute('aria-expanded', 'true'));
  if (typeof window.hehePauseAboutScroll === 'function') {
    window.hehePauseAboutScroll();
  }
}

function closeAboutMenu({ restoreFocus = false } = {}) {
  const { menu, backdrop, triggers } = getMenuEls();
  if (!menu) return;
  const wasOpen = menuOpen || document.documentElement.classList.contains('is-hehe-menu-open');
  menuOpen = false;
  document.documentElement.classList.remove('is-hehe-menu-open');
  menu.setAttribute('aria-hidden', 'true');
  menu.setAttribute('inert', '');
  if (backdrop) backdrop.setAttribute('aria-hidden', 'true');
  triggers.forEach((btn) => btn.setAttribute('aria-expanded', 'false'));
  if (wasOpen && typeof window.heheResumeAboutScroll === 'function') {
    window.heheResumeAboutScroll();
  }
  if (restoreFocus) {
    const visibleTrigger = [...triggers].find((el) => el.offsetParent !== null);
    visibleTrigger?.focus({ preventScroll: true });
  }
}

function toggleAboutMenu() {
  if (menuOpen || document.documentElement.classList.contains('is-hehe-menu-open')) {
    closeAboutMenu();
  } else {
    openAboutMenu();
  }
}

window.heheToggleAboutMenu = toggleAboutMenu;
window.heheCloseAboutMenu = closeAboutMenu;

function bindAboutMenu() {
  const { menu, backdrop } = getMenuEls();
  if (!menu) return;
  menu.setAttribute('aria-hidden', 'true');
  menu.setAttribute('inert', '');

  menu.querySelectorAll('[data-about-menu-close]').forEach((btn) => {
    btn.addEventListener('click', () => closeAboutMenu({ restoreFocus: true }));
  });

  if (backdrop) {
    backdrop.addEventListener('click', () => closeAboutMenu());
  }

  menu.querySelectorAll('[data-about-menu-current]').forEach((el) => {
    el.addEventListener('click', (ev) => {
      ev.preventDefault();
      closeAboutMenu();
    });
  });

  menu.querySelectorAll('[data-store-route]').forEach((link) => {
    link.addEventListener('click', (ev) => {
      if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
      const route = link.getAttribute('data-store-route') || '';
      if (!route || !route.startsWith('#')) return;
      ev.preventDefault();
      closeAboutMenu();
      if (typeof window.heheLeaveAboutTo === 'function') {
        window.heheLeaveAboutTo(route);
      } else {
        try {
          window.sessionStorage?.setItem(FROM_ABOUT_KEY, String(Date.now()));
        } catch {}
        window.location.href = '/' + route;
      }
    });
  });

  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && (menuOpen || document.documentElement.classList.contains('is-hehe-menu-open'))) {
      ev.preventDefault();
      closeAboutMenu({ restoreFocus: true });
    }
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bindAboutMenu, { once: true });
} else {
  bindAboutMenu();
}
