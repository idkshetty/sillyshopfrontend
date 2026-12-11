function escapeHtml(value = '') {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[ch]));
}

function formatCodeText(code = '404') {
  const clean = String(code || '404').trim().slice(0, 6).toUpperCase();
  return clean.split('').join(' ');
}

/**
 * Isometric retro CRT monitor SVG with SMPTE color bars and error code band.
 */
export function retroTvSvg({ code = '404', idSuffix = 'shared' } = {}) {
  const safeId = String(idSuffix || 'shared').replace(/[^a-zA-Z0-9_-]/g, '');
  const clipId = `hehe-tv-screen-${safeId}`;
  const label = escapeHtml(formatCodeText(code));
  return `<svg class="hehe-error-tv" viewBox="0 0 320 265" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <clipPath id="${clipId}">
        <polygon points="154,67 279,23 263,163 142,208" />
      </clipPath>
    </defs>
    <!-- Ground shadow -->
    <polygon points="48,200 130,247 284,185 212,142" fill="#181715" />
    <!-- Monitor rear top housing -->
    <polygon points="56,64 176,20 228,45 110,90" fill="#f7efe2" stroke="#181715" stroke-width="2.4" stroke-linejoin="round" />
    <!-- Left isometric side housing -->
    <polygon points="56,64 110,90 106,216 48,186" fill="#ede4d3" stroke="#181715" stroke-width="2.4" stroke-linejoin="round" />
    <!-- Top front visor rim -->
    <polygon points="110,90 228,45 289,14 146,56" fill="#58b8a8" stroke="#181715" stroke-width="2.4" stroke-linejoin="round" />
    <!-- Front CRT outer frame -->
    <polygon points="146,56 289,14 270,170 134,220" fill="#cbe8df" stroke="#181715" stroke-width="2.4" stroke-linejoin="round" />
    <!-- Front inner left depth wall connecting side to bezel -->
    <polygon points="110,90 146,56 134,220 106,216" fill="#faf5eb" stroke="#181715" stroke-width="2.4" stroke-linejoin="round" />
    <!-- Speaker vent slots on left side -->
    <g stroke="#181715" stroke-width="3" stroke-linecap="round">
      <line x1="64" y1="150" x2="90" y2="164" />
      <line x1="63" y1="160" x2="89" y2="174" />
      <line x1="62" y1="170" x2="88" y2="184" />
      <line x1="61" y1="180" x2="87" y2="194" />
    </g>
    <!-- Rotary channel dial on left housing -->
    <g transform="translate(82 114) rotate(-8)">
      <ellipse cx="0" cy="0" rx="14" ry="17" fill="#58b8a8" stroke="#181715" stroke-width="2.3" />
      <ellipse cx="-2.5" cy="0.5" rx="9" ry="11.5" fill="#e5653c" stroke="#181715" stroke-width="2.2" />
      <circle cx="-4" cy="-3.5" r="2" fill="#fffaf2" />
    </g>
    <!-- SMPTE Color Bars inside CRT screen -->
    <g clip-path="url(#${clipId})">
      <polygon points="142,20 169,20 156,215 129,215" fill="#f6cf46" />
      <polygon points="168,20 192,20 179,215 155,215" fill="#43c6cc" />
      <polygon points="191,20 215,20 202,215 178,215" fill="#51d344" />
      <polygon points="214,20 237,20 224,215 201,215" fill="#df48c9" />
      <polygon points="236,20 258,20 245,215 223,215" fill="#ea4335" />
      <polygon points="257,20 278,20 265,215 244,215" fill="#3b5bdb" />
      <polygon points="277,20 296,20 283,215 264,215" fill="#141312" />
      <!-- Bottom CRT dark plinth inside screen -->
      <polygon points="135,180 276,130 272,175 130,224" fill="#181715" />
      <!-- Inset Error Code Box aligned to isometric plane -->
      <polygon points="154,142 257,104 252,140 150,178" fill="#141312" stroke="#ffffff" stroke-width="1.6" stroke-opacity="0.22" />
      <g transform="matrix(0.935 -0.345 -0.105 0.99 204 146)">
        <text x="0" y="0" text-anchor="middle" dominant-baseline="middle" fill="#ffffff" font-family="'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace" font-weight="700" font-size="24" letter-spacing="2">${label}</text>
      </g>
    </g>
    <!-- Crisp CRT glass outline -->
    <polygon points="154,67 279,23 263,163 142,208" fill="none" stroke="#181715" stroke-width="2.4" stroke-linejoin="round" />
  </svg>`;
}

export function storefrontHeaderMarkup() {
  return `<header class="site-header">
    <div class="header-inner">
      <a href="/#home" class="brand" aria-label="hehe.cafe home"><span class="brand-wordmark">hehe.cafe</span></a>
      <nav class="desktop-nav" aria-label="Main navigation">
        <a href="/#home">Home</a>
        <a href="/#shop">All artworks</a>
        <a href="/#artists">Artists</a>
      </nav>
      <div class="header-actions">
        <a href="/#shop" class="icon-button" aria-label="Search artworks"><svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 5 5" /></svg></a>
        <a href="/#account" class="icon-button" aria-label="Your account"><svg viewBox="0 0 24 24"><circle cx="12" cy="7" r="3.5" /><path d="M4 21v-2a8 8 0 0 1 16 0v2Z" /></svg></a>
        <a href="/#checkout" class="icon-button bag-button" aria-label="Open art bag"><svg viewBox="0 0 24 24"><path d="M5 6h14l1 15H4L5 6Z" /><path d="M9 6V4a3 3 0 0 1 6 0v2M9 9a3 3 0 0 0 6 0" /></svg></a>
      </div>
    </div>
  </header>`;
}

