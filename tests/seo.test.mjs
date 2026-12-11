import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseHTML } from 'linkedom';
import { buildRouteSEO, applyRouteSEO, absoluteAssetUrl, SITE_ORIGIN } from '../frontend/js/seo.js';
import { DEFAULT_CONTENT } from '../frontend/js/store-content.js';
import { shareURL } from '../frontend/js/backend-config.js';
import {
  renderSitemapXml,
  renderMerchantFeedXml,
  renderLlmsFullTxt,
  renderProductStaticHtml,
  renderArtistStaticHtml
} from '../scripts/seo-builders.mjs';
import { extractSitemapUrls } from '../scripts/ping-indexnow.mjs';

test('absoluteAssetUrl resolves relative assets and falls back on data URIs', () => {
  assert.equal(absoluteAssetUrl('assets/artwork-2.jpg'), `${SITE_ORIGIN}/assets/artwork-2.jpg`);
  assert.equal(absoluteAssetUrl('https://cdn.example.com/art.webp'), 'https://cdn.example.com/art.webp');
  assert.equal(absoluteAssetUrl('data:image/webp;base64,AAAA'), 'https://iili.io/ofJ6Nr7.jpg');
});

test('buildRouteSEO generates Product JSON-LD, Artist ProfilePage, Policy schema & noindex private routes', () => {
  const sampleProducts = [
    { id: 'p1', refNumber: '610001', title: 'Two Cats', artist: 'Suprita Chatterjee', productType: 'Fridge Magnet', description: 'Hand-sculpted clay frame.', price: 250, stock: 1, visible: true, images: ['assets/artwork-1.jpg'], material: 'Clay & watercolour' },
    { id: 'p2', title: 'Hidden Work', price: 300, stock: 0, visible: false, images: ['assets/artwork-2.jpg'] }
  ];
  const sampleArtists = [
    { id: 'suprita-chatterjee', name: 'Suprita Chatterjee', style: 'Clay & Watercolor', oneLiner: 'Tiny painted worlds.', coverImage: 'assets/artwork-1.jpg', instagram: 'https://instagram.com/suprita' }
  ];

  const homeSeo = buildRouteSEO({ page: 'home', products: sampleProducts, artists: sampleArtists, content: DEFAULT_CONTENT });
  assert.equal(homeSeo.canonical, `${SITE_ORIGIN}/`);
  assert.match(homeSeo.robots, /index, follow/);
  assert.equal(homeSeo.jsonLd['@type'], 'CollectionPage');
  assert.equal(homeSeo.jsonLd.mainEntity.numberOfItems, 1);

  const prodSeo = buildRouteSEO({ page: 'product', id: 'p1', products: sampleProducts, artists: sampleArtists, content: DEFAULT_CONTENT });
  assert.match(prodSeo.title, /Two Cats by Suprita Chatterjee/);
  assert.match(prodSeo.title, /₹250/);
  assert.equal(prodSeo.ogType, 'product');
  assert.equal(prodSeo.jsonLd['@graph'][0]['@type'], 'Product');
  assert.equal(prodSeo.jsonLd['@graph'][0].offers.priceCurrency, 'INR');
  assert.equal(prodSeo.jsonLd['@graph'][0].offers.price, '250');
  assert.equal(prodSeo.jsonLd['@graph'][0].offers.availability, 'https://schema.org/InStock');
  assert.equal(prodSeo.jsonLd['@graph'][0].offers.shippingDetails.shippingRate.value, '40');
  assert.equal(prodSeo.jsonLd['@graph'][1]['@type'], 'BreadcrumbList');

  const artistSeo = buildRouteSEO({ page: 'artist', id: 'suprita-chatterjee', products: sampleProducts, artists: sampleArtists, content: DEFAULT_CONTENT });
  assert.match(artistSeo.title, /Suprita Chatterjee/);
  assert.equal(artistSeo.ogType, 'profile');
  assert.equal(artistSeo.jsonLd['@graph'][0]['@type'], 'ProfilePage');
  assert.deepEqual(artistSeo.jsonLd['@graph'][0].mainEntity.sameAs, ['https://instagram.com/suprita']);

  const contactSeo = buildRouteSEO({ page: 'info', id: 'contact', content: DEFAULT_CONTENT });
  assert.equal(contactSeo.jsonLd['@graph'][0]['@type'], 'ContactPage');

  for (const priv of ['admin', 'account', 'checkout']) {
    const s = buildRouteSEO({ page: priv });
    assert.equal(s.robots, 'noindex, nofollow');
    assert.equal(s.jsonLd, null);
  }
});

