// First-party Consent Management (India DPDP Act 2023 & CCPA Dark-Pattern Rules, EU GDPR & ePrivacy, UK PECR, US CCPA/CPRA GPC)

const STORAGE_KEY = 'hehe-consent-v1';
export const CONSENT_POLICY_VERSION = '2026-12';
export const CONSENT_EXPIRY_MS = 180 * 24 * 60 * 60 * 1000;
const VISITOR_STORAGE_KEY = 'silly-visitor-v1';
const ATTR_STORAGE_KEY = 'hehe_attr_v1';
const MARKETING_COOKIE_NAMES = ['_ga', '_gid', '_fbp', '_fbc', '_gcl_au'];
const listeners = new Set();
let bannerEl = null;
let dialogEl = null;

export const DEFAULT_CONSENT_COPY = {
  enabled: true,
  title: 'Your privacy choices · hehe.cafe',
  message: 'hehe.cafe uses essential storage for your art bag, sign-in, checkout security, page taps & anonymized IP. Optional analytics attribution and marketing cookies stay off unless you choose Accept all or Customize.',
  acceptLabel: 'Accept all',
  essentialLabel: 'Reject all',
  customizeLabel: 'Customize',
  privacyLinkLabel: 'Privacy policy',
  grievanceLinkLabel: 'Grievance & contact',
  dialogTitle: 'Privacy & cookie preferences',
  analyticsTitle: 'Analytics & performance',
  analyticsDesc: 'Helps us understand traffic sources, search insights, and page speed.',
  marketingTitle: 'Marketing & attribution pixels',
  marketingDesc: 'Optional Meta Pixel & Google Analytics campaign measurement (only loaded if enabled).'
};

let activeCopy = { ...DEFAULT_CONSENT_COPY };