export function storefrontFooterMarkup() {
  const year = new Date().getFullYear();
  return `<div class="container">
    <div class="footer-trust-strip" aria-label="Gallery highlights">
      <div class="footer-trust-item"><strong>Original handmade art</strong><span>Made by artists · Unique pieces</span></div>
      <div class="footer-trust-item"><strong>India Post tracked delivery</strong><span>₹40 per item across India</span></div>
      <div class="footer-trust-item"><strong>Protected checkout</strong><span>Verified UPI, cards &amp; netbanking via Razorpay</span></div>
    </div>
    <div class="footer-top">
      <div class="footer-brand-col">
        <a href="/#home" class="brand"><span class="brand-wordmark">hehe.cafe</span></a>
        <p>hehe.cafe · An independent art gallery &amp; café storefront for original handmade artworks crafted by independent artists.</p>
      </div>
      <div class="footer-links">
        <h3>Explore hehe.cafe</h3>
        <a href="/#home">Home</a>
        <a href="/#shop">All artworks</a>
        <a href="/#artists">Meet our artists</a>
        <a href="/#account">My account</a>
      </div>
      <div class="footer-links">
        <h3>Policies &amp; help</h3>
        <a href="/#info/shipping">Shipping (₹40/item)</a>
        <a href="/#info/refunds">Cancellation &amp; returns</a>
        <a href="/#info/contact">Contact &amp; grievance</a>
        <a href="/#info/privacy">Privacy policy</a>
      </div>
      <div class="footer-links footer-support-col">
        <h3>Support &amp; care</h3>
        <a href="mailto:abhishekreddy2499@gmail.com">abhishekreddy2499@gmail.com</a>
        <a href="tel:+918073263514">+91 8073 263 514</a>
        <span class="footer-support-hours">Mon–Sat · 10 AM – 7 PM IST</span>
        <a href="/#info/contact">Grievance &amp; contact →</a>
      </div>
    </div>
    <div class="footer-bottom">
      <span>© ${year} <a href="/#home" class="footer-brand-link">hehe.cafe</a>.</span>
      <div class="footer-bottom-links">
        <a href="/#info/refunds">Cancellation &amp; returns</a>
        <a href="/#info/privacy">Privacy</a>
        <a href="/#info/terms">Terms</a>
        <span class="footer-locale-pill">INR ₹ · India Post</span>
      </div>
    </div>
  </div>`;
}

export function errorPageMarkup({
  code = '404',
  heading = 'Oops!',
  message = "We couldn't find the page you were looking for",
  ctaLabel = 'Go home',
  ctaHref = '#home',
  ctaAction = '',
  secondaryLabel = '',
  secondaryHref = ''
} = {}) {
  const primary = ctaAction
    ? `<button type="button" class="hehe-error-btn" data-action="${escapeHtml(ctaAction)}">${escapeHtml(ctaLabel)}</button>`
    : `<a class="hehe-error-btn" href="${escapeHtml(ctaHref || '#home')}"><span aria-hidden="true">←</span> ${escapeHtml(ctaLabel)}</a>`;
  const secondary = secondaryLabel
    ? `<a class="hehe-error-btn is-secondary" href="${escapeHtml(secondaryHref || '#home')}">${escapeHtml(secondaryLabel)}</a>`
    : '';
  return `<section class="hehe-error-wrap" aria-labelledby="hehe-error-title">
    <div class="hehe-error-card">
      <div class="hehe-error-grid">
        <div class="hehe-error-media">${retroTvSvg({ code, idSuffix: String(code || '404').toLowerCase() })}</div>
        <div class="hehe-error-copy">
          <h1 id="hehe-error-title">${escapeHtml(heading)}</h1>
          <p class="hehe-error-msg">${escapeHtml(message)}</p>
          <div class="hehe-error-actions">${primary}${secondary}</div>
        </div>
      </div>
    </div>
  </section>`;
}

export function standaloneErrorHtml(options = {}) {
  return `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,700&family=JetBrains+Mono:wght@500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap">
  <link rel="stylesheet" href="/styles/shop.css">
  <link rel="stylesheet" href="/styles/brand.css?v=20261205a">
  <link rel="stylesheet" href="/styles/studio-updates.css?v=20261205f">
  <style>
    body{margin:0;min-height:100vh;display:flex;flex-direction:column;background:#faf8f5}
    main.hehe-error-main{flex:1;display:grid;place-items:center;padding:24px 0}
  </style>
  ${storefrontHeaderMarkup()}
  <main id="main" class="hehe-error-main">
    <div class="container">${errorPageMarkup({ ...options, ctaHref: options.ctaHref || '/' })}</div>
  </main>
  <footer class="site-footer">${storefrontFooterMarkup()}</footer>`;
}
