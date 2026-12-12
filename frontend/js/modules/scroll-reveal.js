// Fourthwall-style editorial scroll-reveal, parallax, 3D hover & micro-interaction controller for hehe.cafe
import { mountLanyardPhysics } from './lanyard-physics.js';
import { mountRollingHehe, syncRollingHeheMarks, restoreRollingHeheMarks } from './brand-roll.js';

const SKIP_PAGES = new Set(['admin', 'checkout']);

let globalChromeBound = false;
let lastRealAnimatedKey = '';

function prefersReducedMotion() {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function supportsHoverTilt() {
  return typeof matchMedia === 'function' && matchMedia('(hover: hover) and (pointer: fine)').matches;
}

function bindGlobalChrome() {
  if (globalChromeBound || typeof window === 'undefined' || typeof document === 'undefined') return;
  globalChromeBound = true;

  let scrollTicking = false;

  const syncScrollChrome = () => {
    scrollTicking = false;
    const header = document.querySelector('.site-header');
    if (header) header.classList.toggle('is-scrolled', window.scrollY > 12);
  };

  syncScrollChrome();
  window.addEventListener('scroll', () => {
    if (!scrollTicking) {
      scrollTicking = true;
      requestAnimationFrame(syncScrollChrome);
    }
  }, { passive: true });
  window.addEventListener('resize', syncScrollChrome, { passive: true });

  // Bounce the cart badge whenever its count changes
  const cartBadge = document.getElementById('cart-count');
  if (cartBadge && typeof MutationObserver === 'function') {
    let prevText = cartBadge.textContent;
    new MutationObserver(() => {
      const nextText = cartBadge.textContent;
      if (nextText !== prevText && !cartBadge.hidden && Number(nextText) > 0) {
        cartBadge.classList.remove('is-popping');
        void cartBadge.offsetWidth;
        cartBadge.classList.add('is-popping');
      }
      prevText = nextText;
    }).observe(cartBadge, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
  }
}

function mark(el, variant = 'up', delayMs = null) {
  if (!el || el.hidden || el.hasAttribute('data-reveal')) return false;
  el.setAttribute('data-reveal', variant);
  if (Number.isFinite(delayMs) && delayMs > 0) {
    el.style.setProperty('--reveal-delay', `${Math.round(delayMs)}ms`);
    el.dataset.revealFixedDelay = '1';
  }
  return true;
}

function markChildren(container, selector, variant = 'up', { staggerMs = 75, maxDelayMs = 360, baseDelayMs = 0 } = {}) {
  if (!container) return [];
  const items = [...container.querySelectorAll(selector)].filter(el => !el.hidden);
  items.forEach((el, idx) => {
    const delay = baseDelayMs + Math.min(idx * staggerMs, maxDelayMs);
    mark(el, variant, delay);
  });
  return items;
}

function annotateStorefrontElements(main, footer) {
  const targets = [];
  const add = (el, variant = 'up', delayMs = null) => {
    if (mark(el, variant, delayMs)) targets.push(el);
  };

  // 1. Hero banner cinematic choreography
  const hero = main.querySelector('[data-hero-banner]');
  if (hero) {
    add(hero, 'hero', 0);
    const plate = hero.querySelector('.hero-text-plate');
    if (plate) {
      const heroKids = [...plate.children].filter(el => !el.hidden);
      heroKids.forEach((el, i) => {
        const isHeading = el.matches('h1, h2, .hero-banner-heading');
        add(el, isHeading ? 'heading' : 'up-sm', 110 + i * 95);
      });
    }
    const bottomBar = hero.querySelector('.hero-bottom-bar');
    if (bottomBar) add(bottomBar, 'fade', 400);
    const detachedCta = hero.querySelector(':scope > .hero-banner-cta');
    if (detachedCta) add(detachedCta, 'up-sm', 340);
  }

  // 2. Section dividers draw left-to-right
  main.querySelectorAll('hr.section-rule').forEach(hr => add(hr, 'line'));

  // 3. Page heads, home intro & section headings
  main.querySelectorAll('.home-intro, .page-head, .section-heading').forEach(head => {
    const heading = head.querySelector('h1, h2');
    const eyebrow = head.querySelector('.eyebrow, .breadcrumbs');
    if (eyebrow) add(eyebrow, 'up-sm', 0);
    if (heading) add(heading, 'heading', 70);
    [...head.children].filter(el => !el.hidden).forEach((el, i) => {
      if (el.classList.contains('home-filter-wrap')) return;
      if (el.contains(heading) && el !== heading) {
        // Wrapper div around eyebrow + heading
        [...el.children].filter(c => !c.hidden).forEach((c, ci) => {
          add(c, c.matches('h1, h2') ? 'heading' : 'up-sm', ci * 75);
        });
      } else {
        add(el, el.matches('h1, h2') ? 'heading' : 'up-sm', 90 + i * 75);
      }
    });
  });

  // 4. Category tabs & filter bar
  main.querySelectorAll('.store-cat-tabs, .filter-bar, .policy-toc').forEach(el => add(el, 'up-sm', 80));

  // 5. Product cards & artist cards (batch-staggered dynamically as each row enters viewport)
  main.querySelectorAll('.product-card, .artist-card').forEach(card => add(card, 'card'));

  // 6. DIY kit showcase
  main.querySelectorAll('.diy-kit-showcase').forEach(sec => {
    const media = sec.querySelector('.diy-kit-showcase-media');
    const copy = sec.querySelector('.diy-kit-showcase-copy');
    if (media) add(media, 'scale');
    if (copy) {
      [...copy.children].filter(el => !el.hidden).forEach((el, i) => {
        add(el, el.matches('h2, h3') ? 'heading' : 'up-sm', 90 + i * 75);
      });
    } else {
      add(sec, 'up');
    }
  });

  // 7. Story block
  main.querySelectorAll('.story-block').forEach(sec => {
    const sym = sec.querySelector('.story-symbol');
    const copy = sec.querySelector('.story-copy');
    if (sym) add(sym, 'scale');
    if (copy) {
      [...copy.children].filter(el => !el.hidden).forEach((el, i) => {
        add(el, el.matches('h2, h3') ? 'heading' : 'up-sm', 80 + i * 80);
      });
    }
  });

  // 8. Promo blocks
  main.querySelectorAll('.promo-block').forEach(sec => {
    const copy = sec.querySelector('.promo-block-copy');
    const media = sec.querySelector('.promo-block-media');
    if (copy) {
      [...copy.children].filter(el => !el.hidden).forEach((el, i) => {
        add(el, el.matches('h2, h3') ? 'heading' : 'up-sm', i * 80);
      });
    }
    if (media) add(media, 'scale', 120);
  });

  // 9. Reviews section
  main.querySelectorAll('.reviews-section').forEach(sec => {
    [...sec.children].filter(el => !el.hidden).forEach((el, i) => {
      add(el, el.matches('h2') ? 'heading' : 'up', i * 95);
    });
  });

  // 10. Artist detail & custom sections
  main.querySelectorAll('.artist-profile-banner, .artist-custom-section-card').forEach((el, i) => {
    add(el, 'up', Math.min(i * 90, 270));
  });

  // 11. Product detail page (skip if wash transition is actively animating it)
  const productPage = main.querySelector('.product-immersive-page');
  if (productPage && !productPage.classList.contains('is-wash-entering')) {
    const stage = productPage.querySelector('.product-stage-column');
    const panel = productPage.querySelector('.product-detail-panel');
    if (stage) add(stage, 'scale', 40);
    if (panel) add(panel, 'up', 140);
  }

  // 12. Info / policy pages & empty states
  main.querySelectorAll('.policy-meta-banner, .policy-section, .policy-cta-box, .empty-state').forEach(el => {
    add(el, 'up');
  });

  // 13. Footer (columns + giant wordmark + highlight strip + bottom row)
  if (footer) {
    markChildren(footer, '.footer-trust-item', 'up', { staggerMs: 90, maxDelayMs: 270 }).forEach(el => targets.push(el));
    markChildren(footer, '.footer-top > *', 'up', { staggerMs: 85, maxDelayMs: 260 }).forEach(el => targets.push(el));
    const giant = footer.querySelector('.footer-giant-brand');
    if (giant) add(giant, 'up', 120);
    const bottom = footer.querySelector('.footer-bottom');
    if (bottom) add(bottom, 'fade', 140);
  }

  return targets;
}

function bindCardTilt(main) {
  if (!supportsHoverTilt()) return () => {};
  const cards = [...main.querySelectorAll('.product-card')];
  if (!cards.length) return () => {};

  const cleanups = [];
  for (const card of cards) {
    const onMove = event => {
      if (!card.classList.contains('is-reveal-settled')) return;
      const rect = card.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const px = (event.clientX - rect.left) / rect.width - 0.5;
      const py = (event.clientY - rect.top) / rect.height - 0.5;
      const maxDeg = 3.4;
      card.classList.add('is-tilting');
      card.style.setProperty('--tilt-y', `${(px * maxDeg * 2).toFixed(2)}deg`);
      card.style.setProperty('--tilt-x', `${(-py * maxDeg * 2).toFixed(2)}deg`);
    };
    const onLeave = () => {
      card.classList.remove('is-tilting');
      card.style.removeProperty('--tilt-x');
      card.style.removeProperty('--tilt-y');
    };
    card.addEventListener('pointermove', onMove, { passive: true });
    card.addEventListener('pointerleave', onLeave, { passive: true });
    cleanups.push(() => {
      card.removeEventListener('pointermove', onMove);
      card.removeEventListener('pointerleave', onLeave);
    });
  }

  return () => cleanups.forEach(fn => fn());
}

function bindScrollParallax(main) {
  const heroStage = main.querySelector('[data-hero-banner] .hero-bg-stage');
  const floatMedia = [...main.querySelectorAll('.diy-kit-showcase-media img, .promo-block-media img')];
  if (!heroStage && !floatMedia.length) return () => {};

  if (heroStage) heroStage.setAttribute('data-parallax', 'hero');

  let rafId = 0;
  const update = () => {
    rafId = 0;
    const vh = window.innerHeight || 800;

    if (heroStage && heroStage.isConnected) {
      const heroRect = heroStage.parentElement?.getBoundingClientRect();
      if (heroRect && heroRect.bottom > 0 && heroRect.top < vh) {
        const progress = Math.max(0, Math.min(1, -heroRect.top / Math.max(1, heroRect.height)));
        const shiftY = Math.round(progress * 24 * 10) / 10;
        const scale = progress > 0 ? 1 + (Math.abs(shiftY) * 2 + 4) / Math.max(1, heroRect.height) : 1;
        heroStage.style.transform = `translate3d(0, ${shiftY}px, 0) scale(${scale.toFixed(4)})`;
      }
    }

    for (const img of floatMedia) {
      if (!img.isConnected) continue;
      const box = img.parentElement;
      if (!box || !box.classList.contains('is-reveal-settled')) continue;
      const rect = box.getBoundingClientRect();
      if (rect.bottom > 0 && rect.top < vh) {
        const centerProgress = (rect.top + rect.height / 2 - vh / 2) / vh;
        const shiftY = Math.max(-18, Math.min(18, centerProgress * -24));
        img.style.transform = `translate3d(0, ${shiftY.toFixed(1)}px, 0) scale(1.04)`;
      }
    }
  };

  const onScroll = () => {
    if (!rafId) rafId = requestAnimationFrame(update);
  };
  update();
  window.addEventListener('scroll', onScroll, { passive: true });
  return () => {
    if (rafId) cancelAnimationFrame(rafId);
    window.removeEventListener('scroll', onScroll);
  };
}

function revealElement(el, dynamicDelayMs = 0) {
  if (!el || el.classList.contains('is-revealed')) return;
  if (!el.dataset.revealFixedDelay && dynamicDelayMs > 0) {
    el.style.setProperty('--reveal-delay', `${Math.round(dynamicDelayMs)}ms`);
  }
  el.classList.add('is-revealed');
  const settleAfter = (Number.parseInt(el.style.getPropertyValue('--reveal-delay'), 10) || 0) + 860;
  setTimeout(() => {
    if (el.isConnected) el.classList.add('is-reveal-settled');
  }, settleAfter);
}

export function mountScrollReveal({ page = 'home', isSameRoute = false, instantAboveFold = false } = {}) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return () => {};

  bindGlobalChrome();

  const main = document.getElementById('main');
  const footer = document.getElementById('footer');
  if (!main) return () => {};

  if (page === 'admin') restoreRollingHeheMarks(document);
  else {
    mountRollingHehe();
    syncRollingHeheMarks(document);
  }

  if (SKIP_PAGES.has(page) || prefersReducedMotion() || typeof IntersectionObserver !== 'function') {
    document.documentElement.classList.remove('has-reveal-motion');
    return () => {};
  }

  // Don't hide skeleton loaders
  if (main.hasAttribute('data-loading') || main.querySelector('.loading-skeleton')) {
    return () => {};
  }

  document.documentElement.classList.add('has-reveal-motion');

  const targetsSet = new Set(annotateStorefrontElements(main, footer));
  main.querySelectorAll('[data-reveal]:not(.is-revealed)').forEach(el => targetsSet.add(el));
  footer?.querySelectorAll('[data-reveal]:not(.is-revealed)').forEach(el => targetsSet.add(el));
  const targets = [...targetsSet];
  const stopTilt = bindCardTilt(main);
  const stopParallax = bindScrollParallax(main);
  const stopLanyard = mountLanyardPhysics(main);

  if (!targets.length) {
    return () => {
      stopTilt();
      stopParallax();
      stopLanyard();
    };
  }

  const routeKey = `${page}:${location.hash || '/'}`;
  // Only suppress above-the-fold animation if this exact route ALREADY had a real (non-skeleton) animated pass
  const skipAboveFoldAnim = isSameRoute && lastRealAnimatedKey === routeKey;
  lastRealAnimatedKey = routeKey;

  const vh = window.innerHeight || document.documentElement.clientHeight || 800;

  const toObserve = [];
  const immediate = [];
  for (const el of targets) {
    const rect = el.getBoundingClientRect();
    const isAboveFold = rect.top < vh * 0.96 && rect.bottom > -40;
    const isAboveViewport = rect.bottom <= 0;
    if (isAboveViewport || ((skipAboveFoldAnim || instantAboveFold) && isAboveFold)) {
      el.classList.add('is-revealed', 'is-reveal-settled');
    } else if (isAboveFold) {
      immediate.push(el);
    } else {
      toObserve.push(el);
    }
  }

  let raf1 = 0;
  let raf2 = 0;
  if (immediate.length) {
    raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        let cardIdx = 0;
        for (const el of immediate) {
          if (!el.isConnected) continue;
          const delay = el.getAttribute('data-reveal') === 'card' ? Math.min(cardIdx++ * 85, 420) : 0;
          revealElement(el, delay);
        }
      });
    });
  }

  const observer = new IntersectionObserver(
    entries => {
      const entering = entries
        .filter(entry => entry.isIntersecting)
        .sort((a, b) => {
          const dy = a.boundingClientRect.top - b.boundingClientRect.top;
          return Math.abs(dy) > 24 ? dy : a.boundingClientRect.left - b.boundingClientRect.left;
        });

      let batchCardIdx = 0;
      for (const entry of entering) {
        const el = entry.target;
        observer.unobserve(el);
        const isCard = el.getAttribute('data-reveal') === 'card';
        const delay = isCard ? Math.min(batchCardIdx++ * 85, 420) : 0;
        revealElement(el, delay);
      }
    },
    {
      root: null,
      rootMargin: '0px 0px -6% 0px',
      threshold: 0.05
    }
  );

  for (const el of toObserve) observer.observe(el);

  let scrollRaf = 0;
  const onScrollSweep = () => {
    if (scrollRaf) return;
    scrollRaf = requestAnimationFrame(() => {
      scrollRaf = 0;
      const curVh = window.innerHeight || 800;
      for (const el of toObserve) {
        if (!el.isConnected || el.classList.contains('is-revealed')) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top < curVh * 0.98) {
          observer.unobserve(el);
          revealElement(el, 0);
        }
      }
    });
  };
  window.addEventListener('scroll', onScrollSweep, { passive: true });

  return () => {
    if (raf1) cancelAnimationFrame(raf1);
    if (raf2) cancelAnimationFrame(raf2);
    if (scrollRaf) cancelAnimationFrame(scrollRaf);
    observer.disconnect();
    window.removeEventListener('scroll', onScrollSweep);
    stopTilt();
    stopParallax();
    stopLanyard();
  };
}
