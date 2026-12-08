import {
  buildBaseBackgroundStyle,
  buildScrimStyle,
  buildTextureLayerStyle,
} from './textures.js';
import { store } from './state.js';

function applyStyles(el, styles) {
  for (const [k, v] of Object.entries(styles)) {
    el.style[k] = v;
  }
}

function styleObjToCss(obj) {
  return Object.entries(obj)
    .filter(([, v]) => v !== undefined && v !== '')
    .map(([k, v]) => `${k.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}: ${v};`)
    .join(' ');
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function editable(previewMode, path) {
  return previewMode ? '' : `contenteditable="true" data-edit-path="${path}"`;
}

function setNestedValue(obj, path, value) {
  const parts = path.split('.');
  let cur = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    cur = cur?.[parts[i]];
    if (!cur) return;
  }
  cur[parts[parts.length - 1]] = value;
}

function applySchemeTokens(el, scheme) {
  if (!scheme) return;
  el.style.setProperty('--site-text', scheme.text);
  el.style.setProperty('--site-text-muted', scheme.muted);
  el.style.setProperty('--site-accent', scheme.accent);
  el.style.setProperty('--site-accent-contrast', scheme.accentContrast || '#ffffff');
  el.style.setProperty('--site-surface', scheme.surface || 'rgba(255,255,255,0.85)');
  el.style.color = scheme.text;
}

function buildClonedBgOverrideCss(section) {
  if (!section.background?.enabled) return '';
  const activeBg = section.background;
  const baseCss = styleObjToCss(buildBaseBackgroundStyle(activeBg));
  const scrimCss = styleObjToCss(buildScrimStyle(activeBg));
  const texCss = styleObjToCss(buildTextureLayerStyle(activeBg.texture));
  return `
    html, body { background: transparent !important; position: relative; min-height: 100vh; }
    body::before {
      content: "";
      position: fixed;
      inset: 0;
      z-index: -2;
      pointer-events: none;
      ${baseCss}
    }
    body::after {
      content: "";
      position: fixed;
      inset: 0;
      z-index: -1;
      pointer-events: none;
      ${texCss}
    }
    main, section, [class*="section"], [class*="hero"] {
      ${activeBg.scrimOpacity > 0 ? `box-shadow: inset 0 0 0 9999px rgba(0,0,0,0);` : ''}
    }
    ${activeBg.scrimOpacity > 0 ? `html::after { content: ""; position: fixed; inset: 0; z-index: -1; pointer-events: none; ${scrimCss} }` : ''}
  `;
}

// Keep cloned iframes mounted across inspector edits so animations never reset!
const mountedCloneFrames = new Map();