test('applyRouteSEO updates head tags safely and escapes closing script tags in JSON-LD', () => {
  const { document } = parseHTML('<!doctype html><html><head><title>Init</title><meta name="description" content=""><meta property="og:image" content=""></head><body></body></html>');
  const injectedProduct = { id: 'xss', title: 'Art </script><script>alert(1)</script>', artist: 'Tester', price: 199, stock: 1, visible: true, images: ['assets/artwork-3.jpg'] };
  applyRouteSEO({ page: 'product', id: 'xss', products: [injectedProduct], content: DEFAULT_CONTENT }, document);

  assert.match(document.title, /Art <\/script>/);
  assert.equal(document.head.querySelector('link[rel="canonical"]').getAttribute('href'), `${SITE_ORIGIN}/`);
  assert.equal(document.head.querySelector('meta[property="og:image"]').getAttribute('content'), `${SITE_ORIGIN}/assets/artwork-3.jpg`);
  const jsonLdText = document.getElementById('seo-jsonld-dynamic').textContent;
  assert(!jsonLdText.includes('</script>'), 'JSON-LD must escape closing script tags');
  assert.match(jsonLdText, /\\u003c\/script>/);
});

test('static crawl files and HTML metadata are properly configured for hehe.cafe', () => {
  const robots = readFileSync(new URL('../frontend/robots.txt', import.meta.url), 'utf8');
  assert.match(robots, /Sitemap:\s*https:\/\/hehe\.cafe\/sitemap\.xml/);
  assert.match(robots, /Disallow:\s*\/admin\.html/);
  assert.match(robots, /User-agent:\s*OAI-SearchBot/);
  assert.match(robots, /User-agent:\s*PerplexityBot/);

  const llms = readFileSync(new URL('../frontend/llms.txt', import.meta.url), 'utf8');
  assert.match(llms, /handmade art gifting/i);
  assert.match(llms, /https:\/\/hehe\.cafe\/sitemap\.xml/);

  const sitemap = readFileSync(new URL('../frontend/sitemap.xml', import.meta.url), 'utf8');
  assert.match(sitemap, /<loc>https:\/\/hehe\.cafe\/<\/loc>/);
  assert(!sitemap.includes('#'), 'sitemap must not contain fragment URLs');

  const manifest = JSON.parse(readFileSync(new URL('../frontend/manifest.webmanifest', import.meta.url), 'utf8'));
  assert.equal(manifest.short_name, 'hehe.cafe');

  const indexHtml = readFileSync(new URL('../frontend/index.html', import.meta.url), 'utf8');
  assert.match(indexHtml, /<html lang="en-IN">/);
  assert.match(indexHtml, /<link rel="canonical" href="https:\/\/hehe\.cafe\/">/);
  assert.match(indexHtml, /<link rel="alternate" hreflang="en-IN" href="https:\/\/hehe\.cafe\/">/);
  assert.match(indexHtml, /<link rel="alternate" hreflang="x-default" href="https:\/\/hehe\.cafe\/">/);
  assert.match(indexHtml, /rel="alternate" type="text\/plain" title="LLMs Guide" href="\/llms\.txt"/);
  assert.match(indexHtml, /http-equiv="Content-Security-Policy"/);
  assert.match(indexHtml, /<meta name="googlebot" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">/);
  assert.match(indexHtml, /<meta name="keywords"/);
  assert.match(indexHtml, /<meta name="geo\.region" content="IN-KL">/);
  assert.match(indexHtml, /<meta property="og:title"/);
  assert.match(indexHtml, /<meta property="og:image:secure_url"/);
  assert.match(indexHtml, /<meta name="twitter:card"/);
  assert.match(indexHtml, /hasMerchantReturnPolicy/);
  assert.match(indexHtml, /knowsAbout/);
  assert.match(indexHtml, /FAQPage/);
  assert.match(indexHtml, /<noscript>/);
  assert.match(indexHtml, /id="seo-jsonld-base"/);

  const shopHtml = readFileSync(new URL('../frontend/shop.html', import.meta.url), 'utf8');
  assert.match(shopHtml, /content="noindex, follow"/);

  const adminHtml = readFileSync(new URL('../frontend/admin.html', import.meta.url), 'utf8');
  const checkoutHtml = readFileSync(new URL('../frontend/checkout.html', import.meta.url), 'utf8');
  assert.match(adminHtml, /content="noindex, nofollow"/);
  assert.match(checkoutHtml, /content="noindex, nofollow"/);
});

test('Phase 1 SEO supports Review/AggregateRating, content.seo overrides, path URLs, missing-route noindex, and branded shareURL', () => {
  const sampleProducts = [
    { id: 'p1', title: 'Two Cats', artist: 'Suprita Chatterjee', productType: 'Fridge Magnet', price: 250, stock: 1, visible: true, images: ['assets/artwork-1.jpg'] }
  ];
  const sampleArtists = [
    { id: 'suprita-chatterjee', name: 'Suprita Chatterjee', oneLiner: 'Tiny worlds', coverImage: 'assets/artwork-1.jpg' }
  ];
  const customContent = {
    ...DEFAULT_CONTENT,
    seo: {
      homeTitle: 'Custom Studio Title',
      homeDescription: 'Custom Studio Description',
      keywords: 'clay magnets india, custom art prints',
      twitterHandle: '@hehecafe',
      googleSiteVerification: 'verify-token-123'
    }
  };
  const homeSeo = buildRouteSEO({
    page: 'home',
    products: sampleProducts,
    artists: sampleArtists,
    content: customContent,
    reviews: [
      { id: 'rev1', rating: 5, comment: 'Lovely craftsmanship', authorName: 'Ananya' },
      { id: 'rev2', rating: 4, comment: 'Great print', authorName: 'Rohan' }
    ]
  });
  assert.equal(homeSeo.title, 'Custom Studio Title');
  assert.equal(homeSeo.description, 'Custom Studio Description');
  assert.equal(homeSeo.keywords, 'clay magnets india, custom art prints');
  assert.equal(homeSeo.twitterHandle, '@hehecafe');
  assert.equal(homeSeo.googleSiteVerification, 'verify-token-123');
  assert.equal(homeSeo.jsonLd.aggregateRating.ratingValue, '4.5');
  assert.equal(homeSeo.jsonLd.aggregateRating.reviewCount, '2');
  assert.equal(homeSeo.jsonLd.review.length, 2);

  const prodPathSeo = buildRouteSEO({
    page: 'product',
    id: 'p1',
    products: sampleProducts,
    artists: sampleArtists,
    content: customContent,
    usePathUrl: true
  });
  assert.equal(prodPathSeo.canonical, `${SITE_ORIGIN}/product/p1`);
  const offer = prodPathSeo.jsonLd['@graph'][0].offers;
  assert.equal(offer.itemCondition, 'https://schema.org/NewCondition');
  assert.match(offer.priceValidUntil, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(offer.shippingDetails.deliveryTime.transitTime.unitCode, 'DAY');
  assert.equal(offer.hasMerchantReturnPolicy.merchantReturnDays, 7);
  assert.equal(prodPathSeo.productMeta.brand, 'hehe.cafe');
  assert.equal(prodPathSeo.productMeta.twitterData1, '₹250');

  const { document: doc2 } = parseHTML('<!doctype html><html><head><title>Init</title></head><body></body></html>');
  applyRouteSEO({ page: 'product', id: 'p1', products: sampleProducts, artists: sampleArtists, content: customContent, usePathUrl: true }, doc2);
  assert.equal(doc2.head.querySelector('meta[property="product:price:amount"]').getAttribute('content'), '250');
  assert.equal(doc2.head.querySelector('meta[name="twitter:site"]').getAttribute('content'), '@hehecafe');
  assert.equal(doc2.head.querySelector('meta[name="google-site-verification"]').getAttribute('content'), 'verify-token-123');
  assert.equal(doc2.head.querySelector('link[rel="alternate"][hreflang="en-IN"]').getAttribute('href'), `${SITE_ORIGIN}/product/p1`);

  applyRouteSEO({ page: 'home', products: sampleProducts, artists: sampleArtists, content: customContent }, doc2);
  assert.equal(doc2.head.querySelector('meta[property="product:price:amount"]'), null);
  assert.equal(doc2.head.querySelector('meta[name="twitter:label1"]'), null);

  const artistPathSeo = buildRouteSEO({
    page: 'artist',
    id: 'suprita-chatterjee',
    products: sampleProducts,
    artists: sampleArtists,
    content: customContent,
    usePathUrl: true
  });
  assert.equal(artistPathSeo.canonical, `${SITE_ORIGIN}/artist/suprita-chatterjee`);

  assert.equal(buildRouteSEO({ page: 'product', id: 'missing-id', products: sampleProducts, content: customContent }).robots, 'noindex, nofollow');
  assert.equal(buildRouteSEO({ page: 'unknown-slug', products: sampleProducts, content: customContent }).robots, 'noindex, nofollow');

  assert.equal(shareURL('artist', 'suprita-chatterjee', { shareOrigin: 'https://share.hehe.cafe/' }), 'https://share.hehe.cafe/share/artist/suprita-chatterjee');
  assert.equal(shareURL('product', 'p1', { shareOrigin: 'https://share.hehe.cafe' }), 'https://share.hehe.cafe/share/product/p1');
  assert.equal(shareURL('artist', 'suprita-chatterjee'), 'https://hehe.cafe/#artist/suprita-chatterjee');
  assert.equal(shareURL('product', 'p1'), 'https://hehe.cafe/#product/p1');
});

test('Phase 2 rigorous SEO & AEO: image sitemap, Merchant feed XML, llms-full.txt, static pages, guides, and IndexNow', () => {
  const sampleStore = {
    products: {
      p1: {
        id: 'p1',
        refNumber: '610001',
        title: 'Two Cats Magnet </script>',
        artist: 'Suprita Chatterjee',
        productType: 'Clay Magnet',
        material: 'Air-dry clay & gouache',
        price: 350,
        stock: 2,
        visible: true,
        images: ['assets/artwork-1.jpg', 'https://iili.io/ofJ6Nr7.jpg'],
        description: 'Hand-sculpted clay magnet in a meadow frame.'
      },
      p2: { id: 'p2', title: 'Hidden Work', artist: 'Hidden', price: 200, visible: false }
    },
    artists: [
      { id: 'suprita-chatterjee', name: 'Suprita Chatterjee', style: 'Clay & Watercolor', oneLiner: 'Tiny sculpted worlds.', coverImage: 'assets/artwork-1.jpg' }
    ]
  };

  const sitemap = renderSitemapXml({ publicStore: sampleStore, siteOrigin: 'https://hehe.cafe' });
  assert.match(sitemap, /xmlns:image="http:\/\/www\.google\.com\/schemas\/sitemap-image\/1\.1"/);
  assert.match(sitemap, /<image:image>/);
  assert.match(sitemap, /https:\/\/hehe\.cafe\/handmade-art-gifts-india\.html/);
  assert.match(sitemap, /https:\/\/hehe\.cafe\/clay-fridge-magnets-india\.html/);
  assert.match(sitemap, /https:\/\/hehe\.cafe\/miniature-paintings-india\.html/);
  assert.doesNotMatch(sitemap, /product\/p2/);

  const urls = extractSitemapUrls(sitemap);
  assert(urls.includes('https://hehe.cafe/product/p1'));
  assert(urls.includes('https://hehe.cafe/handmade-art-gifts-india.html'));

  const feedXml = renderMerchantFeedXml({ publicStore: sampleStore, siteOrigin: 'https://hehe.cafe' });
  assert.match(feedXml, /<g:id>p1<\/g:id>/);
  assert.match(feedXml, /<g:price>350\.00 INR<\/g:price>/);
  assert.match(feedXml, /<g:availability>in_stock<\/g:availability>/);
  assert.match(feedXml, /<g:identifier_exists>no<\/g:identifier_exists>/);
  assert.match(feedXml, /<g:image_link>https:\/\/hehe\.cafe\/assets\/artwork-1\.jpg<\/g:image_link>/);
  assert.doesNotMatch(feedXml, /<g:id>p2<\/g:id>/);

  const llmsFull = renderLlmsFullTxt({ publicStore: sampleStore, siteOrigin: 'https://hehe.cafe' });
  assert.match(llmsFull, /Two Cats Magnet/);
  assert.match(llmsFull, /₹350 INR/);
  assert.match(llmsFull, /https:\/\/hehe\.cafe\/product\/p1/);
  assert.match(llmsFull, /https:\/\/hehe\.cafe\/artist\/suprita-chatterjee/);

  const prodHtml = renderProductStaticHtml({ product: sampleStore.products.p1, artist: sampleStore.artists[0], siteOrigin: 'https://hehe.cafe' });
  assert.match(prodHtml, /<meta property="og:type" content="product">/);
  assert.match(prodHtml, /\\u003c\/script\\u003e/);
  assert(!prodHtml.includes('Two Cats Magnet </script>'), 'raw closing script tag must not leak into HTML');

  const artistHtml = renderArtistStaticHtml({ artist: sampleStore.artists[0], slug: 'suprita-chatterjee', products: Object.values(sampleStore.products), siteOrigin: 'https://hehe.cafe' });
  assert.match(artistHtml, /<meta property="og:type" content="profile">/);
  assert.match(artistHtml, /Suprita Chatterjee/);

  const indexHtml = readFileSync(new URL('../frontend/index.html', import.meta.url), 'utf8');
  assert.match(indexHtml, /hasOfferCatalog/);
  assert.match(indexHtml, /SpeakableSpecification/);
  assert.match(indexHtml, /href="\/feed\.xml"/);
  assert.match(indexHtml, /href="\/llms-full\.txt"/);

  const llms = readFileSync(new URL('../frontend/llms.txt', import.meta.url), 'utf8');
  assert.match(llms, /https:\/\/hehe\.cafe\/llms-full\.txt/);
  assert.match(llms, /https:\/\/hehe\.cafe\/feed\.xml/);

  const indexNowKey = readFileSync(new URL('../frontend/hehe-cafe-indexnow-2026.txt', import.meta.url), 'utf8').trim();
  assert.equal(indexNowKey, 'hehe-cafe-indexnow-2026');

  for (const guideFile of ['handmade-art-gifts-india.html', 'clay-fridge-magnets-india.html', 'miniature-paintings-india.html']) {
    const html = readFileSync(new URL(`../frontend/${guideFile}`, import.meta.url), 'utf8');
    assert.match(html, new RegExp(`href="https://hehe\\.cafe/${guideFile.replace(/\./g, '\\.')}"`));
    assert.match(html, /SpeakableSpecification/);
    assert.match(html, /FAQPage/);
  }
});
