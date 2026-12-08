import {
  buildBaseBackgroundStyle,
  buildScrimStyle,
  buildTextureLayerStyle,
} from './textures.js';
import { store } from './state.js';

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

function renderExportSectionBody(section) {
  const c = section.content || {};
  const isCenter = section.align === 'center';

  switch (section.type) {
    case 'announcement':
      return `<div class="site-container sf-announcement">${escapeHtml(c.text)}</div>`;
    case 'header':
      return `<div class="site-container sf-header">
        <div class="sf-brand">${escapeHtml(c.brand)}</div>
        <nav class="sf-nav">${(c.links || []).map((l) => `<span>${escapeHtml(typeof l === 'string' ? l : l.label)}</span>`).join('')}</nav>
        <div class="sf-header-icons"><span>Search</span><span class="sf-cart-pill">${escapeHtml(c.cartLabel)}</span></div>
      </div>`;
    case 'hero':
      return `<div class="site-container"><div class="sf-hero ${isCenter ? 'sf-hero--center' : ''}">
        <span class="sf-eyebrow">${escapeHtml(c.eyebrow)}</span>
        <h1>${escapeHtml(c.heading)}</h1>
        <p>${escapeHtml(c.body)}</p>
        <div class="sf-actions">
          <a class="site-btn" href="#">${escapeHtml(c.primaryCta)}</a>
          <a class="site-btn site-btn--ghost" href="#">${escapeHtml(c.secondaryCta)}</a>
        </div>
      </div></div>`;
    case 'products':
      return `<div class="site-container">
        <div class="sf-section-head ${isCenter ? 'sf-section-head--center' : ''}">
          <div><h2>${escapeHtml(c.heading)}</h2><p style="margin-bottom:0">${escapeHtml(c.subheading)}</p></div>
          <a class="site-btn site-btn--ghost" href="#">${escapeHtml(c.cta)}</a>
        </div>
        <div class="sf-product-grid">${(c.items || [])
          .map(
            (i) => `<article class="sf-product-card">
              <div class="sf-product-media">${i.badge ? `<span class="sf-product-badge">${escapeHtml(i.badge)}</span>` : ''}<span>${escapeHtml(i.media)}</span></div>
              <div class="sf-product-info">
                <span class="sf-product-vendor">${escapeHtml(i.vendor)}</span>
                <h3 class="sf-product-title">${escapeHtml(i.title)}</h3>
                <div class="sf-product-price-row"><span>${escapeHtml(i.price)}</span>${i.compareAt ? `<span class="sf-compare-price">${escapeHtml(i.compareAt)}</span>` : ''}</div>
              </div>
            </article>`
          )
          .join('')}</div>
      </div>`;
    case 'product-detail':
      return `<div class="site-container sf-pdp">
        <div class="sf-pdp-gallery">${escapeHtml(c.mediaLabel)}</div>
        <div class="sf-pdp-info">
          <span class="sf-eyebrow">${escapeHtml(c.vendor)}</span>
          <h1>${escapeHtml(c.title)}</h1>
          <div class="sf-pdp-price"><span>${escapeHtml(c.price)}</span>${c.compareAt ? `<span class="sf-compare-price">${escapeHtml(c.compareAt)}</span>` : ''}</div>
          <p>${escapeHtml(c.description)}</p>
          <div class="sf-variant-row">${(c.variants || []).map((v) => `<span class="sf-variant-pill">${escapeHtml(v)}</span>`).join('')}</div>
          <div class="sf-pdp-actions"><a class="site-btn" href="#">${escapeHtml(c.cta)}</a><a class="site-btn site-btn--ghost" href="#">${escapeHtml(c.secondaryCta)}</a></div>
        </div>
      </div>`;
    case 'split':
      return `<div class="site-container sf-split ${section.mediaPosition === 'left' ? 'sf-split--reverse' : ''}">
        <div><span class="sf-eyebrow">${escapeHtml(c.eyebrow)}</span><h2>${escapeHtml(c.heading)}</h2><p>${escapeHtml(c.body)}</p><a class="site-btn" href="#">${escapeHtml(c.cta)}</a></div>
        <div class="sf-media-box">${escapeHtml(c.mediaLabel)}</div>
      </div>`;
    case 'multicolumn':
      return `<div class="site-container">
        <div class="sf-section-head ${isCenter ? 'sf-section-head--center' : ''}"><h2>${escapeHtml(c.heading)}</h2></div>
        <div class="sf-grid-3">${(c.items || [])
          .map(
            (i) => `<article class="site-card" style="text-align:${isCenter ? 'center' : 'left'}">
              <div class="sf-icon-badge">${escapeHtml(i.badge)}</div>
              <h3>${escapeHtml(i.title)}</h3>
              <p style="margin-bottom:0">${escapeHtml(i.text)}</p>
            </article>`
          )
          .join('')}</div>
      </div>`;
    case 'faq':
      return `<div class="site-container">
        <div class="sf-section-head sf-section-head--center"><h2>${escapeHtml(c.heading)}</h2></div>
        <div class="sf-faq-list">${(c.items || [])
          .map((i, idx) => `<details class="sf-faq-item" ${idx === 0 ? 'open' : ''}><summary>${escapeHtml(i.q)}</summary><p>${escapeHtml(i.a)}</p></details>`)
          .join('')}</div>
      </div>`;
    case 'contact':
      return `<div class="site-container sf-contact">
        <div>
          <span class="sf-eyebrow">${escapeHtml(c.eyebrow)}</span>
          <h2>${escapeHtml(c.heading)}</h2>
          <p>${escapeHtml(c.body)}</p>
          <div class="sf-contact-meta"><strong>${escapeHtml(c.email)}</strong><span>${escapeHtml(c.hours)}</span><span>${escapeHtml(c.address)}</span></div>
        </div>
        <form class="site-card sf-contact-form" onsubmit="return false">
          <input class="sf-contact-input" type="text" placeholder="Your name" />
          <input class="sf-contact-input" type="email" placeholder="Email address" />
          <textarea class="sf-contact-textarea" placeholder="How can we help?"></textarea>
          <button class="site-btn" type="submit">${escapeHtml(c.cta)}</button>
        </form>
      </div>`;
    case 'newsletter':
      return `<div class="site-container sf-newsletter">
        <h2>${escapeHtml(c.heading)}</h2>
        <p>${escapeHtml(c.body)}</p>
        <form class="sf-newsletter-form" onsubmit="return false">
          <input class="sf-newsletter-input" type="email" placeholder="${escapeHtml(c.placeholder)}" />
          <button class="site-btn" type="submit">${escapeHtml(c.cta)}</button>
        </form>
      </div>`;
    case 'footer':
      return `<div class="site-container">
        <div class="sf-footer-grid">
          <div><div class="sf-brand" style="margin-bottom:10px">${escapeHtml(c.brand)}</div><p style="margin-bottom:0">${escapeHtml(c.bio)}</p></div>
          <div class="sf-footer-col"><h4>${escapeHtml(c.col1Title)}</h4><ul class="sf-footer-links">${(c.col1Links || []).map((l) => `<li>${escapeHtml(l)}</li>`).join('')}</ul></div>
          <div class="sf-footer-col"><h4>${escapeHtml(c.col2Title)}</h4><ul class="sf-footer-links">${(c.col2Links || []).map((l) => `<li>${escapeHtml(l)}</li>`).join('')}</ul></div>
          <div class="sf-footer-col"><h4>${escapeHtml(c.col3Title)}</h4><ul class="sf-footer-links">${(c.col3Links || []).map((l) => `<li>${escapeHtml(l)}</li>`).join('')}</ul></div>
        </div>
        <div class="sf-footer-bottom"><span>${escapeHtml(c.copyright)}</span><span>${escapeHtml(c.legal)}</span></div>
      </div>`;
    default:
      return '';
  }
}

