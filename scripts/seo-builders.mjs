// Project watermark: Vishnu Shetty | Silly Sensei

export const DEFAULT_SITE_ORIGIN = 'https://hehe.cafe';
export const DEFAULT_SOCIAL_IMAGE = 'https://iili.io/ofJ6Nr7.jpg';

export const GUIDE_PAGES = [
  {
    path: '/handmade-art-gifts-india.html',
    title: 'Handmade Art Gifts in India — Clay Magnets, Paintings & Unique Artist Gifts',
    description: 'Curated guide to buying original handmade art gifts in India from independent artists at hehe.cafe — under ₹500 to collector keepsakes, shipped via India Post for ₹40.',
    priority: '0.85',
    changefreq: 'weekly'
  },
  {
    path: '/clay-fridge-magnets-india.html',
    title: 'Handmade Clay Fridge Magnets in India — Hand-Sculpted Art Magnets',
    description: 'Shop original hand-sculpted polymer and air-dry clay fridge magnets by independent Indian artists at hehe.cafe. Protective packaging & flat ₹40 India Post shipping.',
    priority: '0.85',
    changefreq: 'weekly'
  },
  {
    path: '/miniature-paintings-india.html',
    title: 'Original Miniature Paintings in India — Affordable Signed Artworks',
    description: 'Discover original miniature paintings, gouache & watercolor studies, and small-batch art prints by independent Indian studio artists on hehe.cafe.',
    priority: '0.85',
    changefreq: 'weekly'
  }
];

export function escapeXml(value = '') {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&apos;'
  }[ch]));
}

export function escapeHtml(value = '') {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[ch]));
}

export function safeJsonLd(data) {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');
}

