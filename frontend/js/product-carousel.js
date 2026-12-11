import { escapeHTML as e, progressiveImageSources, safeImage } from './commerce.js';

function isNonSvgImage(url) {
  return Boolean(url) && !url.startsWith('data:image/svg') && !/\.svg(?:\?|$)/i.test(url);
}

/**
 * Selects up to `limit` deduplicated artwork slides from visible catalog products,
 * prioritizing in-stock pieces first and filtering out SVG placeholders.
 */
export function selectCarouselSlides(products = [], { limit = 8 } = {}) {
  if (!Array.isArray(products)) return [];
  const seen = new Set();
  const eligible = [];
  for (const p of products) {
    if (!p || p.archived || p.visible === false || p.hidden === true) continue;
    const { src: baseSrc, hdSrc, fallbackSrc } = progressiveImageSources(p, 0, '');
    const primary = safeImage(hdSrc || baseSrc, '');
    const secondary = safeImage((hdSrc ? baseSrc : fallbackSrc) || '', '');
    const src = isNonSvgImage(primary) ? primary : (isNonSvgImage(secondary) ? secondary : '');
    if (!src || seen.has(src)) continue;
    seen.add(src);
    eligible.push({
      id: String(p.id || ''),
      title: String(p.title || 'Studio Artwork').trim() || 'Studio Artwork',
      artist: String(p.artist || '').trim(),
      src,
      backupSrc: isNonSvgImage(secondary) && secondary !== src ? secondary : '',
      inStock: Number(p.stock || 0) > 0
    });
  }
  eligible.sort((a, b) => Number(b.inStock) - Number(a.inStock));
  return eligible.slice(0, Math.max(1, Number(limit) || 8));
}

/**
 * Renders the reusable product artwork carousel markup.
 * Slide 0 loads eagerly; slides 1..N store `data-src` for lazy hydration on advance.
 */
export function productCarouselMarkup(slides = [], {
  variant = 'showcase',
  ariaLabel = 'Featured studio artworks',
  intervalMs = 4500,
  linkSlides = true,
  showCaption = variant !== 'card',
  showDots = true,
  extraAttr = ''
} = {}) {
  if (!Array.isArray(slides) || !slides.length) return '';
  const isShowcase = variant === 'showcase';
  const slidesHtml = slides.map((s, i) => {
    const imgAttrs = i === 0
      ? `src="${e(s.src)}" loading="eager" fetchpriority="high" decoding="async"`
      : `data-src="${e(s.src)}" loading="lazy" decoding="async"`;
    const backupAttr = s.backupSrc && s.backupSrc !== s.src ? ` data-backup-src="${e(s.backupSrc)}"` : '';
    const captionHtml = showCaption
      ? `<figcaption class="product-carousel-caption login-carousel-caption">${s.id && linkSlides ? `<a class="login-carousel-link" href="#product/${e(encodeURIComponent(s.id))}">` : '<span class="login-carousel-link">'}<strong>${e(s.title)}</strong>${s.artist ? `<span>by ${e(s.artist)}</span>` : ''}${s.id && linkSlides ? '</a>' : '</span>'}</figcaption>`
      : '';
    return `<figure class="product-carousel-slide login-carousel-slide${i === 0 ? ' is-active' : ''}" data-carousel-index="${i}" aria-hidden="${i === 0 ? 'false' : 'true'}"><img ${imgAttrs}${backupAttr} alt="${e(s.title)}">${captionHtml}</figure>`;
  }).join('');

  const dotsHtml = showDots && slides.length > 1
    ? `<div class="product-carousel-dots login-carousel-dots" role="tablist" aria-label="Artwork slides">${slides.map((s, i) => {
      const loginAttr = isShowcase ? ` data-login-slide="${i}"` : '';
      return `<button type="button" class="product-carousel-dot login-carousel-dot${i === 0 ? ' is-active' : ''}" data-carousel-slide="${i}"${loginAttr} aria-label="${e(`Show artwork ${i + 1}: ${s.title}`)}" aria-selected="${i === 0 ? 'true' : 'false'}"></button>`;
    }).join('')}</div>`
    : '';

  const rootAttr = extraAttr ? ` ${extraAttr.trim()}` : '';
  return `<div class="product-carousel is-${e(variant)}${isShowcase ? ' login-carousel' : ''}" data-product-carousel data-carousel-interval="${Math.max(2000, Number(intervalMs) || 4500)}"${rootAttr} role="region" aria-label="${e(ariaLabel)}">${slidesHtml}${dotsHtml}</div>`;
}

