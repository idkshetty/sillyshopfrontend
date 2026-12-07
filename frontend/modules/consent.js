// First-party Consent Management (GDPR / ePrivacy / CCPA GPC & DNT)

const STORAGE_KEY = 'hehe-consent-v1';
const listeners = new Set();
let bannerEl = null;
let dialogEl = null;

export const DEFAULT_CONSENT_COPY = {
  enabled: true,
  title: 'Your privacy choices',
  message: 'We use essential storage for your art bag & checkout, plus optional analytics to improve speed and UX.',
  acceptLabel: 'Accept all',
  essentialLabel: 'Essential only',
  customizeLabel: 'Customize',
  privacyLinkLabel: 'Privacy policy',
  dialogTitle: 'Privacy & cookie preferences',
  analyticsTitle: 'Analytics & performance (RUM)',
  analyticsDesc: 'Helps us measure page speed, fix broken clicks, and improve navigation.',
  marketingTitle: 'Marketing & attribution pixels',
  marketingDesc: 'Optional Meta Pixel & GA4 campaign attribution if configured by the store.'
};

let activeCopy = { ...DEFAULT_CONSENT_COPY };

function esc(value = '') {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

export function normalizeConsentCopy(raw = null) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const str = (k, max = 260) => {
    const val = typeof src[k] === 'string' ? src[k].trim() : '';
    return (val || DEFAULT_CONSENT_COPY[k]).slice(0, max);
  };
  return {
    enabled: src.enabled !== false,
    title: str('title', 80),
    message: str('message', 260),
    acceptLabel: str('acceptLabel', 40),
    essentialLabel: str('essentialLabel', 40),
    customizeLabel: str('customizeLabel', 40),
    privacyLinkLabel: str('privacyLinkLabel', 40),
    dialogTitle: str('dialogTitle', 80),
    analyticsTitle: str('analyticsTitle', 80),
    analyticsDesc: str('analyticsDesc', 200),
    marketingTitle: str('marketingTitle', 80),
    marketingDesc: str('marketingDesc', 200)
  };
}

export function setConsentCopy(copy = null) {
  activeCopy = normalizeConsentCopy(copy);
  if (typeof document === 'undefined' || !document.body) return activeCopy;
  if (!activeCopy.enabled) {
    if (bannerEl) {
      bannerEl.remove();
      bannerEl = null;
    }
    return activeCopy;
  }
  if (bannerEl && bannerEl.isConnected) {
    renderBannerContents(bannerEl, activeCopy);
  } else if (!getSavedConsent()) {
    mountConsentBanner(activeCopy);
  }
  return activeCopy;
}

export function isDntOrGpcActive() {
  if (typeof navigator === 'undefined') return false;
  return navigator.doNotTrack === '1'
    || navigator.doNotTrack === 'yes'
    || navigator.globalPrivacyControl === true
    || (typeof window !== 'undefined' && window.doNotTrack === '1');
}

export function inferConsentChoice({ analytics = false, marketing = false, decided = false, choice = '' } = {}) {
  if (!decided) return 'unset';
  if (['accept_all', 'essential_only', 'custom'].includes(choice)) return choice;
  if (analytics && marketing) return 'accept_all';
  if (!analytics && !marketing) return 'essential_only';
  return 'custom';
}

export function getSavedConsent() {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    const analytics = Boolean(parsed.analytics);
    const marketing = Boolean(parsed.marketing);
    return {
      analytics,
      marketing,
      choice: inferConsentChoice({ analytics, marketing, decided: true, choice: parsed.choice }),
      updatedAt: Number(parsed.updatedAt) || 0,
      decided: true
    };
  } catch {
    return null;
  }
}

export function getConsent() {
  const saved = getSavedConsent();
  if (saved) return saved;
  return {
    analytics: false,
    marketing: false,
    choice: 'unset',
    updatedAt: 0,
    decided: false,
    gpcOrDnt: isDntOrGpcActive()
  };
}

export function consentStatusSummary(consent = getConsent()) {
  const c = consent && typeof consent === 'object' ? consent : getConsent();
  const analytics = Boolean(c.analytics);
  const marketing = Boolean(c.marketing);
  const decided = Boolean(c.decided);
  const choice = inferConsentChoice({ analytics, marketing, decided, choice: c.choice });
  const label = !decided
    ? 'Not chosen yet'
    : choice === 'accept_all'
      ? 'Accepted all'
      : choice === 'essential_only'
        ? 'Essential only'
        : 'Custom preferences';
  const detail = !decided
    ? 'You have not saved a cookie preference yet. Optional analytics & marketing remain paused.'
    : choice === 'accept_all'
      ? 'Essential storage + Analytics & performance + Marketing attribution are active.'
      : choice === 'essential_only'
        ? 'Only essential cart, sign-in, and checkout security storage is active.'
        : `Essential active · Analytics: ${analytics ? 'On' : 'Off'} · Marketing: ${marketing ? 'On' : 'Off'}.`;
  return {
    label,
    detail,
    choice,
    decided,
    analytics,
    marketing,
    updatedAt: Number(c.updatedAt) || 0
  };
}