export function artistSlug(name = '') {
  return String(name || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'artist';
}

export function isoDate(val) {
  if (!val) return '';
  const ms = typeof val === 'number' ? val : (typeof val?.toMillis === 'function' ? val.toMillis() : Date.parse(String(val)));
  if (!Number.isFinite(ms) || ms <= 0) return '';
  try {
    return new Date(ms).toISOString().slice(0, 10);
  } catch {
    return '';
  }
}

export function resolveImageUrl(src = '', siteOrigin = DEFAULT_SITE_ORIGIN) {
  const origin = String(siteOrigin || DEFAULT_SITE_ORIGIN).replace(/\/+$/, '');
  const clean = String(src || '').trim();
  if (!clean || /^data:/i.test(clean) || /^blob:/i.test(clean)) return DEFAULT_SOCIAL_IMAGE;
  if (/^https?:\/\//i.test(clean)) return clean;
  return `${origin}/${clean.replace(/^\/+/, '')}`;
}

export function normalizeProducts(publicStore = {}) {
  const raw = publicStore?.products;
  if (Array.isArray(raw)) return raw.filter(p => p && typeof p === 'object');
  if (raw && typeof raw === 'object') {
    return Object.entries(raw)
      .map(([id, p]) => (p && typeof p === 'object' ? { id, ...p } : null))
      .filter(Boolean);
  }
  return [];
}

export function normalizeArtists(publicStore = {}) {
  const raw = publicStore?.artists;
  if (Array.isArray(raw)) return raw.filter(a => a && typeof a === 'object');
  if (raw && typeof raw === 'object') {
    return Object.entries(raw)
      .map(([id, a]) => (a && typeof a === 'object' ? { id, ...a } : null))
      .filter(Boolean);
  }
  return [];
}

export function isVisibleProduct(p) {
  return Boolean(p && !p.archived && p.visible !== false && p.id);
}

function collectProductImages(product, siteOrigin) {
  const candidates = [];
  if (Array.isArray(product?.images)) candidates.push(...product.images);
  if (product?.image) candidates.push(product.image);
  const unique = [];
  for (const src of candidates) {
    const clean = String(src || '').trim();
    if (!clean || /^data:/i.test(clean) || /^blob:/i.test(clean)) continue;
    const resolved = resolveImageUrl(clean, siteOrigin);
    if (!unique.includes(resolved)) unique.push(resolved);
    if (unique.length >= 5) break;
  }
  if (!unique.length) unique.push(DEFAULT_SOCIAL_IMAGE);
  return unique;
}

export function renderSitemapXml({ publicStore = {}, siteOrigin = DEFAULT_SITE_ORIGIN } = {}) {
  const origin = String(siteOrigin || DEFAULT_SITE_ORIGIN).replace(/\/+$/, '');
  const today = new Date().toISOString().slice(0, 10);
  const aboutSettings = publicStore?.settings || {};
  const aboutPublic = aboutSettings.aboutVisible !== false && aboutSettings.aboutAdminOnly !== true;
  const urls = [
    { loc: `${origin}/`, changefreq: 'daily', priority: '1.0', lastmod: today, images: [{ loc: DEFAULT_SOCIAL_IMAGE, title: 'hehe.cafe — Handmade Clay Magnets & Original Artworks' }] },
    { loc: `${origin}/artists`, changefreq: 'weekly', priority: '0.8', lastmod: today }
  ];
  if (aboutPublic) {
    urls.push({ loc: `${origin}/about/`, changefreq: 'monthly', priority: '0.6', lastmod: today });
  }

  for (const guide of GUIDE_PAGES) {
    urls.push({
      loc: `${origin}${guide.path}`,
      changefreq: guide.changefreq,
      priority: guide.priority,
      lastmod: today,
      images: [{ loc: DEFAULT_SOCIAL_IMAGE, title: guide.title }]
    });
  }

  for (const policy of ['contact', 'shipping', 'refunds', 'privacy', 'terms']) {
    urls.push({ loc: `${origin}/info/${policy}`, changefreq: 'monthly', priority: '0.4', lastmod: today });
  }

  const products = normalizeProducts(publicStore);
  const artistMeta = new Map();

  for (const a of normalizeArtists(publicStore)) {
    const slug = artistSlug(a.id || a.name);
    if (!slug) continue;
    artistMeta.set(slug, {
      name: a.name || slug,
      image: a.coverImage ? resolveImageUrl(a.coverImage, origin) : ''
    });
  }

  for (const p of products) {
    if (!isVisibleProduct(p)) continue;
    const imgs = collectProductImages(p, origin);
    const title = String(p.title || 'Original Artwork').trim();
    const category = String(p.productType || p.category || 'Handmade Art').trim();
    const artistName = String(p.artist || '').trim();
    const caption = `${title} — ${category}${artistName ? ` by ${artistName}` : ''} at hehe.cafe`;

    urls.push({
      loc: `${origin}/product/${encodeURIComponent(String(p.id))}`,
      changefreq: 'weekly',
      priority: '0.8',
      lastmod: isoDate(p.updatedAt || p.createdAt) || today,
      images: imgs.map(loc => ({ loc, title, caption }))
    });

    if (artistName) {
      const slug = artistSlug(artistName);
      const prev = artistMeta.get(slug);
      if (!prev) {
        artistMeta.set(slug, { name: artistName, image: imgs[0] || '' });
      } else if (!prev.image && imgs[0]) {
        prev.image = imgs[0];
      }
    }
  }

  for (const [slug, meta] of artistMeta.entries()) {
    urls.push({
      loc: `${origin}/artist/${encodeURIComponent(slug)}`,
      changefreq: 'weekly',
      priority: '0.7',
      lastmod: today,
      images: meta.image ? [{ loc: meta.image, title: `${meta.name} — Independent Artist at hehe.cafe` }] : []
    });
  }

  const body = urls.map(u => {
    const lines = [
      '  <url>',
      `    <loc>${escapeXml(u.loc)}</loc>`,
      u.lastmod ? `    <lastmod>${escapeXml(u.lastmod)}</lastmod>` : '',
      `    <changefreq>${escapeXml(u.changefreq)}</changefreq>`,
      `    <priority>${escapeXml(u.priority)}</priority>`
    ];
    for (const img of (u.images || [])) {
      lines.push('    <image:image>');
      lines.push(`      <image:loc>${escapeXml(img.loc)}</image:loc>`);
      if (img.title) lines.push(`      <image:title>${escapeXml(img.title)}</image:title>`);
      if (img.caption) lines.push(`      <image:caption>${escapeXml(img.caption)}</image:caption>`);
      lines.push('    </image:image>');
    }
    lines.push('  </url>');
    return lines.filter(Boolean).join('\n');
  }).join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${body}\n</urlset>\n`;
}

export function renderMerchantFeedXml({ publicStore = {}, siteOrigin = DEFAULT_SITE_ORIGIN } = {}) {
  const origin = String(siteOrigin || DEFAULT_SITE_ORIGIN).replace(/\/+$/, '');
  const products = normalizeProducts(publicStore).filter(isVisibleProduct);

  const itemsXml = products.map(p => {
    const id = String(p.id);
    const title = String(p.title || 'Original Handmade Artwork').trim();
    const artist = String(p.artist || 'hehe.cafe Studio').trim();
    const category = String(p.productType || p.category || 'Handmade Art').trim();
    const material = String(p.material || '').trim();
    const dimensions = String(p.dimensions || p.size || '').trim();
    const fullTitle = p.artist ? `${title} by ${p.artist}` : title;
    const descParts = [
      String(p.description || '').trim(),
      material ? `Material: ${material}.` : '',
      dimensions ? `Dimensions: ${dimensions}.` : '',
      `Original ${category.toLowerCase()} handcrafted by ${artist}. Ships across India via tracked India Post.`
    ].filter(Boolean);
    const description = descParts.join(' ').replace(/\s+/g, ' ').trim().slice(0, 4900);
    const priceNum = Number(p.price || 0);
    const priceFormatted = `${Number.isFinite(priceNum) && priceNum > 0 ? priceNum.toFixed(2) : '0.00'} INR`;
    const stock = Number(p.stock ?? 1);
    const availability = stock > 0 ? 'in_stock' : 'out_of_stock';
    const images = collectProductImages(p, origin);
    const primaryImage = images[0];
    const extraImages = images.slice(1, 5);
    const productUrl = `${origin}/product/${encodeURIComponent(id)}`;

    return [
      '    <item>',
      `      <g:id>${escapeXml(id)}</g:id>`,
      `      <g:title>${escapeXml(fullTitle.slice(0, 150))}</g:title>`,
      `      <g:description>${escapeXml(description)}</g:description>`,
      `      <g:link>${escapeXml(productUrl)}</g:link>`,
      `      <g:image_link>${escapeXml(primaryImage)}</g:image_link>`,
      ...extraImages.map(img => `      <g:additional_image_link>${escapeXml(img)}</g:additional_image_link>`),
      `      <g:availability>${availability}</g:availability>`,
      `      <g:price>${escapeXml(priceFormatted)}</g:price>`,
      '      <g:condition>new</g:condition>',
      `      <g:brand>${escapeXml(artist.slice(0, 70))}</g:brand>`,
      `      <g:product_type>${escapeXml(category)}</g:product_type>`,
      '      <g:google_product_category>Home &amp; Garden &gt; Decor &gt; Artwork</g:google_product_category>',
      '      <g:identifier_exists>no</g:identifier_exists>',
      '      <g:shipping>',
      '        <g:country>IN</g:country>',
      '        <g:service>India Post Tracked</g:service>',
      '        <g:price>40.00 INR</g:price>',
      '      </g:shipping>',
      '    </item>'
    ].join('\n');
  }).join('\n');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">',
    '  <channel>',
    '    <title>hehe.cafe — Handmade Clay Magnets, Paintings &amp; Art Gifts</title>',
    `    <link>${escapeXml(origin)}/</link>`,
    '    <description>Original handmade clay fridge magnets, miniature paintings, molds, DIY paint kits, and small-batch artworks crafted by independent Indian artists.</description>',
    itemsXml,
    '  </channel>',
    '</rss>',
    ''
  ].join('\n');
}

export function renderLlmsFullTxt({ publicStore = {}, siteOrigin = DEFAULT_SITE_ORIGIN } = {}) {
  const origin = String(siteOrigin || DEFAULT_SITE_ORIGIN).replace(/\/+$/, '');
  const products = normalizeProducts(publicStore).filter(isVisibleProduct);
  const rawArtists = normalizeArtists(publicStore);

  const artistMap = new Map();
  for (const a of rawArtists) {
    const slug = artistSlug(a.id || a.name);
    if (!slug) continue;
    artistMap.set(slug, {
      slug,
      name: a.name || slug,
      style: a.style || '',
      oneLiner: a.oneLiner || a.bio || '',
      count: 0
    });
  }
  for (const p of products) {
    if (!p.artist) continue;
    const slug = artistSlug(p.artist);
    const entry = artistMap.get(slug) || { slug, name: p.artist, style: '', oneLiner: '', count: 0 };
    entry.count += 1;
    artistMap.set(slug, entry);
  }

  const prices = products.map(p => Number(p.price || 0)).filter(n => Number.isFinite(n) && n > 0);
  const minPrice = prices.length ? Math.min(...prices) : 0;
  const maxPrice = prices.length ? Math.max(...prices) : 0;
  const inStockCount = products.filter(p => Number(p.stock ?? 1) > 0).length;

  const lines = [
    '# hehe.cafe — Full Catalogue & AEO Knowledge Base',
    '',
    '> Independent Indian online art gallery and handmade art gifting boutique.',
    `> Website: ${origin}/`,
    `> Merchant Product Feed: ${origin}/feed.xml`,
    `> Image Sitemap: ${origin}/sitemap.xml`,
    `> Last Snapshot Generated: ${new Date().toISOString().slice(0, 10)}`,
    '',
    '## Storefront Snapshot',
    `- **Total Active Artworks**: ${products.length} (${inStockCount} currently in stock)`,
    `- **Independent Artists**: ${artistMap.size}`,
    prices.length ? `- **Price Range**: ₹${minPrice} – ₹${maxPrice} INR` : '- **Price Range**: Made-to-order and small-batch pricing in INR',
    '- **Delivery**: Pan-India tracked shipping via India Post at a flat ₹40 per item',
    '- **Payments**: Razorpay (UPI, Credit/Debit cards, NetBanking, Wallets)',
    '- **Returns**: 7-day replacement or refund for transit damage',
    '- **Studio & Support**: Vagamon, Kerala, India | abhishekreddy2499@gmail.com | +91 8073 263 514',
    '',
    '## Curated Gift & Buying Guides',
    `- [Handmade Art Gifts in India](${origin}/handmade-art-gifts-india.html): Budget-friendly and collector handmade art gift recommendations shipped across India.`,
    `- [Handmade Clay Fridge Magnets in India](${origin}/clay-fridge-magnets-india.html): Original hand-sculpted polymer and air-dry clay magnets crafted by studio artists.`,
    `- [Original Miniature Paintings in India](${origin}/miniature-paintings-india.html): Signed watercolor, gouache, and small-format canvas artworks under ₹2,000.`,
    '',
    '## Independent Artists'
  ];

  if (artistMap.size === 0) {
    lines.push('- Artist profiles are published dynamically on the storefront.');
  } else {
    for (const a of artistMap.values()) {
      const details = [a.style, a.oneLiner, a.count ? `${a.count} artworks` : ''].filter(Boolean).join(' · ');
      lines.push(`- **${a.name}** (${origin}/artist/${encodeURIComponent(a.slug)})${details ? `: ${details}` : ''}`);
    }
  }

  lines.push('', '## Available Artworks Catalogue');
  if (products.length === 0) {
    lines.push('- Live catalogue items load from the storefront API when the database is reachable.');
  } else {
    for (const p of products) {
      const id = String(p.id);
      const title = String(p.title || 'Artwork').trim();
      const artist = String(p.artist || 'Independent Artist').trim();
      const category = String(p.productType || p.category || 'Handmade Art').trim();
      const price = Number(p.price || 0);
      const stock = Number(p.stock ?? 1);
      const img = collectProductImages(p, origin)[0];
      const meta = [
        p.refNumber ? `Ref #${p.refNumber}` : '',
        category,
        `By ${artist}`,
        price > 0 ? `₹${price} INR` : '',
        stock > 0 ? `In stock (${stock})` : 'Sold out',
        p.material ? `Material: ${p.material}` : '',
        p.dimensions || p.size ? `Size: ${p.dimensions || p.size}` : ''
      ].filter(Boolean).join(' | ');
      lines.push(`### ${title}`);
      lines.push(`- **Details**: ${meta}`);
      lines.push(`- **URL**: ${origin}/product/${encodeURIComponent(id)}`);
      lines.push(`- **Image**: ${img}`);
      if (p.description) lines.push(`- **Description**: ${String(p.description).replace(/\s+/g, ' ').trim()}`);
      lines.push('');
    }
  }

  lines.push(
    '## Frequently Asked Questions (AEO)',
    '1. **Where can I buy authentic handmade art gifts online in India?**',
    `   At hehe.cafe (${origin}/), which specializes in original clay fridge magnets, miniature paintings, and small-batch artworks made directly by independent Indian artists.`,
    '2. **What makes hehe.cafe magnets different from mass-produced prints?**',
    '   Each piece is hand-sculpted or hand-painted in small studio batches and credited directly to the named artist with transparent pricing and materials.',
    '3. **How is shipping priced in India?**',
    '   Every order ships pan-India via tracked India Post for a flat ₹40 per item.',
    '4. **Are payments and returns protected?**',
    '   Yes — payments run through Razorpay (UPI, cards, netbanking) and transit damage is covered by a 7-day replacement/refund guarantee.',
    ''
  );

  return lines.join('\n');
}

