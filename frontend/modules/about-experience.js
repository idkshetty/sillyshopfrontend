import { safeImage, money } from '../commerce.js';
import { toggleUnderlayNav } from './underlay-nav.js';

function buildAboutPayload({ content = {}, products = [], artists = [] } = {}) {
  const rawProducts = Array.isArray(products) ? products.filter((p) => p && p.visible !== false && !p.archived) : [];
  const mappedProducts = rawProducts
    .map((p) => ({
      id: String(p.id || ''),
      title: String(p.title || 'Artwork'),
      artist: String(p.artist || 'Suprita Chatterjee'),
      productType: String(p.productType || 'Handmade Art'),
      tag: String(p.tag || ''),
      category: String(p.category || ''),
      price: Number(p.price) || 0,
      priceFormatted: money(p.price || 0),
      stock: Number(p.stock) || 0,
      featured: Boolean(p.featured),
      bgColor: String(p.bgColor || ''),
      image: safeImage(p.images?.[0] || '', ''),
      backupImage: safeImage(p.backupImages?.[0] || '', '')
    }))
    .sort((a, b) => Number(Boolean(b.image)) - Number(Boolean(a.image)));

  const rawArtists = Array.isArray(artists) ? artists.filter((a) => a && a.visible !== false) : [];
  const mappedArtists = rawArtists.map((a) => ({
    id: String(a.id || ''),
    name: String(a.name || 'Artist'),
    style: String(a.style || ''),
    location: String(a.location || ''),
    oneLiner: String(a.oneLiner || ''),
    photo: safeImage(a.photo || a.coverImage || '', '')
  }));

  return {
    brandName: String(content?.brand?.name || 'hehe.cafe'),
    story: {
      eyebrow: String(content?.story?.eyebrow || ''),
      heading: String(content?.story?.heading || ''),
      text1: String(content?.story?.text1 || ''),
      text2: String(content?.story?.text2 || '')
    },
    products: mappedProducts,
    artists: mappedArtists
  };
}

export function aboutExperienceMarkup(content = {}, products = [], artists = []) {
  const payload = buildAboutPayload({ content, products, artists });
  if (typeof window !== 'undefined') {
    window.__HEHE_ABOUT_DATA__ = payload;
  }
  return `
    <section class="about-truus-host" data-about-truus-host aria-label="About hehe.cafe">
      <iframe
        class="about-truus-frame"
        src="about-truus/index.html?v=20261211g"
        title="About hehe.cafe"
        allow="autoplay; fullscreen; picture-in-picture"
        allowfullscreen
        loading="eager"
      ></iframe>
    </section>
  `;
}

export function updateAboutExperienceData({ content = {}, products = [], artists = [] } = {}) {
  const payload = buildAboutPayload({ content, products, artists });
  if (typeof window !== 'undefined') {
    window.__HEHE_ABOUT_DATA__ = payload;
  }
  if (typeof document === 'undefined') return;
  const iframe = document.querySelector('[data-about-truus-host] iframe');
  if (iframe?.contentWindow) {
    try {
      iframe.contentWindow.postMessage({ type: 'hehe:about-data', payload }, window.location.origin);
    } catch {}
  }
}

export function mountAboutExperience(container, initialData) {
  if (initialData && typeof window !== 'undefined') {
    window.__HEHE_ABOUT_DATA__ = buildAboutPayload(initialData);
  }
  window.scrollTo({ top: 0, behavior: 'instant' });

  const onMessage = (ev) => {
    if (ev.origin !== window.location.origin) return;
    const msg = ev.data;
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'hehe:navigate') {
      if (typeof msg.hash === 'string' && /^#[a-z0-9/_-]+$/i.test(msg.hash)) {
        window.location.hash = msg.hash;
      }
    } else if (msg.type === 'hehe:toggle-menu') {
      toggleUnderlayNav();
    } else if (msg.type === 'hehe:about-ready') {
      if (ev.source && window.__HEHE_ABOUT_DATA__) {
        try {
          ev.source.postMessage({ type: 'hehe:about-data', payload: window.__HEHE_ABOUT_DATA__ }, window.location.origin);
        } catch {}
      }
    }
  };

  window.addEventListener('message', onMessage);
  return () => {
    window.removeEventListener('message', onMessage);
  };
}
