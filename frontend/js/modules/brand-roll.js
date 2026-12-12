// Synchronized multi-script rolling "hehe" brand wordmark (.cafe stays fixed)
export const HEHE_SCRIPTS = [
  { lang: 'en', name: 'English', text: 'hehe', script: 'latin', font: '', scale: 1 },
  { lang: 'kn', name: 'Kannada', text: '\u0CB9\u0CBF\u0CB9\u0CBF', script: 'indic', font: "'Noto Serif Kannada', serif", scale: 1.02 },
  { lang: 'hi', name: 'Hindi', text: '\u0939\u093F\u0939\u093F', script: 'indic', font: "'Noto Serif Devanagari', serif", scale: 1.04 },
  { lang: 'ml', name: 'Malayalam', text: '\u0D39\u0D3F\u0D39\u0D3F', script: 'indic', font: "'Noto Serif Malayalam', serif", scale: 0.76 },
  { lang: 'ta', name: 'Tamil', text: '\u0BB9\u0BBF\u0BB9\u0BBF', script: 'indic', font: "'Noto Serif Tamil', serif", scale: 0.64 },
  { lang: 'te', name: 'Telugu', text: '\u0C39\u0C3F\u0C39\u0C3F', script: 'indic', font: "'Noto Serif Telugu', serif", scale: 0.96 },
  { lang: 'bn', name: 'Bengali', text: '\u09B9\u09BF\u09B9\u09BF', script: 'indic', font: "'Noto Serif Bengali', serif", scale: 1.04 },
  { lang: 'gu', name: 'Gujarati', text: '\u0AB9\u0ABF\u0AB9\u0ABF', script: 'indic', font: "'Noto Serif Gujarati', serif", scale: 0.98 },
  { lang: 'pa', name: 'Punjabi', text: '\u0A39\u0A3F\u0A39\u0A3F', script: 'indic', font: "'Noto Serif Gurmukhi', serif", scale: 1 },
  { lang: 'or', name: 'Odia', text: '\u0B39\u0B3F\u0B39\u0B3F', script: 'indic', font: "'Noto Serif Oriya', serif", scale: 1.06 }
];

export const DEFAULT_ROLLING_AREAS = Object.freeze({
  navbar: true,
  footer: true,
  hero: false,
  story: false,
  lanyard: false,
  loader: false
});

const AREA_SELECTORS = Object.freeze({
  navbar: '.site-header .brand-wordmark',
  footer: '.site-footer .brand-wordmark, .site-footer .footer-brand-link',
  hero: '.hero-banner-heading',
  story: '.story-symbol > span',
  lanyard: '.artist-lanyard-mark',
  loader: '.hehe-scribble-wordmark'
});

const COLOR_TINT_SELECTOR = '.site-header .brand-wordmark, .site-footer .brand-wordmark, .site-footer .footer-brand-link';
const ROLL_PREF_KEY = 'hehe_rolling_brand_enabled';
const ROLL_AREAS_PREF_KEY = 'hehe_rolling_brand_areas';
const ROLL_IDX_SESSION_KEY = 'hehe_roll_active_idx';
const COLOR_PREF_KEY = 'hehe_brand_color';
const CYCLE_MS = 2800;
const ROLL_MS = 340;
const LOADER_KICK_MS = 340;
const LOADER_CYCLE_MS = 1200;
const FONT_PRELOAD_TIMEOUT_MS = 1400;

export function normalizeRollingAreas(raw = {}) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const out = {};
  for (const key of Object.keys(DEFAULT_ROLLING_AREAS)) {
    out[key] = Object.prototype.hasOwnProperty.call(src, key)
      ? Boolean(src[key])
      : DEFAULT_ROLLING_AREAS[key];
  }
  return out;
}

function readSavedRollAreas() {
  try {
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem(ROLL_AREAS_PREF_KEY);
      if (saved) return normalizeRollingAreas(JSON.parse(saved));
    }
  } catch {}
  return { ...DEFAULT_ROLLING_AREAS };
}

function readSavedActiveIdx() {
  try {
    if (typeof sessionStorage !== 'undefined') {
      const raw = Number(sessionStorage.getItem(ROLL_IDX_SESSION_KEY));
      if (Number.isInteger(raw) && raw >= 0 && raw < HEHE_SCRIPTS.length) return raw;
    }
  } catch {}
  return 0;
}