function esc(value = '') {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

function canAnimateUi() {
  return typeof window !== 'undefined'
    && typeof window.matchMedia === 'function'
    && typeof window.requestAnimationFrame === 'function'
    && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

let bannerObserver = null;
function syncBannerOffset(active) {
  if (typeof document === 'undefined' || !document.body) return;
  if (!active || !bannerEl || !bannerEl.isConnected) {
    document.body.classList.remove('has-consent-banner');
    document.body.style?.removeProperty?.('--consent-banner-offset');
    if (bannerObserver) { bannerObserver.disconnect(); bannerObserver = null; }
    return;
  }
  const h = Number(bannerEl.offsetHeight || bannerEl.getBoundingClientRect?.().height || 0);
  const offset = Math.max(92, h + 24);
  document.body.classList.add('has-consent-banner');
  document.body.style?.setProperty?.('--consent-banner-offset', `${offset}px`);
  if (!bannerObserver && typeof ResizeObserver === 'function') {
    bannerObserver = new ResizeObserver(() => {
      if (bannerEl?.isConnected && bannerEl.dataset.leaving !== '1') {
        const nextH = Number(bannerEl.offsetHeight || bannerEl.getBoundingClientRect?.().height || 0);
        document.body?.style?.setProperty?.('--consent-banner-offset', `${Math.max(92, nextH + 24)}px`);
      }
    });
    bannerObserver.observe(bannerEl);
  }
}

function dismissBanner(target = bannerEl, { animate = false } = {}) {
  if (!target) return;
  if (target === bannerEl) bannerEl = null;
  syncBannerOffset(false);
  if (!animate || !canAnimateUi()) {
    target.remove();
    return;
  }
  target.dataset.leaving = '1';
  target.classList.add('is-leaving');
  let removed = false;
  let timer = null;
  const finish = () => {
    if (removed) return;
    removed = true;
    if (timer) clearTimeout(timer);
    target.remove();
  };
  target.addEventListener('animationend', finish, { once: true });
  timer = setTimeout(finish, 280);
}

function generateConsentId() {
  try {
    if (typeof globalThis.crypto?.randomUUID === 'function') return globalThis.crypto.randomUUID();
  } catch {}
  return `cnst_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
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
    grievanceLinkLabel: str('grievanceLinkLabel', 40),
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
    syncBannerOffset(false);
    return activeCopy;
  }
  if (bannerEl && bannerEl.ownerDocument === document && bannerEl.isConnected) {
    renderBannerContents(bannerEl, activeCopy);
  } else if (!getSavedConsent()) {
    bannerEl?.remove?.();
    bannerEl = null;
    mountConsentBanner(activeCopy);
  }
  return activeCopy;
}

export function isDntActive() {
  if (typeof navigator === 'undefined') return false;
  return navigator.doNotTrack === '1'
    || navigator.doNotTrack === 'yes'
    || (typeof window !== 'undefined' && window.doNotTrack === '1');
}

export function isGpcActive() {
  if (typeof navigator === 'undefined') return false;
  return navigator.globalPrivacyControl === true;
}

export function isDntOrGpcActive() {
  return isDntActive() || isGpcActive();
}

export function clearNonEssentialStorage({ analytics = false, marketing = false } = {}) {
  if (!analytics && typeof localStorage !== 'undefined') {
    try { localStorage.removeItem(ATTR_STORAGE_KEY); } catch {}
  }
  if (!marketing && typeof document !== 'undefined' && typeof document.cookie === 'string') {
    const host = typeof globalThis.location === 'object' ? (globalThis.location.hostname || '') : '';
    const domainParts = host.split('.').filter(Boolean);
    const rootDomain = domainParts.length >= 2 ? `.${domainParts.slice(-2).join('.')}` : '';
    for (const name of MARKETING_COOKIE_NAMES) {
      try { document.cookie = `${name}=; Max-Age=0; path=/; SameSite=Lax`; } catch {}
      if (rootDomain) {
        try { document.cookie = `${name}=; Max-Age=0; path=/; domain=${rootDomain}; SameSite=Lax`; } catch {}
      }
    }
  }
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
    if (String(parsed.policyVersion || '') !== CONSENT_POLICY_VERSION) return null;
    const updatedAt = Number(parsed.updatedAt) || 0;
    const expiresAt = Number(parsed.expiresAt) || (updatedAt ? updatedAt + CONSENT_EXPIRY_MS : 0);
    if (expiresAt > 0 && Date.now() > expiresAt) return null;
    const analytics = Boolean(parsed.analytics);
    const marketing = Boolean(parsed.marketing);
    return {
      analytics,
      marketing,
      choice: inferConsentChoice({ analytics, marketing, decided: true, choice: parsed.choice }),
      consentId: String(parsed.consentId || ''),
      policyVersion: CONSENT_POLICY_VERSION,
      gpcDetected: Boolean(parsed.gpcDetected),
      dntDetected: Boolean(parsed.dntDetected),
      updatedAt,
      expiresAt,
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
    consentId: '',
    policyVersion: CONSENT_POLICY_VERSION,
    gpcDetected: isGpcActive(),
    dntDetected: isDntActive(),
    updatedAt: 0,
    expiresAt: 0,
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
        ? 'Only strictly necessary storage is active (art bag, sign-in, checkout security, page taps & anonymized IP). Optional attribution & marketing are off.'
        : `Essential active · Analytics: ${analytics ? 'On' : 'Off'} · Marketing: ${marketing ? 'On' : 'Off'}.`;
  return {
    label,
    detail,
    choice,
    decided,
    analytics,
    marketing,
    consentId: String(c.consentId || ''),
    policyVersion: String(c.policyVersion || CONSENT_POLICY_VERSION),
    gpcDetected: Boolean(c.gpcDetected),
    dntDetected: Boolean(c.dntDetected),
    updatedAt: Number(c.updatedAt) || 0,
    expiresAt: Number(c.expiresAt) || 0
  };
}

export function hasAnalyticsConsent() {
  return getConsent().analytics === true;
}

export function hasMarketingConsent() {
  return getConsent().marketing === true;
}

export function setConsent({
  analytics = false,
  marketing = false,
  choice = '',
  updatedAt = 0,
  expiresAt = 0,
  consentId = '',
  policyVersion = CONSENT_POLICY_VERSION,
  source = 'user',
  _animateBannerExit = false
} = {}) {
  const cleanAnalytics = Boolean(analytics);
  const cleanMarketing = Boolean(marketing);
  const cleanUpdated = Number.isFinite(Number(updatedAt)) && Number(updatedAt) > 0 ? Number(updatedAt) : Date.now();
  const cleanExpires = Number.isFinite(Number(expiresAt)) && Number(expiresAt) > cleanUpdated
    ? Number(expiresAt)
    : cleanUpdated + CONSENT_EXPIRY_MS;
  const next = {
    analytics: cleanAnalytics,
    marketing: cleanMarketing,
    choice: inferConsentChoice({ analytics: cleanAnalytics, marketing: cleanMarketing, decided: true, choice }),
    consentId: String(consentId || '').trim().slice(0, 64) || generateConsentId(),
    policyVersion: String(policyVersion || CONSENT_POLICY_VERSION).trim().slice(0, 20) || CONSENT_POLICY_VERSION,
    gpcDetected: isGpcActive(),
    dntDetected: isDntActive(),
    updatedAt: cleanUpdated,
    expiresAt: cleanExpires,
    decided: true
  };
  clearNonEssentialStorage({ analytics: cleanAnalytics, marketing: cleanMarketing });
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    }
  } catch {}
  for (const fn of listeners) {
    try { fn({ ...next, source }); } catch {}
  }
  if (bannerEl) {
    dismissBanner(bannerEl, { animate: Boolean(_animateBannerExit) });
  }
  return next;
}

export function withdrawOptionalConsent() {
  return setConsent({ analytics: false, marketing: false, choice: 'essential_only', source: 'user' });
}

export function hydrateConsentFromProfile(remoteConsent) {
  if (!remoteConsent || typeof remoteConsent !== 'object' || remoteConsent.decided !== true) {
    return getConsent();
  }
  if (String(remoteConsent.policyVersion || '') !== CONSENT_POLICY_VERSION) {
    return getConsent();
  }
  const remoteExp = Number(remoteConsent.expiresAt) || 0;
  if (remoteExp > 0 && Date.now() > remoteExp) {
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
    consentId: remoteConsent.consentId || '',
    policyVersion: remoteConsent.policyVersion || CONSENT_POLICY_VERSION,
    updatedAt: remoteTs || Date.now(),
    expiresAt: remoteExp || 0,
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
    @keyframes heheConsentIn{from{opacity:0;transform:translate3d(0,22px,0) scale(.97)}to{opacity:1;transform:translate3d(0,0,0) scale(1)}}
    @keyframes heheConsentOut{from{opacity:1;transform:translate3d(0,0,0) scale(1)}to{opacity:0;transform:translate3d(0,18px,0) scale(.97)}}
    @keyframes heheConsentItemIn{from{opacity:0;transform:translate3d(0,6px,0)}to{opacity:1;transform:translate3d(0,0,0)}}
    @keyframes heheConsentPop{0%{transform:scale(1)}45%{transform:scale(.94)}100%{transform:scale(1)}}
    @keyframes heheConsentDialogIn{from{opacity:0;transform:translate3d(0,12px,0) scale(.96)}to{opacity:1;transform:translate3d(0,0,0) scale(1)}}
    @keyframes heheConsentDialogOut{from{opacity:1;transform:translate3d(0,0,0) scale(1)}to{opacity:0;transform:translate3d(0,10px,0) scale(.96)}}
    @keyframes heheConsentBackdropIn{from{opacity:0}to{opacity:1}}
    @keyframes heheConsentBackdropOut{from{opacity:1}to{opacity:0}}
    .hehe-consent-bar{position:fixed;left:14px;right:14px;bottom:14px;z-index:9990;max-width:min(760px,calc(100vw - 24px));margin:0 auto;padding:11px 16px;border-radius:14px;background:rgba(24,23,21,.96);backdrop-filter:blur(12px);border:1px solid rgba(250,248,245,.14);color:#faf8f5;box-shadow:0 18px 42px rgba(24,23,21,.34);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px 14px;font-size:.82rem;line-height:1.42;will-change:transform,opacity;animation:heheConsentIn 420ms cubic-bezier(.22,1,.36,1) both}
    body.has-consent-banner #footer{padding-bottom:var(--consent-banner-offset,110px)}
    body.has-consent-banner #main{padding-bottom:24px}
    .hehe-consent-bar.is-leaving{animation:heheConsentOut 240ms cubic-bezier(.4,0,1,1) forwards;pointer-events:none}
    .hehe-consent-copy{flex:1 1 300px;animation:heheConsentItemIn 340ms cubic-bezier(.22,1,.36,1) 60ms both}
    .hehe-consent-copy strong{display:block;font-size:.94rem;margin-bottom:3px}
    .hehe-consent-links{display:inline-flex;gap:10px;flex-wrap:wrap;margin-left:6px}
    .hehe-consent-links a{color:#faf8f5;text-decoration:underline;text-underline-offset:3px;transition:color 160ms ease,text-underline-offset 160ms ease}
    .hehe-consent-links a:hover{color:#f3b297;text-underline-offset:5px}
    .hehe-consent-actions{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
    .hehe-consent-actions .hehe-consent-btn:nth-child(1){animation:heheConsentItemIn 300ms cubic-bezier(.22,1,.36,1) 105ms both}
    .hehe-consent-actions .hehe-consent-btn:nth-child(2){animation:heheConsentItemIn 300ms cubic-bezier(.22,1,.36,1) 150ms both}
    .hehe-consent-actions .hehe-consent-btn:nth-child(3){animation:heheConsentItemIn 300ms cubic-bezier(.22,1,.36,1) 195ms both}
    .hehe-consent-btn{position:relative;overflow:hidden;border:1px solid rgba(255,255,255,.32);background:transparent;color:#faf8f5;padding:8px 14px;border-radius:999px;font:inherit;font-size:.82rem;font-weight:600;cursor:pointer;transition:transform 180ms cubic-bezier(.22,1,.36,1),background-color 180ms ease,border-color 180ms ease,color 180ms ease,box-shadow 200ms ease,opacity 180ms ease}
    .hehe-consent-btn.is-equal-primary{background:#faf8f5;color:#181715;border-color:#faf8f5}
    .hehe-consent-btn.is-equal-primary::after{content:"";position:absolute;inset:-40% -20%;background:linear-gradient(115deg,transparent 35%,rgba(255,255,255,.55) 50%,transparent 65%);transform:translateX(-120%);transition:transform 460ms cubic-bezier(.22,1,.36,1);pointer-events:none}
    .hehe-consent-btn.is-equal-primary:hover{transform:translateY(-1.5px);box-shadow:0 6px 16px rgba(0,0,0,.28);background:#fff;border-color:#fff}
    .hehe-consent-btn.is-equal-primary:hover::after{transform:translateX(140%)}
    .hehe-consent-btn:not(.is-equal-primary):hover{transform:translateY(-1.5px);background:rgba(250,248,245,.12);border-color:rgba(250,248,245,.62)}
    .hehe-consent-btn:active{transform:translateY(0) scale(.96)}
    .hehe-consent-btn.is-pressed{animation:heheConsentPop 180ms ease-out}
    .hehe-consent-btn:focus-visible{outline:2px solid #d96b43;outline-offset:2px}
    .hehe-consent-dialog{border:1px solid #e2ddd2;border-radius:18px;padding:22px;max-width:520px;width:calc(100vw - 32px);background:#fff;color:#181715;box-shadow:0 24px 60px rgba(0,0,0,.22)}
    .hehe-consent-dialog[open]{animation:heheConsentDialogIn 260ms cubic-bezier(.22,1,.36,1) both}
    .hehe-consent-dialog[open]::backdrop{background:rgba(24,23,21,.45);backdrop-filter:blur(4px);animation:heheConsentBackdropIn 220ms ease-out both}
    .hehe-consent-dialog.is-closing{animation:heheConsentDialogOut 170ms ease-in forwards}
    .hehe-consent-dialog.is-closing::backdrop{animation:heheConsentBackdropOut 170ms ease-in forwards}
    .hehe-consent-opt{display:flex;align-items:flex-start;gap:10px;padding:11px 8px;border-radius:10px;border-top:1px solid #ece6dc;transition:background-color 160ms ease,transform 160ms ease}
    .hehe-consent-opt:hover{background:rgba(217,107,67,.06)}
    .hehe-consent-opt input[type=checkbox]{accent-color:#181715;transition:transform 140ms ease;cursor:pointer}
    .hehe-consent-opt input[type=checkbox]:active{transform:scale(.9)}
    .hehe-consent-dlg-btn{transition:transform 160ms cubic-bezier(.22,1,.36,1),box-shadow 180ms ease,background-color 160ms ease,border-color 160ms ease}
    .hehe-consent-dlg-btn:hover{transform:translateY(-1.5px);box-shadow:0 6px 14px rgba(24,23,21,.12)}
    .hehe-consent-dlg-btn:active{transform:translateY(0) scale(.97)}
    .hehe-consent-meta{font-size:.76rem;color:#5a544c;margin-top:4px}
    @media (max-width:600px){.hehe-consent-bar{bottom:10px;left:10px;right:10px}.hehe-consent-actions{width:100%}.hehe-consent-btn{flex:1 1 auto;text-align:center}}
    @media (prefers-reduced-motion:reduce){.hehe-consent-bar,.hehe-consent-bar.is-leaving,.hehe-consent-copy,.hehe-consent-actions .hehe-consent-btn,.hehe-consent-btn,.hehe-consent-btn.is-equal-primary::after,.hehe-consent-dialog[open],.hehe-consent-dialog[open]::backdrop,.hehe-consent-dialog.is-closing,.hehe-consent-dialog.is-closing::backdrop,.hehe-consent-opt,.hehe-consent-dlg-btn{animation:none!important;animation-duration:.01ms!important;transition-duration:.01ms!important;transform:none!important}.hehe-consent-btn.is-equal-primary::after{display:none}}
  `;
  document.head?.append(style);
}

export function openConsentPreferences(copy = null) {
  if (copy && typeof copy === 'object') activeCopy = normalizeConsentCopy(copy);
  if (typeof document === 'undefined' || !document.body) return;
  ensureStyles();
  const c = activeCopy;
  const cur = getConsent();
  if (!dialogEl || dialogEl.ownerDocument !== document || !dialogEl.isConnected) {
    dialogEl?.remove?.();
    dialogEl = document.createElement('dialog');
    dialogEl.className = 'hehe-consent-dialog';
    dialogEl.setAttribute('aria-labelledby', 'hehe-consent-dlg-title');
    document.body.append(dialogEl);
  }
  const signalBanner = isGpcActive()
    ? 'Global Privacy Control (GPC) signal detected — "Do Not Sell or Share" is respected and optional tracking defaults to Off.'
    : isDntActive()
      ? 'Browser Do Not Track (DNT) signal detected — optional tracking defaults to Off.'
      : 'Data controller / fiduciary: hehe.cafe (Vagamon, Kerala, India). Choose which optional cookies and storage you permit.';
  dialogEl.innerHTML = `
    <h2 id="hehe-consent-dlg-title" style="margin:0 0 6px;font-size:1.15rem">${esc(c.dialogTitle)}</h2>
    <p class="small muted" style="margin:0 0 12px">${esc(signalBanner)}</p>
    <div class="hehe-consent-opt">
      <input type="checkbox" checked disabled aria-label="Strictly necessary cookies always active" style="margin-top:3px">
      <div>
        <strong>Strictly necessary (Always active)</strong>
        <div class="small muted">Keeps your art bag, sign-in session, Razorpay checkout security, basic page taps &amp; anonymized IP, and your privacy choice working properly.</div>
      </div>
    </div>
    <label class="hehe-consent-opt">
      <input type="checkbox" id="consent-opt-analytics" ${cur.analytics ? 'checked' : ''} style="margin-top:3px">
      <div>
        <strong>${esc(c.analyticsTitle)}</strong>
        <div class="small muted">${esc(c.analyticsDesc)}</div>
      </div>
    </label>
    <label class="hehe-consent-opt">
      <input type="checkbox" id="consent-opt-marketing" ${cur.marketing ? 'checked' : ''} style="margin-top:3px">
      <div>
        <strong>${esc(c.marketingTitle)}</strong>
        <div class="small muted">${esc(c.marketingDesc)}</div>
      </div>
    </label>
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-top:14px;padding-top:10px;border-top:1px solid #ece6dc">
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        <a href="#info/privacy" class="text-link small" data-consent-dlg="privacy">${esc(c.privacyLinkLabel)}</a>
        <a href="#info/contact" class="text-link small" data-consent-dlg="grievance">${esc(c.grievanceLinkLabel)}</a>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="button small hehe-consent-dlg-btn" data-consent-dlg="essential">${esc(c.essentialLabel)}</button>
        <button type="button" class="button small hehe-consent-dlg-btn" data-consent-dlg="accept">${esc(c.acceptLabel)}</button>
        <button type="button" class="button outline small hehe-consent-dlg-btn" data-consent-dlg="save">Save preferences</button>
      </div>
    </div>
  `;
  const closeDlg = () => {
    if (typeof dialogEl.close !== 'function' || !dialogEl.open) return;
    if (!canAnimateUi()) {
      dialogEl.close();
      return;
    }
    dialogEl.classList.add('is-closing');
    let closed = false;
    let timer = null;
    const finish = () => {
      if (closed) return;
      closed = true;
      if (timer) clearTimeout(timer);
      dialogEl.classList.remove('is-closing');
      if (dialogEl.open) dialogEl.close();
    };
    dialogEl.addEventListener('animationend', finish, { once: true });
    timer = setTimeout(finish, 190);
  };
  dialogEl.querySelector('[data-consent-dlg="privacy"]')?.addEventListener('click', closeDlg);
  dialogEl.querySelector('[data-consent-dlg="grievance"]')?.addEventListener('click', closeDlg);
  dialogEl.querySelector('[data-consent-dlg="essential"]')?.addEventListener('click', () => {
    setConsent({ analytics: false, marketing: false, choice: 'essential_only', _animateBannerExit: true });
    closeDlg();
  });
  dialogEl.querySelector('[data-consent-dlg="accept"]')?.addEventListener('click', () => {
    setConsent({ analytics: true, marketing: true, choice: 'accept_all', _animateBannerExit: true });
    closeDlg();
  });
  dialogEl.querySelector('[data-consent-dlg="save"]')?.addEventListener('click', () => {
    const analytics = Boolean(dialogEl.querySelector('#consent-opt-analytics')?.checked);
    const marketing = Boolean(dialogEl.querySelector('#consent-opt-marketing')?.checked);
    setConsent({ analytics, marketing, _animateBannerExit: true });
    closeDlg();
  });
  dialogEl.classList.remove('is-closing');
  if (typeof dialogEl.showModal === 'function' && !dialogEl.open) dialogEl.showModal();
}

function renderBannerContents(el, c) {
  const signalNote = isGpcActive()
    ? 'Global Privacy Control (GPC) honored — non-essential tracking is off.'
    : isDntActive()
      ? 'Browser Do Not Track detected — optional tracking stays off unless accepted.'
      : '';
  el.innerHTML = `
    <div class="hehe-consent-copy">
      <strong id="hehe-consent-bar-title">${esc(c.title)}</strong>
      <span id="hehe-consent-bar-desc">${esc(c.message)}${signalNote ? ` <em>${esc(signalNote)}</em>` : ''}<span class="hehe-consent-links"><a href="#info/privacy">${esc(c.privacyLinkLabel)}</a><a href="#info/contact">${esc(c.grievanceLinkLabel)}</a></span></span>
    </div>
    <div class="hehe-consent-actions">
      <button type="button" class="hehe-consent-btn" data-consent-act="custom">${esc(c.customizeLabel)}</button>
      <button type="button" class="hehe-consent-btn is-equal-primary" data-consent-act="essential">${esc(c.essentialLabel)}</button>
      <button type="button" class="hehe-consent-btn is-equal-primary" data-consent-act="accept">${esc(c.acceptLabel)}</button>
    </div>
  `;
  const acceptBtn = el.querySelector('[data-consent-act="accept"]');
  const essentialBtn = el.querySelector('[data-consent-act="essential"]');
  const customBtn = el.querySelector('[data-consent-act="custom"]');
  acceptBtn?.addEventListener('click', () => {
    if (el.dataset.leaving === '1') return;
    acceptBtn.classList.add('is-pressed');
    setConsent({ analytics: true, marketing: true, choice: 'accept_all', _animateBannerExit: true });
  });
  essentialBtn?.addEventListener('click', () => {
    if (el.dataset.leaving === '1') return;
    essentialBtn.classList.add('is-pressed');
    setConsent({ analytics: false, marketing: false, choice: 'essential_only', _animateBannerExit: true });
  });
  customBtn?.addEventListener('click', () => {
    if (el.dataset.leaving === '1') return;
    customBtn.classList.add('is-pressed');
    setTimeout(() => customBtn.classList.remove('is-pressed'), 180);
    openConsentPreferences(activeCopy);
  });
}

export function mountConsentBanner(copy = null) {
  if (copy && typeof copy === 'object') activeCopy = normalizeConsentCopy(copy);
  if (typeof document === 'undefined' || !document.body) return;
  if (!activeCopy.enabled) {
    if (bannerEl) { bannerEl.remove(); bannerEl = null; }
    syncBannerOffset(false);
    return;
  }
  if (getSavedConsent()) return;
  if (bannerEl && bannerEl.ownerDocument === document && bannerEl.isConnected) {
    renderBannerContents(bannerEl, activeCopy);
    syncBannerOffset(true);
    return;
  }
  bannerEl?.remove?.();
  bannerEl = null;
  ensureStyles();
  bannerEl = document.createElement('aside');
  bannerEl.className = 'hehe-consent-bar';
  bannerEl.setAttribute('role', 'dialog');
  bannerEl.setAttribute('aria-modal', 'false');
  bannerEl.setAttribute('aria-labelledby', 'hehe-consent-bar-title');
  bannerEl.setAttribute('aria-describedby', 'hehe-consent-bar-desc');
  renderBannerContents(bannerEl, activeCopy);
  document.body.append(bannerEl);
  syncBannerOffset(true);
}
