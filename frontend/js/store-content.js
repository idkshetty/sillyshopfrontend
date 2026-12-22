import {POLICY_DEFAULTS} from './policy-defaults.js';
import {LEGACY_POLICY_DEFAULTS} from './policy-legacy.js';
import {starterCopy} from './placeholder-copy.js';
import {escapeHTML as e,safeImage} from './commerce.js';
import {MAX_INLINE_IMAGE_LENGTH} from './image-data.js';
const field=(label,value,kind='text',max=120)=>({label,value,kind,max});
const body=(label,value)=>field(label,value,'textarea',25000);
const link=(label,value)=>field(label,value,'link',500);
const picture=(label,value)=>field(label,value,'image',MAX_INLINE_IMAGE_LENGTH);
const toggle=(label,value=true)=>field(label,value,'checkbox');
export const CONTENT_SCHEMA={
  brand:{label:'Branding',fields:{name:field('Store name','hehe.cafe'),pageTitle:field('Browser tab title','hehe.cafe · Art & prints'),logo:picture('Store logo','assets/hehe-emblem.svg'),mascot:picture('Studio emblem','assets/hehe-emblem.svg'),accountLogo:picture('Sign-in page artwork','assets/hehe-emblem.svg'),showAccountMascot:toggle('Show sign-in page artwork')}},
  account:{label:'Sign-in & login page',fields:{eyebrow:field('Login eyebrow','Your account'),signInHeading:field('Sign-in heading','Sign in to hehe.cafe'),signUpHeading:field('Create-account heading','Create your hehe.cafe account'),subtitle:field('Login intro text','View your artwork orders and manage your delivery details.','textarea',300),benefit1:field('Highlight 1','Follow your artwork orders'),benefit2:field('Highlight 2','Save delivery details for next time'),googleButtonLabel:field('Google sign-in button label','Continue with Google'),showGoogleLogin:toggle('Show Google sign-in button',true),showEmailLogin:toggle('Show email & password login',true),privacyNote:field('Privacy note','Your account is private. We only use your details to help with your orders.','textarea',300),backLinkLabel:field('Back link label','Continue exploring artworks')}},
  navigation:{label:'Header & navigation',fields:{home:field('Home link label','Home'),shop:field('Shop link label','All artworks'),story:field('Story link label','About hehe.cafe'),account:field('Account link label','My account')}},
  home:{label:'Homepage & shop headings',fields:{eyebrow:field('Homepage eyebrow','hehe.cafe · artworks'),heading:field('Homepage heading','All clay magnets'),shopTitle:field('Shop page heading','Artistic clay magnets for some hehe'),shopDescription:field('Shop page description','Hand-sculpted artistic clay magnets and miniature paintings by Suprita Chatterjee.','textarea',400),checkoutTitle:field('Checkout heading','Checkout'),checkoutDescription:field('Checkout introduction','Complete your delivery details below.','textarea',400),relatedTitle:field('Related products heading','More artworks from hehe.cafe'),searchPlaceholder:field('Search box placeholder (live site only)','Search by artwork name, artist, medium…'),cartTitle:field('Cart drawer heading (live site only)','Your art bag')}},
  artists:{label:'Artists page',fields:{navLabel:field('Artists nav link label','Artists'),eyebrow:field('Artists page eyebrow','hehe.cafe · independent makers'),heading:field('Artists page heading','Meet our artists'),description:field('Artists page intro','Choose an artist to explore their signature style and every handmade piece they’ve crafted for hehe.cafe.','textarea',400)}},
  collections:{label:'Fallback artwork images',fields:{paintingsImage:picture('Fallback image · Paintings (used when an artwork has no photo)','assets/paintings.svg'),clayImage:picture('Fallback image · Clay models','assets/clay-models.svg'),moldsImage:picture('Fallback image · Molds','assets/molds.svg'),rocksImage:picture('Fallback image · Rock paints','assets/rock-paints.svg')}},
  story:{label:'Story & studio section',fields:{pageTitle:field('Our story page heading','About hehe.cafe'),eyebrow:field('Story eyebrow','The space behind the art'),heading:field('Story heading','Welcome to hehe.cafe'),text1:body('Story paragraph one','hehe.cafe is an independent Indian online art gallery for strictly 1-of-1 handmade clay fridge magnets, miniature paintings, and original art gifts crafted by independent artists. Only one of each piece exists — once collected, it is gone forever.'),text2:body('Story paragraph two','From quirky hand-sculpted animal fridge magnets under ₹500 to framed miniature originals, every artwork names its artist, material, and story upfront — shipped across India via tracked India Post at ₹40 per item.'),caption:field('Mascot caption','hehe.cafe'),button:field('Story link label','Explore all artworks'),destination:link('Story link destination','/shop')}},
  footer:{label:'Footer',fields:{showTrustStrip:toggle('Show footer highlight strip',true),trust1Visible:toggle('Show highlight card 1',true),trust1Title:field('Highlight 1 heading','Original handmade art','text',120),trust1Text:field('Highlight 1 subtitle','Made by artists · Unique pieces','text',200),trust2Visible:toggle('Show highlight card 2',true),trust2Title:field('Highlight 2 heading','India Post tracked delivery','text',120),trust2Text:field('Highlight 2 subtitle','₹40 per item across India','text',200),trust3Visible:toggle('Show highlight card 3',true),trust3Title:field('Highlight 3 heading','Protected checkout','text',120),trust3Text:field('Highlight 3 subtitle','Verified UPI, cards & netbanking via Razorpay','text',200),description:field('Footer description','hehe.cafe · An independent art gallery & café storefront for strictly 1-of-1 original handmade artworks crafted by independent artists.','textarea',500),heading1:field('First column heading','Explore hehe.cafe'),heading2:field('Second column heading','Policies & help'),copyright:field('Copyright line ({year} inserts current year)','© {year} hehe.cafe.','text',300),locale:field('Region & currency label','INR ₹ · India Post'),privacyLabel:field('Privacy link label','Privacy'),termsLabel:field('Terms link label','Terms'),link1Label:field('Link 1 label','Home'),link1Url:link('Link 1 destination','/'),link2Label:field('Link 2 label','All artworks'),link2Url:link('Link 2 destination','/shop'),link3Label:field('Link 3 label','Meet our artists'),link3Url:link('Link 3 destination','/artists'),link4Label:field('Link 4 label','My account'),link4Url:link('Link 4 destination','/account'),link5Label:field('Link 5 label','Shipping (₹40/item)'),link5Url:link('Link 5 destination','/info/shipping'),link6Label:field('Link 6 label','Cancellation & returns'),link6Url:link('Link 6 destination','/info/refunds'),link7Label:field('Link 7 label','Contact & grievance'),link7Url:link('Link 7 destination','/info/contact'),link8Label:field('Link 8 label','Privacy policy'),link8Url:link('Link 8 destination','/info/privacy')}},
  pages:{label:'Contact & policy pages',fields:Object.fromEntries(Object.entries(POLICY_DEFAULTS).map(([key,value])=>[key,key.endsWith('Body')?body(key.replace('Body','')+' page text',value):field(key.replace('Title','')+' page title',value)]))},
  seo:{label:'Search & Social SEO',fields:{homeTitle:field('Homepage SEO title (optional override)',''),homeDescription:field('Homepage meta description (optional override)','','textarea',300),ogImage:picture('Default social share image','https://iili.io/ofJ6Nr7.jpg'),keywords:field('Homepage SEO keywords (comma-separated, optional)','','text',260),twitterHandle:field('X / Twitter handle (optional, e.g. @hehecafe)','','text',40),googleSiteVerification:field('Google Search Console verification token (optional)','','text',120)}},
  consent:{label:'Cookie consent banner',fields:{enabled:toggle('Show cookie consent banner to first-time visitors',true),title:field('Banner heading','Your privacy choices · hehe.cafe','text',80),message:field('Banner message','hehe.cafe uses essential storage for your art bag, sign-in, checkout security, page taps & anonymized IP. Optional analytics attribution and marketing cookies stay off unless you choose Accept all or Customize.','textarea',260),acceptLabel:field('Accept all button label','Accept all','text',40),essentialLabel:field('Reject all button label','Reject all','text',40),customizeLabel:field('Customize button label','Customize','text',40),privacyLinkLabel:field('Privacy policy link text','Privacy policy','text',40),grievanceLinkLabel:field('Grievance / contact link text','Grievance & contact','text',40),dialogTitle:field('Preferences dialog heading','Privacy & cookie preferences','text',80),analyticsTitle:field('Analytics option heading','Analytics & performance','text',80),analyticsDesc:field('Analytics option description','Helps us understand traffic sources, search insights, and page speed.','textarea',200),marketingTitle:field('Marketing option heading','Marketing & attribution pixels','text',80),marketingDesc:field('Marketing option description','Optional Meta Pixel & Google Analytics campaign measurement (only loaded if enabled).','textarea',200)}},
  sections:{label:'Section visibility',fields:{collections:toggle('Show artwork catalogue on homepage'),story:toggle('Show homepage story'),footer:toggle('Show footer')}}
};
export const DEFAULT_CONTENT=Object.fromEntries(Object.entries(CONTENT_SCHEMA).map(([section,group])=>[section,Object.fromEntries(Object.entries(group.fields).map(([key,f])=>[key,f.value]))]));
export function contentCategories(c){return [['paintings','paintings'],['clay-models','clay'],['molds','molds'],['rock-paints','rocks']].map(([id,key])=>({id,image:c.collections[key+'Image']}));}
export function cleanInternalHref(url){
  if(typeof url!=='string')return '/';
  const raw=url.trim();
  if(!raw)return '/';
  if(/^#(?:home)?$/i.test(raw))return '/';
  if(/^#(?:shop|artworks|artists|artist\/[a-z0-9-]+|account(?:\/(?:requests|profile))?|info\/(?:contact|shipping|refunds|privacy|terms)|collection\/[a-z-]+|product\/[\w-]+)$/i.test(raw))return '/'+raw.slice(1);
  return raw;
}
export function safeContentLink(value){return typeof value==='string'&&(/^(?:#(?:home|shop|artworks|artists|artist\/[a-z0-9-]+|about|account(?:\/(?:requests|profile))?|info\/(?:contact|shipping|refunds|privacy|terms)|collection\/[a-z-]+|product\/[\w-]+)|\/(?:$|shop|artists|artist\/[a-z0-9-]+|account(?:\/(?:requests|profile))?|info\/(?:contact|shipping|refunds|privacy|terms)|collection\/[a-z-]+|product\/[\w-]+|about\/?)|https:\/\/[^\s<>"']+|mailto:[^\s<>"']+@[^\s<>"']+|tel:\+?[\d -]+)$/.test(value));}
export function normalizeContent(value={}) {
  return Object.fromEntries(Object.entries(CONTENT_SCHEMA).map(([section,group])=>[section,Object.fromEntries(Object.entries(group.fields).map(([key,f])=>{
    let v=starterCopy(value[section]?.[key]);
    if(section==='brand' && key==='accountLogo' && v===undefined)v=starterCopy(value.brand?.mascot);
    if(section==='pages' && key.endsWith('Body') && (v===LEGACY_POLICY_DEFAULTS[key] || v===LEGACY_POLICY_DEFAULTS[key]?.replace(/(?:hello|orders)@hehe\.cafe/gi,'abhishekreddy2499@gmail.com')))v=POLICY_DEFAULTS[key];
    if(section==='pages' && key==='shippingBody' && typeof v==='string')v=v.replace(/\r?\n*Artist-Direct Dispatch \(No Central Warehouse\)\r?\n[^\r\n]+\r?\n*/g,'\n\n').replace(/\n{3,}/g,'\n\n').trim();
    if(f.kind==='image'&&typeof v==='string')v=v.replace(/^assets\/(?:brand-logo|silly-sensei-loading)\.(?:png|webp)$/,'assets/hehe-emblem.svg').replace(/^assets\/(loading-doodles)\.png$/,'assets/$1.webp');
    if(f.kind==='checkbox')return [key,typeof v==='boolean'?v:f.value];
    if(typeof v!=='string')return [key,f.value];
    if(f.kind==='link'&&!safeContentLink(v))return [key,f.value];
    if(f.kind==='image'&&safeImage(v,'')!==v)return [key,f.value];
    return [key,v.slice(0,f.max)];
  }))]));
}
export function validateContent(content){
  for(const [section,group] of Object.entries(CONTENT_SCHEMA))for(const [key,f] of Object.entries(group.fields)){
    const v=content[section]?.[key];
    if(f.kind==='checkbox'){if(typeof v!=='boolean')return `${f.label}: choose a visibility option.`;continue;}
    if(typeof v!=='string'||v.length>f.max)return `${f.label}: use up to ${f.max} characters.`;
    if(f.kind==='link'&&!safeContentLink(v))return `${f.label}: use a store route, HTTPS URL, email or phone link.`;
    if(f.kind==='image'&&(!v||safeImage(v,'')!==v))return `${f.label}: choose an image, an HTTPS image URL or an assets/ path.`;
  }
  return '';
}
export function footerMarkup(c,options={}) {
  const showSystemStatus=Boolean(options&&typeof options==='object'&&options.showSystemStatus===true);
  const f=c.footer,links=start=>Array.from({length:4},(_,i)=>{const n=start+i;return `<a href="${e(cleanInternalHref(f[`link${n}Url`]))}">${e(f[`link${n}Label`])}</a>`;}).join('');
  const brandName = (!c.brand.name || c.brand.name === 'Silly Sensei') ? 'hehe.cafe' : c.brand.name;
  const hasCustomLogo = c.brand.logo && !/^assets\/(?:brand-logo\.(?:webp|png)|hehe-emblem\.svg)$/.test(c.brand.logo);
  const t1 = f.trust1Visible !== false && ((f.trust1Title ?? 'Original handmade art') || (f.trust1Text ?? 'Made by artists · Unique pieces'));
  const t2 = f.trust2Visible !== false && ((f.trust2Title ?? 'India Post tracked delivery') || (f.trust2Text ?? '₹40 per item across India'));
  const t3 = f.trust3Visible !== false && ((f.trust3Title ?? 'Protected checkout') || (f.trust3Text ?? 'Verified UPI, cards & netbanking via Razorpay'));
  const showStrip = f.showTrustStrip !== false && (t1 || t2 || t3);
  return `<div class="container">
    <div class="footer-top">
      <div class="footer-brand-col">
        <div class="footer-social-row" aria-label="Studio contact channels">
          <a class="footer-social-link" href="https://wa.me/918073263514" target="_blank" rel="noopener" aria-label="WhatsApp hehe.cafe"><svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg></a>
          <a class="footer-social-link" href="mailto:abhishekreddy2499@gmail.com" aria-label="Email hehe.cafe"><svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg></a>
          <a class="footer-social-link" href="tel:+918073263514" aria-label="Call hehe.cafe"><svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg></a>
        </div>
        <a href="/" class="brand footer-custom-brand" ${hasCustomLogo ? '' : 'hidden'}><img class="brand-logo" src="${e(c.brand.logo)}" alt="${e(brandName)}" width="44" height="44" ${hasCustomLogo ? '' : 'hidden'}></a>
        <p class="footer-brand-desc sr-only">${e(f.description)}</p>
      </div>
      <div class="footer-links"><h3>${e(f.heading1)}</h3>${links(1)}</div>
      <div class="footer-links"><h3>${e(f.heading2)}</h3>${links(5)}</div>
      <div class="footer-links footer-support-col">
        <h3>Support &amp; care</h3>
        <a href="mailto:abhishekreddy2499@gmail.com">abhishekreddy2499@gmail.com</a>
        <a href="tel:+918073263514">+91 8073 263 514</a>
        <span class="footer-support-hours">Mon–Sat · 10 AM – 7 PM IST</span>
        <a href="/info/contact">Grievance &amp; contact →</a>
      </div>
    </div>
    <div class="footer-giant-brand">
      <a href="/" class="footer-giant-wordmark" aria-label="${e(brandName)} home"><span class="brand-wordmark">${e(brandName)}</span></a>
    </div>
    <div class="footer-trust-strip" aria-label="Gallery highlights" ${showStrip ? '' : 'hidden'}>
      <div class="footer-trust-item" data-trust-card="1" ${t1 ? '' : 'hidden'}><strong>${e(f.trust1Title ?? 'Original handmade art')}</strong>${(f.trust1Text ?? 'Made by artists · Unique pieces') ? `<span>${e(f.trust1Text ?? 'Made by artists · Unique pieces')}</span>` : ''}</div>
      <div class="footer-trust-item" data-trust-card="2" ${t2 ? '' : 'hidden'}><strong>${e(f.trust2Title ?? 'India Post tracked delivery')}</strong>${(f.trust2Text ?? '₹40 per item across India') ? `<span>${e(f.trust2Text ?? '₹40 per item across India')}</span>` : ''}</div>
      <div class="footer-trust-item" data-trust-card="3" ${t3 ? '' : 'hidden'}><strong>${e(f.trust3Title ?? 'Protected checkout')}</strong>${(f.trust3Text ?? 'Verified UPI, cards & netbanking via Razorpay') ? `<span>${e(f.trust3Text ?? 'Verified UPI, cards & netbanking via Razorpay')}</span>` : ''}</div>
    </div>
    <div class="footer-bottom">
      <span>${e(f.copyright.replaceAll('{year}',String(new Date().getFullYear()))).replace(e(c.brand.name),`<a href="/" class="footer-brand-link">${e(brandName)}</a>`)}</span>
      <div class="footer-bottom-links"><a href="/info/refunds">${e(c.pages?.refundsTitle||'Cancellation & returns')}</a><a href="/info/privacy">${e(f.privacyLabel)}</a><a href="/info/terms">${e(f.termsLabel)}</a><button type="button" class="text-link footer-consent-btn" data-action="open-consent">Privacy &amp; cookies</button>${showSystemStatus?'<a href="status.html" target="_blank" rel="noopener">System status</a>':''}<span class="footer-locale-pill">${e(f.locale)}</span></div>
    </div>
  </div>`;
}
export function applyStoreContent(c,page,root=document) {
  const set=(selector,text)=>root.querySelectorAll(selector).forEach(el=>{el.textContent=text;});
  const image=(selector,url)=>root.querySelectorAll(selector).forEach(el=>{if(el.getAttribute('src')!==url)el.setAttribute('src',url);});
  const href=(selector,url)=>root.querySelectorAll(selector).forEach(el=>el.setAttribute('href',url));
  const brandName = (!c.brand.name || c.brand.name === 'Silly Sensei') ? 'hehe.cafe' : c.brand.name;
  const hasCustomLogo = c.brand.logo && !/^assets\/(?:brand-logo\.(?:webp|png)|hehe-emblem\.svg)$/.test(c.brand.logo);
  image('.brand-logo',c.brand.logo);root.querySelectorAll('.brand-logo').forEach(el=>{el.alt=brandName;el.hidden=!hasCustomLogo;});
  root.querySelectorAll('.footer-custom-brand').forEach(el=>{el.hidden=!hasCustomLogo;});
  root.querySelectorAll('.brand-wordmark').forEach(el=>{if((el.dataset?.heheRoll==='1'||el.dataset?.heheTinted==='1')&&el.dataset?.heheOriginal===brandName)return;el.textContent=brandName;});
  image('.story-symbol>img,.dashboard-studio>img',c.brand.mascot);
  image('.account-welcome-art>img',c.brand.accountLogo);
  root.querySelectorAll('.account-welcome-art').forEach(el=>{el.hidden=!c.brand.showAccountMascot;});
  if(c.account){
    set('[data-account-field="eyebrow"]',c.account.eyebrow);
    set('[data-account-field="subtitle"]',c.account.subtitle);
    set('[data-account-field="benefit1"]',c.account.benefit1);
    set('[data-account-field="benefit2"]',c.account.benefit2);
    set('[data-account-field="privacyNote"]',c.account.privacyNote);
    set('[data-account-field="backLinkLabel"]',c.account.backLinkLabel);
    set('[data-account-field="googleButtonLabel"]',c.account.googleButtonLabel);
    root.querySelectorAll('[data-account-field="heading"]').forEach(el=>{
      el.textContent=el.dataset.authMode==='signup'?c.account.signUpHeading:c.account.signInHeading;
    });
    const showEmail=c.account.showEmailLogin!==false;
    const showGoogle=c.account.showGoogleLogin!==false||!showEmail;
    root.querySelectorAll('[data-auth-email-block]').forEach(el=>{el.hidden=!showEmail;});
    root.querySelectorAll('[data-auth-google-block]').forEach(el=>{el.hidden=!showGoogle;});
    root.querySelectorAll('[data-auth-divider]').forEach(el=>{el.hidden=!(showEmail&&showGoogle);});
  }
  set('.desktop-nav>a[href="/"],.desktop-nav>a[href="#home"]',c.navigation.home);set('.desktop-nav>a[href="/shop"],.desktop-nav>a[href="#shop"]',c.navigation.shop);set('.desktop-nav>a[href="/artists"],.desktop-nav>a[href="#artists"]',c.artists.navLabel);set('.desktop-nav>a[data-about-link],.desktop-nav>a[href="#about"]',c.navigation.story);
  for(const [route,key,path] of [['home','home','/'],['shop','shop','/shop'],['account','account','/account']])set(`#mobile-menu>a[href="${path}"],#mobile-menu>a[href="#${route}"]`,c.navigation[key]);
  set('#mobile-menu>a[data-about-link],#mobile-menu>a[href="#about"]',c.navigation.story);
  set('#mobile-menu>a[href="/artists"],#mobile-menu>a[href="#artists"]',c.artists.navLabel);
  root.querySelector('.header-actions>a[href="/account"],.header-actions>a[href="#account"]')?.setAttribute('aria-label',c.navigation.account);
  root.querySelector('.site-header .brand')?.setAttribute('aria-label',brandName+' home');
  set('.home-intro .eyebrow',c.home.eyebrow);set('.home-intro h1,.home-intro h2',c.home.heading);
  if(page==='shop'){set('.page-head h1',c.home.shopTitle);set('.page-head p:not(.eyebrow):not(.filter-panel-label)',c.home.shopDescription);}
  if(page==='artists'){set('.artists-page .page-head .eyebrow',c.artists.eyebrow);set('.artists-page .page-head h1',c.artists.heading);set('.artists-page .page-head p:not(.eyebrow)',c.artists.description);}
  if(page==='checkout'){set('.checkout-wrap>.page-head h1',c.home.checkoutTitle);set('.checkout-wrap>.page-head p:not(.eyebrow)',c.home.checkoutDescription);}
  set('.related .section-heading>h2',c.home.relatedTitle);set('#cart-title',c.home.cartTitle);const search=root.querySelector('#search-input');if(search)search.placeholder='Search '+brandName;
  const homeSearch=root.querySelector('#home-search-input');if(homeSearch)homeSearch.placeholder=c.home.searchPlaceholder;
  set('.story-copy>.eyebrow',c.story.eyebrow);set('.story-copy>h2',c.story.heading);set('.story-copy>p:nth-of-type(2)',c.story.text1);set('.story-copy>p:nth-of-type(3)',c.story.text2);set('.story-symbol>span',c.story.caption);root.querySelectorAll('.story-copy>a').forEach(el=>{const lbl=el.querySelector('.story-cta-label');if(lbl)lbl.textContent=c.story.button;else el.textContent=c.story.button+' →';});href('.story-copy>a',cleanInternalHref(c.story.destination));if(page==='about')set('.page-head>h1',c.story.pageTitle);
  for(const [key,selector] of Object.entries({collections:'.home-artworks-section',story:'.story-block',footer:'#footer'}))root.querySelectorAll(selector).forEach(el=>el.hidden=key==='story'&&page==='about'?false:!c.sections[key]);
  if(root.nodeType===9)root.title=c.brand.pageTitle;
}
