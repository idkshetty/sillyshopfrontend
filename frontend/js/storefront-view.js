import { escapeHTML as e, safeImage, cardImage, progressiveImageSources, money, SHIPPING_CHARGE, artworkColorFor, artworkThemeStyle, contrastColorFor, sortArtworks, filterProducts, isDiyKit } from './commerce.js';
import { artistSlug, mergeArtistsWithProducts } from './artists.js';
import { shareURL } from './backend-config.js';
import { contentCategories, DEFAULT_CONTENT } from './store-content.js';
import { bannerMarkup, FALLBACK_BANNER_ARTWORKS, DEFAULT_HOME_SECTIONS, safeStoreLink, normalizeDiyKit } from './store-settings.js';
import { reviewSection } from './shop-effects.js';
import { skeletonMarkup } from './skeletons.js';

export function storyMarkup() {
  return `<section class="story-block">
    <div class="story-symbol">
      <img src="assets/hehe-emblem.svg" alt="hehe.cafe studio emblem" loading="lazy" decoding="async">
      <span>hehe.cafe</span>
    </div>
    <div class="story-copy">
      <p class="eyebrow">The space behind the art</p>
      <h2>Welcome to hehe.cafe</h2>
      <p>hehe.cafe is an independent art café and online gallery built around original, human-made artworks. We keep the walls pale and quiet so every brushstroke, clay frame and pigment study stands out on its own terms.</p>
      <p>Every piece lists the artwork name, artist, medium and story upfront — shipped via India Post at ₹${SHIPPING_CHARGE} per item.</p>
      <a class="text-link" href="#shop"><span class="story-cta-label">Explore all artworks</span> <span aria-hidden="true">→</span></a>
    </div>
  </section>`;
}

export function diyKitShowcaseMarkup(settings = null, products = []) {
  if (!settings || settings.diyKitEnabled !== true) return '';
  const diy = normalizeDiyKit(settings.diyKit);
  if (diy.showHomepageBanner === false) return '';
  const kitProducts = (Array.isArray(products) ? products : []).filter(p => p && p.visible && !p.archived && isDiyKit(p));
  const kitCount = kitProducts.length;
  const ctaAttr = kitCount
    ? `type="button" class="button" data-action="set-filter-type" data-type="DIY Kit"`
    : `type="button" class="button outline" data-action="set-filter-type" data-type="DIY Kit"`;
  return `<section class="diy-kit-showcase" aria-label="${e(diy.title)}">
    <div class="diy-kit-showcase-media">
      <img src="${e(diy.image)}" alt="${e(diy.title)}" loading="lazy" decoding="async">
    </div>
    <div class="diy-kit-showcase-copy">
      <div class="diy-kit-showcase-top">
        <span class="badge diy-kit-badge">${e(diy.badgeText)}</span>
        ${diy.priceHint > 0 ? `<span class="diy-kit-price-hint">From ${money(diy.priceHint)}</span>` : ''}
      </div>
      <h3>${e(diy.title)}</h3>
      <p class="diy-kit-showcase-sub">${e(diy.subtitle)}</p>
      <p class="diy-kit-showcase-inc">${e(diy.includesText)}</p>
      <div class="diy-kit-showcase-actions">
        ${kitCount
          ? `<button ${ctaAttr}>Browse ${kitCount} DIY ${kitCount === 1 ? 'Kit' : 'Kits'} →</button>`
          : '<span class="small muted">New DIY Paint Kits dropping soon — add a product with category "DIY Kit" to list it here.</span>'}
      </div>
    </div>
  </section>`;
}

