import test from 'node:test';
import assert from 'node:assert/strict';
import { parseHTML } from 'linkedom';
import {
  isDntOrGpcActive,
  getConsent,
  setConsent,
  hasAnalyticsConsent,
  hasMarketingConsent,
  onConsentChange,
  mountConsentBanner,
  setConsentCopy,
  openConsentPreferences,
  consentStatusSummary,
  hydrateConsentFromProfile,
  withdrawOptionalConsent,
  CONSENT_POLICY_VERSION,
  CONSENT_EXPIRY_MS
} from '../frontend/js/modules/consent.js';

function withMockBrowserEnv(fn) {
  const storage = new Map();
  const prevLocalStorage = globalThis.localStorage;
  const prevNavigator = globalThis.navigator;
  const prevWindow = globalThis.window;

  globalThis.localStorage = {
    getItem: key => (storage.has(key) ? storage.get(key) : null),
    setItem: (key, val) => storage.set(key, String(val)),
    removeItem: key => storage.delete(key)
  };
  const mockNav = { doNotTrack: '0', globalPrivacyControl: false };
  Object.defineProperty(globalThis, 'navigator', { value: mockNav, configurable: true });
  globalThis.window = { doNotTrack: '0' };

  return Promise.resolve().then(() => fn({ storage, mockNav })).finally(() => {
    globalThis.localStorage = prevLocalStorage;
    Object.defineProperty(globalThis, 'navigator', { value: prevNavigator, configurable: true });
    globalThis.window = prevWindow;
  });
}

test('consent defaults off, detects DNT/GPC, persists updates and notifies listeners', async () => {
  await withMockBrowserEnv(({ mockNav }) => {
    assert.equal(isDntOrGpcActive(), false);
    assert.equal(hasAnalyticsConsent(), false);
    assert.equal(hasMarketingConsent(), false);
    assert.equal(getConsent().decided, false);

    mockNav.globalPrivacyControl = true;
    assert.equal(isDntOrGpcActive(), true);
    assert.equal(getConsent().gpcOrDnt, true);

    const events = [];
    const off = onConsentChange(next => events.push(next));
    const saved = setConsent({ analytics: true, marketing: false });
    assert.equal(saved.decided, true);
    assert.equal(hasAnalyticsConsent(), true);
    assert.equal(hasMarketingConsent(), false);
    assert.equal(events.length, 1);
    assert.deepEqual({ analytics: events[0].analytics, marketing: events[0].marketing }, { analytics: true, marketing: false });

    off();
    setConsent({ analytics: true, marketing: true });
    assert.equal(hasMarketingConsent(), true);
    assert.equal(events.length, 1);
  });
});

test('consent banner supports Admin-editable copy, escapes HTML, and hides when disabled', async () => {
  const prevDoc = globalThis.document;
  const { document } = parseHTML('<!doctype html><html><head></head><body></body></html>');
  globalThis.document = document;
  try {
    await withMockBrowserEnv(() => {
      mountConsentBanner({
        enabled: true,
        title: 'Studio Cookies <script>alert(1)</script>',
        message: 'Edited message for buyers.',
        acceptLabel: 'Allow all',
        essentialLabel: 'Only needed',
        customizeLabel: 'Settings',
        privacyLinkLabel: 'Read policy',
        dialogTitle: 'Edited Preferences'
      });
      const bar = document.querySelector('.hehe-consent-bar');
      assert.ok(bar);
      assert.doesNotMatch(bar.innerHTML, /<script>/);
      assert.match(bar.textContent, /Studio Cookies/);
      assert.match(bar.textContent, /Edited message for buyers\./);
      assert.match(bar.textContent, /Allow all/);
      assert.match(bar.textContent, /Only needed/);
      assert.match(bar.textContent, /Read policy/);

      openConsentPreferences({
        enabled: true,
        dialogTitle: 'Custom Privacy Modal',
        analyticsTitle: 'Speed Metrics',
        analyticsDesc: 'Helps keephehe.cafe fast.'
      });
      const dlg = document.querySelector('.hehe-consent-dialog');
      assert.ok(dlg);
      assert.match(dlg.textContent, /Custom Privacy Modal/);
      assert.match(dlg.textContent, /Speed Metrics/);

      setConsentCopy({ enabled: false });
      assert.equal(document.querySelector('.hehe-consent-bar'), null);
    });
  } finally {
    globalThis.document = prevDoc;
  }
});

test('consent banner shows to undecided users even under DNT/GPC, tracks choice status, and syncs from profile', async () => {
  const prevDoc = globalThis.document;
  const { document } = parseHTML('<!doctype html><html><head></head><body></body></html>');
  globalThis.document = document;
  try {
    await withMockBrowserEnv(({ mockNav }) => {
      mockNav.globalPrivacyControl = true;
      mountConsentBanner({ enabled: true, title: 'Your privacy choices' });
      const bar = document.querySelector('.hehe-consent-bar');
      assert.ok(bar, 'banner should show to undecided visitors even with GPC active');
      assert.match(bar.textContent, /Global Privacy Control \(GPC\) honored/);
      assert.equal(consentStatusSummary(getConsent()).label, 'Not chosen yet');

      const remoteEvents = [];
      const off = onConsentChange(e => remoteEvents.push(e));
      const hydrated = hydrateConsentFromProfile({
        analytics: true,
        marketing: false,
        choice: 'custom',
        policyVersion: CONSENT_POLICY_VERSION,
        decided: true,
        updatedAt: Date.now()
      });
      off();
      assert.equal(hydrated.decided, true);
      assert.equal(hydrated.choice, 'custom');
      assert.equal(document.querySelector('.hehe-consent-bar'), null);
      assert.equal(remoteEvents[0]?.source, 'profile');
      assert.equal(consentStatusSummary(getConsent()).label, 'Custom preferences');
    });
  } finally {
    globalThis.document = prevDoc;
  }
});