export function hasAnalyticsConsent() {
  return getConsent().analytics === true;
}

export function hasMarketingConsent() {
  return getConsent().marketing === true;
}

export function setConsent({ analytics = false, marketing = false, choice = '', updatedAt = 0, source = 'user' } = {}) {
  const cleanAnalytics = Boolean(analytics);
  const cleanMarketing = Boolean(marketing);
  const next = {
    analytics: cleanAnalytics,
    marketing: cleanMarketing,
    choice: inferConsentChoice({ analytics: cleanAnalytics, marketing: cleanMarketing, decided: true, choice }),
    updatedAt: Number.isFinite(Number(updatedAt)) && Number(updatedAt) > 0 ? Number(updatedAt) : Date.now(),
    decided: true
  };
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    }
  } catch {}
  for (const fn of listeners) {
    try { fn({ ...next, source }); } catch {}
  }
  if (bannerEl) {
    bannerEl.remove();
    bannerEl = null;
  }
  return next;
}

export function hydrateConsentFromProfile(remoteConsent) {
  if (!remoteConsent || typeof remoteConsent !== 'object' || remoteConsent.decided !== true) {
    return getConsent();
  }
  const local = getSavedConsent();
  const remoteTs = Number(remoteConsent.updatedAt) || 0;
  if (local && local.updatedAt >= remoteTs && remoteTs > 0) {
    return local;
  }
  if (local && !remoteTs) return local;
  return setConsent({
    analytics: Boolean(remoteConsent.analytics),
    marketing: Boolean(remoteConsent.marketing),
    choice: remoteConsent.choice || '',
    updatedAt: remoteTs || Date.now(),
    source: 'profile'
  });
}