function saveActiveIdx(idx) {
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(ROLL_IDX_SESSION_KEY, String(idx));
    }
  } catch {}
}

function areasEqual(a, b) {
  if (!a || !b) return false;
  for (const k of Object.keys(DEFAULT_ROLLING_AREAS)) {
    if (Boolean(a[k]) !== Boolean(b[k])) return false;
  }
  return true;
}

function normalizeHeheColor(value = '') {
  let clean = String(value || '').trim();
  if (/^[0-9a-f]{3}$/i.test(clean) || /^[0-9a-f]{6}$/i.test(clean)) clean = '#' + clean;
  if (/^#[0-9a-f]{3}$/i.test(clean)) {
    clean = '#' + clean[1] + clean[1] + clean[2] + clean[2] + clean[3] + clean[3];
  }
  return /^#[0-9a-f]{6}$/i.test(clean) ? clean.toLowerCase() : '';
}

function readSavedRollEnabled() {
  try {
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem(ROLL_PREF_KEY);
      if (saved === '0') return false;
      if (saved === '1') return true;
    }
  } catch {}
  return true;
}

function readSavedHeheColor() {
  try {
    if (typeof localStorage !== 'undefined') {
      return normalizeHeheColor(localStorage.getItem(COLOR_PREF_KEY) || '');
    }
  } catch {}
  return '';
}

let rollEnabled = readSavedRollEnabled();
let rollAreas = readSavedRollAreas();
let brandHeheColor = readSavedHeheColor();
let activeIdx = readSavedActiveIdx();

function applyBrandColorVar(doc = typeof document !== 'undefined' ? document : null) {
  const root = doc?.documentElement;
  if (!root || !root.style) return;
  if (brandHeheColor) root.style.setProperty('--hehe-brand-color', brandHeheColor);
  else root.style.removeProperty('--hehe-brand-color');
}

if (typeof document !== 'undefined') applyBrandColorVar(document);
let cycleTimer = 0;
let rollTimer = 0;
let loaderActive = false;
let loaderTimer = 0;
let loaderKickTimer = 0;
let rafId1 = 0;
let rafId2 = 0;
let resizeTimer = 0;
let mounted = false;
let listenersBound = false;
let fontsReadyPromise = null;