export function productCardMarkup(p, content = DEFAULT_CONTENT, { index = 99, settings = null } = {}) {
  const CATEGORIES = contentCategories(content);
  const categoryOf = id => CATEGORIES.find(c => c.id === id);
  const fallbackImg = categoryOf(p.category)?.image || 'https://iili.io/ofJ6Nr7.jpg';
  const prog = progressiveImageSources(p, 0, fallbackImg);
  const eager = Number.isInteger(index) && index >= 0 && index < 6;
  const loadAttr = eager ? (index === 0 ? 'fetchpriority="high"' : '') : 'loading="lazy"';
  const artist = p.artist || 'Suprita Chatterjee';
  const slug = artistSlug(artist);
  const productType = p.productType || 'Fridge Magnet';
  const desc = (p.description || 'Original handmade artwork from hehe.cafe.').trim();
  const specs = [p.material, p.dimensions].filter(Boolean).join(' · ');
  const themeStyle = artworkThemeStyle(p);
  const bgColor = artworkColorFor(p);
  const soldOut = p.stock < 1;
  const diy = isDiyKit(p);
  const diyCfg = diy ? normalizeDiyKit(settings?.diyKit) : null;
  return `<article class="product-card ${soldOut ? 'is-sold-out-card' : ''} ${diy ? 'is-diy-kit-card' : ''}" data-product-card data-product-id="${e(p.id)}" data-bg-color="${e(bgColor)}" style="${themeStyle}">
    <a class="product-card-image" href="#product/${e(p.id)}">
      <div class="artwork-mat-frame">
        <img src="${e(prog.src)}"${prog.hdSrc ? ` data-hd-src="${e(prog.hdSrc)}"` : ''}${prog.fallbackSrc ? ` data-fallback-src="${e(prog.fallbackSrc)}"` : ''} alt="${e(p.title)} by ${e(artist)}" width="600" height="600" ${loadAttr} decoding="async" data-artwork-img>
      </div>
      ${!soldOut && p.tag ? `<span class="badge unique-badge">${e(p.tag)}</span>` : (!soldOut && diy ? `<span class="badge unique-badge diy-kit-badge">${e(diyCfg.badgeText)}</span>` : '')}
    </a>
    <div class="product-card-body">
      <div class="product-card-meta-top">
        <p class="artwork-artist">Artist · <a class="artist-link" href="#artist/${e(slug)}">${e(artist)}</a></p>
        <span class="artwork-type-pill">${e(productType)}</span>
      </div>
      <h2><a href="#product/${e(p.id)}">${e(p.title)}</a></h2>
      ${soldOut ? '<span class="card-sold-out-pill">Sold out</span>' : ''}
      <p class="artwork-card-description">${e(desc)}</p>
      ${diy ? `<p class="diy-kit-card-note">${e(diyCfg.includesText)}</p>` : ''}
      ${specs ? `<p class="artwork-card-specs">${e(specs)}</p>` : ''}
      <div class="product-card-price-row">
        <p class="price">${money(p.price)}${p.comparePrice > p.price ? ` <del>${money(p.comparePrice)}</del>` : ''}</p>
        <span class="shipping-tag">+ ₹${SHIPPING_CHARGE} shipping</span>
      </div>
      <div class="product-card-actions ${soldOut ? 'is-sold-out-actions' : ''}">
        ${soldOut
      ? `<button type="button" class="button artwork-cart-btn is-sold-out" disabled>Sold out</button>`
      : `<button class="button artwork-cart-btn" data-action="add" data-id="${e(p.id)}" data-artwork-btn style="${themeStyle}">Add to bag</button>
             <button type="button" class="quick-buy-btn" data-action="quick-buy" data-id="${e(p.id)}" title="Buy now (₹${SHIPPING_CHARGE} per item India Post shipping)">Buy now →</button>`}
      </div>
    </div>
  </article>`;
}

export function categoryTabsMarkup(products, filter = {}, settings = null) {
  const diyAllowed = settings ? settings.diyKitEnabled === true : false;
  const list = (Array.isArray(products) ? products : []).filter(p => p && p.visible && !p.archived && (diyAllowed || !isDiyKit(p)));
  const counts = new Map();
  for (const p of list) {
    const t = String(p.productType || 'Fridge Magnet').trim() || 'Fridge Magnet';
    counts.set(t, (counts.get(t) || 0) + 1);
  }
  const types = [...counts.keys()];
  if (diyAllowed && !types.some(t => t.toLowerCase() === 'diy kit')) types.push('DIY Kit');
  if (types.length < 2 && !diyAllowed) return '';
  const activeType = String(filter?.productType || '').trim();
  return `<div class="store-cat-tabs" id="store-cat-tabs" role="tablist" aria-label="Product categories">
    <button type="button" role="tab" aria-selected="${!activeType}" class="store-cat-tab ${!activeType ? 'is-active' : ''}" data-action="set-filter-type" data-type="">All artworks <small>${list.length}</small></button>
    ${types.map(t => {
      const cnt = counts.get(t) || 0;
      const isAct = activeType.toLowerCase() === t.toLowerCase();
      return `<button type="button" role="tab" aria-selected="${isAct}" class="store-cat-tab ${isAct ? 'is-active' : ''}" data-action="set-filter-type" data-type="${e(t)}">${e(t)} <small>${cnt}</small></button>`;
    }).join('')}
  </div>`;
}