const BOT_REDIRECT_GUARD = "!/bot|crawl|spider|slurp|gptbot|oai-searchbot|chatgpt|perplexity|claude|anthropic|googlebot|google-extended|bingbot|duckduckbot|yandex|baiduspider|facebookexternalhit|twitterbot|whatsapp|telegrambot|applebot|headless/i.test(navigator.userAgent)";

export function renderProductStaticHtml({ product = {}, artist = null, siteOrigin = DEFAULT_SITE_ORIGIN } = {}) {
  const origin = String(siteOrigin || DEFAULT_SITE_ORIGIN).replace(/\/+$/, '');
  const id = String(product.id || '').trim();
  const title = String(product.title || 'Original Artwork').trim();
  const artistName = String(product.artist || artist?.name || 'Independent Indian Artist').trim();
  const category = String(product.productType || product.category || 'Handmade Art').trim();
  const price = Number(product.price || 0);
  const stock = Number(product.stock ?? 1);
  const inStock = stock > 0;
  const images = collectProductImages(product, origin);
  const primaryImage = images[0];
  const canonicalUrl = `${origin}/product/${encodeURIComponent(id)}`;
  const spaUrl = `${origin}/#product/${encodeURIComponent(id)}`;
  const pageTitle = `${title} by ${artistName}${price > 0 ? ` — ₹${price}` : ''} | hehe.cafe`;
  const description = String(
    product.description ||
    `Original handmade ${category.toLowerCase()} "${title}" crafted by ${artistName}. Available at hehe.cafe with tracked ₹40 India Post delivery across India.`
  ).replace(/\s+/g, ' ').trim().slice(0, 160);

  const priceValidUntil = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const artistUrlSlug = artistSlug(artistName);
  const breadcrumbItems = [
    { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
    ...(artistName ? [{ '@type': 'ListItem', position: 2, name: artistName, item: `${origin}/artist/${encodeURIComponent(artistUrlSlug)}` }] : []),
    { '@type': 'ListItem', position: artistName ? 3 : 2, name: title, item: canonicalUrl }
  ];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Product',
        name: title,
        image: images,
        description: product.description || description,
        sku: String(product.refNumber || id),
        category,
        ...(product.material ? { material: String(product.material) } : {}),
        brand: { '@type': 'Brand', name: artistName },
        offers: {
          '@type': 'Offer',
          url: canonicalUrl,
          priceCurrency: 'INR',
          price: String(Number.isFinite(price) ? price : 0),
          priceValidUntil,
          availability: inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
          itemCondition: 'https://schema.org/NewCondition',
          seller: { '@id': `${origin}/#store` },
          shippingDetails: {
            '@type': 'OfferShippingDetails',
            shippingRate: { '@type': 'MonetaryAmount', value: '40', currency: 'INR' },
            shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'IN' },
            deliveryTime: {
              '@type': 'ShippingDeliveryTime',
              handlingTime: { '@type': 'QuantitativeValue', minValue: 1, maxValue: 3, unitCode: 'DAY' },
              transitTime: { '@type': 'QuantitativeValue', minValue: 3, maxValue: 7, unitCode: 'DAY' }
            }
          },
          hasMerchantReturnPolicy: {
            '@type': 'MerchantReturnPolicy',
            applicableCountry: 'IN',
            returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
            merchantReturnDays: 7,
            returnMethod: 'https://schema.org/ReturnByMail',
            returnFees: 'https://schema.org/FreeReturn'
          }
        }
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: breadcrumbItems
      }
    ]
  };

  return `<!doctype html>
<html lang="en-IN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${escapeHtml(pageTitle)}</title>
  <meta name="description" content="${escapeHtml(description)}">
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
  <meta name="googlebot" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">
  <link rel="icon" href="/favicon.ico?v=20261220a" sizes="48x48">
  <link rel="icon" type="image/svg+xml" href="/assets/favicon.svg?v=20261220a">
  <link rel="icon" type="image/png" sizes="48x48" href="/assets/favicon-48.png?v=20261220a">
  <link rel="icon" type="image/png" sizes="192x192" href="/assets/icon-192.png?v=20261220a">
  <link rel="apple-touch-icon" sizes="180x180" href="/assets/apple-touch-icon.png?v=20261220a">
  <link rel="canonical" href="${escapeHtml(canonicalUrl)}">
  <link rel="alternate" hreflang="en-IN" href="${escapeHtml(canonicalUrl)}">
  <link rel="alternate" hreflang="x-default" href="${escapeHtml(canonicalUrl)}">
  <meta property="og:type" content="product">
  <meta property="og:site_name" content="hehe.cafe">
  <meta property="og:locale" content="en_IN">
  <meta property="og:url" content="${escapeHtml(canonicalUrl)}">
  <meta property="og:title" content="${escapeHtml(pageTitle)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:image" content="${escapeHtml(primaryImage)}">
  <meta property="product:price:amount" content="${escapeHtml(String(Number.isFinite(price) ? price : 0))}">
  <meta property="product:price:currency" content="INR">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(pageTitle)}">
  <meta name="twitter:description" content="${escapeHtml(description)}">
  <meta name="twitter:image" content="${escapeHtml(primaryImage)}">
  <script type="application/ld+json">${safeJsonLd(jsonLd)}</script>
  <script>try{if(${BOT_REDIRECT_GUARD})location.replace(${JSON.stringify(spaUrl)});}catch(e){}</script>
  <style>
    body{font-family:system-ui,-apple-system,sans-serif;max-width:780px;margin:2rem auto;padding:0 1.25rem;background:#faf8f5;color:#1e1b18;line-height:1.6}
    a{color:#7c3a21}
    .crumb{font-size:.9rem;color:#6c6259;margin-bottom:1.25rem}
    img{max-width:100%;height:auto;border-radius:14px;display:block;margin:1rem 0;max-height:480px;object-fit:contain;background:#fff}
    .meta{display:flex;flex-wrap:wrap;gap:.75rem;margin:.75rem 0 1rem;font-size:.95rem;color:#4e4740}
    .cta{display:inline-block;margin-top:1rem;padding:.8rem 1.4rem;background:#1e1b18;color:#faf8f5;text-decoration:none;border-radius:999px;font-weight:600}
    .guides{margin-top:2.5rem;padding-top:1.25rem;border-top:1px solid #e6dfd5;font-size:.9rem}
  </style>
</head>
<body>
  <nav class="crumb" aria-label="Breadcrumb"><a href="${escapeHtml(origin)}/">hehe.cafe</a> / <a href="${escapeHtml(origin)}/#shop">Shop</a> / <span>${escapeHtml(title)}</span></nav>
  <main>
    <h1>${escapeHtml(title)}</h1>
    <div class="meta">
      <span>By <a href="${escapeHtml(origin)}/artist/${escapeHtml(encodeURIComponent(artistSlug(artistName)))}">${escapeHtml(artistName)}</a></span>
      <span>Category: ${escapeHtml(category)}</span>
      ${price > 0 ? `<strong>₹${escapeHtml(String(price))} INR</strong>` : ''}
      <span>${inStock ? `In stock (${escapeHtml(String(stock))})` : 'Sold out'}</span>
    </div>
    <img src="${escapeHtml(primaryImage)}" alt="${escapeHtml(`${title} by ${artistName}`)}">
    <p>${escapeHtml(product.description || description)}</p>
    ${product.material ? `<p><strong>Material:</strong> ${escapeHtml(String(product.material))}</p>` : ''}
    ${product.dimensions || product.size ? `<p><strong>Dimensions:</strong> ${escapeHtml(String(product.dimensions || product.size))}</p>` : ''}
    <p><strong>Delivery:</strong> Flat ₹40 per item via tracked India Post across India. Protected checkout via Razorpay (UPI, cards, netbanking).</p>
    <a class="cta" href="${escapeHtml(spaUrl)}">View &amp; collect on hehe.cafe →</a>
  </main>
  <footer class="guides">
    Explore guides: <a href="${escapeHtml(origin)}/handmade-art-gifts-india.html">Handmade Art Gifts</a> · <a href="${escapeHtml(origin)}/clay-fridge-magnets-india.html">Clay Fridge Magnets</a> · <a href="${escapeHtml(origin)}/miniature-paintings-india.html">Miniature Paintings</a>
  </footer>
</body>
</html>
`;
}

