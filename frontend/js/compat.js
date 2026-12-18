/* Tiny compatibility shims for older iOS Safari / WebKit.
   Loaded as a classic (non-module) script before the app modules so that
   APIs used across the codebase exist on iOS 12-15 era browsers. */
(function () {
  'use strict';
  function define(target, name, value) {
    if (target && !(name in target)) {
      try { Object.defineProperty(target, name, { value: value, writable: true, configurable: true }); }
      catch (e) { target[name] = value; }
    }
  }
  try {
    // AbortSignal.timeout (Safari < 16)
    if (typeof AbortSignal !== 'undefined' && typeof AbortController !== 'undefined' && typeof AbortSignal.timeout !== 'function') {
      AbortSignal.timeout = function (ms) {
        var controller = new AbortController();
        setTimeout(function () {
          try { controller.abort(new DOMException('signal timed out', 'TimeoutError')); }
          catch (e) { controller.abort(); }
        }, ms);
        return controller.signal;
      };
    }
    // Object.hasOwn (Safari < 15.4)
    define(Object, 'hasOwn', function (obj, key) { return Object.prototype.hasOwnProperty.call(obj, key); });
    // String.prototype.replaceAll (Safari < 13.1)
    define(String.prototype, 'replaceAll', function (search, replacement) {
      if (search instanceof RegExp) return this.replace(search, replacement);
      var escaped = String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return this.replace(new RegExp(escaped, 'g'), replacement);
    });
    // Array.prototype.at (Safari < 15.4)
    define(Array.prototype, 'at', function (index) {
      var n = Math.trunc(index) || 0;
      if (n < 0) n += this.length;
      return n < 0 || n >= this.length ? undefined : this[n];
    });
    // structuredClone (Safari < 15.4) — JSON-safe fallback is enough for app data
    if (typeof window.structuredClone !== 'function') {
      window.structuredClone = function (value) { return value === undefined ? undefined : JSON.parse(JSON.stringify(value)); };
    }
  } catch (e) { /* never block page load */ }
})();