export function homeFilterPanelMarkup(products, filter = {}, settings = null) {
  const diyAllowed = settings ? settings.diyKitEnabled === true : true;
  const types = [...new Set((Array.isArray(products) ? products : []).filter(p => p && p.visible && !p.archived && (diyAllowed || !isDiyKit(p))).map(p => (p.productType || 'Fridge Magnet').trim()).filter(Boolean))];
  const sortOptions = [
    ['', 'Studio order'],
    ['title-asc', 'Alphabetical (A → Z)'],
    ['title-desc', 'Alphabetical (Z → A)'],
    ['newest', 'Latest artworks'],
    ['price-asc', 'Price (low → high)'],
    ['price-desc', 'Price (high → low)']
  ];
  const currentSort = filter.sort || '';
  const activeCount = Number(Boolean(currentSort)) + Number(Boolean(filter.discounted)) + Number(Boolean(filter.available)) + Number(Boolean(filter.productType));
  return `<div class="home-filter-wrap">
    <button type="button" class="home-filter-btn ${activeCount ? 'has-active' : ''}" data-action="toggle-filter-menu" aria-expanded="false" aria-controls="home-filter-panel">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M7 12h10M10 18h4"/></svg>
      <span>Filter</span>
      ${activeCount ? `<span class="filter-count-dot">${activeCount}</span>` : ''}
    </button>
    <div id="home-filter-panel" class="home-filter-panel" hidden>
      <div class="filter-panel-group">
        <p class="filter-panel-label">Sort artworks</p>
        <div class="filter-chip-row">
          ${sortOptions.map(([val, label]) => `<button type="button" class="filter-chip ${currentSort === val ? 'is-active' : ''}" data-action="set-filter-sort" data-sort="${e(val)}">${e(label)}</button>`).join('')}
        </div>
      </div>
      <div class="filter-panel-group">
        <p class="filter-panel-label">Show</p>
        <div class="filter-chip-row">
          <button type="button" class="filter-chip ${filter.discounted ? 'is-active' : ''}" data-action="toggle-filter-discounted">Discounted items</button>
          <button type="button" class="filter-chip ${filter.available ? 'is-active' : ''}" data-action="toggle-filter-available">In stock only</button>
        </div>
      </div>
      ${(types.length > 1 || types.some(t => t.toLowerCase() === 'diy kit')) ? `<div class="filter-panel-group">
        <p class="filter-panel-label">Category</p>
        <div class="filter-chip-row">
          <button type="button" class="filter-chip ${!filter.productType ? 'is-active' : ''}" data-action="set-filter-type" data-type="">All types</button>
          ${types.map(t => `<button type="button" class="filter-chip ${filter.productType === t ? 'is-active' : ''}" data-action="set-filter-type" data-type="${e(t)}">${e(t)}</button>`).join('')}
        </div>
      </div>`: ''}
      <div class="filter-panel-group filter-panel-footer">
        <a class="filter-artist-cta" href="#artists">Filter by artist →</a>
        ${activeCount ? `<button type="button" class="text-link" data-action="reset-filters">Reset all</button>` : ''}
      </div>
    </div>
  </div>`;
}

export function promoBlockMarkup(block) {
  if (!block || block.enabled === false) return '';
  const hasCopy = Boolean(block.eyebrow || block.heading || block.body || block.buttonLabel || block.image);
  if (!hasCopy) return '';
  const theme = block.theme || 'warm-paper';
  const align = block.align === 'center' ? 'center' : 'left';
  const img = block.image ? safeImage(block.image, '') : '';
  const link = safeStoreLink(block.buttonLink || '#shop');
  return `<section class="promo-block is-theme-${e(theme)} is-align-${e(align)} ${img ? 'has-image' : ''}" data-promo-block="${e(block.id)}">
    <div class="promo-block-copy">
      ${block.eyebrow ? `<p class="eyebrow">${e(block.eyebrow)}</p>` : ''}
      ${block.heading ? `<h2>${e(block.heading)}</h2>` : ''}
      ${block.body ? `<p class="promo-block-body">${e(block.body)}</p>` : ''}
      ${block.buttonLabel ? `<a class="button promo-block-cta" href="${e(link)}"><span class="promo-cta-label">${e(block.buttonLabel)}</span> <span aria-hidden="true">→</span></a>` : ''}
    </div>
    ${img ? `<div class="promo-block-media"><img src="${e(img)}" alt="${e(block.heading || 'Studio promotion')}" loading="lazy" decoding="async"></div>` : ''}
  </section>`;
}

export function stockRefreshBarMarkup(stockSchedule = null) {
  if (!stockSchedule || stockSchedule.showTimerOnSite !== true || stockSchedule.autoRefreshEnabled !== true || stockSchedule.paused === true) {
    return '';
  }
  const nextRefreshAt = Number(stockSchedule.nextRefreshAt) || 0;
  if (nextRefreshAt <= 0) return '';
  return `<div class="stock-refresh-bar" data-stock-refresh-bar data-next-refresh="${nextRefreshAt}">
    <span class="stock-refresh-label">Next stock refresh in</span>
    <strong class="stock-refresh-clock" data-stock-refresh-clock>--h --m --s</strong>
  </div>`;
}