export function exportStandaloneHtml(state) {
  const page = store.getActivePage(state);

  // If the active page is a cloned website, export its full preserved HTML + optional BG/Texture override
  const clonedSec = page.sections.find((s) => s.type === 'cloned-site' && s.visible);
  if (page.kind === 'cloned' && clonedSec) {
    const c = clonedSec.content || {};
    let html = c.fullDocumentHtml || '';
    if (clonedSec.background?.enabled && html) {
      const overrideCss = `<style>
    html, body { background: transparent !important; position: relative; min-height: 100vh; }
    body::before { content: ""; position: fixed; inset: 0; z-index: -2; pointer-events: none; ${styleObjToCss(buildBaseBackgroundStyle(clonedSec.background))} }
    body::after { content: ""; position: fixed; inset: 0; z-index: -1; pointer-events: none; ${styleObjToCss(buildTextureLayerStyle(clonedSec.background.texture))} }
  </style>`;
      html = html.replace('</head>', `${overrideCss}\n</head>`);
    }
    return html;
  }

  const t = state.theme;
  const s0 = state.schemes[0] || { text: '#121212', muted: '#5c616d', accent: '#121212', accentContrast: '#ffffff', surface: 'rgba(255,255,255,0.88)' };

  const pageBaseCss = styleObjToCss(buildBaseBackgroundStyle(state.pageBackground));
  const pageScrimCss = styleObjToCss(buildScrimStyle(state.pageBackground));
  const pageTexCss = styleObjToCss(buildTextureLayerStyle(state.pageBackground.texture));

  const sectionsHtml = page.sections
    .filter((s) => s.visible && s.type !== 'cloned-site')
    .map((sec) => {
      const scheme =
        sec.schemeId && sec.schemeId !== 'inherit'
          ? state.schemes.find((sc) => sc.id === sec.schemeId)
          : null;

      const styleVars = [`padding: ${sec.paddingY}px 28px;`];
      if (scheme) {
        styleVars.push(
          `color: ${scheme.text}; --site-text: ${scheme.text}; --site-text-muted: ${scheme.muted}; --site-accent: ${scheme.accent}; --site-accent-contrast: ${scheme.accentContrast || '#ffffff'}; --site-surface: ${scheme.surface};`
        );
      }

      let animAttr = '';
      if (sec.animation && sec.animation.type && sec.animation.type !== 'none') {
        animAttr = ` data-anim="${escapeHtml(sec.animation.type)}"`;
        styleVars.push(`--anim-dur: ${sec.animation.duration || 650}ms; --anim-delay: ${sec.animation.delay || 0}ms; --anim-ease: ${sec.animation.easing || 'cubic-bezier(0.22, 1, 0.36, 1)'};`);
      }

      let layers = '';
      if (sec.background?.enabled) {
        layers = `
      <div class="bg-layer-base" style="${escapeHtml(styleObjToCss(buildBaseBackgroundStyle(sec.background)))}"></div>
      <div class="bg-layer-scrim" style="${escapeHtml(styleObjToCss(buildScrimStyle(sec.background)))}"></div>
      <div class="bg-layer-texture" style="${escapeHtml(styleObjToCss(buildTextureLayerStyle(sec.background.texture)))}"></div>`;
      } else if (scheme) {
        layers = `\n      <div class="bg-layer-base" style="background-color: ${escapeHtml(scheme.bg)};"></div>`;
      }

      return `    <section class="site-section bg-layer-host"${animAttr} style="${escapeHtml(styleVars.join(' '))}">${layers}
      ${renderExportSectionBody(sec)}
    </section>`;
    })
    .join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(page.name)} — SiteFrame Storefront</title>
  <style>
    :root {
      --site-font-heading: ${t.fontHeading};
      --site-font-body: ${t.fontBody};
      --site-text: ${s0.text};
      --site-text-muted: ${s0.muted};
      --site-accent: ${s0.accent};
      --site-accent-contrast: ${s0.accentContrast || '#ffffff'};
      --site-surface: ${s0.surface};
      --site-border: rgba(18, 18, 18, 0.12);
      --site-container-max: ${t.containerMax}px;
      --site-radius: ${t.radius}px;
    }
    *, *::before, *::after { box-sizing: border-box; }
    body { margin: 0; font-family: var(--site-font-body); color: var(--site-text); }
    .site-root { position: relative; min-height: 100vh; isolation: isolate; overflow-x: hidden; }
    .bg-layer-host { position: relative; isolation: isolate; }
    .bg-layer-base, .bg-layer-scrim, .bg-layer-texture { position: absolute; inset: 0; pointer-events: none; }
    .bg-layer-base { z-index: -3; background-position: center; }
    .bg-layer-scrim { z-index: -2; }
    .bg-layer-texture { z-index: -1; }
    .site-container { width: 100%; max-width: var(--site-container-max); margin: 0 auto; }
    h1, h2, h3 { font-family: var(--site-font-heading); margin: 0 0 12px; line-height: 1.12; letter-spacing: -0.025em; }
    p { margin: 0 0 16px; line-height: 1.62; color: var(--site-text-muted); }
    .site-btn { display: inline-flex; align-items: center; justify-content: center; padding: 12px 24px; border-radius: calc(var(--site-radius) * 0.6); background: var(--site-accent); color: var(--site-accent-contrast); font-weight: 600; font-size: 13.5px; text-decoration: none; border: 1px solid var(--site-accent); cursor: pointer; }
    .site-btn--ghost { background: transparent; color: inherit; border-color: currentColor; }
    .site-card { background: var(--site-surface); border: 1px solid var(--site-border); border-radius: var(--site-radius); padding: 22px; backdrop-filter: blur(8px); }
    .sf-announcement { text-align: center; font-size: 12.5px; font-weight: 600; }
    .sf-header { display: flex; align-items: center; justify-content: space-between; gap: 20px; flex-wrap: wrap; }
    .sf-brand { font-family: var(--site-font-heading); font-size: 20px; font-weight: 800; }
    .sf-nav { display: flex; gap: 24px; font-size: 13.5px; font-weight: 500; }
    .sf-header-icons { display: flex; align-items: center; gap: 14px; font-size: 13px; }
    .sf-cart-pill { padding: 5px 10px; border-radius: 999px; border: 1px solid var(--site-border); font-size: 12px; font-weight: 600; }
    .sf-hero { display: flex; flex-direction: column; gap: 14px; max-width: 720px; }
    .sf-hero--center { margin: 0 auto; text-align: center; align-items: center; }
    .sf-eyebrow { font-size: 11.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.12em; opacity: 0.78; }
    .sf-hero h1 { font-size: clamp(34px, 5.2vw, 58px); }
    .sf-actions { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 6px; }
    .sf-section-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; margin-bottom: 28px; flex-wrap: wrap; }
    .sf-section-head--center { flex-direction: column; align-items: center; text-align: center; }
    .sf-product-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(215px, 1fr)); gap: 20px; }
    .sf-product-card { background: var(--site-surface); border: 1px solid var(--site-border); border-radius: var(--site-radius); overflow: hidden; display: flex; flex-direction: column; }
    .sf-product-media { position: relative; aspect-ratio: 4 / 5; background: linear-gradient(145deg, rgba(120,130,150,.14), rgba(120,130,150,.05)); display: flex; align-items: center; justify-content: center; color: var(--site-text-muted); font-size: 12px; }
    .sf-product-badge { position: absolute; top: 10px; left: 10px; padding: 3px 8px; border-radius: 999px; background: var(--site-accent); color: var(--site-accent-contrast); font-size: 10.5px; font-weight: 700; text-transform: uppercase; }
    .sf-product-info { padding: 14px 16px 16px; display: flex; flex-direction: column; gap: 4px; }
    .sf-product-vendor { font-size: 11px; text-transform: uppercase; letter-spacing: 0.07em; opacity: 0.65; }
    .sf-product-title { font-size: 14.5px; font-weight: 600; margin: 0; }
    .sf-product-price-row { display: flex; gap: 8px; margin-top: 4px; font-size: 14px; font-weight: 700; }
    .sf-compare-price { font-size: 12.5px; font-weight: 400; text-decoration: line-through; opacity: 0.55; }
    .sf-pdp { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 40px; align-items: start; }
    .sf-pdp-gallery { aspect-ratio: 4 / 5; border-radius: var(--site-radius); border: 1px dashed var(--site-border); background: var(--site-surface); display: flex; align-items: center; justify-content: center; color: var(--site-text-muted); }
    .sf-pdp-info { display: flex; flex-direction: column; gap: 14px; }
    .sf-pdp-price { display: flex; gap: 10px; font-size: 22px; font-weight: 700; }
    .sf-variant-row { display: flex; flex-wrap: wrap; gap: 8px; }
    .sf-variant-pill { padding: 7px 14px; border-radius: 999px; border: 1px solid var(--site-border); background: var(--site-surface); font-size: 12.5px; font-weight: 600; }
    .sf-pdp-actions { display: flex; flex-direction: column; gap: 10px; }
    .sf-split { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 36px; align-items: center; }
    .sf-split--reverse .sf-media-box { order: -1; }
    .sf-media-box { aspect-ratio: 4 / 3; border-radius: var(--site-radius); border: 1px dashed var(--site-border); background: var(--site-surface); display: flex; align-items: center; justify-content: center; color: var(--site-text-muted); }
    .sf-grid-3 { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 18px; }
    .sf-icon-badge { width: 36px; height: 36px; border-radius: 9px; background: var(--site-accent); color: var(--site-accent-contrast); display: inline-flex; align-items: center; justify-content: center; font-size: 14px; font-weight: 700; margin-bottom: 14px; }
    .sf-faq-list { display: flex; flex-direction: column; gap: 10px; max-width: 780px; margin: 0 auto; }
    .sf-faq-item { background: var(--site-surface); border: 1px solid var(--site-border); border-radius: var(--site-radius); padding: 16px 20px; }
    .sf-faq-item summary { font-weight: 700; cursor: pointer; }
    .sf-contact { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 36px; align-items: start; }
    .sf-contact-meta { display: flex; flex-direction: column; gap: 8px; font-size: 14px; margin-top: 14px; }
    .sf-contact-form { display: flex; flex-direction: column; gap: 12px; }
    .sf-contact-input, .sf-contact-textarea { width: 100%; padding: 11px 14px; border-radius: calc(var(--site-radius) * 0.6); border: 1px solid var(--site-border); background: var(--site-surface); color: inherit; }
    .sf-newsletter { max-width: 560px; margin: 0 auto; text-align: center; }
    .sf-newsletter-form { display: flex; gap: 8px; margin-top: 16px; flex-wrap: wrap; justify-content: center; }
    .sf-newsletter-input { flex: 1; min-width: 220px; padding: 11px 14px; border-radius: calc(var(--site-radius) * 0.6); border: 1px solid var(--site-border); background: var(--site-surface); color: inherit; }
    .sf-footer-grid { display: grid; grid-template-columns: 1.6fr repeat(3, 1fr); gap: 28px; padding-bottom: 28px; border-bottom: 1px solid var(--site-border); }
    .sf-footer-col h4 { margin: 0 0 10px; font-size: 12.5px; text-transform: uppercase; letter-spacing: 0.06em; }
    .sf-footer-links { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 7px; font-size: 13px; opacity: 0.78; }
    .sf-footer-bottom { padding-top: 20px; display: flex; justify-content: space-between; flex-wrap: wrap; gap: 12px; font-size: 12.5px; opacity: 0.72; }
    @keyframes sfFade { from { opacity: 0; } to { opacity: 1; } }
    @keyframes sfSlideUp { from { opacity: 0; transform: translateY(32px); } to { opacity: 1; transform: translateY(0); } }
    @keyframes sfSlideLeft { from { opacity: 0; transform: translateX(-36px); } to { opacity: 1; transform: translateX(0); } }
    @keyframes sfSlideRight { from { opacity: 0; transform: translateX(36px); } to { opacity: 1; transform: translateX(0); } }
    @keyframes sfZoom { from { opacity: 0; transform: scale(0.94); } to { opacity: 1; transform: scale(1); } }
    @keyframes sfBlurReveal { from { opacity: 0; filter: blur(8px); transform: translateY(14px); } to { opacity: 1; filter: blur(0); transform: translateY(0); } }
    [data-anim="fade"] { animation: sfFade var(--anim-dur, 650ms) var(--anim-ease, ease-out) var(--anim-delay, 0ms) both; }
    [data-anim="slide-up"] { animation: sfSlideUp var(--anim-dur, 650ms) var(--anim-ease, ease-out) var(--anim-delay, 0ms) both; }
    [data-anim="slide-left"] { animation: sfSlideLeft var(--anim-dur, 650ms) var(--anim-ease, ease-out) var(--anim-delay, 0ms) both; }
    [data-anim="slide-right"] { animation: sfSlideRight var(--anim-dur, 650ms) var(--anim-ease, ease-out) var(--anim-delay, 0ms) both; }
    [data-anim="zoom"] { animation: sfZoom var(--anim-dur, 650ms) var(--anim-ease, ease-out) var(--anim-delay, 0ms) both; }
    [data-anim="blur-reveal"] { animation: sfBlurReveal var(--anim-dur, 750ms) var(--anim-ease, ease-out) var(--anim-delay, 0ms) both; }
  </style>
</head>
<body>
  <div class="site-root bg-layer-host">
    <div class="bg-layer-base" style="${escapeHtml(pageBaseCss)}"></div>
    <div class="bg-layer-scrim" style="${escapeHtml(pageScrimCss)}"></div>
    <div class="bg-layer-texture" style="${escapeHtml(pageTexCss)}"></div>
${sectionsHtml}
  </div>
</body>
</html>`;
}

export function exportBuilderJson(state) {
  return JSON.stringify(state, null, 2);
}