function prefersReducedMotion() {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function isEditableOrAdmin(el) {
  if (!el) return false;
  if (el.hasAttribute?.('data-inline-editable') || el.isContentEditable) return true;
  if (typeof el.closest === 'function' && el.closest('.admin-layout, .live-site-editor-ui')) return true;
  return false;
}

function clearTimers() {
  if (cycleTimer) { clearInterval(cycleTimer); cycleTimer = 0; }
  if (rollTimer) { clearTimeout(rollTimer); rollTimer = 0; }
  if (loaderTimer) { clearInterval(loaderTimer); loaderTimer = 0; }
  if (loaderKickTimer) { clearTimeout(loaderKickTimer); loaderKickTimer = 0; }
  if (resizeTimer) { clearTimeout(resizeTimer); resizeTimer = 0; }
  if (typeof cancelAnimationFrame === 'function') {
    if (rafId1) { cancelAnimationFrame(rafId1); rafId1 = 0; }
    if (rafId2) { cancelAnimationFrame(rafId2); rafId2 = 0; }
  } else {
    rafId1 = 0;
    rafId2 = 0;
  }
}

function applyScriptEntry(node, entry) {
  if (!node || !entry) return;
  const glyph = node.querySelector?.('.hehe-roll-glyph') || node;
  glyph.textContent = entry.text;
  glyph.setAttribute('lang', entry.lang);
  glyph.dataset.script = entry.script;
  glyph.style.setProperty('--roll-scale', String(entry.scale ?? 1));
  if (entry.font) glyph.style.fontFamily = entry.font;
  else glyph.style.removeProperty('font-family');
}

function measureWidth(el) {
  if (!el || typeof el.getBoundingClientRect !== 'function') return 0;
  try {
    const target = el.querySelector?.('.hehe-roll-glyph') || el;
    return target.getBoundingClientRect().width || 0;
  } catch {
    return 0;
  }
}

function measureMaxSlotWidth(slot, itemEl) {
  if (!slot || !itemEl || typeof itemEl.getBoundingClientRect !== 'function') return 0;
  const glyph = itemEl.querySelector?.('.hehe-roll-glyph') || itemEl;
  const prevTrans = itemEl.style?.transition || '';
  const prevTransform = itemEl.style?.transform || '';
  const prevText = glyph.textContent;
  const prevLang = glyph.getAttribute('lang');
  const prevScript = glyph.dataset?.script;
  const prevScale = glyph.style?.getPropertyValue('--roll-scale') || '';
  const prevFont = glyph.style?.fontFamily || '';

  let maxW = 0;
  try {
    if (itemEl.style) {
      itemEl.style.transition = 'none';
      itemEl.style.transform = 'none';
    }
    for (const entry of HEHE_SCRIPTS) {
      applyScriptEntry(itemEl, entry);
      const w = measureWidth(itemEl);
      if (w > maxW) maxW = w;
    }
  } catch {}

  try {
    glyph.textContent = prevText;
    if (prevLang !== null && prevLang !== undefined) glyph.setAttribute('lang', prevLang);
    else glyph.removeAttribute('lang');
    if (prevScript) glyph.dataset.script = prevScript;
    else if (glyph.dataset) delete glyph.dataset.script;
    if (prevScale) glyph.style.setProperty('--roll-scale', prevScale);
    else glyph.style?.removeProperty('--roll-scale');
    if (prevFont) glyph.style.fontFamily = prevFont;
    else glyph.style?.removeProperty('font-family');
    if (itemEl.style) {
      if (prevTransform) itemEl.style.transform = prevTransform;
      else itemEl.style.removeProperty('transform');
      if (prevTrans) itemEl.style.transition = prevTrans;
      else itemEl.style.removeProperty('transition');
    }
  } catch {}

  return maxW > 0 ? Math.ceil(maxW) : 0;
}

function syncSlotWidth(slot, probeEl) {
  if (!slot || !probeEl) return 0;
  const w = measureMaxSlotWidth(slot, probeEl);
  if (w <= 0) return 0;
  slot.classList.add('is-resetting');
  slot.dataset.sized = '1';
  slot.style.width = `${w}px`;
  void slot.offsetWidth;
  slot.classList.remove('is-resetting');
  return w;
}

function preloadIndicFonts() {
  if (fontsReadyPromise) return fontsReadyPromise;
  if (typeof document === 'undefined' || typeof document.fonts?.load !== 'function') {
    fontsReadyPromise = Promise.resolve();
    return fontsReadyPromise;
  }
  const loads = [];
  for (const s of HEHE_SCRIPTS) {
    if (!s.font) continue;
    try {
      loads.push(Promise.resolve(document.fonts.load(`700 48px ${s.font}`, s.text)).catch(() => {}));
    } catch {}
  }
  const timeout = new Promise(resolve => setTimeout(resolve, FONT_PRELOAD_TIMEOUT_MS));
  fontsReadyPromise = Promise.race([Promise.allSettled(loads), timeout]).catch(() => {});
  return fontsReadyPromise;
}

function restoreElement(el) {
  if (!el) return;
  if (el.dataset?.heheRoll !== '1' && el.dataset?.heheTinted !== '1') return;
  const orig = el.dataset.heheOriginal || 'hehe.cafe';
  el.textContent = orig;
  delete el.dataset.heheRoll;
  delete el.dataset.heheTinted;
  delete el.dataset.heheOriginal;
  if (el.dataset.heheRollAria === '1') {
    el.removeAttribute('aria-label');
    delete el.dataset.heheRollAria;
  }
}

export function restoreRollingHeheMarks(root = typeof document !== 'undefined' ? document : null) {
  if (!root || typeof root.querySelectorAll !== 'function') return;
  root.querySelectorAll('[data-hehe-roll="1"], [data-hehe-tinted="1"]').forEach(restoreElement);
}

function applyStaticTint(el) {
  if (!el || isEditableOrAdmin(el)) {
    restoreElement(el);
    return false;
  }
  const doc = el.ownerDocument || (typeof document !== 'undefined' ? document : null);
  if (!doc) return false;
  if (el.dataset?.heheRoll === '1') restoreElement(el);
  if (el.dataset?.heheTinted === '1') {
    if (el.querySelector('.hehe-static-accent')) return true;
    restoreElement(el);
  }
  const raw = (el.textContent || '').trim();
  const match = /^(hehe)(\.cafe)$/i.exec(raw);
  if (!match) return false;
  el.dataset.heheOriginal = raw;
  el.dataset.heheTinted = '1';
  const accent = doc.createElement('span');
  accent.className = 'hehe-static-accent';
  accent.textContent = match[1];
  const dot = doc.createTextNode(match[2]);
  el.replaceChildren(accent, dot);
  return true;
}

function resyncAllSlots() {
  if (!rollEnabled || typeof document === 'undefined') return;
  document.querySelectorAll('[data-hehe-roll="1"]').forEach(el => {
    if (!el.isConnected || isEditableOrAdmin(el)) return;
    const slot = el.querySelector('[data-hehe-slot]');
    const curEl = el.querySelector('[data-hehe-current]');
    if (!slot || !curEl || slot.classList.contains('is-rolling')) return;
    syncSlotWidth(slot, curEl);
  });
}

function enhanceMark(el) {
  if (!el || isEditableOrAdmin(el)) {
    restoreElement(el);
    return false;
  }
  const doc = el.ownerDocument || (typeof document !== 'undefined' ? document : null);
  if (!doc) return false;

  if (el.dataset?.heheTinted === '1') restoreElement(el);

  if (el.dataset?.heheRoll === '1') {
    const curEl = el.querySelector('[data-hehe-current]');
    const nextEl = el.querySelector('[data-hehe-next]');
    const slot = el.querySelector('[data-hehe-slot]');
    if (curEl?.querySelector('.hehe-roll-glyph') && nextEl?.querySelector('.hehe-roll-glyph') && slot) {
      if (!slot.classList.contains('is-rolling')) {
        const curLang = curEl.querySelector('.hehe-roll-glyph')?.getAttribute('lang');
        if (curLang !== HEHE_SCRIPTS[activeIdx].lang) {
          applyScriptEntry(curEl, HEHE_SCRIPTS[activeIdx]);
          applyScriptEntry(nextEl, HEHE_SCRIPTS[(activeIdx + 1) % HEHE_SCRIPTS.length]);
        }
        if (slot.dataset.sized !== '1') syncSlotWidth(slot, curEl);
      }
      return true;
    }
    restoreElement(el);
  }

  const raw = (el.textContent || '').trim();
  if (!/^hehe\.cafe$/i.test(raw)) return false;

  el.dataset.heheOriginal = raw;
  el.dataset.heheRoll = '1';
  if (!el.hasAttribute('aria-label')) {
    el.setAttribute('aria-label', raw);
    el.dataset.heheRollAria = '1';
  }

  const word = doc.createElement('span');
  word.className = 'hehe-roll-word';
  word.setAttribute('aria-hidden', 'true');

  const slot = doc.createElement('span');
  slot.className = 'hehe-roll-slot';
  slot.setAttribute('data-hehe-slot', '');

  const strut = doc.createElement('span');
  strut.className = 'hehe-roll-strut';
  strut.setAttribute('aria-hidden', 'true');
  strut.textContent = 'hehe';

  const curEl = doc.createElement('span');
  curEl.className = 'hehe-roll-item is-current';
  curEl.setAttribute('data-hehe-current', '');
  const curGlyph = doc.createElement('span');
  curGlyph.className = 'hehe-roll-glyph';
  curEl.append(curGlyph);
  applyScriptEntry(curEl, HEHE_SCRIPTS[activeIdx]);

  const nextEl = doc.createElement('span');
  nextEl.className = 'hehe-roll-item is-incoming';
  nextEl.setAttribute('data-hehe-next', '');
  const nextGlyph = doc.createElement('span');
  nextGlyph.className = 'hehe-roll-glyph';
  nextEl.append(nextGlyph);
  applyScriptEntry(nextEl, HEHE_SCRIPTS[(activeIdx + 1) % HEHE_SCRIPTS.length]);

  slot.append(strut, curEl, nextEl);

  const dot = doc.createElement('span');
  dot.className = 'hehe-roll-dot';
  dot.textContent = '.cafe';

  word.append(slot, dot);
  el.replaceChildren(word);
  syncSlotWidth(slot, curEl);
  return true;
}

export function isRollingHeheEnabled() {
  return rollEnabled;
}

export function getHeheBrandColor() {
  return brandHeheColor;
}

export function setHeheBrandColor(color = '') {
  brandHeheColor = normalizeHeheColor(color);
  try {
    if (typeof localStorage !== 'undefined') {
      if (brandHeheColor) localStorage.setItem(COLOR_PREF_KEY, brandHeheColor);
      else localStorage.removeItem(COLOR_PREF_KEY);
    }
  } catch {}
  if (typeof document !== 'undefined') {
    applyBrandColorVar(document);
    syncRollingHeheMarks(document);
  }
}

export function getRollingHeheAreas() {
  return { ...rollAreas };
}

export function setRollingHeheAreas(areas = {}) {
  const next = normalizeRollingAreas(areas);
  if (areasEqual(rollAreas, next)) return;
  rollAreas = next;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(ROLL_AREAS_PREF_KEY, JSON.stringify(rollAreas));
    }
  } catch {}
  if (typeof document !== 'undefined') {
    syncRollingHeheMarks(document);
    if (loaderActive) setLoaderRollActive(rollEnabled && rollAreas.loader);
  }
}