export function homeMarkup(products, storeSettings, content = DEFAULT_CONTENT, { catalogLoading = false, catalogError = '', filter = { sort: '', available: false, discounted: false, productType: '', search: '' }, artists = [], customerReviews = [], stockSchedule = null } = {}) {
  const sortMode = filter?.sort || storeSettings?.artworkSort || 'manual';
  const diyAllowed = storeSettings?.diyKitEnabled === true;
  const publicList = (Array.isArray(products) ? products : []).filter(p => diyAllowed || !isDiyKit(p));
  const CATEGORIES = contentCategories(content);
  const allVisible = filterProducts(publicList, { sort: sortMode, available: Boolean(filter?.available), discounted: Boolean(filter?.discounted), productType: filter?.productType || '', search: filter?.search || '' });
  const hasFilter = Boolean(filter?.sort || filter?.available || filter?.discounted || filter?.productType || filter?.search);
  const hiddenCompat = `<div class="collection-image" hidden aria-hidden="true"><img src="${e(CATEGORIES[0]?.image || 'assets/paintings.svg')}" alt=""></div>`;
  const bannerHtml = bannerMarkup(storeSettings, sortArtworks(publicList.filter(p => p.visible && !p.archived), storeSettings?.artworkSort || 'manual'));
  const diySpotlightHtml = !hasFilter ? diyKitShowcaseMarkup(storeSettings, products) : '';
  const artworksHtml = `<section id="artworks" class="home-artworks-section" aria-labelledby="home-artworks-heading">
      <div class="home-intro home-intro-row">
        <div>
          <p class="eyebrow">${e(content?.home?.eyebrow || 'hehe.cafe · artworks')}</p>
          <h2 id="home-artworks-heading">${e(content?.home?.heading || 'All clay magnets')}</h2>
        </div>
        ${homeFilterPanelMarkup(publicList, filter, storeSettings)}
      </div>
      ${categoryTabsMarkup(publicList, filter, storeSettings)}
      ${diySpotlightHtml}
      <div id="product-results">
        ${catalogLoading ? skeletonMarkup('products', 'Loading artworks…') : catalogError && !allVisible.length ? `<div class="empty-state" role="alert"><h2>Artworks could not load</h2><p>Check your connection and try again.</p><button class="button outline" data-action="retry">Try again</button></div>` : allVisible.length ? `<div class="product-grid">${allVisible.map((p, idx) => productCardMarkup(p, content, { index: idx, settings: storeSettings })).join('')}</div>` : hasFilter ? `<div class="empty-state"><h2>No matching artworks</h2><p>No pieces match those filters yet.</p><button type="button" class="button outline" data-action="reset-filters">Show all artworks</button></div>` : `<div class="empty-state"><h2>No artworks available yet</h2><p>Check back soon for our next studio drop.</p></div>`}
      </div>
    </section>`;
  const storyHtml = storeSettings?.storyVisible === false ? '' : storyMarkup();
  const reviewsHtml = storeSettings.reviewsVisible ? reviewSection(storeSettings.reviewImages, customerReviews) : '';
  const promoMap = new Map((Array.isArray(storeSettings?.promoBlocks) ? storeSettings.promoBlocks : []).map(b => [b.id, promoBlockMarkup(b)]));
  const sectionOrder = Array.isArray(storeSettings?.homeSectionOrder) && storeSettings.homeSectionOrder.length ? storeSettings.homeSectionOrder : DEFAULT_HOME_SECTIONS;
  const parts = [];
  const seen = new Set();
  for (const id of [...sectionOrder, ...DEFAULT_HOME_SECTIONS, ...promoMap.keys()]) {
    if (seen.has(id)) continue;
    seen.add(id);
    const markup = id === 'banner' ? bannerHtml : id === 'artworks' ? artworksHtml : id === 'story' ? storyHtml : id === 'reviews' ? reviewsHtml : (promoMap.get(id) || '');
    if (markup) parts.push({ id, markup });
  }
  const rules = ['rule-terracotta', 'rule-sage', 'rule-rose'];
  const joined = parts.map((part, idx) => idx === 0 ? part.markup : `<hr class="section-rule ${rules[(idx - 1) % rules.length]}" aria-hidden="true">\n${part.markup}`).join('\n');
  return `<div class="container">
    ${hiddenCompat}
    ${joined}
  </div>`;
}