function renderSectionBody(section, previewMode) {
  const c = section.content || {};
  const isCenter = section.align === 'center';

  switch (section.type) {
    case 'announcement':
      return `<div class="site-container sf-announcement" ${editable(previewMode, 'text')}>${escapeHtml(c.text)}</div>`;

    case 'header':
      return `
        <div class="site-container sf-header">
          <div class="sf-brand" ${editable(previewMode, 'brand')}>${escapeHtml(c.brand)}</div>
          <nav class="sf-nav" aria-label="Primary navigation">
            ${(c.links || [])
              .map((l, i) => {
                const label = typeof l === 'string' ? l : l.label;
                const pid = typeof l === 'object' && l.pageId ? l.pageId : '';
                return `<span data-nav-page="${escapeHtml(pid)}" style="cursor:${pid ? 'pointer' : 'inherit'}" ${editable(previewMode, typeof l === 'string' ? `links.${i}` : `links.${i}.label`)}>${escapeHtml(label)}</span>`;
              })
              .join('')}
          </nav>
          <div class="sf-header-icons">
            <span>Search</span>
            <span class="sf-cart-pill" ${editable(previewMode, 'cartLabel')}>${escapeHtml(c.cartLabel)}</span>
          </div>
        </div>
      `;

    case 'hero':
      return `
        <div class="site-container">
          <div class="sf-hero-layout ${isCenter || !c.imageUrl ? 'sf-hero-layout--center' : ''}">
            <div class="sf-hero ${isCenter ? 'sf-hero--center' : ''}">
              <span class="sf-eyebrow" ${editable(previewMode, 'eyebrow')}>${escapeHtml(c.eyebrow)}</span>
              <h1 ${editable(previewMode, 'heading')}>${escapeHtml(c.heading)}</h1>
              <p ${editable(previewMode, 'body')}>${escapeHtml(c.body)}</p>
              <div class="sf-actions">
                <span class="site-btn" ${editable(previewMode, 'primaryCta')}>${escapeHtml(c.primaryCta)}</span>
                <span class="site-btn site-btn--ghost" ${editable(previewMode, 'secondaryCta')}>${escapeHtml(c.secondaryCta)}</span>
              </div>
            </div>
            ${!isCenter && c.imageUrl ? `<div class="sf-hero-media"><img src="${escapeHtml(c.imageUrl)}" alt="${escapeHtml(c.heading)}" loading="lazy" /></div>` : ''}
          </div>
        </div>
      `;

    case 'products':
      return `
        <div class="site-container">
          <div class="sf-section-head ${isCenter ? 'sf-section-head--center' : ''}">
            <div>
              <h2 ${editable(previewMode, 'heading')}>${escapeHtml(c.heading)}</h2>
              <p style="margin-bottom:0" ${editable(previewMode, 'subheading')}>${escapeHtml(c.subheading)}</p>
            </div>
            <span class="site-btn site-btn--ghost" ${editable(previewMode, 'cta')}>${escapeHtml(c.cta)}</span>
          </div>
          <div class="sf-product-grid">
            ${(c.items || [])
              .map(
                (item, i) => `
              <article class="sf-product-card">
                <div class="sf-product-media">
                  ${item.badge ? `<span class="sf-product-badge" ${editable(previewMode, `items.${i}.badge`)}>${escapeHtml(item.badge)}</span>` : ''}
                  ${item.imageUrl ? `<img src="${escapeHtml(item.imageUrl)}" alt="${escapeHtml(item.title)}" loading="lazy" />` : `<span ${editable(previewMode, `items.${i}.media`)}>${escapeHtml(item.media)}</span>`}
                </div>
                <div class="sf-product-info">
                  <span class="sf-product-vendor" ${editable(previewMode, `items.${i}.vendor`)}>${escapeHtml(item.vendor)}</span>
                  <h3 class="sf-product-title" ${editable(previewMode, `items.${i}.title`)}>${escapeHtml(item.title)}</h3>
                  <div class="sf-product-price-row">
                    <span ${editable(previewMode, `items.${i}.price`)}>${escapeHtml(item.price)}</span>
                    ${item.compareAt ? `<span class="sf-compare-price" ${editable(previewMode, `items.${i}.compareAt`)}>${escapeHtml(item.compareAt)}</span>` : ''}
                  </div>
                </div>
              </article>
            `
              )
              .join('')}
          </div>
        </div>
      `;

    case 'product-detail':
      return `
        <div class="site-container sf-pdp">
          <div class="sf-pdp-gallery">
            ${c.imageUrl ? `<img src="${escapeHtml(c.imageUrl)}" alt="${escapeHtml(c.title)}" />` : `<span ${editable(previewMode, 'mediaLabel')}>${escapeHtml(c.mediaLabel)}</span>`}
          </div>
          <div class="sf-pdp-info">
            <span class="sf-eyebrow" ${editable(previewMode, 'vendor')}>${escapeHtml(c.vendor)}</span>
            <h1 style="font-size:clamp(28px,3.5vw,44px)" ${editable(previewMode, 'title')}>${escapeHtml(c.title)}</h1>
            <div class="sf-pdp-price">
              <span ${editable(previewMode, 'price')}>${escapeHtml(c.price)}</span>
              ${c.compareAt ? `<span class="sf-compare-price" ${editable(previewMode, 'compareAt')}>${escapeHtml(c.compareAt)}</span>` : ''}
            </div>
            <div style="font-size:12.5px;font-weight:600;opacity:0.75" ${editable(previewMode, 'badge')}>${escapeHtml(c.badge)}</div>
            <p ${editable(previewMode, 'description')}>${escapeHtml(c.description)}</p>
            <div class="sf-variant-row">
              ${(c.variants || []).map((v, i) => `<span class="sf-variant-pill" ${editable(previewMode, `variants.${i}`)}>${escapeHtml(v)}</span>`).join('')}
            </div>
            <div class="sf-pdp-actions">
              <span class="site-btn" ${editable(previewMode, 'cta')}>${escapeHtml(c.cta)}</span>
              <span class="site-btn site-btn--ghost" ${editable(previewMode, 'secondaryCta')}>${escapeHtml(c.secondaryCta)}</span>
            </div>
          </div>
        </div>
      `;

    case 'split':
      return `
        <div class="site-container sf-split ${section.mediaPosition === 'left' ? 'sf-split--reverse' : ''}">
          <div>
            <span class="sf-eyebrow" ${editable(previewMode, 'eyebrow')}>${escapeHtml(c.eyebrow)}</span>
            <h2 ${editable(previewMode, 'heading')}>${escapeHtml(c.heading)}</h2>
            <p ${editable(previewMode, 'body')}>${escapeHtml(c.body)}</p>
            <span class="site-btn" ${editable(previewMode, 'cta')}>${escapeHtml(c.cta)}</span>
          </div>
          <div class="sf-media-box">
            ${c.imageUrl ? `<img src="${escapeHtml(c.imageUrl)}" alt="${escapeHtml(c.heading)}" loading="lazy" />` : `<span ${editable(previewMode, 'mediaLabel')}>${escapeHtml(c.mediaLabel)}</span>`}
          </div>
        </div>
      `;

    case 'multicolumn':
      return `
        <div class="site-container">
          <div class="sf-section-head ${isCenter ? 'sf-section-head--center' : ''}">
            <h2 ${editable(previewMode, 'heading')}>${escapeHtml(c.heading)}</h2>
          </div>
          <div class="sf-grid-3">
            ${(c.items || [])
              .map(
                (item, i) => `
              <article class="sf-pillar" style="text-align:${isCenter ? 'center' : 'left'}">
                <div class="sf-pillar-index" ${editable(previewMode, `items.${i}.badge`)}>${escapeHtml(item.badge)}</div>
                <h3 ${editable(previewMode, `items.${i}.title`)}>${escapeHtml(item.title)}</h3>
                <p style="margin-bottom:0" ${editable(previewMode, `items.${i}.text`)}>${escapeHtml(item.text)}</p>
              </article>
            `
              )
              .join('')}
          </div>
        </div>
      `;

    case 'faq':
      return `
        <div class="site-container">
          <div class="sf-section-head sf-section-head--center">
            <h2 ${editable(previewMode, 'heading')}>${escapeHtml(c.heading)}</h2>
          </div>
          <div class="sf-faq-list">
            ${(c.items || [])
              .map(
                (item, i) => `
              <details class="sf-faq-item" ${i === 0 ? 'open' : ''}>
                <summary ${editable(previewMode, `items.${i}.q`)}>${escapeHtml(item.q)}</summary>
                <p ${editable(previewMode, `items.${i}.a`)}>${escapeHtml(item.a)}</p>
              </details>
            `
              )
              .join('')}
          </div>
        </div>
      `;

    case 'contact':
      return `
        <div class="site-container sf-contact">
          <div>
            <span class="sf-eyebrow" ${editable(previewMode, 'eyebrow')}>${escapeHtml(c.eyebrow)}</span>
            <h2 ${editable(previewMode, 'heading')}>${escapeHtml(c.heading)}</h2>
            <p ${editable(previewMode, 'body')}>${escapeHtml(c.body)}</p>
            <div class="sf-contact-meta">
              <strong ${editable(previewMode, 'email')}>${escapeHtml(c.email)}</strong>
              <span ${editable(previewMode, 'hours')}>${escapeHtml(c.hours)}</span>
              <span ${editable(previewMode, 'address')}>${escapeHtml(c.address)}</span>
            </div>
          </div>
          <div class="site-card sf-contact-form">
            <input class="sf-contact-input" type="text" placeholder="Your name" disabled />
            <input class="sf-contact-input" type="email" placeholder="Email address" disabled />
            <textarea class="sf-contact-textarea" placeholder="How can we help?" disabled></textarea>
            <span class="site-btn" ${editable(previewMode, 'cta')}>${escapeHtml(c.cta)}</span>
          </div>
        </div>
      `;

    case 'newsletter':
      return `
        <div class="site-container sf-newsletter">
          <h2 ${editable(previewMode, 'heading')}>${escapeHtml(c.heading)}</h2>
          <p ${editable(previewMode, 'body')}>${escapeHtml(c.body)}</p>
          <div class="sf-newsletter-form">
            <input class="sf-newsletter-input" type="email" placeholder="${escapeHtml(c.placeholder)}" disabled />
            <span class="site-btn" ${editable(previewMode, 'cta')}>${escapeHtml(c.cta)}</span>
          </div>
        </div>
      `;

    case 'footer':
      return `
        <div class="site-container">
          <div class="sf-footer-grid">
            <div>
              <div class="sf-brand" style="margin-bottom:10px" ${editable(previewMode, 'brand')}>${escapeHtml(c.brand)}</div>
              <p style="margin-bottom:0" ${editable(previewMode, 'bio')}>${escapeHtml(c.bio)}</p>
            </div>
            <div class="sf-footer-col">
              <h4 ${editable(previewMode, 'col1Title')}>${escapeHtml(c.col1Title)}</h4>
              <ul class="sf-footer-links">${(c.col1Links || []).map((l, i) => `<li ${editable(previewMode, `col1Links.${i}`)}>${escapeHtml(l)}</li>`).join('')}</ul>
            </div>
            <div class="sf-footer-col">
              <h4 ${editable(previewMode, 'col2Title')}>${escapeHtml(c.col2Title)}</h4>
              <ul class="sf-footer-links">${(c.col2Links || []).map((l, i) => `<li ${editable(previewMode, `col2Links.${i}`)}>${escapeHtml(l)}</li>`).join('')}</ul>
            </div>
            <div class="sf-footer-col">
              <h4 ${editable(previewMode, 'col3Title')}>${escapeHtml(c.col3Title)}</h4>
              <ul class="sf-footer-links">${(c.col3Links || []).map((l, i) => `<li ${editable(previewMode, `col3Links.${i}`)}>${escapeHtml(l)}</li>`).join('')}</ul>
            </div>
          </div>
          <div class="sf-footer-bottom">
            <span ${editable(previewMode, 'copyright')}>${escapeHtml(c.copyright)}</span>
            <span ${editable(previewMode, 'legal')}>${escapeHtml(c.legal)}</span>
          </div>
        </div>
      `;

    default:
      return `<div class="site-container"><p>Section: ${escapeHtml(section.type)}</p></div>`;
  }
}

