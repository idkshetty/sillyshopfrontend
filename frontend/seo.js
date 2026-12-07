import { SHIPPING_CHARGE } from './commerce.js';
import { artistSlug } from './artists.js';

export const SITE_ORIGIN = 'https://hehe.cafe';
export const DEFAULT_OG_IMAGE = 'https://iili.io/ofJ6Nr7.jpg';
const DEFAULT_TITLE = 'hehe.cafe — Handmade Clay Magnets, Original Artworks & Prints in India';
const DEFAULT_DESC = 'Collect original handmade clay fridge magnets, miniature paintings, and tactile small-batch artworks by independent artists at hehe.cafe. Shipped artist-direct across India via India Post (₹40/item).';
const INDEX_ROBOTS = 'index, follow, max-image-preview:large, max-snippet:-1';
const NOINDEX_FOLLOW = 'noindex, follow';
const NOINDEX_NOFOLLOW = 'noindex, nofollow';
const KNOWN_PAGES = new Set(['home', 'shop', 'collection', 'search', 'product', 'artists', 'artist', 'about', 'info', 'admin', 'account', 'checkout']);

/** Resolve a storefront image path into a crawler-safe HTTPS URL. */
export function absoluteAssetUrl(src, origin = SITE_ORIGIN) {
  const base = String(origin || SITE_ORIGIN).replace(/\/+$/, '');
  const raw = String(src || '').trim();
  if (!raw || raw.startsWith('data:') || raw.startsWith('blob:')) return DEFAULT_OG_IMAGE;
  if (/^https?:\/\//i.test(raw)) return raw;
  return `${base}/${raw.replace(/^\/+/, '')}`;
}

function summarize(text = '', fallback = DEFAULT_DESC, maxLen = 160) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  const base = clean || fallback;
  if (base.length <= maxLen) return base;
  return `${base.slice(0, maxLen - 1).trimEnd()}…`;
}

function routeUrl(pathSuffix, hashFallback, usePathUrl = false) {
  return usePathUrl ? `${SITE_ORIGIN}${pathSuffix}` : `${SITE_ORIGIN}/${hashFallback}`;
}

function productOfferNode(p, origin = SITE_ORIGIN, usePathUrl = false) {
  const artist = String(p.artist || 'Suprita Chatterjee').trim() || 'Suprita Chatterjee';
  const url = usePathUrl ? `${origin}/product/${encodeURIComponent(p.id)}` : `${origin}/#product/${encodeURIComponent(p.id)}`;
  return {
    '@type': 'Product',
    name: p.title || 'Original Artwork',
    sku: p.refNumber || p.sku || p.id,
    image: absoluteAssetUrl(p.images?.[0], origin),
    description: summarize(p.description, `${p.title || 'Original artwork'} handmade by ${artist}.`),
    material: p.material || undefined,
    brand: { '@type': 'Brand', name: 'hehe.cafe' },
    creator: { '@type': 'Person', name: artist },
    offers: {
      '@type': 'Offer',
      priceCurrency: 'INR',
      price: String(Number(p.price) || 0),
      availability: p.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      url,
      shippingDetails: {
        '@type': 'OfferShippingDetails',
        shippingRate: {
          '@type': 'MonetaryAmount',
          value: String(SHIPPING_CHARGE),
          currency: 'INR'
        },
        shippingDestination: {
          '@type': 'DefinedRegion',
          addressCountry: 'IN'
        }
      }
    }
  };
}

function storeReviewsSchema(reviews = []) {
  const valid = (Array.isArray(reviews) ? reviews : [])
    .filter(r => r && Number(r.rating) >= 1 && Number(r.rating) <= 5 && String(r.comment || '').trim());
  if (!valid.length) return {};
  const sum = valid.reduce((n, r) => n + Number(r.rating), 0);
  const avg = Math.round((sum / valid.length) * 10) / 10;
  return {
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: String(avg),
      reviewCount: String(valid.length),
      bestRating: '5',
      worstRating: '1'
    },
    review: valid.slice(0, 5).map(r => ({
      '@type': 'Review',
      author: { '@type': 'Person', name: String(r.authorName || 'Collector').slice(0, 60) },
      reviewRating: { '@type': 'Rating', ratingValue: String(Math.round(Number(r.rating))), bestRating: '5', worstRating: '1' },
      reviewBody: summarize(r.comment, '', 300)
    }))
  };
}