export function artistsPageMarkup(artists = [], products = [], content = DEFAULT_CONTENT) {
  const list = mergeArtistsWithProducts(artists, products, { includeHidden: false });
  const ac = content?.artists || {};
  return `<div class="container artists-page">
    <div class="page-head">
      <div class="breadcrumbs"><a href="#home">hehe.cafe</a><span>/</span><span>${e(ac.navLabel || 'Artists')}</span></div>
      <p class="eyebrow">${e(ac.eyebrow || 'hehe.cafe · independent makers')}</p>
      <h1>${e(ac.heading || 'Meet our artists')}</h1>
      <p>${e(ac.description || 'Choose an artist to explore their signature style and every handmade piece they’ve crafted for hehe.cafe.')}</p>
    </div>
    <hr class="section-rule rule-terracotta" aria-hidden="true">
    <div class="artist-grid artist-lanyard-grid">
      ${list.map(a => `<a class="artist-card artist-lanyard-card ${a.featured ? 'is-featured-artist' : ''}" href="#artist/${e(a.id)}" data-artist-id="${e(a.id)}" ${a.accentColor ? `style="--artist-accent:${e(a.accentColor)}"` : ''}>
        <div class="lanyard-strap" aria-hidden="true"><span class="lanyard-grommet"></span></div>
        <div class="artist-lanyard-pass">
          <span class="lanyard-slot" aria-hidden="true"></span>
          ${a.featured ? '<span class="artist-featured-badge">Featured</span>' : ''}
          <div class="artist-lanyard-photo"><img src="${e(safeImage(a.coverImage, 'https://iili.io/ofJ6Nr7.jpg'))}" alt="${e(a.name)}" loading="lazy" decoding="async"></div>
          <div class="artist-lanyard-overlay">
            <div class="artist-lanyard-id">
              <h2 class="artist-lanyard-name">${e(a.name)}</h2>
              <span class="artist-style-pill artist-lanyard-role">${e(a.style || 'Independent Studio Artist')}</span>
              ${a.location ? `<span class="artist-location-pill artist-lanyard-loc">${e(a.location)}</span>` : ''}
              ${a.oneLiner ? `<p class="artist-oneliner artist-lanyard-oneliner">${e(a.oneLiner)}</p>` : ''}
            </div>
            <div class="artist-lanyard-meta-col">
              <span class="artist-lanyard-mark">hehe.cafe</span>
              <span class="artist-lanyard-count">${a.artworkCount} ${a.artworkCount === 1 ? 'piece' : 'pieces'}</span>
            </div>
          </div>
        </div>
      </a>`).join('')}
    </div>
  </div>`;
}

