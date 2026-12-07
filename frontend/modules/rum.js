// Lightweight Real User Monitoring (Core Web Vitals + bounded JS error reporting)

export function mountRumMonitor({ isEnabled, sendEvent, getPage }) {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return { flush() {}, destroy() {} };
  }

  const metrics = {
    lcp: null,
    cls: 0,
    inp: null,
    fcp: null,
    ttfb: null
  };
  let clsSeen = false;
  let vitalsSent = false;
  let errorCount = 0;
  const seenErrors = new Set();
  const observers = [];

  try {
    const nav = performance?.getEntriesByType?.('navigation')?.[0];
    if (nav && Number.isFinite(nav.responseStart) && nav.responseStart > 0) {
      metrics.ttfb = Math.round(nav.responseStart);
    }
  } catch {}

  if (typeof PerformanceObserver === 'function') {
    const observeType = (type, onEntries, opts = {}) => {
      try {
        const obs = new PerformanceObserver(list => onEntries(list.getEntries()));
        obs.observe({ type, buffered: true, ...opts });
        observers.push(obs);
      } catch {}
    };

    observeType('largest-contentful-paint', entries => {
      const last = entries[entries.length - 1];
      if (last && Number.isFinite(last.startTime)) metrics.lcp = Math.round(last.startTime);
    });

    observeType('layout-shift', entries => {
      for (const entry of entries) {
        if (!entry.hadRecentInput && Number.isFinite(entry.value)) {
          clsSeen = true;
          metrics.cls = Math.round((metrics.cls + entry.value) * 1000) / 1000;
        }
      }
    });

    observeType('paint', entries => {
      for (const entry of entries) {
        if (entry.name === 'first-contentful-paint' && Number.isFinite(entry.startTime)) {
          metrics.fcp = Math.round(entry.startTime);
        }
      }
    });

    observeType('event', entries => {
      for (const entry of entries) {
        if (entry.interactionId && Number.isFinite(entry.duration)) {
          metrics.inp = Math.max(metrics.inp || 0, Math.round(entry.duration));
        }
      }
    }, { durationThreshold: 40 });
  }

  function flushVitals() {
    if (vitalsSent || !isEnabled?.()) return;
    if (metrics.lcp === null && !clsSeen && metrics.inp === null && metrics.fcp === null && metrics.ttfb === null) return;
    vitalsSent = true;
    void sendEvent?.('vitals', {
      page: getPage?.() || 'home',
      ...(metrics.lcp !== null ? { lcp: metrics.lcp } : {}),
      ...(clsSeen ? { cls: metrics.cls } : {}),
      ...(metrics.inp !== null ? { inp: metrics.inp } : {}),
      ...(metrics.fcp !== null ? { fcp: metrics.fcp } : {}),
      ...(metrics.ttfb !== null ? { ttfb: metrics.ttfb } : {})
    });
  }

  function reportError(message, source = '', line = 0) {
    if (!isEnabled?.() || errorCount >= 5) return;
    const cleanMsg = String(message || 'Script error').replace(/\s+/g, ' ').trim().slice(0, 180);
    if (!cleanMsg || seenErrors.has(cleanMsg)) return;
    seenErrors.add(cleanMsg);
    errorCount += 1;
    void sendEvent?.('error', {
      page: getPage?.() || 'home',
      message: cleanMsg,
      source: String(source || '').replace(/\?.*$/, '').slice(0, 100),
      line: Number(line) || 0
    });
  }

  const onError = ev => {
    reportError(ev?.message || ev?.error?.message || 'Uncaught error', ev?.filename || '', ev?.lineno || 0);
  };
  const onRejection = ev => {
    const r = ev?.reason;
    reportError(r?.message || (typeof r === 'string' ? r : 'Unhandled promise rejection'));
  };
  const onVis = () => {
    if (document.visibilityState === 'hidden') flushVitals();
  };

  window.addEventListener('error', onError);
  window.addEventListener('unhandledrejection', onRejection);
  document.addEventListener('visibilitychange', onVis);
  window.addEventListener('pagehide', flushVitals);
  const settleTimer = setTimeout(flushVitals, 12000);

  return {
    flush: flushVitals,
    destroy() {
      clearTimeout(settleTimer);
      for (const obs of observers) {
        try { obs.disconnect(); } catch {}
      }
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onRejection);
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('pagehide', flushVitals);
    }
  };
}