export function setRollingHeheEnabled(enabled) {
  const nextEnabled = enabled !== false;
  if (nextEnabled === rollEnabled) return;
  rollEnabled = nextEnabled;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(ROLL_PREF_KEY, rollEnabled ? '1' : '0');
    }
  } catch {}
  if (!rollEnabled) {
    clearTimers();
    mounted = false;
    if (typeof document !== 'undefined') syncRollingHeheMarks(document);
    return;
  }
  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    mountRollingHehe();
    syncRollingHeheMarks(document);
    if (loaderActive && rollAreas.loader) setLoaderRollActive(true);
  }
}

export function setLoaderRollActive(active) {
  loaderActive = Boolean(active);
  if (loaderTimer) { clearInterval(loaderTimer); loaderTimer = 0; }
  if (loaderKickTimer) { clearTimeout(loaderKickTimer); loaderKickTimer = 0; }
  if (!loaderActive || !rollEnabled || !rollAreas.loader || typeof document === 'undefined' || prefersReducedMotion()) return;
  mountRollingHehe();
  preloadIndicFonts().then(() => {
    if (!loaderActive || !rollEnabled || !rollAreas.loader || typeof document === 'undefined') return;
    resyncAllSlots();
    if (!loaderKickTimer) {
      loaderKickTimer = setTimeout(() => {
        loaderKickTimer = 0;
        if (loaderActive && rollEnabled && rollAreas.loader) stepRoll();
      }, LOADER_KICK_MS);
    }
    if (!loaderTimer) {
      loaderTimer = setInterval(() => {
        if (!loaderActive || !rollEnabled || !rollAreas.loader) {
          clearInterval(loaderTimer);
          loaderTimer = 0;
          return;
        }
        stepRoll();
      }, LOADER_CYCLE_MS);
    }
  });
}