export function artistDetailMarkup(artist, artistProducts = [], content = DEFAULT_CONTENT, { settings = null } = {}) {
  const photo = safeImage(artist.coverImage || artist.photo, 'https://iili.io/ofJ6Nr7.jpg');
  const bannerImg = artist.bannerImage ? safeImage(artist.bannerImage, '') : '';
  const count = artistProducts.length;
  const heading = artist.bannerTitle || artist.name;
  const sections = Array.isArray(artist.sections) ? artist.sections.filter(s => s && (s.heading || s.body)) : [];
  const accentStyle = artist.accentColor ? `style="--artist-accent:${e(artist.accentColor)}"` : '';
  return `<div class="container artist-detail-page" ${accentStyle}>
    <div class="breadcrumbs" style="padding-top:24px;margin-bottom:18px"><a href="#home">hehe.cafe</a><span>/</span><a href="#artists">${e(content?.artists?.navLabel || 'Artists')}</a><span>/</span><span>${e(artist.name)}</span></div>
    <section class="artist-pass-stage is-expanded" data-artist-pass-stage>
      <div class="artist-lanyard-wrap">
        <div class="lanyard-strap" aria-hidden="true"><span class="lanyard-grommet"></span></div>
        <div class="artist-lanyard-pass">
          <span class="lanyard-slot" aria-hidden="true"></span>
          <div class="artist-lanyard-photo"><img src="${e(photo)}" alt="${e(artist.name)}"></div>
          <div class="artist-lanyard-overlay">
            <div class="artist-lanyard-id">
              <span class="artist-lanyard-name">${e(artist.name)}</span>
              <span class="artist-lanyard-role">${e(artist.style || 'Independent Studio Artist')}</span>
            </div>
            <span class="artist-lanyard-mark">hehe.cafe</span>
          </div>
        </div>
      </div>
      <div class="artist-pass-details">
        <section class="artist-profile-banner ${bannerImg ? 'has-cover-backdrop' : ''}">
          ${bannerImg ? `<div class="artist-banner-backdrop" aria-hidden="true"><img src="${e(bannerImg)}" alt=""></div>` : ''}
          <div class="artist-banner-copy">
            ${artist.bannerEyebrow ? `<p class="eyebrow artist-banner-eyebrow">${e(artist.bannerEyebrow)}</p>` : ''}
            <div class="artist-card-pills">
              <span class="artist-style-pill">${e(artist.style || 'Independent Studio Artist')}</span>
              ${artist.location ? `<span class="artist-location-pill">${e(artist.location)}</span>` : ''}
            </div>
            <h1>${e(heading)}</h1>
            ${artist.bannerTitle && artist.bannerTitle !== artist.name ? `<p class="artist-byline">${e(artist.name)}</p>` : ''}
            <p class="artist-banner-about">${e(artist.about || artist.oneLiner || `Original handmade artworks by ${artist.name}.`)}</p>
            ${artist.quote ? `<blockquote class="artist-quote">“<span class="artist-quote-text">${e(artist.quote)}</span>”</blockquote>` : ''}
            <div class="artist-banner-meta">
              <span>${count} ${count === 1 ? 'artwork' : 'artworks'} on hehe.cafe</span>
              <button type="button" class="button outline small artist-share-btn" data-action="share-page" data-share-kind="artist" data-share-title="${e(`${artist.name} on hehe.cafe`)}" data-share-subtitle="${e(`${artist.style || 'Independent Studio Artist'} · ${count} ${count === 1 ? 'artwork' : 'artworks'}`)}" data-share-image="${e(bannerImg || photo)}" data-share-text="${e(artist.oneLiner || `Explore original handmade artworks by ${artist.name} on hehe.cafe`)}" data-share-url="${e(shareURL('artist', artist.id, { shareOrigin: settings?.shareOrigin || '' }))}"><svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4"/><path d="m15.4 6.5-6.8 4"/></svg><span>Share artist ↗</span></button>
              ${artist.instagram ? `<a class="text-link" href="${e(artist.instagram)}" target="_blank" rel="noopener">Instagram ↗</a>` : ''}
              ${artist.website ? `<a class="text-link" href="${e(artist.website)}" target="_blank" rel="noopener">Website ↗</a>` : ''}
              <a class="text-link" href="#artists">← All artists</a>
            </div>
          </div>
        </section>
        ${sections.length ? `<section class="artist-custom-sections">${sections.map((sec, idx) => `<article class="artist-custom-section-card" data-artist-sec-idx="${idx}">${sec.heading ? `<h2>${e(sec.heading)}</h2>` : ''}${sec.body ? `<p>${e(sec.body)}</p>` : ''}</article>`).join('')}</section>` : ''}
      </div>
    </section>
    <div class="artist-works-reveal is-expanded" data-artist-works-reveal>
      <hr class="section-rule rule-terracotta" aria-hidden="true">
      <section class="artist-works-section">
        <div class="section-heading">
          <h2>${e(artist.worksHeading || `Artworks by ${artist.name}`)}</h2>
          <a href="#home" class="text-link">All artworks →</a>
        </div>
        ${count ? `<div class="product-grid">${artistProducts.map((p, idx) => productCardMarkup(p, content, { index: idx })).join('')}</div>` : `<div class="empty-state"><h2>No published pieces yet</h2><p>Check back soon for new works by ${e(artist.name)}.</p><a class="button outline" href="#artists">Browse other artists</a></div>`}
      </section>
    </div>
  </div>`;
}