/** Build title, meta descriptions, robots directives, OG tags & JSON-LD for a storefront route. */
export function buildRouteSEO({ page = 'home', id = '', products = [], artists = [], content = {}, reviews = [], usePathUrl = false } = {}) {
  const visibleProducts = (Array.isArray(products) ? products : []).filter(p => p && p.visible !== false && !p.archived);
  const visibleArtists = Array.isArray(artists) ? artists.filter(Boolean) : [];
  const canonical = `${SITE_ORIGIN}/`;
  const seoTitleOverride = String(content?.seo?.homeTitle || '').trim();
  const seoDescOverride = String(content?.seo?.homeDescription || '').trim();
  const seoOgOverride = String(content?.seo?.ogImage || '').trim();
  const resolvedDefaultTitle = seoTitleOverride || DEFAULT_TITLE;
  const resolvedDefaultDesc = seoDescOverride || DEFAULT_DESC;
  const resolvedDefaultOg = seoOgOverride ? absoluteAssetUrl(seoOgOverride) : DEFAULT_OG_IMAGE;

  const base = {
    title: resolvedDefaultTitle,
    description: resolvedDefaultDesc,
    robots: INDEX_ROBOTS,
    canonical,
    ogUrl: canonical,
    ogType: 'website',
    ogImage: resolvedDefaultOg,
    ogImageAlt: 'Two Cats in a Meadow Frame — handmade clay magnet by Suprita Chatterjee at hehe.cafe',
    jsonLd: null
  };

  if (!KNOWN_PAGES.has(page)) {
    return {
      ...base,
      title: 'Page not found | hehe.cafe',
      robots: NOINDEX_NOFOLLOW,
      jsonLd: null
    };
  }

  if (['admin', 'account', 'checkout'].includes(page)) {
    const pageName = page === 'admin' ? 'Studio Admin' : page === 'checkout' ? 'Checkout' : 'Your Account';
    return {
      ...base,
      title: `${pageName} | hehe.cafe`,
      description: `Private ${pageName.toLowerCase()} area on hehe.cafe.`,
      robots: NOINDEX_NOFOLLOW,
      jsonLd: null
    };
  }

  if (page === 'search') {
    let q = '';
    try { q = decodeURIComponent(String(id || '')).trim(); } catch { q = String(id || '').trim(); }
    return {
      ...base,
      title: q ? `Search: ${q} | hehe.cafe` : 'Search Artworks | hehe.cafe',
      description: q ? `Browse handmade artworks matching "${q}" at hehe.cafe.` : resolvedDefaultDesc,
      robots: NOINDEX_FOLLOW
    };
  }

  if (page === 'product') {
    const p = visibleProducts.find(item => item.id === id);
    if (!p) {
      return {
        ...base,
        title: 'Artwork not found | hehe.cafe',
        description: resolvedDefaultDesc,
        robots: NOINDEX_NOFOLLOW
      };
    }
    const artist = String(p.artist || 'Suprita Chatterjee').trim() || 'Suprita Chatterjee';
    const productType = String(p.productType || 'Handmade Artwork').trim();
    const productUrl = routeUrl(`/product/${encodeURIComponent(p.id)}`, `#product/${encodeURIComponent(p.id)}`, usePathUrl);
    const priceLabel = Number.isFinite(Number(p.price)) ? `₹${p.price}` : '';
    const descFallback = `${p.title} (${productType}) by ${artist}.${p.material ? ` ${p.material}.` : ''} Shipped via India Post for ₹${SHIPPING_CHARGE}.`;
    return {
      ...base,
      title: `${p.title} by ${artist}${priceLabel ? ` — ${priceLabel}` : ''} | hehe.cafe`,
      description: summarize(p.description, descFallback),
      canonical: usePathUrl ? productUrl : canonical,
      ogType: 'product',
      ogUrl: productUrl,
      ogImage: absoluteAssetUrl(p.images?.[0]),
      ogImageAlt: `${p.title} by ${artist}`,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            ...productOfferNode(p, SITE_ORIGIN, usePathUrl),
            '@id': productUrl
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'hehe.cafe', item: canonical },
              { '@type': 'ListItem', position: 2, name: 'All artworks', item: routeUrl('/shop', '#shop', usePathUrl) },
              { '@type': 'ListItem', position: 3, name: p.title, item: productUrl }
            ]
          }
        ]
      }
    };
  }

  if (page === 'artists') {
    const artistsUrl = routeUrl('/artists', '#artists', usePathUrl);
    return {
      ...base,
      title: 'Independent Artists — Meet the Makers | hehe.cafe',
      description: summarize(content?.artists?.description, 'Meet the independent Indian artists crafting handmade clay magnets, miniature paintings, and studio editions at hehe.cafe.'),
      canonical: usePathUrl ? artistsUrl : canonical,
      ogUrl: artistsUrl,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: 'Independent Artists | hehe.cafe',
        url: artistsUrl,
        mainEntity: {
          '@type': 'ItemList',
          itemListElement: visibleArtists.slice(0, 20).map((a, idx) => ({
            '@type': 'ListItem',
            position: idx + 1,
            item: {
              '@type': 'Person',
              name: a.name,
              description: summarize(a.oneLiner || a.about, a.style || 'Independent Studio Artist'),
              image: absoluteAssetUrl(a.coverImage || a.photo),
              url: routeUrl(`/artist/${encodeURIComponent(a.id || artistSlug(a.name))}`, `#artist/${encodeURIComponent(a.id || artistSlug(a.name))}`, usePathUrl)
            }
          }))
        }
      }
    };
  }

  if (page === 'artist') {
    const artist = visibleArtists.find(a => (a.id || artistSlug(a.name)) === id);
    if (!artist) {
      return {
        ...base,
        title: 'Artist not found | hehe.cafe',
        robots: NOINDEX_NOFOLLOW
      };
    }
    const artistUrl = routeUrl(`/artist/${encodeURIComponent(artist.id || id)}`, `#artist/${encodeURIComponent(artist.id || id)}`, usePathUrl);
    const sameAs = [artist.instagram, artist.website].filter(u => typeof u === 'string' && /^https:\/\//i.test(u));
    return {
      ...base,
      title: `${artist.name} — ${artist.style || 'Independent Studio Artist'} | hehe.cafe`,
      description: summarize(artist.about || artist.oneLiner, `Original handmade artworks by ${artist.name} on hehe.cafe.`),
      canonical: usePathUrl ? artistUrl : canonical,
      ogType: 'profile',
      ogUrl: artistUrl,
      ogImage: absoluteAssetUrl(artist.coverImage || artist.photo),
      ogImageAlt: `${artist.name} studio portrait on hehe.cafe`,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'ProfilePage',
            url: artistUrl,
            mainEntity: {
              '@type': 'Person',
              name: artist.name,
              description: summarize(artist.about || artist.oneLiner, artist.style || 'Independent Studio Artist'),
              image: absoluteAssetUrl(artist.coverImage || artist.photo),
              ...(sameAs.length ? { sameAs } : {})
            }
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'hehe.cafe', item: canonical },
              { '@type': 'ListItem', position: 2, name: 'Artists', item: routeUrl('/artists', '#artists', usePathUrl) },
              { '@type': 'ListItem', position: 3, name: artist.name, item: artistUrl }
            ]
          }
        ]
      }
    };
  }

  if (page === 'info') {
    const validPolicy = ['contact', 'shipping', 'refunds', 'privacy', 'terms'].includes(id);
    if (!validPolicy) {
      return {
        ...base,
        title: 'Page not found | hehe.cafe',
        robots: NOINDEX_NOFOLLOW
      };
    }
    const title = content?.pages?.[`${id}Title`] || 'Studio Information';
    const rawBody = content?.pages?.[`${id}Body`] || '';
    const cleanedBody = String(rawBody).replace(/^Last updated:.*$/im, '').trim();
    const infoUrl = routeUrl(`/info/${id}`, `#info/${id}`, usePathUrl);
    return {
      ...base,
      title: `${title} | hehe.cafe`,
      description: summarize(cleanedBody, `${title} for hehe.cafe online art storefront.`),
      canonical: usePathUrl ? infoUrl : canonical,
      ogUrl: infoUrl,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': id === 'contact' ? 'ContactPage' : 'WebPage',
            name: `${title} | hehe.cafe`,
            url: infoUrl
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'hehe.cafe', item: canonical },
              { '@type': 'ListItem', position: 2, name: title, item: infoUrl }
            ]
          }
        ]
      }
    };
  }

  if (page === 'about') {
    const aboutUrl = routeUrl('/about', '#about', usePathUrl);
    return {
      ...base,
      title: 'About hehe.cafe — Artist-Direct Handmade Art Gallery in India',
      description: summarize(content?.story?.text1, resolvedDefaultDesc),
      canonical: usePathUrl ? aboutUrl : canonical,
      ogUrl: aboutUrl,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'AboutPage',
        name: 'About hehe.cafe',
        url: aboutUrl
      }
    };
  }

  const isShop = ['shop', 'collection'].includes(page);
  const targetUrl = isShop ? routeUrl('/shop', '#shop', usePathUrl) : canonical;
  const items = visibleProducts.slice(0, 20).map((p, idx) => ({
    '@type': 'ListItem',
    position: idx + 1,
    item: productOfferNode(p, SITE_ORIGIN, usePathUrl)
  }));
  const reviewNodes = storeReviewsSchema(reviews);
  return {
    ...base,
    title: isShop ? 'All Artworks — Handmade Clay Magnets & Original Paintings | hehe.cafe' : resolvedDefaultTitle,
    description: isShop ? summarize(content?.home?.shopDescription, resolvedDefaultDesc) : resolvedDefaultDesc,
    canonical: usePathUrl ? targetUrl : canonical,
    ogUrl: targetUrl,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: isShop ? 'All Artworks | hehe.cafe' : 'hehe.cafe Online Art Gallery',
      url: targetUrl,
      description: resolvedDefaultDesc,
      ...reviewNodes,
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: visibleProducts.length,
        itemListElement: items
      }
    }
  };
}

