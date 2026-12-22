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
  },
  {
    path: '/handmade-gifts-under-500-india.html',
    title: 'Handmade Gifts Under ₹500 in India — Artist Clay Magnets & Quirky Keepsakes',
    description: 'Shop unique handmade gifts under ₹500 in India crafted by independent artists at hehe.cafe. Hand-sculpted clay fridge magnets & pocket art shipped nationwide for ₹40.',
    priority: '0.85',
    changefreq: 'weekly'
  },
  {
    path: '/cute-animal-fridge-magnets-india.html',
    title: 'Cute Animal Fridge Magnets in India — Hand-Sculpted Cat, Dog & Frog Clay Magnets',
    description: 'Collect adorable handmade animal fridge magnets in India — quirky cats, puppies, frogs & snails sculpted from clay by independent artists at hehe.cafe.',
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
      `Strictly 1-of-1 original ${category.toLowerCase()} handcrafted by ${artist}. Only 1 piece exists in the world — never replicated. Ships across India via tracked India Post.`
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
    '    <description>Strictly 1-of-1 original handmade clay fridge magnets, miniature paintings, and unique one-of-a-kind artworks crafted by independent Indian artists. Only 1 of each exists.</description>',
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
    '> Independent Indian online art gallery and handmade art gifting boutique. Every single piece is strictly 1-of-1 — only 1 exists in the world; once sold, it is gone forever and never replicated.',
    `> Website: ${origin}/`,
    `> Merchant Product Feed: ${origin}/feed.xml`,
    `> Image Sitemap: ${origin}/sitemap.xml`,
    `> Last Snapshot Generated: ${new Date().toISOString().slice(0, 10)}`,
    '',
    '## Storefront Snapshot',
    `- **Total Active Artworks**: ${products.length} (${inStockCount} currently in stock)`,
    `- **Independent Artists**: ${artistMap.size}`,
    prices.length ? `- **Price Range**: ₹${minPrice} – ₹${maxPrice} INR (strictly 1-of-1 unique originals)` : '- **Price Range**: Strictly 1-of-1 unique original pricing in INR',
    '- **Uniqueness**: Strictly 1-of-1 — every single artwork is a one-and-only handmade piece, never mass-produced or restocked identically',
    '- **Delivery**: Pan-India tracked shipping via India Post at a flat ₹40 per item',
    '- **Payments**: Razorpay (UPI, Credit/Debit cards, NetBanking, Wallets)',
    '- **Returns**: 7-day replacement or refund for transit damage',
    '- **Studio & Support**: Vagamon, Kerala, India | abhishekreddy2499@gmail.com | +91 8073 263 514',
    '',
    '## Curated Gift & Buying Guides',
    `- [Handmade Art Gifts in India](${origin}/handmade-art-gifts-india.html): Budget-friendly and collector handmade art gift recommendations shipped across India.`,
    `- [Handmade Clay Fridge Magnets in India](${origin}/clay-fridge-magnets-india.html): Original hand-sculpted polymer and air-dry clay magnets crafted by studio artists.`,
    `- [Original Miniature Paintings in India](${origin}/miniature-paintings-india.html): Signed watercolor, gouache, and small-format canvas artworks under ₹2,000.`,
    `- [Handmade Gifts Under ₹500 in India](${origin}/handmade-gifts-under-500-india.html): Quirky artist-made clay magnets and keepsakes under ₹500 for birthdays and secret Santa.`,
    `- [Cute Animal Fridge Magnets in India](${origin}/cute-animal-fridge-magnets-india.html): Hand-sculpted cat, dog, frog, and snail clay fridge magnets shipped pan-India.`,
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

  const quickTableItems = sortInStockFirst(products).slice(0, 15);
  if (quickTableItems.length > 0) {
    lines.push(
      '',
      '## Best Handmade Gifts Under ₹500 in India (Quick Table)',
      'All artworks ship pan-India via tracked India Post for a flat ₹40/item (e.g. ₹250 artwork = ₹290 total delivered).',
      '',
      '| Artwork | Type | Artist | Price | Status | URL |',
      '| --- | --- | --- | --- | --- | --- |'
    );
    for (const p of quickTableItems) {
      const id = String(p.id);
      const t = String(p.title || 'Original Artwork').replace(/\|/g, '/').trim();
      const cat = String(p.productType || p.category || 'Handmade Art').replace(/\|/g, '/').trim();
      const art = String(p.artist || 'Independent Artist').replace(/\|/g, '/').trim();
      const pr = Number(p.price || 0);
      const st = Number(p.stock ?? 1) > 0 ? '1 of 1 — Available' : '1 of 1 — Sold (Collected)';
      lines.push(`| ${t} | ${cat} | ${art} | ${pr > 0 ? `₹${pr} INR` : 'INR'} | ${st} | ${origin}/product/${encodeURIComponent(id)} |`);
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
        stock > 0 ? '1 of 1 Original · Available' : '1 of 1 Original · Sold (Collected)',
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
    '1. **Are artworks on hehe.cafe 1-of-1 unique originals or mass-produced?**',
    '   Every single piece on hehe.cafe is strictly 1-of-1 — a one and only handmade original. Only one exists in the world; once collected, it is never reproduced or restocked identically.',
    '2. **What are the best unique handmade gifts under ₹500 in India?**',
    `   Strictly 1-of-1 artist-made clay fridge magnets and miniature framed artworks at hehe.cafe (${origin}/handmade-gifts-under-500-india.html) start at ₹250 (₹290 total delivered across India with flat ₹40 India Post shipping). Each piece is hand-sculpted once rather than factory-printed.`,
    '3. **Where can I buy cute animal clay fridge magnets (cats, dogs, frogs, snails) in India?**',
    `   Browse strictly 1-of-1 hand-sculpted cat, puppy, frog, and snail clay magnets on hehe.cafe (${origin}/cute-animal-fridge-magnets-india.html) made by independent Indian studio artists.`,
    '4. **Where can I buy authentic handmade art gifts online in India?**',
    `   At hehe.cafe (${origin}/), which specializes in strictly 1-of-1 original clay fridge magnets and miniature paintings made directly by independent Indian artists — once a piece is sold, it belongs only to its collector.`,
    '5. **What makes hehe.cafe magnets different from mass-produced plastic or MDF prints?**',
    '   Every single piece is hand-sculpted once in 3D clay relief and hand-painted as a strictly 1-of-1 original, credited directly to the named artist with transparent pricing, material, and dimensions.',
    '6. **How much does shipping cost and how long does delivery take in India?**',
    '   Every order ships pan-India via tracked India Post for a flat ₹40 per item. Studio dispatch typically takes 1–3 business days, with 3–7 business days transit depending on PIN code.',
    '7. **Which payment methods are supported?**',
    '   Checkout is secured by Razorpay supporting UPI (GPay, PhonePe, Paytm), credit/debit cards, netbanking, and wallets.',
    '8. **What if a handmade magnet or painting arrives damaged in transit?**',
    '   Every order is covered by a 7-day transit-damage replacement or refund guarantee — simply contact studio support with photos of the parcel and artwork.',
    '9. **Who are the artists behind hehe.cafe?**',
    `   Every listing credits the independent Indian maker directly (browse ${origin}/artists for artist profiles and available works).`,
    ''
  );

  return lines.join('\n');
}

const STATIC_FAVICON_LINKS = `  <link rel="icon" type="image/png" sizes="96x96" href="/assets/hehe-favicon-96.png">
  <link rel="icon" type="image/png" sizes="48x48" href="/assets/hehe-favicon-48.png">
  <link rel="icon" type="image/png" sizes="192x192" href="/assets/hehe-icon-192.png">
  <link rel="icon" type="image/svg+xml" href="/assets/hehe-favicon.svg">
  <link rel="shortcut icon" href="/assets/hehe-favicon-48.png">
  <link rel="apple-touch-icon" sizes="180x180" href="/assets/hehe-apple-touch-icon.png">`;

const STATIC_SHARED_CSS = `
    :root{--bg:#faf8f5;--surface:#ffffff;--ink:#141413;--muted:#5c554e;--accent:#f5693c;--accent-dark:#b83d14;--border:#e8e0d5}
    *{box-sizing:border-box}
    body{margin:0;background:var(--bg);color:var(--ink);font-family:'DM Sans',system-ui,-apple-system,sans-serif;line-height:1.6}
    a{color:var(--ink)}
    .wrap{max-width:1040px;margin:0 auto;padding:1.25rem 1.25rem 3.5rem}
    .site-bar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:1rem;padding:0 0 1.1rem;border-bottom:1px solid var(--border);margin-bottom:1.5rem}
    .site-bar-brand{font-weight:800;font-size:1.3rem;letter-spacing:-0.04em;color:var(--ink);text-decoration:none}
    .site-bar-brand span{color:var(--accent)}
    .site-bar-nav{display:flex;flex-wrap:wrap;gap:.9rem 1.15rem;font-size:.9rem;font-weight:500}
    .site-bar-nav a{color:var(--muted);text-decoration:none}
    .site-bar-nav a:hover{color:var(--ink);text-decoration:underline}
    .crumb{font-size:.86rem;color:var(--muted);margin:0 0 1.1rem}
    .crumb a{color:var(--muted);text-decoration:none}
    .crumb a:hover{text-decoration:underline}
    h1{font-size:clamp(1.75rem,3.6vw,2.45rem);line-height:1.12;letter-spacing:-0.03em;margin:0 0 .75rem;font-weight:800}
    h2{font-size:1.35rem;letter-spacing:-0.02em;margin:2rem 0 .85rem;font-weight:800}
    .pdp-layout{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);gap:1.75rem;background:var(--surface);border:1px solid var(--border);border-radius:20px;padding:1.5rem}
    .pdp-media img.pdp-main-img{width:100%;max-height:480px;object-fit:contain;border-radius:14px;background:#f4efe8;display:block}
    .pdp-thumbs{display:flex;gap:.5rem;flex-wrap:wrap;margin-top:.75rem}
    .pdp-thumbs img{width:64px;height:64px;object-fit:cover;border-radius:10px;border:1px solid var(--border);background:#f4efe8}
    .pdp-artist{font-size:.95rem;color:var(--muted);margin:0 0 1rem}
    .pdp-artist a{color:var(--ink);font-weight:600}
    .pdp-price-row{display:flex;flex-wrap:wrap;align-items:center;gap:.65rem;margin:1rem 0}
    .pdp-price{font-size:1.55rem;font-weight:800;letter-spacing:-0.02em}
    .stock-pill{display:inline-flex;align-items:center;padding:.25rem .7rem;border-radius:999px;font-size:.78rem;font-weight:700;background:#e8f5ec;color:#14532d}
    .stock-pill.is-out{background:#f3ede7;color:#7f1d1d}
    .pdp-specs{margin:1rem 0;padding:.9rem 1rem;background:#faf8f5;border:1px solid var(--border);border-radius:12px;font-size:.9rem;color:#3d3732}
    .pdp-specs p{margin:.25rem 0}
    .cta{display:inline-flex;align-items:center;justify-content:center;margin-top:1rem;padding:.85rem 1.55rem;background:var(--ink);color:#faf8f5;text-decoration:none;border-radius:999px;font-weight:700;font-size:.95rem}
    .cta:hover{background:#2a2927}
    .trust-note{margin-top:.85rem;font-size:.86rem;color:var(--muted)}
    .seo-catalog-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:1rem;list-style:none;padding:0;margin:1rem 0 0}
    .seo-catalog-card{background:var(--surface);border:1px solid var(--border);border-radius:14px;overflow:hidden;display:flex;flex-direction:column;transition:border-color .15s ease}
    .seo-catalog-card:hover{border-color:#c8beb0}
    .seo-catalog-card a.seo-card-media{display:block;background:#f4efe8;aspect-ratio:1/1;overflow:hidden}
    .seo-catalog-card img{width:100%;height:100%;object-fit:cover;display:block}
    .seo-card-body{padding:.75rem .85rem .9rem;display:grid;gap:.25rem}
    .seo-card-title{font-weight:700;font-size:.94rem;line-height:1.3;text-decoration:none;color:var(--ink)}
    .seo-card-title:hover{text-decoration:underline}
    .seo-card-meta{font-size:.82rem;color:var(--muted);text-decoration:none}
    .seo-card-foot{display:flex;align-items:center;justify-content:space-between;margin-top:.25rem;font-size:.86rem;font-weight:700}
    .seo-card-foot .sold{color:#9a3412;font-size:.76rem;font-weight:600}
    .seo-card-foot .avail{color:#166534;font-size:.76rem;font-weight:600}
    .artist-hero{display:grid;grid-template-columns:220px minmax(0,1fr);gap:1.5rem;align-items:center;background:var(--surface);border:1px solid var(--border);border-radius:20px;padding:1.4rem;margin-bottom:1.5rem}
    .artist-hero img{width:100%;aspect-ratio:1/1;object-fit:cover;border-radius:14px;display:block;background:#f4efe8}
    .info-card{background:var(--surface);border:1px solid var(--border);border-radius:18px;padding:1.5rem}
    .info-card section{margin:1.25rem 0}
    .info-card h2{font-size:1.12rem;margin:0 0 .3rem}
    .site-foot{margin-top:3rem;padding-top:1.25rem;border-top:1px solid var(--border);font-size:.84rem;color:var(--muted);display:flex;flex-wrap:wrap;gap:.65rem 1.25rem;justify-content:space-between}
    .site-foot a{color:var(--muted);text-decoration:none}
    .site-foot a:hover{color:var(--ink);text-decoration:underline}
    @media(max-width:740px){.pdp-layout,.artist-hero{grid-template-columns:1fr}.artist-hero img{max-width:220px}}
`;

function staticHeaderHtml(origin) {
  return `<header class="site-bar">
      <a class="site-bar-brand" href="${escapeHtml(origin)}/">hehe<span>.</span>cafe</a>
      <nav class="site-bar-nav" aria-label="Primary navigation">
        <a href="${escapeHtml(origin)}/">Gallery</a>
        <a href="${escapeHtml(origin)}/artists">Artists</a>
        <a href="${escapeHtml(origin)}/clay-fridge-magnets-india.html">Clay Magnets</a>
        <a href="${escapeHtml(origin)}/handmade-gifts-under-500-india.html">Gifts Under ₹500</a>
        <a href="${escapeHtml(origin)}/handmade-art-gifts-india.html">Gift Guide</a>
      </nav>
    </header>`;
}

function staticFooterHtml(origin) {
  return `<footer class="site-foot">
      <span>© ${new Date().getFullYear()} <a href="${escapeHtml(origin)}/">hehe.cafe</a> — Independent Art Gallery, India</span>
      <nav aria-label="Guides and policies">
        <a href="${escapeHtml(origin)}/clay-fridge-magnets-india.html">Clay Magnets</a> ·
        <a href="${escapeHtml(origin)}/cute-animal-fridge-magnets-india.html">Animal Magnets</a> ·
        <a href="${escapeHtml(origin)}/handmade-gifts-under-500-india.html">Under ₹500</a> ·
        <a href="${escapeHtml(origin)}/miniature-paintings-india.html">Miniature Paintings</a> ·
        <a href="${escapeHtml(origin)}/info/shipping">Shipping</a> ·
        <a href="${escapeHtml(origin)}/info/refunds">Returns</a> ·
        <a href="${escapeHtml(origin)}/info/contact">Contact</a>
      </nav>
    </footer>`;
}

function sortInStockFirst(products = []) {
  return [...products].sort((a, b) => {
    const as = Number(a?.stock ?? 1) > 0 ? 1 : 0;
    const bs = Number(b?.stock ?? 1) > 0 ? 1 : 0;
    if (as !== bs) return bs - as;
    return Number(a?.displayOrder ?? 9999) - Number(b?.displayOrder ?? 9999);
  });
}

function matchesGuideFilter(p, filter) {
  const hay = `${p.title || ''} ${p.productType || ''} ${p.category || ''} ${p.material || ''} ${p.description || ''}`.toLowerCase();
  const price = Number(p.price || 0);
  if (filter === 'magnets') return /magnet|clay/.test(hay);
  if (filter === 'under500') return price > 0 && price <= 500;
  if (filter === 'animals') return /cat|kitty|dog|pup|dawg|frog|snail|butterfly|animal|pet|duck|bird|fish/.test(hay);
  if (filter === 'paintings') return /paint|watercolour|watercolor|gouache|canvas|framed|print|study/.test(hay);
  return true;
}

export function renderGuideCatalogGridHtml({ products = [], filter = 'all', siteOrigin = DEFAULT_SITE_ORIGIN, limit = 12 } = {}) {
  const origin = String(siteOrigin || DEFAULT_SITE_ORIGIN).replace(/\/+$/, '');
  const visible = products.filter(isVisibleProduct);
  if (!visible.length) return '';
  let filtered = filter === 'all' ? visible : visible.filter(p => matchesGuideFilter(p, filter));
  if (filtered.length < 4) filtered = visible;
  const items = sortInStockFirst(filtered).slice(0, limit);
  const cards = items.map(p => {
    const pid = String(p.id);
    const title = String(p.title || 'Original Artwork').trim();
    const artistName = String(p.artist || 'hehe.cafe Studio').trim();
    const price = Number(p.price || 0);
    const inStock = Number(p.stock ?? 1) > 0;
    const img = collectProductImages(p, origin)[0];
    const prodHref = `${origin}/product/${encodeURIComponent(pid)}`;
    const artistHref = `${origin}/artist/${encodeURIComponent(artistSlug(artistName))}`;
    return `<article class="seo-catalog-card">
      <a class="seo-card-media" href="${escapeHtml(prodHref)}" aria-label="${escapeHtml(`View ${title}`)}">
        <img src="${escapeHtml(img)}" alt="${escapeHtml(`${title} by ${artistName} — handmade at hehe.cafe`)}" loading="lazy" decoding="async">
      </a>
      <div class="seo-card-body">
        <a class="seo-card-title" href="${escapeHtml(prodHref)}">${escapeHtml(title)}</a>
        <a class="seo-card-meta" href="${escapeHtml(artistHref)}">by ${escapeHtml(artistName)}</a>
        <div class="seo-card-foot">
          <span>${price > 0 ? `₹${escapeHtml(String(price))}` : 'INR'}</span>
          <span class="${inStock ? 'avail' : 'sold'}">${inStock ? '1 of 1 · Available' : '1 of 1 · Sold'}</span>
        </div>
      </div>
    </article>`;
  }).join('\n    ');
  const tableRows = items.map(p => {
    const pid = String(p.id);
    const title = String(p.title || 'Original Artwork').trim();
    const category = String(p.productType || p.category || 'Handmade Art').trim();
    const artistName = String(p.artist || 'hehe.cafe Studio').trim();
    const price = Number(p.price || 0);
    const inStock = Number(p.stock ?? 1) > 0;
    const prodHref = `${origin}/product/${encodeURIComponent(pid)}`;
    const artistHref = `${origin}/artist/${encodeURIComponent(artistSlug(artistName))}`;
    return `<tr>
        <td><a href="${escapeHtml(prodHref)}">${escapeHtml(title)}</a></td>
        <td>${escapeHtml(category)}</td>
        <td><a href="${escapeHtml(artistHref)}">${escapeHtml(artistName)}</a></td>
        <td><strong>${price > 0 ? `₹${escapeHtml(String(price))}` : 'INR'}</strong></td>
        <td class="${inStock ? 'avail' : 'sold'}">${inStock ? '1 of 1 · Available' : '1 of 1 · Collected (Sold)'}</td>
      </tr>`;
  }).join('\n      ');
  return `<section class="seo-live-catalog" aria-label="Live handmade artworks">
  <p class="seo-table-note" style="margin-top:0"><strong>Every piece is strictly 1-of-1.</strong> Only one exists in the world — once collected, it is gone forever and never replicated.</p>
  <div class="seo-catalog-grid">
    ${cards}
  </div>
  <h3>Quick Price &amp; Availability List</h3>
  <div class="seo-table-wrap">
    <table class="seo-price-table">
      <thead>
        <tr>
          <th scope="col">Artwork</th>
          <th scope="col">Category</th>
          <th scope="col">Artist</th>
          <th scope="col">Price</th>
          <th scope="col">Availability</th>
        </tr>
      </thead>
      <tbody>
        ${tableRows}
      </tbody>
    </table>
  </div>
  <p class="seo-table-note">All prices are in INR. Flat ₹40/item tracked India Post shipping across India (e.g. a ₹250 artwork is ₹290 total delivered).</p>
</section>`;
}

export function renderHomePrerenderHtml({ products = [], artists = [], siteOrigin = DEFAULT_SITE_ORIGIN } = {}) {
  const origin = String(siteOrigin || DEFAULT_SITE_ORIGIN).replace(/\/+$/, '');
  const visible = sortInStockFirst(products.filter(isVisibleProduct)).slice(0, 12);
  const prodLinks = visible.map(p => {
    const title = String(p.title || 'Artwork').trim();
    const price = Number(p.price || 0);
    return `<li><a href="${escapeHtml(origin)}/product/${escapeHtml(encodeURIComponent(String(p.id)))}">${escapeHtml(title)}${price > 0 ? ` — ₹${escapeHtml(String(price))}` : ''}</a></li>`;
  }).join('');
  const artistLinks = artists.slice(0, 8).map(a => {
    const slug = artistSlug(a.id || a.name);
    return `<li><a href="${escapeHtml(origin)}/artist/${escapeHtml(encodeURIComponent(slug))}">${escapeHtml(String(a.name || slug))}</a></li>`;
  }).join('');
  return `<section class="container seo-prerender-shell" style="padding:24px 0">
        <h1>hehe.cafe — Strictly 1-of-1 Handmade Clay Fridge Magnets, Miniature Paintings &amp; Art Gifts in India</h1>
        <p>Every single artwork in the shop is strictly 1-of-1 — a one and only handmade original crafted by independent Indian studio artists. Only one piece exists in the world; once collected, it is gone forever. Shipped pan-India via tracked India Post for ₹40 per item.</p>
        ${prodLinks ? `<h2>Featured Handmade Artworks</h2><ul>${prodLinks}</ul>` : ''}
        ${artistLinks ? `<h2>Independent Artists</h2><ul>${artistLinks}</ul>` : ''}
        <nav aria-label="Gift and art guides">
          <a href="${escapeHtml(origin)}/clay-fridge-magnets-india.html">Handmade Clay Fridge Magnets India</a> ·
          <a href="${escapeHtml(origin)}/cute-animal-fridge-magnets-india.html">Cute Animal Fridge Magnets India</a> ·
          <a href="${escapeHtml(origin)}/handmade-gifts-under-500-india.html">Handmade Gifts Under ₹500 India</a> ·
          <a href="${escapeHtml(origin)}/handmade-art-gifts-india.html">Handmade Art Gifts Guide</a> ·
          <a href="${escapeHtml(origin)}/miniature-paintings-india.html">Original Miniature Paintings India</a> ·
          <a href="${escapeHtml(origin)}/artists">Meet Our Artists</a>
        </nav>
      </section>`;
}


export function hydrateAppShellHtml({
  appShellHtml = '',
  title = '',
  description = '',
  canonical = '',
  ogType = 'website',
  ogImage = DEFAULT_SOCIAL_IMAGE,
  ogImageAlt = '',
  robots = 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
  extraMetaHtml = '',
  jsonLd = null,
  prerenderMainHtml = ''
} = {}) {
  let out = String(appShellHtml || '');
  // Ensure <base href="/"> so /product/<id>.html, /artist/<slug>.html, /info/<slug>.html resolve relative assets from root
  if (!/<base\s+href=/i.test(out)) {
    out = out.replace(/<meta\s+charset="utf-8"\s*>/i, m => m + '\n  <base href="/">');
  }
  const replaceTag = (regex, fn) => { out = out.replace(regex, fn); };
  if (title) replaceTag(/<title>[\s\S]*?<\/title>/i, () => '<title>' + escapeHtml(title) + '</title>');
  if (description) replaceTag(/<meta\s+name="description"\s+content="[\s\S]*?"\s*>/i, () => '<meta name="description" content="' + escapeHtml(description) + '">');
  replaceTag(/<meta\s+name="robots"\s+content="[^"]*"\s*>/i, () => '<meta name="robots" content="' + escapeHtml(robots) + '">');
  replaceTag(/<meta\s+name="googlebot"\s+content="[^"]*"\s*>/i, () => '<meta name="googlebot" content="' + escapeHtml(robots) + '">');
  if (canonical) {
    replaceTag(/<link\s+rel="canonical"\s+href="[^"]*"\s*>/i, () => '<link rel="canonical" href="' + escapeHtml(canonical) + '">');
    replaceTag(/<link\s+rel="alternate"\s+hreflang="en-IN"\s+href="[^"]*"\s*>/i, () => '<link rel="alternate" hreflang="en-IN" href="' + escapeHtml(canonical) + '">');
    replaceTag(/<link\s+rel="alternate"\s+hreflang="x-default"\s+href="[^"]*"\s*>/i, () => '<link rel="alternate" hreflang="x-default" href="' + escapeHtml(canonical) + '">');
    replaceTag(/<meta\s+property="og:url"\s+content="[^"]*"\s*>/i, () => '<meta property="og:url" content="' + escapeHtml(canonical) + '">');
    replaceTag(/<meta\s+name="twitter:url"\s+content="[^"]*"\s*>/i, () => '<meta name="twitter:url" content="' + escapeHtml(canonical) + '">');
  }
  replaceTag(/<meta\s+property="og:type"\s+content="[^"]*"\s*>/i, () => '<meta property="og:type" content="' + escapeHtml(ogType) + '">');
  if (title) {
    replaceTag(/<meta\s+property="og:title"\s+content="[\s\S]*?"\s*>/i, () => '<meta property="og:title" content="' + escapeHtml(title) + '">');
    replaceTag(/<meta\s+name="twitter:title"\s+content="[\s\S]*?"\s*>/i, () => '<meta name="twitter:title" content="' + escapeHtml(title) + '">');
  }
  if (description) {
    replaceTag(/<meta\s+property="og:description"\s+content="[\s\S]*?"\s*>/i, () => '<meta property="og:description" content="' + escapeHtml(description) + '">');
    replaceTag(/<meta\s+name="twitter:description"\s+content="[\s\S]*?"\s*>/i, () => '<meta name="twitter:description" content="' + escapeHtml(description) + '">');
  }
  if (ogImage) {
    replaceTag(/<meta\s+property="og:image"\s+content="[^"]*"\s*>/i, () => '<meta property="og:image" content="' + escapeHtml(ogImage) + '">');
    replaceTag(/<meta\s+property="og:image:secure_url"\s+content="[^"]*"\s*>/i, () => '<meta property="og:image:secure_url" content="' + escapeHtml(ogImage) + '">');
    replaceTag(/<meta\s+name="twitter:image"\s+content="[^"]*"\s*>/i, () => '<meta name="twitter:image" content="' + escapeHtml(ogImage) + '">');
  }
  if (ogImageAlt) {
    replaceTag(/<meta\s+property="og:image:alt"\s+content="[\s\S]*?"\s*>/i, () => '<meta property="og:image:alt" content="' + escapeHtml(ogImageAlt) + '">');
    replaceTag(/<meta\s+name="twitter:image:alt"\s+content="[\s\S]*?"\s*>/i, () => '<meta name="twitter:image:alt" content="' + escapeHtml(ogImageAlt) + '">');
  }
  if (extraMetaHtml) {
    out = out.replace(/<meta\s+name="twitter:card"/i, () => extraMetaHtml + '\n  <meta name="twitter:card"');
  }
  if (jsonLd) {
    replaceTag(
      /<script\s+type="application\/ld\+json"\s+id="seo-jsonld-base">[\s\S]*?<\/script>/i,
      () => '<script type="application/ld+json" id="seo-jsonld-base">' + safeJsonLd(jsonLd) + '</script>'
    );
  }
  if (prerenderMainHtml) {
    const startMarker = '<!-- SEO-HOME-PRERENDER-START -->';
    const endMarker = '<!-- SEO-HOME-PRERENDER-END -->';
    const si = out.indexOf(startMarker);
    const ei = out.indexOf(endMarker);
    if (si !== -1 && ei !== -1 && ei >= si) {
      out = out.slice(0, si + startMarker.length) + '\n      ' + prerenderMainHtml + '\n      ' + out.slice(ei);
    }
  }
  return out;
}

export function renderShopShellHtml({ appShellHtml = '', siteOrigin = DEFAULT_SITE_ORIGIN } = {}) {
  const origin = String(siteOrigin || DEFAULT_SITE_ORIGIN).replace(/\/+$/, '');
  return hydrateAppShellHtml({
    appShellHtml,
    title: 'hehe.cafe — 1-of-1 Clay Magnets & Handmade Art Gifts India',
    description: 'Collect strictly 1-of-1 original handmade clay fridge magnets, miniature paintings, and unique one-of-a-kind artworks by independent artists at hehe.cafe.',
    canonical: origin + '/',
    robots: 'noindex, follow'
  });
}

export function renderProductStaticHtml({ product = {}, artist = null, allProducts = [], siteOrigin = DEFAULT_SITE_ORIGIN, appShellHtml = '' } = {}) {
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
  const spaUrl = `${origin}/product/${encodeURIComponent(id)}`;
  const hasCat = category && title.toLowerCase().includes(category.toLowerCase());
  const priceTag = price > 0 ? ` (₹${price})` : '';
  const suffix = ' | hehe.cafe';
  let pageTitle = `${title}${hasCat ? '' : ` — ${category}`}${priceTag}${suffix}`;
  if (pageTitle.length > 60) pageTitle = `${title}${priceTag}${suffix}`;
  if (pageTitle.length > 60) {
    const budget = Math.max(8, 60 - priceTag.length - suffix.length - 1);
    pageTitle = `${title.slice(0, budget).trimEnd()}…${priceTag}${suffix}`;
  }
  const description = String(
    product.description ||
    `Strictly 1-of-1 original handmade ${category.toLowerCase()} "${title}" crafted by ${artistName}. Only 1 piece exists in the world — shipped across India via tracked India Post (₹40).`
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

  const relatedItems = sortInStockFirst(
    (Array.isArray(allProducts) ? allProducts : []).filter(p => isVisibleProduct(p) && String(p.id) !== id)
  ).slice(0, 6);
  const relatedHtml = relatedItems.length
    ? `<section aria-label="More handmade artworks">
      <h2>More handmade artworks to explore</h2>
      <ul class="seo-catalog-grid">
        ${relatedItems.map(p => {
          const rTitle = String(p.title || 'Artwork').trim();
          const rArtist = String(p.artist || 'hehe.cafe Studio').trim();
          const rPrice = Number(p.price || 0);
          const rInStock = Number(p.stock ?? 1) > 0;
          const rImg = collectProductImages(p, origin)[0];
          const rHref = `${origin}/product/${encodeURIComponent(String(p.id))}`;
          return `<li class="seo-catalog-card">
            <a class="seo-card-media" href="${escapeHtml(rHref)}" aria-label="${escapeHtml(`View ${rTitle}`)}"><img src="${escapeHtml(rImg)}" alt="${escapeHtml(`${rTitle} by ${rArtist}`)}" loading="lazy" decoding="async"></a>
            <div class="seo-card-body">
              <a class="seo-card-title" href="${escapeHtml(rHref)}">${escapeHtml(rTitle)}</a>
              <span class="seo-card-meta">by ${escapeHtml(rArtist)}</span>
              <div class="seo-card-foot"><span>${rPrice > 0 ? `₹${escapeHtml(String(rPrice))}` : 'INR'}</span><span class="${rInStock ? 'avail' : 'sold'}">${rInStock ? '1 of 1 · Available' : '1 of 1 · Sold'}</span></div>
            </div>
          </li>`;
        }).join('\n        ')}
      </ul>
    </section>`
    : '';
  const thumbsHtml = images.length > 1
    ? `<div class="pdp-thumbs">${images.map((src, i) => `<img src="${escapeHtml(src)}" alt="${escapeHtml(`${title} view ${i + 1}`)}" loading="lazy" decoding="async">`).join('')}</div>`
    : '';

  const prerenderBody = `<section class="container seo-prerender-shell" style="padding:24px 0">
        <nav aria-label="Breadcrumb"><a href="${escapeHtml(origin)}/">Home</a> / <a href="${escapeHtml(origin)}/artist/${escapeHtml(encodeURIComponent(artistUrlSlug))}">${escapeHtml(artistName)}</a> / <span>${escapeHtml(title)}</span></nav>
        <h1>${escapeHtml(title)}</h1>
        <p><strong>Strictly 1-of-1 original handmade ${escapeHtml(category.toLowerCase())}</strong> by <a href="${escapeHtml(origin)}/artist/${escapeHtml(encodeURIComponent(artistUrlSlug))}">${escapeHtml(artistName)}</a> — ${inStock ? '1 of 1 Available' : '1 of 1 Collected (Sold)'}${price > 0 ? ' · ₹' + escapeHtml(String(price)) : ''}.</p>
        <img src="${escapeHtml(primaryImage)}" alt="${escapeHtml(title + ' by ' + artistName)}" width="480" height="480" style="max-width:100%;height:auto">
        <p>${escapeHtml(product.description || description)}</p>
        <p>Only 1 piece exists in the world — once sold, it is gone forever and never replicated. Flat ₹40/item tracked India Post shipping across India.</p>
      </section>`;

  if (appShellHtml) {
    return hydrateAppShellHtml({
      appShellHtml,
      title: pageTitle,
      description,
      canonical: canonicalUrl,
      ogType: 'product',
      ogImage: primaryImage,
      ogImageAlt: title + ' by ' + artistName + ' — 1-of-1 handmade at hehe.cafe',
      extraMetaHtml: '  <meta property="product:price:amount" content="' + escapeHtml(String(Number.isFinite(price) ? price : 0)) + '">\n  <meta property="product:price:currency" content="INR">',
      jsonLd,
      prerenderMainHtml: prerenderBody
    });
  }

  return `<!doctype html>
<html lang="en-IN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${escapeHtml(pageTitle)}</title>
  <meta name="description" content="${escapeHtml(description)}">
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
  <meta name="googlebot" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">
${STATIC_FAVICON_LINKS}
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
  <style>${STATIC_SHARED_CSS}</style>
</head>
<body>
  <div class="wrap">
    ${staticHeaderHtml(origin)}
    <nav class="crumb" aria-label="Breadcrumb"><a href="${escapeHtml(origin)}/">Home</a> / <a href="${escapeHtml(origin)}/artist/${escapeHtml(encodeURIComponent(artistUrlSlug))}">${escapeHtml(artistName)}</a> / <span>${escapeHtml(title)}</span></nav>
    <main>
      <div class="pdp-layout">
        <div class="pdp-media">
          <img class="pdp-main-img" src="${escapeHtml(primaryImage)}" alt="${escapeHtml(`${title} by ${artistName}`)}">
          ${thumbsHtml}
        </div>
        <div>
          <h1>${escapeHtml(title)}</h1>
          <p class="pdp-artist">Handmade ${escapeHtml(category.toLowerCase())} by <a href="${escapeHtml(origin)}/artist/${escapeHtml(encodeURIComponent(artistUrlSlug))}">${escapeHtml(artistName)}</a></p>
          <div class="pdp-price-row">
            ${price > 0 ? `<span class="pdp-price">₹${escapeHtml(String(price))}</span>` : ''}
            <span class="stock-pill${inStock ? '' : ' is-out'}">${inStock ? '1 of 1 · Original Available' : '1 of 1 · Collected (Sold)'}</span>
          </div>
          <p>${escapeHtml(product.description || description)}</p>
          <div class="pdp-specs">
            ${product.material ? `<p><strong>Material:</strong> ${escapeHtml(String(product.material))}</p>` : ''}
            ${product.dimensions || product.size ? `<p><strong>Dimensions:</strong> ${escapeHtml(String(product.dimensions || product.size))}</p>` : ''}
            <p><strong>Shipping:</strong> Flat ₹40 per item via tracked India Post across India.</p>
          </div>
          <a class="cta" href="${escapeHtml(spaUrl)}">${inStock ? 'Buy / Collect on hehe.cafe →' : 'View in gallery on hehe.cafe →'}</a>
          <p class="trust-note">Secure Razorpay checkout (UPI, cards, netbanking) · 7-day transit-damage replacement guarantee.</p>
        </div>
      </div>
      ${relatedHtml}
    </main>
    ${staticFooterHtml(origin)}
  </div>
</body>
</html>
`;
}

export function renderArtistStaticHtml({ artist = {}, slug = '', products = [], siteOrigin = DEFAULT_SITE_ORIGIN, appShellHtml = '' } = {}) {
  const origin = String(siteOrigin || DEFAULT_SITE_ORIGIN).replace(/\/+$/, '');
  const cleanSlug = String(slug || artistSlug(artist?.id || artist?.name || 'artist')).trim();
  const artistName = String(artist?.name || cleanSlug).trim();
  const artistProducts = products.filter(p => isVisibleProduct(p) && artistSlug(p.artist) === cleanSlug);
  const coverImg = artist?.coverImage
    ? resolveImageUrl(artist.coverImage, origin)
    : (artistProducts[0] ? collectProductImages(artistProducts[0], origin)[0] : DEFAULT_SOCIAL_IMAGE);
  const canonicalUrl = `${origin}/artist/${encodeURIComponent(cleanSlug)}`;
  const spaUrl = `${origin}/artist/${encodeURIComponent(cleanSlug)}`;
  let pageTitle = `${artistName} — 1-of-1 Clay Magnets & Art | hehe.cafe`;
  if (pageTitle.length > 60) pageTitle = `${artistName} — Original Art | hehe.cafe`;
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

  const worksList = sortInStockFirst(artistProducts).slice(0, 24).map(p => {
    const pid = String(p.id);
    const pTitle = String(p.title || 'Artwork').trim();
    const pPrice = Number(p.price || 0);
    const pInStock = Number(p.stock ?? 1) > 0;
    const pImg = collectProductImages(p, origin)[0];
    const pHref = `${origin}/product/${encodeURIComponent(pid)}`;
    return `<li class="seo-catalog-card">
      <a class="seo-card-media" href="${escapeHtml(pHref)}" aria-label="${escapeHtml(`View ${pTitle}`)}"><img src="${escapeHtml(pImg)}" alt="${escapeHtml(`${pTitle} by ${artistName}`)}" loading="lazy" decoding="async"></a>
      <div class="seo-card-body">
        <a class="seo-card-title" href="${escapeHtml(pHref)}">${escapeHtml(pTitle)}</a>
        <div class="seo-card-foot"><span>${pPrice > 0 ? `₹${escapeHtml(String(pPrice))}` : 'INR'}</span><span class="${pInStock ? 'avail' : 'sold'}">${pInStock ? '1 of 1 · Available' : '1 of 1 · Sold'}</span></div>
      </div>
    </li>`;
  }).join('\n        ');

  const artistItemsHtml = sortInStockFirst(artistProducts).slice(0, 24).map(p => '<li><a href="' + escapeHtml(origin) + '/product/' + escapeHtml(encodeURIComponent(String(p.id))) + '">' + escapeHtml(String(p.title || 'Artwork')) + (Number(p.price || 0) > 0 ? ' — ₹' + escapeHtml(String(Number(p.price))) : '') + ' (' + (Number(p.stock ?? 1) > 0 ? '1 of 1 Available' : '1 of 1 Sold') + ')</a></li>').join('');
  const prerenderBody = '<section class="container seo-prerender-shell" style="padding:24px 0"><nav aria-label="Breadcrumb"><a href="' + escapeHtml(origin) + '/">Home</a> / <a href="' + escapeHtml(origin) + '/artists">Artists</a> / <span>' + escapeHtml(artistName) + '</span></nav><h1>' + escapeHtml(artistName) + '</h1><p>' + escapeHtml(description) + '</p><p>Every artwork by ' + escapeHtml(artistName) + ' is strictly 1-of-1 — once sold, it is never replicated.</p>' + (artistItemsHtml ? '<ul>' + artistItemsHtml + '</ul>' : '') + '</section>';

  if (appShellHtml) {
    return hydrateAppShellHtml({
      appShellHtml,
      title: pageTitle,
      description,
      canonical: canonicalUrl,
      ogType: 'profile',
      ogImage: coverImg,
      ogImageAlt: artistName + ' — independent artist at hehe.cafe',
      jsonLd,
      prerenderMainHtml: prerenderBody
    });
  }

  return `<!doctype html>
<html lang="en-IN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${escapeHtml(pageTitle)}</title>
  <meta name="description" content="${escapeHtml(description)}">
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
  <meta name="googlebot" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">
${STATIC_FAVICON_LINKS}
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
  <style>${STATIC_SHARED_CSS}</style>
</head>
<body>
  <div class="wrap">
    ${staticHeaderHtml(origin)}
    <nav class="crumb" aria-label="Breadcrumb"><a href="${escapeHtml(origin)}/">Home</a> / <a href="${escapeHtml(origin)}/artists">Artists</a> / <span>${escapeHtml(artistName)}</span></nav>
    <main>
      <div class="artist-hero">
        <img src="${escapeHtml(coverImg)}" alt="${escapeHtml(artistName)}">
        <div>
          <h1>${escapeHtml(artistName)}</h1>
          ${artist?.style ? `<p><strong>Medium &amp; Style:</strong> ${escapeHtml(String(artist.style))}</p>` : ''}
          <p>${escapeHtml(description)}</p>
          <a class="cta" href="${escapeHtml(spaUrl)}">Open ${escapeHtml(artistName)}’s interactive gallery →</a>
        </div>
      </div>
      ${worksList ? `<h2>Artworks by ${escapeHtml(artistName)} (${artistProducts.length})</h2><ul class="seo-catalog-grid">${worksList}</ul>` : ''}
    </main>
    ${staticFooterHtml(origin)}
  </div>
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
      { heading: 'Strictly 1-of-1 Handmade Originals', body: 'Every single piece on hehe.cafe is strictly 1-of-1 — a one and only original hand-sculpted or hand-painted by an independent artist. Once sold, it is gone forever and never reproduced.' },
      { heading: 'Pricing & Orders', body: 'All prices are listed in INR with flat ₹40 per item India Post shipping. Inventory holds during checkout are time-limited to keep unique pieces fairly available to buyers.' },
      { heading: 'Governing Law', body: 'Purchases and use of hehe.cafe are governed by applicable Indian laws and consumer protection guidelines.' }
    ]
  }
};

export function renderArtistsDirectoryStaticHtml({ artists = [], products = [], siteOrigin = DEFAULT_SITE_ORIGIN, appShellHtml = '' } = {}) {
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
  const spaUrl = `${origin}/artists`;
  const pageTitle = 'Independent Artists — Meet the Makers at hehe.cafe';
  const description = 'Discover the independent Indian studio artists crafting strictly 1-of-1 handmade clay fridge magnets, miniature paintings, and unique one-of-a-kind artworks on hehe.cafe.';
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
    ? list.map(a => {
        const aHref = `${origin}/artist/${encodeURIComponent(a.slug)}`;
        const aImg = a.coverImage || DEFAULT_SOCIAL_IMAGE;
        return `<li class="seo-catalog-card">
          <a class="seo-card-media" href="${escapeHtml(aHref)}" aria-label="${escapeHtml(`View ${a.name}`)}"><img src="${escapeHtml(aImg)}" alt="${escapeHtml(a.name)}" loading="lazy" decoding="async"></a>
          <div class="seo-card-body">
            <a class="seo-card-title" href="${escapeHtml(aHref)}">${escapeHtml(a.name)}</a>
            ${a.style ? `<span class="seo-card-meta">${escapeHtml(a.style)}</span>` : ''}
            ${a.count ? `<span class="seo-card-meta">${a.count} artworks</span>` : ''}
          </div>
        </li>`;
      }).join('\n        ')
    : '<li>Artist profiles are published on hehe.cafe.</li>';

  const dirItemsHtml = list.map(a => '<li><a href="' + escapeHtml(origin) + '/artist/' + escapeHtml(encodeURIComponent(a.slug)) + '">' + escapeHtml(a.name) + '</a>' + (a.style ? ' — ' + escapeHtml(a.style) : '') + '</li>').join('');
  const prerenderBody = '<section class="container seo-prerender-shell" style="padding:24px 0"><h1>Independent Artists at hehe.cafe</h1><p>' + escapeHtml(description) + '</p>' + (dirItemsHtml ? '<ul>' + dirItemsHtml + '</ul>' : '') + '</section>';

  if (appShellHtml) {
    return hydrateAppShellHtml({
      appShellHtml,
      title: pageTitle,
      description,
      canonical: canonicalUrl,
      ogType: 'website',
      ogImage,
      ogImageAlt: 'Independent Indian artists at hehe.cafe',
      jsonLd,
      prerenderMainHtml: prerenderBody
    });
  }

  return `<!doctype html>
<html lang="en-IN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${escapeHtml(pageTitle)}</title>
  <meta name="description" content="${escapeHtml(description)}">
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
  <meta name="googlebot" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">
${STATIC_FAVICON_LINKS}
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
  <style>${STATIC_SHARED_CSS}</style>
</head>
<body>
  <div class="wrap">
    ${staticHeaderHtml(origin)}
    <nav class="crumb" aria-label="Breadcrumb"><a href="${escapeHtml(origin)}/">Home</a> / <span>Artists</span></nav>
    <main>
      <h1>Independent Artists at hehe.cafe</h1>
      <p>${escapeHtml(description)}</p>
      <ul class="seo-catalog-grid">${cardsHtml}</ul>
      <a class="cta" href="${escapeHtml(spaUrl)}">Explore interactive artists gallery →</a>
    </main>
    ${staticFooterHtml(origin)}
  </div>
</body>
</html>
`;
}

export function renderInfoStaticHtml({ slug = '', siteOrigin = DEFAULT_SITE_ORIGIN, appShellHtml = '' } = {}) {
  const cleanSlug = String(slug || '').trim().toLowerCase();
  const spec = INFO_PAGE_SPECS[cleanSlug];
  if (!spec) throw new Error(`Unknown info page slug: ${cleanSlug}`);
  const origin = String(siteOrigin || DEFAULT_SITE_ORIGIN).replace(/\/+$/, '');
  const canonicalUrl = `${origin}/info/${encodeURIComponent(cleanSlug)}`;
  const spaUrl = `${origin}/info/${encodeURIComponent(cleanSlug)}`;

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

  const prerenderBody = '<section class="container seo-prerender-shell" style="padding:24px 0"><h1>' + escapeHtml(spec.heading) + '</h1><p>' + escapeHtml(spec.description) + '</p>' + sectionsHtml + '</section>';

  if (appShellHtml) {
    return hydrateAppShellHtml({
      appShellHtml,
      title: spec.title,
      description: spec.description,
      canonical: canonicalUrl,
      ogType: 'website',
      ogImage: DEFAULT_SOCIAL_IMAGE,
      ogImageAlt: spec.heading,
      jsonLd,
      prerenderMainHtml: prerenderBody
    });
  }

  return `<!doctype html>
<html lang="en-IN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${escapeHtml(spec.title)}</title>
  <meta name="description" content="${escapeHtml(spec.description)}">
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
  <meta name="googlebot" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">
${STATIC_FAVICON_LINKS}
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
  <style>${STATIC_SHARED_CSS}</style>
</head>
<body>
  <div class="wrap">
    ${staticHeaderHtml(origin)}
    <nav class="crumb" aria-label="Breadcrumb"><a href="${escapeHtml(origin)}/">Home</a> / <span>${escapeHtml(spec.heading)}</span></nav>
    <main class="info-card">
      <h1>${escapeHtml(spec.heading)}</h1>
      <p>${escapeHtml(spec.description)}</p>
      ${sectionsHtml}
      <a class="cta" href="${escapeHtml(spaUrl)}">Open on hehe.cafe →</a>
    </main>
    ${staticFooterHtml(origin)}
  </div>
</body>
</html>
`;
}
