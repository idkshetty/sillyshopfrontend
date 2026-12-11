import { safeImage, money } from '../commerce.js';

export const ABOUT_PAGE_URL = '/about/';
export const ABOUT_CACHE_KEY = 'hehe_about_payload_v1';

export function buildAboutPayload({ content = {}, products = [], artists = [] } = {}) {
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

export function writeAboutCache({ content = {}, products = [], artists = [], settings = {}, isAdmin = false } = {}) {
  if (typeof window === 'undefined') return;
  const envelope = {
    updatedAt: Date.now(),
    aboutVisible: Boolean(settings?.aboutVisible),
    aboutAdminOnly: Boolean(settings?.aboutAdminOnly),
    isAdminHint: Boolean(isAdmin),
    payload: buildAboutPayload({ content, products, artists })
  };
  let raw = '';
  try {
    raw = JSON.stringify(envelope);
  } catch {
    return;
  }
  try {
    window.sessionStorage?.setItem(ABOUT_CACHE_KEY, raw);
  } catch {}
  try {
    window.localStorage?.setItem(ABOUT_CACHE_KEY, raw);
  } catch {}
}

export function clearAboutAdminHint() {
  if (typeof window === 'undefined') return;
  for (const store of [window.sessionStorage, window.localStorage]) {
    try {
      const raw = store?.getItem(ABOUT_CACHE_KEY);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && parsed.isAdminHint) {
        parsed.isAdminHint = false;
        store.setItem(ABOUT_CACHE_KEY, JSON.stringify(parsed));
      }
    } catch {}
  }
}
