import { mountRollingHehe, syncRollingHeheMarks, setLoaderRollActive } from './brand-roll.js';

const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

export const SCRIBBLE_PATH_D = 'M299.654 453.865C505.574 319.225 711.494 184.585 836.054 109.945C960.614 35.3048 997.574 24.7448 944.014 110.385C890.454 196.025 745.254 378.185 571.454 634.385C397.654 890.585 199.654 1215.3 110.854 1382.58C22.0544 1549.86 48.4544 1549.86 77.8944 1540.62C107.334 1531.38 139.014 1512.9 367.854 1319.9C596.694 1126.9 1021.73 759.945 1255.21 555.065C1488.69 350.185 1517.73 318.505 1527.41 306.145C1537.09 293.785 1526.53 301.705 1346.85 618.625C1167.17 935.545 818.694 1561.22 635.214 1896.74C451.734 2232.26 443.814 2258.66 447.654 2268.3C451.494 2277.94 467.334 2270.02 511.134 2236.9C554.934 2203.78 626.214 2145.7 966.534 1817.46C1306.85 1489.22 1914.05 892.585 2263.81 557.505C2613.57 222.425 2687.49 166.985 2741.41 129.185C2795.33 91.3848 2827.01 72.9048 2843.33 67.3448C2859.65 61.7848 2859.65 69.7048 2849.09 96.2248C2838.53 122.745 2817.41 167.625 2584.77 544.505C2352.13 921.385 1370.37 2165.43 1139.25 2537.83C908.134 2910.23 902.854 2926.07 902.774 2939.51C902.694 2952.95 907.974 2963.51 1255.21 2613.87C1602.45 2264.23 2829.73 1017.54 2903.53 1071.46C2977.33 1125.38 2176.12 2817.04 2128 3037C2079.88 3256.96 2911.24 2018.56 3172 1793';

export const HEHE_WORDMARK_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 42" fill="none" aria-hidden="true"><text x="90" y="31" text-anchor="middle" fill="currentColor" font-size="31" class="hehe-scribble-wordmark-text">hehe<tspan class="hehe-scribble-wordmark-dot">.cafe</tspan></text></svg>`;
export const HEHE_WORDMARK_MARKUP = '<span class="hehe-scribble-wordmark">hehe.cafe</span>';

export function scribbleInlineMarkup({ label = 'Loading…', size = 'md', caption = '' } = {}) {
  const cleanSize = ['sm', 'md', 'lg'].includes(size) ? size : 'md';
  return `<div class="hehe-scribble-inline is-${cleanSize}" role="status" aria-live="polite" aria-label="${esc(label)}">
    <div class="hehe-scribble-inline__stage" aria-hidden="true">
      <svg class="hehe-scribble-inline__svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3222 3114" fill="none" preserveAspectRatio="none">
        <path class="hehe-scribble-inline__path" pathLength="100" d="${SCRIBBLE_PATH_D}" stroke="currentColor" stroke-linecap="round"/>
      </svg>
      <div class="hehe-scribble-inline__logo">${HEHE_WORDMARK_MARKUP}</div>
    </div>
    ${caption ? `<span class="hehe-scribble-inline__caption">${esc(caption)}</span>` : ''}
  </div>`;
}

let hideTimer = 0;
let transitionFallbackTimer = 0;
let transitionHold = false;
let leaveRafToken = 0;
const FROM_ABOUT_KEY = 'hehe_from_about_ts';

if (typeof window !== 'undefined') {
  window.addEventListener('pageshow', (ev) => {
    if (ev.persisted) releaseScribbleTransition({ immediate: true });
  });
}

if (typeof document !== 'undefined') {
  const bootLoaderEl = document.getElementById('hehe-scribble-loader');
  if (bootLoaderEl && !bootLoaderEl.hidden) {
    mountRollingHehe();
    setLoaderRollActive(true);
  }
}

function getLoaderEl() {
  if (typeof document === 'undefined') return null;
  return document.getElementById('hehe-scribble-loader');
}

export function isScribbleTransitionHeld() {
  return transitionHold;
}

export function showFullPageScribbleLoader(caption = '') {
  const el = getLoaderEl();
  if (!el) return;
  leaveRafToken += 1;
  if (hideTimer) {
    clearTimeout(hideTimer);
    hideTimer = 0;
  }
  const capEl = el.querySelector('[data-scribble-caption]');
  if (capEl) {
    capEl.textContent = caption;
    capEl.hidden = !caption;
  }
  el.classList.remove('is-leaving', 'is-entering', 'is-fast');
  el.hidden = false;
  el.setAttribute('aria-hidden', 'false');
  syncRollingHeheMarks(el);
  setLoaderRollActive(true);
}