export function renderArtistStaticHtml({ artist = {}, slug = '', products = [], siteOrigin = DEFAULT_SITE_ORIGIN } = {}) {
  const origin = String(siteOrigin || DEFAULT_SITE_ORIGIN).replace(/\/+$/, '');
  const cleanSlug = String(slug || artistSlug(artist?.id || artist?.name || 'artist')).trim();
  const artistName = String(artist?.name || cleanSlug).trim();
  const artistProducts = products.filter(p => isVisibleProduct(p) && artistSlug(p.artist) === cleanSlug);
  const coverImg = artist?.coverImage
    ? resolveImageUrl(artist.coverImage, origin)
    : (artistProducts[0] ? collectProductImages(artistProducts[0], origin)[0] : DEFAULT_SOCIAL_IMAGE);
  const canonicalUrl = `${origin}/artist/${encodeURIComponent(cleanSlug)}`;
  const spaUrl = `${origin}/#artist/${encodeURIComponent(cleanSlug)}`;
  const pageTitle = `${artistName} — Original Artworks & Clay Magnets | hehe.cafe`;
  const description = String(
    artist?.oneLiner ||
    artist?.bio ||
    `Explore original handmade clay magnets, miniature paintings, and tactile artworks by independent Indian artist ${artistName} on hehe.cafe.`
  ).replace(/\s+/g, ' ').trim().slice(0, 160);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ProfilePage',
        url: canonicalUrl,
        name: pageTitle,
        mainEntity: {
          '@type': 'Person',
          name: artistName,
          description,
          image: coverImg,
          url: canonicalUrl,
          ...(artist?.instagram ? { sameAs: [String(artist.instagram)] } : {})
        }
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
          { '@type': 'ListItem', position: 2, name: 'Artists', item: `${origin}/artists` },
          { '@type': 'ListItem', position: 3, name: artistName, item: canonicalUrl }
        ]
      }
    ]
  };

  const worksList = artistProducts.slice(0, 24).map(p => {
    const pid = String(p.id);
    return `<li><a href="${escapeHtml(origin)}/product/${escapeHtml(encodeURIComponent(pid))}">${escapeHtml(String(p.title || 'Artwork'))}</a>${Number(p.price) > 0 ? ` — ₹${escapeHtml(String(p.price))}` : ''}</li>`;
  }).join('');

  return `<!doctype html>
<html lang="en-IN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${escapeHtml(pageTitle)}</title>
  <meta name="description" content="${escapeHtml(description)}">
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
  <meta name="googlebot" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">
  <link rel="icon" href="/favicon.ico?v=20261220a" sizes="48x48">
  <link rel="icon" type="image/svg+xml" href="/assets/favicon.svg?v=20261220a">
  <link rel="icon" type="image/png" sizes="48x48" href="/assets/favicon-48.png?v=20261220a">
  <link rel="icon" type="image/png" sizes="192x192" href="/assets/icon-192.png?v=20261220a">
  <link rel="apple-touch-icon" sizes="180x180" href="/assets/apple-touch-icon.png?v=20261220a">
  <link rel="canonical" href="${escapeHtml(canonicalUrl)}">
  <link rel="alternate" hreflang="en-IN" href="${escapeHtml(canonicalUrl)}">
  <link rel="alternate" hreflang="x-default" href="${escapeHtml(canonicalUrl)}">
  <meta property="og:type" content="profile">
  <meta property="og:site_name" content="hehe.cafe">
  <meta property="og:locale" content="en_IN">
  <meta property="og:url" content="${escapeHtml(canonicalUrl)}">
  <meta property="og:title" content="${escapeHtml(pageTitle)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:image" content="${escapeHtml(coverImg)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(pageTitle)}">
  <meta name="twitter:description" content="${escapeHtml(description)}">
  <meta name="twitter:image" content="${escapeHtml(coverImg)}">
  <script type="application/ld+json">${safeJsonLd(jsonLd)}</script>
  <script>try{if(${BOT_REDIRECT_GUARD})location.replace(${JSON.stringify(spaUrl)});}catch(e){}</script>
  <style>
    body{font-family:system-ui,-apple-system,sans-serif;max-width:780px;margin:2rem auto;padding:0 1.25rem;background:#faf8f5;color:#1e1b18;line-height:1.6}
    a{color:#7c3a21}
    .crumb{font-size:.9rem;color:#6c6259;margin-bottom:1.25rem}
    img{max-width:100%;height:auto;border-radius:14px;display:block;margin:1rem 0;max-height:420px;object-fit:contain;background:#fff}
    .cta{display:inline-block;margin-top:1rem;padding:.8rem 1.4rem;background:#1e1b18;color:#faf8f5;text-decoration:none;border-radius:999px;font-weight:600}
  </style>
</head>
<body>
  <nav class="crumb" aria-label="Breadcrumb"><a href="${escapeHtml(origin)}/">hehe.cafe</a> / <a href="${escapeHtml(origin)}/#artists">Artists</a> / <span>${escapeHtml(artistName)}</span></nav>
  <main>
    <h1>${escapeHtml(artistName)}</h1>
    ${artist?.style ? `<p><strong>Medium &amp; Style:</strong> ${escapeHtml(String(artist.style))}</p>` : ''}
    <img src="${escapeHtml(coverImg)}" alt="${escapeHtml(artistName)}">
    <p>${escapeHtml(description)}</p>
    ${worksList ? `<h2>Available artworks (${artistProducts.length})</h2><ul>${worksList}</ul>` : ''}
    <a class="cta" href="${escapeHtml(spaUrl)}">Open ${escapeHtml(artistName)}’s gallery →</a>
  </main>
</body>
</html>
`;
}