test('consent complies with EU/India equal-prominence UI, 180d expiry, policy re-prompt, receipt ID, and storage cleanup on withdrawal', async () => {
  const prevDoc = globalThis.document;
  const { document } = parseHTML('<!doctype html><html><head></head><body></body></html>');
  globalThis.document = document;
  try {
    await withMockBrowserEnv(({ storage }) => {
      mountConsentBanner({ enabled: true });
      const bar = document.querySelector('.hehe-consent-bar');
      assert.ok(bar);
      assert.equal(bar.getAttribute('role'), 'dialog');
      const acceptBtn = bar.querySelector('[data-consent-act="accept"]');
      const rejectBtn = bar.querySelector('[data-consent-act="essential"]');
      assert.ok(acceptBtn.classList.contains('is-equal-primary'));
      assert.ok(rejectBtn.classList.contains('is-equal-primary'), 'Reject button must have equal prominence (no dark patterns)');
      assert.ok(bar.querySelector('a[href="#info/privacy"]'));
      assert.ok(bar.querySelector('a[href="#info/contact"]'), 'DPDP grievance/contact link required on layer 1');

      const accepted = setConsent({ analytics: true, marketing: true });
      assert.ok(accepted.consentId && accepted.consentId.length >= 8);
      assert.equal(accepted.policyVersion, CONSENT_POLICY_VERSION);
      assert.ok(accepted.expiresAt >= accepted.updatedAt + CONSENT_EXPIRY_MS - 1000);

      storage.set('silly-visitor-v1', 'vis_test_1234');
      storage.set('hehe_attr_v1', '{"visitorId":"vis_test_1234"}');
      const withdrawn = withdrawOptionalConsent();
      assert.equal(withdrawn.analytics, false);
      assert.equal(withdrawn.marketing, false);
      assert.equal(storage.has('silly-visitor-v1'), true, 'essential page taps & IP visitor ID stays active when optional cookies are withdrawn');
      assert.equal(storage.has('hehe_attr_v1'), false);
      assert.match(consentStatusSummary(withdrawn).detail, /page taps & anonymized IP/i);

      openConsentPreferences({ enabled: true });
      const dlgText = document.querySelector('.hehe-consent-dialog')?.textContent || '';
      assert.match(dlgText, /Strictly necessary \(Always active\)/);
      assert.match(dlgText, /page taps & anonymized IP/i);
      assert.doesNotMatch(dlgText, /silly-shop-cart-v1|silly-visitor-v1|hehe_attr_v1|hehe-consent-v1/);
      assert.match(bar.textContent, /page taps & anonymized IP/i);

      // Expired consent triggers re-prompt
      storage.set('hehe-consent-v1', JSON.stringify({
        analytics: true,
        marketing: true,
        policyVersion: CONSENT_POLICY_VERSION,
        updatedAt: Date.now() - CONSENT_EXPIRY_MS - 10_000,
        expiresAt: Date.now() - 5000,
        decided: true
      }));
      assert.equal(getConsent().decided, false);

      // Older policy version triggers re-prompt
      storage.set('hehe-consent-v1', JSON.stringify({
        analytics: true,
        marketing: true,
        policyVersion: '2025-01',
        updatedAt: Date.now(),
        expiresAt: Date.now() + 100_000,
        decided: true
      }));
      assert.equal(getConsent().decided, false);
    });
  } finally {
    globalThis.document = prevDoc;
  }
});

test('consent animations: injects keyframes, reduced-motion guard, equal button classes, and animates banner dismissal', async () => {
  const prevDoc = globalThis.document;
  const { document } = parseHTML('<!doctype html><html><head></head><body></body></html>');
  globalThis.document = document;
  try {
    await withMockBrowserEnv(() => {
      globalThis.window.matchMedia = () => ({ matches: false });
      globalThis.window.requestAnimationFrame = cb => setTimeout(cb, 0);

      mountConsentBanner({ enabled: true });
      const styleTag = document.getElementById('hehe-consent-css');
      assert.ok(styleTag, 'consent CSS style tag should be mounted');
      const css = styleTag.textContent;
      for (const token of ['heheConsentIn', 'heheConsentOut', 'heheConsentPop', 'heheConsentDialogIn', 'heheConsentDialogOut']) {
        assert.match(css, new RegExp(token), `expected animation keyframe ${token}`);
      }
      assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);

      openConsentPreferences({ enabled: true });
      const dlgButtons = document.querySelectorAll('.hehe-consent-dialog .hehe-consent-dlg-btn');
      assert.equal(dlgButtons.length, 3);

      const bar = document.querySelector('.hehe-consent-bar');
      const acceptBtn = bar.querySelector('[data-consent-act="accept"]');
      const essentialBtn = bar.querySelector('[data-consent-act="essential"]');
      assert.ok(acceptBtn.classList.contains('is-equal-primary'));
      assert.ok(essentialBtn.classList.contains('is-equal-primary'));

      acceptBtn.click();
      assert.equal(getConsent().analytics, true);
      assert.equal(getConsent().marketing, true);
      assert.ok(acceptBtn.classList.contains('is-pressed'));
      assert.ok(bar.classList.contains('is-leaving'));
      assert.equal(bar.dataset.leaving, '1');

      const animEvt = new document.defaultView.Event('animationend');
      bar.dispatchEvent(animEvt);
      assert.equal(document.querySelector('.hehe-consent-bar'), null);
    });
  } finally {
    globalThis.document = prevDoc;
  }
});