export function syncRollingHeheMarks(root = typeof document !== 'undefined' ? document : null) {
  if (!root || typeof root.querySelectorAll !== 'function') return 0;
  const hostDoc = root.ownerDocument || (typeof document !== 'undefined' ? document : null);
  applyBrandColorVar(hostDoc);
  const page = hostDoc?.body?.dataset?.page || root.body?.dataset?.page || '';
  const activeRollingSet = new Set();
  if (rollEnabled && page !== 'admin' && !prefersReducedMotion()) {
    for (const [areaKey, selector] of Object.entries(AREA_SELECTORS)) {
      if (!rollAreas[areaKey]) continue;
      root.querySelectorAll(selector).forEach(el => activeRollingSet.add(el));
    }
  }

  root.querySelectorAll('[data-hehe-roll="1"]').forEach(el => {
    if (!activeRollingSet.has(el)) restoreElement(el);
  });

  let count = 0;
  activeRollingSet.forEach(el => {
    if (enhanceMark(el)) count++;
  });

  const tintedEls = new Set(root.querySelectorAll(COLOR_TINT_SELECTOR));
  root.querySelectorAll('[data-hehe-tinted="1"]').forEach(el => {
    if (!tintedEls.has(el) || !brandHeheColor || activeRollingSet.has(el)) {
      restoreElement(el);
    }
  });
  if (brandHeheColor) {
    tintedEls.forEach(el => {
      if (el.dataset?.heheRoll !== '1') applyStaticTint(el);
    });
  }

  return count;
}