function hydrateSlide(slides, index) {
  const slide = slides[index];
  const img = slide?.querySelector('img');
  if (!img) return;
  if (!img.dataset.errorBound) {
    img.dataset.errorBound = '1';
    img.addEventListener('error', () => {
      const backup = img.dataset.backupSrc;
      if (backup && img.getAttribute('src') !== backup) {
        delete img.dataset.backupSrc;
        img.src = backup;
        return;
      }
      slide.dataset.unavailable = '1';
    }, { once: false });
  }
  if (img.dataset.src) {
    img.src = img.dataset.src;
    delete img.dataset.src;
  }
}

/**
 * Mounts interactive behavior (lazy preloading, auto-advance, dots, swipe, and viewport pause)
 * on every `[data-product-carousel]` inside `root` and returns a cleanup callback.
 */
export function mountProductCarousels(root = document) {
  if (!root?.querySelectorAll) return () => {};
  const stops = [];
  for (const el of root.querySelectorAll('[data-product-carousel]')) {
    const slides = [...el.querySelectorAll('.product-carousel-slide')];
    if (!slides.length) continue;
    hydrateSlide(slides, 0);
    if (slides.length > 1) hydrateSlide(slides, 1);
    if (slides.length === 1) continue;

    const dots = [...el.querySelectorAll('[data-carousel-slide]')];
    const intervalMs = Math.max(2000, Number(el.dataset.carouselInterval) || 4500);
    const reducedMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    let index = Math.max(0, slides.findIndex(s => s.classList.contains('is-active')));
    let timer = null, paused = false, inViewport = true, pointerStartX = null;

    const show = next => {
      index = (next + slides.length) % slides.length;
      hydrateSlide(slides, index);
      hydrateSlide(slides, (index + 1) % slides.length);
      slides.forEach((slide, i) => {
        const active = i === index;
        slide.classList.toggle('is-active', active);
        slide.setAttribute('aria-hidden', active ? 'false' : 'true');
      });
      dots.forEach((btn, i) => {
        const active = i === index;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', active ? 'true' : 'false');
      });
    };

    const stopTimer = () => { clearInterval(timer); timer = null; };
    const startTimer = () => {
      stopTimer();
      if (reducedMotion || paused || !inViewport || document.hidden) return;
      timer = setInterval(() => show(index + 1), intervalMs);
    };
    const onPause = () => { paused = true; stopTimer(); };
    const onResume = () => { paused = false; startTimer(); };
    const onVis = () => { if (document.hidden) stopTimer(); else startTimer(); };
    const onPointerDown = ev => { pointerStartX = ev.clientX; };
    const onPointerUp = ev => {
      if (pointerStartX == null) return;
      const dx = ev.clientX - pointerStartX;
      pointerStartX = null;
      if (Math.abs(dx) >= 36) {
        show(dx < 0 ? index + 1 : index - 1);
        startTimer();
      }
    };

    dots.forEach(btn => btn.addEventListener('click', () => {
      const target = Number(btn.dataset.carouselSlide);
      if (Number.isInteger(target)) { show(target); startTimer(); }
    }));
    el.addEventListener('mouseenter', onPause);
    el.addEventListener('mouseleave', onResume);
    el.addEventListener('focusin', onPause);
    el.addEventListener('focusout', onResume);
    el.addEventListener('pointerdown', onPointerDown, { passive: true });
    el.addEventListener('pointerup', onPointerUp, { passive: true });
    document.addEventListener('visibilitychange', onVis);

    let observer = null;
    if (typeof IntersectionObserver === 'function') {
      observer = new IntersectionObserver(entries => {
        inViewport = Boolean(entries[0]?.isIntersecting);
        if (!inViewport) stopTimer(); else startTimer();
      }, { threshold: 0.15 });
      observer.observe(el);
    }

    startTimer();
    stops.push(() => {
      stopTimer();
      observer?.disconnect();
      el.removeEventListener('mouseenter', onPause);
      el.removeEventListener('mouseleave', onResume);
      el.removeEventListener('focusin', onPause);
      el.removeEventListener('focusout', onResume);
      el.removeEventListener('pointerdown', onPointerDown);
      el.removeEventListener('pointerup', onPointerUp);
      document.removeEventListener('visibilitychange', onVis);
    });
  }
  return () => { for (const stop of stops) stop(); };
}