export function onConsentChange(fn) {
  if (typeof fn !== 'function') return () => {};
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

function ensureStyles() {
  if (typeof document === 'undefined' || document.getElementById('hehe-consent-css')) return;
  const style = document.createElement('style');
  style.id = 'hehe-consent-css';
  style.textContent = `
    .hehe-consent-bar{position:fixed;left:16px;right:16px;bottom:16px;z-index:9990;max-width:680px;margin:0 auto;padding:14px 16px;border-radius:16px;background:#181715;color:#faf8f5;box-shadow:0 18px 42px rgba(24,23,21,.28);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;font-size:.86rem;line-height:1.45}
    .hehe-consent-copy{flex:1 1 260px}
    .hehe-consent-copy strong{display:block;font-size:.92rem;margin-bottom:2px}
    .hehe-consent-actions{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
    .hehe-consent-btn{border:1px solid rgba(255,255,255,.26);background:transparent;color:#faf8f5;padding:7px 13px;border-radius:999px;font:inherit;font-size:.8rem;font-weight:600;cursor:pointer}
    .hehe-consent-btn.is-primary{background:#faf8f5;color:#181715;border-color:#faf8f5}
    .hehe-consent-btn:hover{opacity:.9}
    .hehe-consent-dialog{border:1px solid #e2ddd2;border-radius:18px;padding:20px;max-width:460px;width:calc(100vw - 32px);background:#fff;color:#181715;box-shadow:0 24px 60px rgba(0,0,0,.22)}
    .hehe-consent-dialog::backdrop{background:rgba(24,23,21,.45)}
    .hehe-consent-opt{display:flex;align-items:flex-start;gap:10px;padding:10px 0;border-top:1px solid #ece6dc}
    @media (max-width:600px){.hehe-consent-bar{bottom:10px;left:10px;right:10px}}
  `;
  document.head?.append(style);
}

export function openConsentPreferences(copy = null) {
  if (copy && typeof copy === 'object') activeCopy = normalizeConsentCopy(copy);
  if (typeof document === 'undefined' || !document.body) return;
  ensureStyles();
  const c = activeCopy;
  const cur = getConsent();
  if (!dialogEl || !dialogEl.isConnected) {
    dialogEl = document.createElement('dialog');
    dialogEl.className = 'hehe-consent-dialog';
    dialogEl.setAttribute('aria-labelledby', 'hehe-consent-dlg-title');
    document.body.append(dialogEl);
  }
  dialogEl.innerHTML = `
    <h2 id="hehe-consent-dlg-title" style="margin:0 0 6px;font-size:1.15rem">${esc(c.dialogTitle)}</h2>
    <p class="small muted" style="margin:0 0 12px">${isDntOrGpcActive() ? 'Your browser sent a Do Not Track / Global Privacy Control signal, so optional tracking is off by default.' : 'Choose which optional cookies and measurements you allow on this storefront.'}</p>
    <div class="hehe-consent-opt">
      <input type="checkbox" checked disabled aria-label="Essential cookies always active" style="margin-top:3px">
      <div><strong>Essential (Always active)</strong><div class="small muted">Sign-in session, art bag, checkout security, and fraud prevention.</div></div>
    </div>
    <label class="hehe-consent-opt">
      <input type="checkbox" id="consent-opt-analytics" ${cur.analytics ? 'checked' : ''} style="margin-top:3px">
      <div><strong>${esc(c.analyticsTitle)}</strong><div class="small muted">${esc(c.analyticsDesc)}</div></div>
    </label>
    <label class="hehe-consent-opt">
      <input type="checkbox" id="consent-opt-marketing" ${cur.marketing ? 'checked' : ''} style="margin-top:3px">
      <div><strong>${esc(c.marketingTitle)}</strong><div class="small muted">${esc(c.marketingDesc)}</div></div>
    </label>
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-top:14px">
      <a href="#info/privacy" class="text-link small" data-consent-dlg="privacy">${esc(c.privacyLinkLabel)}</a>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="button outline small" data-consent-dlg="essential">${esc(c.essentialLabel)}</button>
        <button type="button" class="button small" data-consent-dlg="save">Save preferences</button>
      </div>
    </div>
  `;
  dialogEl.querySelector('[data-consent-dlg="privacy"]')?.addEventListener('click', () => {
    if (typeof dialogEl.close === 'function' && dialogEl.open) dialogEl.close();
  });
  dialogEl.querySelector('[data-consent-dlg="essential"]')?.addEventListener('click', () => {
    setConsent({ analytics: false, marketing: false });
    if (typeof dialogEl.close === 'function' && dialogEl.open) dialogEl.close();
  });
  dialogEl.querySelector('[data-consent-dlg="save"]')?.addEventListener('click', () => {
    const analytics = Boolean(dialogEl.querySelector('#consent-opt-analytics')?.checked);
    const marketing = Boolean(dialogEl.querySelector('#consent-opt-marketing')?.checked);
    setConsent({ analytics, marketing });
    if (typeof dialogEl.close === 'function' && dialogEl.open) dialogEl.close();
  });
  if (typeof dialogEl.showModal === 'function' && !dialogEl.open) dialogEl.showModal();
}

function renderBannerContents(el, c) {
  el.innerHTML = `
    <div class="hehe-consent-copy">
      <strong>${esc(c.title)}</strong>
      <span>${esc(c.message)} ${isDntOrGpcActive() ? 'Browser Do Not Track / GPC detected — optional tracking stays off unless you accept.' : ''} <a href="#info/privacy" style="color:#fff;text-decoration:underline;text-underline-offset:3px">${esc(c.privacyLinkLabel)}</a></span>
    </div>
    <div class="hehe-consent-actions">
      <button type="button" class="hehe-consent-btn" data-consent-act="custom">${esc(c.customizeLabel)}</button>
      <button type="button" class="hehe-consent-btn" data-consent-act="essential">${esc(c.essentialLabel)}</button>
      <button type="button" class="hehe-consent-btn is-primary" data-consent-act="accept">${esc(c.acceptLabel)}</button>
    </div>
  `;
  el.querySelector('[data-consent-act="accept"]')?.addEventListener('click', () => setConsent({ analytics: true, marketing: true, choice: 'accept_all' }));
  el.querySelector('[data-consent-act="essential"]')?.addEventListener('click', () => setConsent({ analytics: false, marketing: false, choice: 'essential_only' }));
  el.querySelector('[data-consent-act="custom"]')?.addEventListener('click', () => openConsentPreferences(activeCopy));
}

export function mountConsentBanner(copy = null) {
  if (copy && typeof copy === 'object') activeCopy = normalizeConsentCopy(copy);
  if (typeof document === 'undefined' || !document.body) return;
  if (!activeCopy.enabled) {
    if (bannerEl) { bannerEl.remove(); bannerEl = null; }
    return;
  }
  if (getSavedConsent()) return;
  if (bannerEl && bannerEl.isConnected) {
    renderBannerContents(bannerEl, activeCopy);
    return;
  }
  ensureStyles();
  bannerEl = document.createElement('aside');
  bannerEl.className = 'hehe-consent-bar';
  bannerEl.setAttribute('aria-label', 'Privacy and cookie choices');
  renderBannerContents(bannerEl, activeCopy);
  document.body.append(bannerEl);
}