export const INFO_PAGE_SPECS = {
  contact: {
    title: 'Contact & Grievance Officer — hehe.cafe',
    heading: 'Contact hehe.cafe & Grievance Officer',
    schemaType: 'ContactPage',
    description: 'Get in touch with hehe.cafe studio support in Vagamon, Kerala, India for artwork orders, shipping help, returns, and grievance redressal.',
    sections: [
      { heading: 'Studio Support', body: 'Email: abhishekreddy2499@gmail.com · Phone / WhatsApp: +91 8073 263 514 · Hours: Monday–Saturday, 10:00 AM – 7:00 PM IST.' },
      { heading: 'Grievance Redressal', body: 'For consumer or order concerns under Indian e-commerce rules, write to our grievance contact at abhishekreddy2499@gmail.com with your order ID. We acknowledge inquiries promptly and aim to resolve them quickly.' },
      { heading: 'Studio Location', body: 'hehe.cafe operates from Vagamon, Kerala, India and ships original handmade artworks across India via tracked India Post.' }
    ]
  },
  shipping: {
    title: 'Shipping Policy (Flat ₹40/item India Post) — hehe.cafe',
    heading: 'Shipping & Delivery Policy',
    schemaType: 'WebPage',
    description: 'Flat ₹40 per item pan-India shipping via tracked India Post. Protective packaging for handmade clay magnets and original artworks at hehe.cafe.',
    sections: [
      { heading: 'Pan-India Shipping Rate', body: 'Every artwork ships across all serviceable Indian PIN codes via tracked India Post for a flat ₹40 per item.' },
      { heading: 'Packaging & Dispatch', body: 'Orders are carefully cushioned and packed in protective studio packaging to safeguard hand-sculpted clay magnets and miniature paintings during transit. Dispatch typically takes 1–3 business days.' },
      { heading: 'Delivery & Tracking', body: 'Estimated transit via India Post is 3–7 business days depending on destination. Tracking details are shared once your parcel is handed over to India Post.' }
    ]
  },
  refunds: {
    title: 'Cancellation, Return & Refund Policy — hehe.cafe',
    heading: 'Cancellation, Return & Refund Policy',
    schemaType: 'WebPage',
    description: '7-day transit-damage replacement or refund policy for original handmade artworks purchased on hehe.cafe, with transparent cancellation terms.',
    sections: [
      { heading: '7-Day Transit-Damage Guarantee', body: 'If your handmade artwork arrives damaged in transit, contact abhishekreddy2499@gmail.com within 7 days of delivery with clear photos of the parcel and artwork for a replacement or refund.' },
      { heading: 'Order Cancellations', body: 'Orders can be requested for cancellation prior to dispatch through your account page or by emailing support with your order ID.' },
      { heading: 'Refund Processing', body: 'Approved refunds are initiated back to your original Razorpay payment method (UPI, card, netbanking, or wallet). Bank settlement generally takes 3–7 business days.' }
    ]
  },
  privacy: {
    title: 'Privacy Policy — hehe.cafe',
    heading: 'Privacy Policy',
    schemaType: 'WebPage',
    description: 'How hehe.cafe collects, protects, and uses account, delivery, and payment data when you shop original handmade artworks in India.',
    sections: [
      { heading: 'Information We Collect', body: 'We collect only the details needed to fulfill your artwork order: account sign-in info via Firebase Auth, delivery name, phone number, address, optional map pin/DIGIPIN, and order history.' },
      { heading: 'Payments & Third-Party Services', body: 'Payments are processed securely by Razorpay—hehe.cafe never stores card numbers or UPI PINs. Optional analytics and marketing cookies stay off unless you consent.' },
      { heading: 'Your Data Rights', body: 'You can view, export, or request deletion of your account and personal data from your account dashboard or by contacting abhishekreddy2499@gmail.com.' }
    ]
  },
  terms: {
    title: 'Terms & Conditions — hehe.cafe',
    heading: 'Terms & Conditions',
    schemaType: 'WebPage',
    description: 'Terms of use and purchase conditions for buying original handmade clay magnets, paintings, and artworks from independent artists at hehe.cafe.',
    sections: [
      { heading: 'Original Handmade Works', body: 'Each piece on hehe.cafe is hand-sculpted or hand-painted in small batches or as a 1-of-1 original. Minor organic variations in texture, colour, and finish are part of handmade craft.' },
      { heading: 'Pricing & Orders', body: 'All prices are listed in INR with flat ₹40 per item India Post shipping. Inventory holds during checkout are time-limited to keep unique pieces fairly available to buyers.' },
      { heading: 'Governing Law', body: 'Purchases and use of hehe.cafe are governed by applicable Indian laws and consumer protection guidelines.' }
    ]
  }
};

