import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isDntOrGpcActive,
  getConsent,
  setConsent,
  hasAnalyticsConsent,
  hasMarketingConsent,
  onConsentChange
} from '../frontend/modules/consent.js';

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