export function productDetailPreviewMarkup(p, content = DEFAULT_CONTENT, related = []) {
  if (!p) return '<div class="container empty-state"><h2>No published artwork to preview</h2><p>Publish an artwork to preview its detail page.</p></div>';
  const artist = p.artist || 'Suprita Chatterjee';
  const prog = progressiveImageSources(p, 0, 'https://iili.io/ofJ6Nr7.jpg');
  const productType = p.productType || 'Fridge Magnet';
  const bgColor = artworkColorFor(p);
  const inkColor = contrastColorFor(bgColor);
  const themeStyle = artworkThemeStyle(p);
  return `<div class="product-immersive-page" style="${themeStyle};--art-accent:${e(bgColor)};--art-ink:${e(inkColor)}">
    <div class="product-immersive-hero"><div class="container product-preview-page">
      <div class="product-topbar">
        <a href="#shop" class="product-float-btn" aria-label="Back"><svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg></a>
        <span class="product-topbar-title">${e(p.title)}</span>
        <span class="product-float-btn" aria-hidden="true"><svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 3h6v6"/><path d="M9 21H3v-6"/><path d="M21 3l-7 7"/><path d="M3 21l7-7"/></svg></span>
      </div>
      <div class="product-immersive-grid">
        <div class="product-stage-column">
          <div class="product-blended-stage"><img src="${e(prog.src)}"${prog.hdSrc ? ` data-hd-src="${e(prog.hdSrc)}"` : ''} alt="${e(p.title)}"></div>
          <div class="product-gallery-dots" aria-hidden="true"><span class="is-active"></span>${(p.images || []).slice(1).map(() => '<span></span>').join('')}</div>
        </div>
        <div class="product-detail-panel">
          <div class="product-title-row">
            <h1>${e(p.title)}</h1>
            <span class="artwork-type-pill">${e(p.dimensions || productType)}</span>
          </div>
          <p class="detail-artist-line">by ${e(artist)} · ${e(productType)}</p>
          <div class="product-tabs" role="tablist"><button type="button" class="product-tab is-active">Description</button><button type="button" class="product-tab">Details</button><button type="button" class="product-tab">Care &amp; Framing</button></div>
          <p class="description">${e(p.description || 'An original piece created at hehe.cafe.')}</p>
          <div class="product-purchase-bar">
            <div class="product-purchase-price"><small>Price</small><strong>${money(p.price)}</strong></div>
            <button type="button" class="product-cart-pill">Add to bag</button>
          </div>
        </div>
      </div>
    </div></div>
    ${related.length ? `<div class="product-related-band"><div class="container"><hr class="section-rule rule-terracotta" aria-hidden="true"><section class="related"><div class="section-heading"><h2>${e(content?.home?.relatedTitle || 'More artworks from hehe.cafe')}</h2><a href="#home" class="text-link">View all artworks →</a></div><div class="product-grid">${related.map(item => productCardMarkup(item, content)).join('')}</div></section></div></div>` : ''}
  </div>`;
}

function renderPolicyBlockLines(lines = []) {
  const out = [];
  let mode = '', items = [];
  const flush = () => {
    if (!items.length) return;
    const tag = mode === 'ol' ? 'ol' : 'ul';
    const cls = mode === 'ol' ? 'policy-list is-ordered' : 'policy-list';
    out.push(`<${tag} class="${cls}">${items.map(t => `<li>${e(t)}</li>`).join('')}</${tag}>`);
    items = []; mode = '';
  };
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    if (line.startsWith('• ')) {
      if (mode && mode !== 'ul') flush();
      mode = 'ul';
      items.push(line.slice(2).trim());
    } else if (/^\d+\.\s+/.test(line)) {
      if (mode && mode !== 'ol') flush();
      mode = 'ol';
      items.push(line.replace(/^\d+\.\s+/, '').trim());
    } else {
      flush();
      out.push(`<p>${e(line)}</p>`);
    }
  }
  flush();
  return out.join('');
}