function stepRoll() {
  if (typeof document === 'undefined') return;
  if (!rollEnabled || document.hidden || document.body?.dataset?.page === 'admin' || prefersReducedMotion()) return;
  if (rollTimer || rafId1 || rafId2) return;

  const marks = [...document.querySelectorAll('[data-hehe-roll="1"]')];
  const prepared = [];
  const nextIdx = (activeIdx + 1) % HEHE_SCRIPTS.length;
  const nextEntry = HEHE_SCRIPTS[nextIdx];

  for (const el of marks) {
    if (!el.isConnected || isEditableOrAdmin(el)) {
      if (el.isConnected) restoreElement(el);
      continue;
    }
    const slot = el.querySelector('[data-hehe-slot]');
    const curEl = el.querySelector('[data-hehe-current]');
    const nextEl = el.querySelector('[data-hehe-next]');
    if (!slot || !curEl || !nextEl) continue;

    if (slot.dataset.sized !== '1') {
      syncSlotWidth(slot, curEl);
    }
    applyScriptEntry(nextEl, nextEntry);
    prepared.push({ slot, curEl, nextEl });
  }
  if (!prepared.length) return;

  const scheduleFrame = typeof requestAnimationFrame === 'function'
    ? requestAnimationFrame
    : (cb => setTimeout(cb, 0));

  const startRoll = () => {
    rafId1 = 0;
    rafId2 = 0;
    if (!rollEnabled || typeof document === 'undefined' || document.hidden) return;
    for (const { slot } of prepared) {
      if (!slot.isConnected) continue;
      slot.classList.add('is-rolling');
    }

    if (rollTimer) clearTimeout(rollTimer);
    rollTimer = setTimeout(() => {
      rollTimer = 0;
      activeIdx = nextIdx;
      saveActiveIdx(activeIdx);
      const afterEntry = HEHE_SCRIPTS[activeIdx];
      const upcomingEntry = HEHE_SCRIPTS[(activeIdx + 1) % HEHE_SCRIPTS.length];
      if (typeof document === 'undefined') return;
      document.querySelectorAll('[data-hehe-roll="1"]').forEach(el => {
        if (!el.isConnected) return;
        const slot = el.querySelector('[data-hehe-slot]');
        const curEl = el.querySelector('[data-hehe-current]');
        const nextEl = el.querySelector('[data-hehe-next]');
        if (!slot || !curEl || !nextEl) return;
        slot.classList.add('is-resetting');
        slot.classList.remove('is-rolling');
        applyScriptEntry(curEl, afterEntry);
        applyScriptEntry(nextEl, upcomingEntry);
        void slot.offsetWidth;
        slot.classList.remove('is-resetting');
      });
    }, ROLL_MS + 40);
  };

  if (typeof requestAnimationFrame === 'function') {
    rafId1 = scheduleFrame(() => {
      rafId2 = scheduleFrame(startRoll);
    });
  } else {
    startRoll();
  }
}

export function mountRollingHehe() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return () => {};
  if (!rollEnabled) {
    restoreRollingHeheMarks(document);
    return () => {};
  }

  syncRollingHeheMarks(document);

  if (!listenersBound) {
    listenersBound = true;
    window.addEventListener('resize', () => {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        resizeTimer = 0;
        resyncAllSlots();
      }, 120);
    }, { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) resyncAllSlots();
    });
    try {
      document.fonts?.ready?.then(resyncAllSlots).catch(() => {});
      document.fonts?.addEventListener?.('loadingdone', resyncAllSlots);
    } catch {}
  }

  if (!mounted) {
    mounted = true;
    preloadIndicFonts().then(() => {
      resyncAllSlots();
      if (!rollEnabled || !mounted || cycleTimer) return;
      cycleTimer = setInterval(stepRoll, CYCLE_MS);
    });
  }

  return () => {
    clearTimers();
    mounted = false;
  };
}