export function enterScribbleTransition({ maxHoldMs = 3500 } = {}) {
  transitionHold = true;
  leaveRafToken += 1;
  if (transitionFallbackTimer) {
    clearTimeout(transitionFallbackTimer);
    transitionFallbackTimer = 0;
  }
  const el = getLoaderEl();
  if (el) {
    if (hideTimer) {
      clearTimeout(hideTimer);
      hideTimer = 0;
    }
    const capEl = el.querySelector('[data-scribble-caption]');
    if (capEl) {
      capEl.textContent = '';
      capEl.hidden = true;
    }
    el.classList.remove('is-leaving', 'is-fast', 'is-entering');
    el.hidden = false;
    el.setAttribute('aria-hidden', 'false');
    void el.offsetWidth;
    el.classList.add('is-entering');
    syncRollingHeheMarks(el);
    setLoaderRollActive(true);
  }
  if (typeof window !== 'undefined' && maxHoldMs > 0) {
    transitionFallbackTimer = window.setTimeout(() => {
      transitionFallbackTimer = 0;
      releaseScribbleTransition({ fast: true });
    }, maxHoldMs);
  }
}

export function releaseScribbleTransition({ fast = true, immediate = false } = {}) {
  transitionHold = false;
  if (transitionFallbackTimer) {
    clearTimeout(transitionFallbackTimer);
    transitionFallbackTimer = 0;
  }
  dismissFullPageScribbleLoader({
    immediate,
    fast,
    durationMs: fast ? 1050 : 1350,
  });
}

export function dismissFullPageScribbleLoader({ immediate = false, durationMs = 1350, fast = false } = {}) {
  setLoaderRollActive(false);
  const el = getLoaderEl();
  if (!el || el.hidden) return;
  leaveRafToken += 1;
  const token = leaveRafToken;
  const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  if (immediate || reduced) {
    if (hideTimer) {
      clearTimeout(hideTimer);
      hideTimer = 0;
    }
    el.classList.remove('is-leaving', 'is-entering', 'is-fast');
    el.hidden = true;
    el.setAttribute('aria-hidden', 'true');
    return;
  }
  if (el.classList.contains('is-leaving') && !el.classList.contains('is-entering')) return;

  const beginLeave = () => {
    if (token !== leaveRafToken || !el.isConnected || el.hidden) return;
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
      if (hideTimer) {
        clearTimeout(hideTimer);
        hideTimer = 0;
      }
      el.hidden = true;
      el.classList.remove('is-leaving', 'is-entering', 'is-fast');
      el.setAttribute('aria-hidden', 'true');
      return;
    }
    const wasEntering = el.classList.contains('is-entering');
    el.classList.remove('is-entering');
    if (wasEntering) void el.offsetWidth;
    el.classList.toggle('is-fast', Boolean(fast));
    el.classList.add('is-leaving');

    const pathEl = el.querySelector('.hehe-scribble-screen__path');
    let onEnd = null;
    const finishLeave = () => {
      if (pathEl && onEnd) {
        pathEl.removeEventListener('animationend', onEnd);
        onEnd = null;
      }
      if (token !== leaveRafToken) return;
      if (hideTimer) {
        clearTimeout(hideTimer);
        hideTimer = 0;
      }
      el.hidden = true;
      el.classList.remove('is-leaving', 'is-entering', 'is-fast');
      el.setAttribute('aria-hidden', 'true');
    };

    if (pathEl) {
      onEnd = (ev) => {
        if (ev.target !== pathEl) return;
        finishLeave();
      };
      pathEl.addEventListener('animationend', onEnd);
    }

    if (hideTimer) clearTimeout(hideTimer);
    hideTimer = window.setTimeout(finishLeave, durationMs + 240);
  };

  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(() => {
      if (token !== leaveRafToken) return;
      requestAnimationFrame(beginLeave);
    });
  } else {
    beginLeave();
  }
}

export function syncPageLoadingScreen({ page = 'home', isFullPageSkeleton = false } = {}) {
  if (transitionHold) return;
  if (isFullPageSkeleton) {
    showFullPageScribbleLoader();
    return;
  }
  let fast = false;
  try {
    const raw = window.sessionStorage?.getItem(FROM_ABOUT_KEY);
    if (raw) {
      window.sessionStorage.removeItem(FROM_ABOUT_KEY);
      const ts = Number(raw);
      if (Number.isFinite(ts) && Math.abs(Date.now() - ts) < 8000) {
        fast = true;
      }
    }
  } catch {}
  dismissFullPageScribbleLoader(fast ? { fast: true, durationMs: 1050 } : {});
}