export function infoMarkup(content, id) {
  const GUIDE_SWITCHER_LINKS = [
    ['guideClayMagnets', 'Clay Magnets', '/clay-fridge-magnets-india.html'],
    ['guideAnimalMagnets', 'Animal Magnets', '/cute-animal-fridge-magnets-india.html'],
    ['guideGiftsUnder500', 'Gifts Under ₹500', '/handmade-gifts-under-500-india.html'],
    ['guideArtGifts', 'Art Gifts Guide', '/handmade-art-gifts-india.html'],
    ['guideMiniaturePaintings', 'Miniature Paintings', '/miniature-paintings-india.html']
  ];
  const isGuide = GUIDE_SWITCHER_LINKS.some(([gid]) => gid === id);
  if (!isGuide && !['contact', 'shipping', 'refunds', 'privacy', 'terms'].includes(id)) return '';
  const title = content.pages[id + 'Title'];
  const brandName = (!content.brand.name || content.brand.name === 'Silly Sensei') ? 'hehe.cafe' : content.brand.name;
  const blocks = String(content.pages[id + 'Body'] || '').split(/\n\s*\n/).map(b => b.trim()).filter(Boolean);
  const toc = [];
  let metaHtml = '';
  const bodySections = [];
  blocks.forEach((block, idx) => {
    const lines = block.split('\n').map(l => l.trim()).filter(Boolean);
    if (!lines.length) return;
    if (idx === 0 && /^Last updated:/i.test(lines[0])) {
      metaHtml = `<div class="policy-meta-banner"><span class="policy-updated-pill">${e(lines[0])}</span>${lines.slice(1).map(l => `<p class="policy-meta-line">${e(l)}</p>`).join('')}</div>`;
      return;
    }
    const first = lines[0];
    const isHeading = lines.length >= 2 && first.length <= 90 && !first.startsWith('•') && !/[.:]$/.test(first);
    if (isHeading) {
      const secId = `policy-sec-${idx}`;
      toc.push({ id: secId, label: first });
      bodySections.push(`<section class="policy-section" aria-labelledby="${secId}"><h2 id="${secId}" class="policy-sec-heading">${e(first)}</h2>${renderPolicyBlockLines(lines.slice(1))}</section>`);
    } else {
      bodySections.push(`<div class="policy-section">${renderPolicyBlockLines(lines)}</div>`);
    }
  });
  if (id === 'privacy') {
    toc.push({ id: 'policy-sec-maps', label: 'Delivery maps and location' });
    bodySections.push('<section class="map-privacy policy-section" aria-labelledby="policy-sec-maps"><h2 id="policy-sec-maps" class="policy-sec-heading">Delivery maps and location</h2><p>Address search sends your location query to Photon. Esri World Imagery and OpenStreetMap receive requests for the map area you view. Your name, email address and phone number are not included in these map requests. These providers also receive ordinary connection information, such as your IP address.</p><p>Device location is requested only when you choose Use my location. Your confirmed pin is saved with your order and may appear on a delivery label. Delivery links and label QR codes open Google Maps.</p><h3>Using the delivery map</h3><p>Hover over the map and scroll with your mouse wheel or trackpad to zoom. On touchscreens, pinch with two fingers. Tap the map or drag the pin to your entrance, then confirm it. Keyboard users can focus the map, pan with arrow keys, and choose Pin map centre.</p></section>');
  }
  const switcherLinks = [
    ['shipping', 'Shipping'],
    ['refunds', 'Returns & Refunds'],
    ['privacy', 'Privacy Policy'],
    ['terms', 'Terms & Conditions'],
    ['contact', 'Contact']
  ];
  const switcherHtml = isGuide
    ? `<nav class="policy-page-switcher" aria-label="Studio buying guides">${GUIDE_SWITCHER_LINKS.map(([gid, label, href]) => `<a href="${e(href)}" class="policy-switch-pill ${id === gid ? 'is-active' : ''}"${id === gid ? ' aria-current="page"' : ''}>${e(label)}</a>`).join('')}</nav>`
    : `<nav class="policy-page-switcher" aria-label="Store policies">${switcherLinks.map(([pid, label]) => `<a href="/info/${e(pid)}" class="policy-switch-pill ${id === pid ? 'is-active' : ''}"${id === pid ? ' aria-current="page"' : ''}>${e(label)}</a>`).join('')}</nav>`;
  const tocChips = toc.map((s, i) => {
    const tocLabel = s.label.replace(/^\d+\.\s*/, '');
    return `<button type="button" class="policy-toc-chip ${i === 0 ? 'is-active' : ''}" data-action="scroll-policy-sec" data-target="${e(s.id)}"><span class="policy-toc-title">${e(tocLabel)}</span><span class="policy-toc-idx">${String(i + 1).padStart(2, '0')}</span></button>`;
  }).join('');
  const tocHtml = toc.length >= 3
    ? `<aside class="policy-toc" aria-label="Table of contents"><button type="button" class="policy-toc-toggle" data-action="toggle-policy-toc" aria-expanded="false"><span class="policy-toc-current">Table of contents</span><svg class="policy-toc-chevron" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 6 8 10.5 12.5 6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"/></svg></button><div class="policy-toc-drawer"><span class="policy-toc-label">Table of contents</span><div class="policy-toc-chips">${tocChips}</div></div></aside>`
    : '';
  const accountCtaHtml = (id === 'privacy' || id === 'contact') ? `<aside class="policy-cta-box"><div><strong>Exercise your DPDP data &amp; privacy rights anytime</strong><p>Download your data (JSON), clear your saved delivery address and uploads, or delete your account directly from your dashboard.</p></div><a class="button small policy-cta-btn" href="/account/profile">Open My details →</a></aside>` : '';
  const eyebrowText = isGuide ? `${brandName} · Studio guides` : `${brandName} · Policies & help`;
  return `<article class="info-page ${tocHtml ? 'has-toc' : 'no-toc'}"><header class="policy-hero-band"><div class="policy-swiss-grid"><div class="policy-hero-header"><div class="breadcrumbs"><a href="/">hehe.cafe</a><span>/</span><span>${e(title)}</span></div><p class="eyebrow">${e(eyebrowText)}</p><h1>${e(title)}</h1>${metaHtml}${switcherHtml}</div></div></header><div class="policy-body-band"><div class="policy-swiss-grid policy-layout ${tocHtml ? 'has-toc' : 'no-toc'}">${tocHtml}<div class="policy-main-col"><div class="policy-content">${bodySections.join('')}</div>${accountCtaHtml}<div class="policy-back-row"><a class="policy-back-pill" href="/">← Back to hehe.cafe</a></div></div></div></div></article>`;
}