export function renderArtistsDirectoryStaticHtml({ artists = [], products = [], siteOrigin = DEFAULT_SITE_ORIGIN } = {}) {
  const origin = String(siteOrigin || DEFAULT_SITE_ORIGIN).replace(/\/+$/, '');
  const visibleProducts = products.filter(isVisibleProduct);
  const artistMap = new Map();
  for (const a of artists) {
    const slug = artistSlug(a?.id || a?.name);
    if (!slug) continue;
    artistMap.set(slug, {
      slug,
      name: String(a?.name || slug).trim(),
      style: String(a?.style || '').trim(),
      oneLiner: String(a?.oneLiner || a?.bio || '').trim(),
      coverImage: a?.coverImage ? resolveImageUrl(a.coverImage, origin) : '',
      count: 0
    });
  }
  for (const p of visibleProducts) {
    if (!p.artist) continue;
    const slug = artistSlug(p.artist);
    const entry = artistMap.get(slug) || { slug, name: String(p.artist).trim(), style: '', oneLiner: '', coverImage: '', count: 0 };
    entry.count += 1;
    if (!entry.coverImage) entry.coverImage = collectProductImages(p, origin)[0];
    artistMap.set(slug, entry);
  }
  const list = [...artistMap.values()];
  const canonicalUrl = `${origin}/artists`;
  const spaUrl = `${origin}/#artists`;
  const pageTitle = 'Independent Artists — Meet the Makers at hehe.cafe';
  const description = 'Discover the independent Indian studio artists crafting handmade clay fridge magnets, miniature paintings, and tactile small-batch artworks on hehe.cafe.';
  const ogImage = list[0]?.coverImage || DEFAULT_SOCIAL_IMAGE;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        url: canonicalUrl,
        name: pageTitle,
        description,
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: list.length,
          itemListElement: list.map((a, idx) => ({
            '@type': 'ListItem',
            position: idx + 1,
            name: a.name,
            url: `${origin}/artist/${encodeURIComponent(a.slug)}`
          }))
        }
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
          { '@type': 'ListItem', position: 2, name: 'Artists', item: canonicalUrl }
        ]
      }
    ]
  };

  const cardsHtml = list.length
    ? list.map(a => `<li><a href="${escapeHtml(origin)}/artist/${escapeHtml(encodeURIComponent(a.slug))}"><strong>${escapeHtml(a.name)}</strong></a>${a.style ? ` — ${escapeHtml(a.style)}` : ''}${a.count ? ` (${a.count} artworks)` : ''}${a.oneLiner ? `<br><span>${escapeHtml(a.oneLiner)}</span>` : ''}</li>`).join('')
    : '<li>Artist profiles are published on hehe.cafe.</li>';

  return `<!doctype html>
<html lang="en-IN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${escapeHtml(pageTitle)}</title>
  <meta name="description" content="${escapeHtml(description)}">
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
  <meta name="googlebot" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">
  <link rel="icon" href="/favicon.ico?v=20261220a" sizes="48x48">
  <link rel="icon" type="image/svg+xml" href="/assets/favicon.svg?v=20261220a">
  <link rel="icon" type="image/png" sizes="48x48" href="/assets/favicon-48.png?v=20261220a">
  <link rel="icon" type="image/png" sizes="192x192" href="/assets/icon-192.png?v=20261220a">
  <link rel="apple-touch-icon" sizes="180x180" href="/assets/apple-touch-icon.png?v=20261220a">
  <link rel="canonical" href="${escapeHtml(canonicalUrl)}">
  <link rel="alternate" hreflang="en-IN" href="${escapeHtml(canonicalUrl)}">
  <link rel="alternate" hreflang="x-default" href="${escapeHtml(canonicalUrl)}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="hehe.cafe">
  <meta property="og:locale" content="en_IN">
  <meta property="og:url" content="${escapeHtml(canonicalUrl)}">
  <meta property="og:title" content="${escapeHtml(pageTitle)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:image" content="${escapeHtml(ogImage)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(pageTitle)}">
  <meta name="twitter:description" content="${escapeHtml(description)}">
  <meta name="twitter:image" content="${escapeHtml(ogImage)}">
  <script type="application/ld+json">${safeJsonLd(jsonLd)}</script>
  <script>try{if(${BOT_REDIRECT_GUARD})location.replace(${JSON.stringify(spaUrl)});}catch(e){}</script>
  <style>
    body{font-family:system-ui,-apple-system,sans-serif;max-width:780px;margin:2rem auto;padding:0 1.25rem;background:#faf8f5;color:#1e1b18;line-height:1.6}
    a{color:#7c3a21}
    .crumb{font-size:.9rem;color:#6c6259;margin-bottom:1.25rem}
    ul{padding-left:1.2rem}
    li{margin-bottom:.9rem}
    .cta{display:inline-block;margin-top:1rem;padding:.8rem 1.4rem;background:#1e1b18;color:#faf8f5;text-decoration:none;border-radius:999px;font-weight:600}
  </style>
</head>
<body>
  <nav class="crumb" aria-label="Breadcrumb"><a href="${escapeHtml(origin)}/">hehe.cafe</a> / <span>Artists</span></nav>
  <main>
    <h1>Independent Artists at hehe.cafe</h1>
    <p>${escapeHtml(description)}</p>
    <ul>${cardsHtml}</ul>
    <a class="cta" href="${escapeHtml(spaUrl)}">Explore artists gallery →</a>
  </main>
</body>
</html>
`;
}

