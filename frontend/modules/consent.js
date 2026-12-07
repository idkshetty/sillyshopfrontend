// First-party Consent Management (GDPR / ePrivacy / CCPA GPC & DNT)

const STORAGE_KEY = 'hehe-consent-v1';
const listeners = new Set();
let bannerEl = null;
let dialogEl = null;

export function isDntOrGpcActive() {
  if (typeof navigator === 'undefined') return false;
  return navigator.doNotTrack === '1'
    || navigator.doNotTrack === 'yes'
    || navigator.globalPrivacyControl === true
    || (typeof window !== 'undefined' && window.doNotTrack === '1');
}

export function getSavedConsent() {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      analytics: Boolean(parsed.analytics),
      marketing: Boolean(parsed.marketing),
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
    updatedAt: 0,
    decided: false,
    gpcOrDnt: isDntOrGpcActive()
  };
}

export function hasAnalyticsConsent() {
  return getConsent().analytics === true;
}

export function hasMarketingConsent() {
  return getConsent().marketing === true;
}

export function setConsent({ analytics = false, marketing = false } = {}) {
  const next = {
    analytics: Boolean(analytics),
    marketing: Boolean(marketing),
    updatedAt: Date.now(),
    decided: true
  };
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    }
  } catch {}
  for (const fn of listeners) {
    try { fn(next); } catch {}
  }
  if (bannerEl) {
    bannerEl.remove();
    bannerEl = null;
  }
  return next;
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

export function openConsentPreferences() {
  if (typeof document === 'undefined' || !document.body) return;
  ensureStyles();
  const cur = getConsent();
  if (!dialogEl || !dialogEl.isConnected) {
    dialogEl = document.createElement('dialog');
    dialogEl.className = 'hehe-consent-dialog';
    dialogEl.setAttribute('aria-labelledby', 'hehe-consent-dlg-title');
    document.body.append(dialogEl);
  }
  dialogEl.innerHTML = `
    <h2 id="hehe-consent-dlg-title" style="margin:0 0 6px;font-size:1.15rem">Privacy &amp; cookie preferences</h2>
    <p class="small muted" style="margin:0 0 12px">${isDntOrGpcActive() ? 'Your browser sent a Do Not Track / Global Privacy Control signal, so optional tracking is off by default.' : 'Choose which optional cookies and measurements you allow on this storefront.'}</p>
    <div class="hehe-consent-opt">
      <input type="checkbox" checked disabled aria-label="Essential cookies always active" style="margin-top:3px">
      <div><strong>Essential (Always active)</strong><div class="small muted">Sign-in session, art bag, checkout security, and fraud prevention.</div></div>
    </div>
    <label class="hehe-consent-opt">
      <input type="checkbox" id="consent-opt-analytics" ${cur.analytics ? 'checked' : ''} style="margin-top:3px">
      <div><strong>Analytics &amp; performance (RUM)</strong><div class="small muted">Helps us measure page speed, fix broken clicks, and improve navigation.</div></div>
    </label>
    <label class="hehe-consent-opt">
      <input type="checkbox" id="consent-opt-marketing" ${cur.marketing ? 'checked' : ''} style="margin-top:3px">
      <div><strong>Marketing &amp; attribution pixels</strong><div class="small muted">Optional Meta Pixel &amp; GA4 campaign attribution if configured by the store.</div></div>
    </label>
    <div style="display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;margin-top:14px">
      <button type="button" class="button outline small" data-consent-dlg="essential">Essential only</button>
      <button type="button" class="button small" data-consent-dlg="save">Save preferences</button>
    </div>
  `;
  dialogEl.querySelector('[data-consent-dlg="essential"]')?.addEventListener('click', () => {
    setConsent({ analytics: false, marketing: false });
    dialogEl.close();
  });
  dialogEl.querySelector('[data-consent-dlg="save"]')?.addEventListener('click', () => {
    const analytics = Boolean(dialogEl.querySelector('#consent-opt-analytics')?.checked);
    const marketing = Boolean(dialogEl.querySelector('#consent-opt-marketing')?.checked);
    setConsent({ analytics, marketing });
    dialogEl.close();
  });
  if (typeof dialogEl.showModal === 'function' && !dialogEl.open) dialogEl.showModal();
}

export function mountConsentBanner() {
  if (typeof document === 'undefined' || !document.body) return;
  if (getSavedConsent() || isDntOrGpcActive()) return;
  if (bannerEl && bannerEl.isConnected) return;
  ensureStyles();
  bannerEl = document.createElement('aside');
  bannerEl.className = 'hehe-consent-bar';
  bannerEl.setAttribute('aria-label', 'Privacy and cookie choices');
  bannerEl.innerHTML = `
    <div class="hehe-consent-copy">
      <strong>Your privacy choices</strong>
      <span>We use essential storage for your art bag &amp; checkout, plus optional analytics to improve speed and UX.</span>
    </div>
    <div class="hehe-consent-actions">
      <button type="button" class="hehe-consent-btn" data-consent-act="custom">Customize</button>
      <button type="button" class="hehe-consent-btn" data-consent-act="essential">Essential only</button>
      <button type="button" class="hehe-consent-btn is-primary" data-consent-act="accept">Accept all</button>
    </div>
  `;
  bannerEl.querySelector('[data-consent-act="accept"]')?.addEventListener('click', () => setConsent({ analytics: true, marketing: true }));
  bannerEl.querySelector('[data-consent-act="essential"]')?.addEventListener('click', () => setConsent({ analytics: false, marketing: false }));
  bannerEl.querySelector('[data-consent-act="custom"]')?.addEventListener('click', () => openConsentPreferences());
  document.body.append(bannerEl);
}
