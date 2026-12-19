// Osmo-inspired Fixed Underlay Navigation controller for hehe.cafe

let isOpen = false;
let clearOriginTimer = 0;

function getElements() {
  return {
    nav: document.getElementById('underlay-nav'),
    stage: document.getElementById('site-stage'),
    triggers: document.querySelectorAll('[data-action="menu"]')
  };
}

export function syncUnderlayActiveRoute(page = 'home') {
  const { nav } = getElements();
  if (!nav) return;
  const normalized =
    page === 'artist' ? 'artists'
      : page === 'collection' || page === 'search' || page === 'product' ? 'shop'
      : page;
  nav.querySelectorAll('.underlay-primary-nav > a').forEach(link => {
    const href = link.getAttribute('href') || '';
    const match =
      href === `#${normalized}` ||
      (normalized === 'home' && href === '/') ||
      href === `/${normalized}` ||
      (normalized === 'info' && (href === '#info/contact' || href === '/info/contact') && (location.pathname === '/info/contact' || location.hash === '#info/contact'));
    link.classList.toggle('is-active', Boolean(match));
    if (match) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
}

export function openUnderlayNav() {
  if (document.body?.dataset?.page === 'admin') return;
  const { nav, stage, triggers } = getElements();
  if (!nav || !stage || isOpen) return;

  document.querySelectorAll('dialog[open]').forEach(d => {
    d.classList.remove('is-open', 'is-closing', 'is-closing-down', 'is-dragging');
    d.style.transform = '';
    try { d.close(); } catch { }
  });

  if (clearOriginTimer) {
    clearTimeout(clearOriginTimer);
    clearOriginTimer = 0;
  }
  document.body.classList.remove('is-underlay-nav-closing');

  // Keep scaling & viewport clipping locked to the user's current scroll slice so scrolled sections never cover the menu
  const scrollY = Math.max(0, Math.round(window.scrollY || 0));
  const vh = Math.max(320, Math.round(window.innerHeight || 720));
  const stageH = Math.max(vh, Math.round(stage.scrollHeight || stage.offsetHeight || vh));
  const clipBottom = Math.max(0, stageH - (scrollY + vh));
  stage.style.setProperty('--stage-clip-top', `${scrollY}px`);
  stage.style.setProperty('--stage-clip-bottom', `${clipBottom}px`);

  const isSmall = typeof window !== 'undefined' && window.innerWidth <= 760;
  const originY = isSmall ? scrollY : Math.round(scrollY + vh * 0.5);
  stage.style.transformOrigin = `50% ${originY}px`;

  nav.querySelectorAll('.underlay-primary-nav > a:not([hidden])').forEach((link, idx) => {
    link.style.setProperty('--underlay-idx', String(idx));
  });

  isOpen = true;
  nav.setAttribute('aria-hidden', 'false');
  nav.removeAttribute('inert');
  document.documentElement.classList.add('is-underlay-nav-open');
  document.body.classList.add('is-underlay-nav-open');
  triggers.forEach(btn => btn.setAttribute('aria-expanded', 'true'));
}

export function closeUnderlayNav({ restoreFocus = false, immediateOriginClear = false } = {}) {
  const { nav, stage, triggers } = getElements();
  if (!nav || !stage) return;
  const wasOpen = isOpen || document.body.classList.contains('is-underlay-nav-open');
  isOpen = false;

  if (typeof document !== 'undefined' && document.activeElement && nav.contains(document.activeElement)) {
    document.activeElement.blur?.();
  }
  if (wasOpen && !immediateOriginClear) {
    document.body.classList.add('is-underlay-nav-closing');
  } else {
    document.body.classList.remove('is-underlay-nav-closing');
  }
  document.documentElement.classList.remove('is-underlay-nav-open');
  document.body.classList.remove('is-underlay-nav-open');
  nav.setAttribute('aria-hidden', 'true');
  nav.setAttribute('inert', '');
  triggers.forEach(btn => btn.setAttribute('aria-expanded', 'false'));

  const clearStageStyles = () => {
    document.body.classList.remove('is-underlay-nav-closing', 'is-route-switching');
    if (stage.isConnected) {
      stage.style.transformOrigin = '';
      stage.style.removeProperty('--stage-clip-top');
      stage.style.removeProperty('--stage-clip-bottom');
    }
  };

  if (wasOpen || immediateOriginClear) {
    if (clearOriginTimer) clearTimeout(clearOriginTimer);
    if (immediateOriginClear) {
      clearOriginTimer = 0;
      clearStageStyles();
    } else {
      clearOriginTimer = setTimeout(() => {
        clearOriginTimer = 0;
        if (!isOpen) clearStageStyles();
      }, 520);
    }
  }

  if (restoreFocus) {
    const visibleTrigger = [...triggers].find(el => el.offsetParent !== null);
    visibleTrigger?.focus({ preventScroll: true });
  }
}

export function toggleUnderlayNav() {
  if (isOpen || document.body.classList.contains('is-underlay-nav-open')) {
    closeUnderlayNav();
  } else {
    openUnderlayNav();
  }
}

export function isUnderlayNavOpen() {
  return isOpen || document.body.classList.contains('is-underlay-nav-open');
}

export function initUnderlayNav() {
  const { nav } = getElements();
  if (!nav) return () => {};

  nav.setAttribute('aria-hidden', 'true');
  nav.setAttribute('inert', '');

  const onKeyDown = event => {
    if (event.key === 'Escape' && isUnderlayNavOpen()) {
      event.preventDefault();
      closeUnderlayNav({ restoreFocus: true });
    }
  };

  const onNavClick = event => {
    const link = event.target.closest('a[href^="#"]');
    if (link && !event.defaultPrevented && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      closeUnderlayNav();
    }
  };

  const onDocumentClick = event => {
    if (!isUnderlayNavOpen()) return;
    if (nav.contains(event.target)) return;
    if (event.target.closest('[data-action="menu"]')) return;
    event.preventDefault();
    event.stopPropagation();
    closeUnderlayNav({ restoreFocus: false });
  };

  document.addEventListener('keydown', onKeyDown);
  document.addEventListener('click', onDocumentClick, true);
  nav.addEventListener('click', onNavClick);

  return () => {
    document.removeEventListener('keydown', onKeyDown);
    document.removeEventListener('click', onDocumentClick, true);
    nav.removeEventListener('click', onNavClick);
  };
}