function upsertMeta(doc, attrName, attrValue, content) {
  let el = doc.head.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!el) {
    el = doc.createElement('meta');
    el.setAttribute(attrName, attrValue);
    doc.head.append(el);
  }
  el.setAttribute('content', String(content ?? ''));
}

function upsertLink(doc, rel, href) {
  let el = doc.head.querySelector(`link[rel="${rel}"]`);
  if (!el) {
    el = doc.createElement('link');
    el.setAttribute('rel', rel);
    doc.head.append(el);
  }
  el.setAttribute('href', String(href ?? ''));
}

/** Synchronize document title, meta tags, canonical link, OG/Twitter tags, and dynamic JSON-LD. */
export function applyRouteSEO(params = {}, doc = globalThis.document) {
  if (!doc?.head) return null;
  const seo = buildRouteSEO(params);
  doc.title = seo.title;
  upsertMeta(doc, 'name', 'description', seo.description);
  upsertMeta(doc, 'name', 'robots', seo.robots);
  upsertLink(doc, 'canonical', seo.canonical);
  upsertMeta(doc, 'property', 'og:type', seo.ogType);
  upsertMeta(doc, 'property', 'og:title', seo.title);
  upsertMeta(doc, 'property', 'og:description', seo.description);
  upsertMeta(doc, 'property', 'og:url', seo.ogUrl || seo.canonical);
  upsertMeta(doc, 'property', 'og:image', seo.ogImage);
  upsertMeta(doc, 'property', 'og:image:alt', seo.ogImageAlt);
  upsertMeta(doc, 'name', 'twitter:title', seo.title);
  upsertMeta(doc, 'name', 'twitter:description', seo.description);
  upsertMeta(doc, 'name', 'twitter:image', seo.ogImage);
  upsertMeta(doc, 'name', 'twitter:image:alt', seo.ogImageAlt);

  let scriptEl = doc.getElementById('seo-jsonld-dynamic');
  if (!scriptEl) {
    scriptEl = doc.createElement('script');
    scriptEl.type = 'application/ld+json';
    scriptEl.id = 'seo-jsonld-dynamic';
    doc.head.append(scriptEl);
  }
  scriptEl.textContent = seo.jsonLd ? JSON.stringify(seo.jsonLd).replace(/</g, '\\u003c') : '';
  return seo;
}