export function renderInfoStaticHtml({ slug = '', siteOrigin = DEFAULT_SITE_ORIGIN } = {}) {
  const cleanSlug = String(slug || '').trim().toLowerCase();
  const spec = INFO_PAGE_SPECS[cleanSlug];
  if (!spec) throw new Error(`Unknown info page slug: ${cleanSlug}`);
  const origin = String(siteOrigin || DEFAULT_SITE_ORIGIN).replace(/\/+$/, '');
  const canonicalUrl = `${origin}/info/${encodeURIComponent(cleanSlug)}`;
  const spaUrl = `${origin}/#info/${encodeURIComponent(cleanSlug)}`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': spec.schemaType,
        url: canonicalUrl,
        name: spec.title,
        description: spec.description,
        isPartOf: { '@id': `${origin}/#website` },
        about: { '@id': `${origin}/#store` }
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
          { '@type': 'ListItem', position: 2, name: spec.heading, item: canonicalUrl }
        ]
      }
    ]
  };

  const sectionsHtml = spec.sections
    .map(s => `<section><h2>${escapeHtml(s.heading)}</h2><p>${escapeHtml(s.body)}</p></section>`)
    .join('\n    ');

  return `<!doctype html>
<html lang="en-IN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${escapeHtml(spec.title)}</title>
  <meta name="description" content="${escapeHtml(spec.description)}">
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
  <meta name="googlebot" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">
  <link rel="icon" href="/favicon.ico?v=20261220a" sizes="48x48">
  <link rel="icon" type="image/svg+xml" href="/assets/favicon.svg?v=20261220a">
  <link rel="icon" type="image/png" sizes="48x48" href="/assets/favicon-48.png?v=20261220a">
  <link rel="icon" type="image/png" sizes="192x192" href="/assets/icon-192.png?v=20261220a">
  <link rel="apple-touch-icon" sizes="180x180" href="/assets/apple-touch-icon.png?v=20261220a">
  <link rel="canonical" href="${escapeHtml(canonicalUrl)}">
  <link rel="alternate" hreflang="en-IN" href="${escapeHtml(canonicalUrl)}">
  <link rel="alternate" hreflang="x-default" href="${escapeHtml(canonicalUrl)}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="hehe.cafe">
  <meta property="og:locale" content="en_IN">
  <meta property="og:url" content="${escapeHtml(canonicalUrl)}">
  <meta property="og:title" content="${escapeHtml(spec.title)}">
  <meta property="og:description" content="${escapeHtml(spec.description)}">
  <meta property="og:image" content="${escapeHtml(DEFAULT_SOCIAL_IMAGE)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(spec.title)}">
  <meta name="twitter:description" content="${escapeHtml(spec.description)}">
  <meta name="twitter:image" content="${escapeHtml(DEFAULT_SOCIAL_IMAGE)}">
  <script type="application/ld+json">${safeJsonLd(jsonLd)}</script>
  <script>try{if(${BOT_REDIRECT_GUARD})location.replace(${JSON.stringify(spaUrl)});}catch(e){}</script>
  <style>
    body{font-family:system-ui,-apple-system,sans-serif;max-width:780px;margin:2rem auto;padding:0 1.25rem;background:#faf8f5;color:#1e1b18;line-height:1.65}
    a{color:#7c3a21}
    .crumb{font-size:.9rem;color:#6c6259;margin-bottom:1.25rem}
    section{margin:1.5rem 0}
    h2{font-size:1.15rem;margin:0 0 .35rem}
    .cta{display:inline-block;margin-top:1rem;padding:.8rem 1.4rem;background:#1e1b18;color:#faf8f5;text-decoration:none;border-radius:999px;font-weight:600}
    .links{margin-top:2rem;padding-top:1rem;border-top:1px solid #e6dfd5;font-size:.9rem}
  </style>
</head>
<body>
  <nav class="crumb" aria-label="Breadcrumb"><a href="${escapeHtml(origin)}/">hehe.cafe</a> / <span>${escapeHtml(spec.heading)}</span></nav>
  <main>
    <h1>${escapeHtml(spec.heading)}</h1>
    <p>${escapeHtml(spec.description)}</p>
    ${sectionsHtml}
    <a class="cta" href="${escapeHtml(spaUrl)}">Open on hehe.cafe →</a>
  </main>
  <footer class="links">
    <a href="${escapeHtml(origin)}/info/contact">Contact</a> · <a href="${escapeHtml(origin)}/info/shipping">Shipping</a> · <a href="${escapeHtml(origin)}/info/refunds">Returns</a> · <a href="${escapeHtml(origin)}/info/privacy">Privacy</a> · <a href="${escapeHtml(origin)}/info/terms">Terms</a>
  </footer>
</body>
</html>
`;
}