export function renderCanvas(rootEl, state) {
  const page = store.getActivePage(state);
  const t = state.theme;
  const defaultScheme = state.schemes[0];

  rootEl.style.setProperty('--site-font-heading', t.fontHeading);
  rootEl.style.setProperty('--site-font-body', t.fontBody);
  rootEl.style.setProperty('--site-container-max', `${t.containerMax}px`);
  rootEl.style.setProperty('--site-radius', `${t.radius}px`);
  applySchemeTokens(rootEl, defaultScheme);

  rootEl.classList.add('bg-layer-host');
  rootEl.innerHTML = '';

  // Global 3-Layer Background (Base + Scrim + Texture)
  const pageBase = document.createElement('div');
  pageBase.className = 'bg-layer-base';
  applyStyles(pageBase, buildBaseBackgroundStyle(state.pageBackground));

  const pageScrim = document.createElement('div');
  pageScrim.className = 'bg-layer-scrim';
  applyStyles(pageScrim, buildScrimStyle(state.pageBackground));

  const pageTex = document.createElement('div');
  pageTex.className = 'bg-layer-texture';
  applyStyles(pageTex, buildTextureLayerStyle(state.pageBackground.texture));

  rootEl.append(pageBase, pageScrim, pageTex);

  page.sections.forEach((section, idx) => {
    if (!section.visible) return;

    const el = document.createElement('section');
    el.className = 'site-section bg-layer-host';
    el.dataset.sectionId = section.id;
    el.style.setProperty('--section-pad-y', `${section.paddingY}px`);

    // Apply Section Entrance Animation
    const anim = section.animation;
    if (anim && anim.type && anim.type !== 'none') {
      el.dataset.anim = anim.type;
      el.style.setProperty('--anim-dur', `${anim.duration || 650}ms`);
      el.style.setProperty('--anim-delay', `${anim.delay || 0}ms`);
      el.style.setProperty('--anim-ease', anim.easing || 'cubic-bezier(0.22, 1, 0.36, 1)');
    }

    const scheme =
      section.schemeId && section.schemeId !== 'inherit'
        ? state.schemes.find((sc) => sc.id === section.schemeId)
        : null;

    if (scheme) applySchemeTokens(el, scheme);
    if (state.selectedTarget === section.id && !state.previewMode) el.classList.add('is-selected');

    if (section.type !== 'cloned-site') {
      if (section.background?.enabled) {
        const sBase = document.createElement('div');
        sBase.className = 'bg-layer-base';
        applyStyles(sBase, buildBaseBackgroundStyle(section.background));

        const sScrim = document.createElement('div');
        sScrim.className = 'bg-layer-scrim';
        applyStyles(sScrim, buildScrimStyle(section.background));

        const sTex = document.createElement('div');
        sTex.className = 'bg-layer-texture';
        applyStyles(sTex, buildTextureLayerStyle(section.background.texture));

        el.append(sBase, sScrim, sTex);
      } else if (scheme) {
        const sBase = document.createElement('div');
        sBase.className = 'bg-layer-base';
        sBase.style.backgroundColor = scheme.bg;
        el.appendChild(sBase);
      }
    } else {
      el.style.padding = '0';
    }

    // Floating Shopify-Blue Section Toolbar
    if (!state.previewMode) {
      const bar = document.createElement('div');
      bar.className = 'section-toolbar';

      const nameSpan = document.createElement('span');
      nameSpan.className = 'section-toolbar-name';
      nameSpan.textContent = section.label;
      bar.appendChild(nameSpan);

      const addAction = (label, title, handler) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'section-toolbar-btn';
        b.textContent = label;
        b.title = title;
        b.addEventListener('click', (e) => {
          e.stopPropagation();
          handler();
        });
        bar.appendChild(b);
      };

      addAction('↑', 'Move up', () => {
        if (idx === 0) return;
        store.update((s) => {
          const p = store.getActivePage(s);
          const [item] = p.sections.splice(idx, 1);
          p.sections.splice(idx - 1, 0, item);
        });
      });

      addAction('↓', 'Move down', () => {
        if (idx === page.sections.length - 1) return;
        store.update((s) => {
          const p = store.getActivePage(s);
          const [item] = p.sections.splice(idx, 1);
          p.sections.splice(idx + 1, 0, item);
        });
      });

      addAction('⧉', 'Duplicate section', () => {
        store.update((s) => {
          const p = store.getActivePage(s);
          const clone = JSON.parse(JSON.stringify(section));
          clone.id = `sec_${clone.type}_${Date.now().toString(36)}`;
          clone.label = `${section.label} (Copy)`;
          p.sections.splice(idx + 1, 0, clone);
          s.selectedTarget = clone.id;
        });
      });

      addAction('✕', 'Remove section', () => {
        store.update((s) => {
          const p = store.getActivePage(s);
          p.sections = p.sections.filter((x) => x.id !== section.id);
          if (s.selectedTarget === section.id) s.selectedTarget = 'page';
        });
      });

      el.appendChild(bar);
    }

    if (section.type === 'cloned-site') {
      const c = section.content || {};
      const host = document.createElement('div');
      host.className = 'sf-cloned-host';

      const banner = document.createElement('div');
      banner.className = 'sf-cloned-banner';
      const cssCount = c.stats?.stylesheetsFetched || 0;
      const scriptCount = c.stats?.scriptsPreserved || 0;
      banner.innerHTML = `
        <span>Live Clone: <strong>${escapeHtml(c.sourceUrl || 'URL')}</strong> · ${cssCount} stylesheets · ${scriptCount} animation scripts active</span>
        <span>Toggle "Custom" in Inspector to override BG/texture live</span>
      `;
      host.appendChild(banner);

      const frameKey = c.cloneId || section.id;
      let iframe = mountedCloneFrames.get(frameKey);
      const overrideCss = buildClonedBgOverrideCss(section);

      if (!iframe) {
        iframe = document.createElement('iframe');
        iframe.className = 'sf-cloned-iframe';
        iframe.dataset.cloneId = c.cloneId || '';
        iframe.dataset.cloneFrameId = section.id;
        iframe.style.height = `${c.heightPx || 1800}px`;
        // Load from real localhost HTTP origin so ES modules, Webflow IX2, GSAP, and WebGL animations run properly
        if (c.previewUrl) {
          const origin = window.location.port === '4173' ? '' : 'http://localhost:4173';
          iframe.src = `${origin}${c.previewUrl}`;
        } else if (c.fullDocumentHtml) {
          iframe.srcdoc = c.fullDocumentHtml;
        }
        iframe.addEventListener('load', () => {
          iframe.contentWindow?.postMessage({ type: 'sf-apply-bg', css: buildClonedBgOverrideCss(section) }, '*');
        });
        mountedCloneFrames.set(frameKey, iframe);
      } else {
        // Update background/texture live without reloading or interrupting animations!
        iframe.contentWindow?.postMessage({ type: 'sf-apply-bg', css: overrideCss }, '*');
      }

      host.appendChild(iframe);
      el.appendChild(host);
    } else {
      const contentWrap = document.createElement('div');
      contentWrap.innerHTML = renderSectionBody(section, state.previewMode);
      el.appendChild(contentWrap);
    }

    // In preview mode, header nav links switch pages cleanly
    if (state.previewMode) {
      el.querySelectorAll('[data-nav-page]').forEach((link) => {
        const pid = link.dataset.navPage;
        if (!pid) return;
        link.addEventListener('click', () => store.switchPage(pid));
      });
    } else {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        if (state.selectedTarget !== section.id) {
          store.update((s) => { s.selectedTarget = section.id; }, { recordHistory: false });
        }
      });

      el.querySelectorAll('[data-edit-path]').forEach((node) => {
        node.addEventListener('blur', () => {
          const path = node.dataset.editPath;
          const nextText = node.textContent.trim();
          store.update((s) => {
            const p = store.getActivePage(s);
            const target = p.sections.find((sec) => sec.id === section.id);
            if (target) setNestedValue(target.content, path, nextText);
          });
        });
      });
    }

    rootEl.appendChild(el);
  });

  // Trigger scroll-reveal animations cleanly via IntersectionObserver
  const animatedSections = rootEl.querySelectorAll('.site-section[data-anim]');
  if (animatedSections.length) {
    if ('IntersectionObserver' in window) {
      const scrollRoot = rootEl.closest('.canvas-stage') || null;
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-anim-play');
              io.unobserve(entry.target);
            }
          });
        },
        { root: scrollRoot, threshold: 0.08 }
      );
      animatedSections.forEach((secEl) => io.observe(secEl));
    } else {
      animatedSections.forEach((secEl) => secEl.classList.add('is-anim-play'));
    }
  }
}
