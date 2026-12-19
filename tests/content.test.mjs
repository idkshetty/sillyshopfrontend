import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DEFAULT_CONTENT,normalizeContent,validateContent,safeContentLink,contentCategories,footerMarkup,applyStoreContent,CONTENT_SCHEMA} from '../frontend/js/store-content.js';
import {parseHTML} from 'linkedom';
import {LEGACY_POLICY_DEFAULTS} from '../frontend/js/policy-legacy.js';
import {accountMarkup} from '../frontend/js/customer-dashboard.js';
import {selectCarouselSlides} from '../frontend/js/product-carousel.js';
import {errorPageMarkup} from '../frontend/js/error-view.js';
import {HEHE_SCRIPTS,DEFAULT_ROLLING_AREAS,syncRollingHeheMarks,restoreRollingHeheMarks,setRollingHeheEnabled,isRollingHeheEnabled,setRollingHeheAreas,getRollingHeheAreas,setHeheBrandColor,getHeheBrandColor} from '../frontend/js/modules/brand-roll.js';
import {scribbleInlineMarkup} from '../frontend/js/modules/scribble-loader.js';
import {DEFAULT_SETTINGS,normalizeSettings,settingsForm} from '../frontend/js/store-settings.js';
import {readFileSync} from 'node:fs';
 test('content schema accepts full defaults and rejects unsafe or oversized drafts',()=>{
  assert.equal(validateContent(DEFAULT_CONTENT),'');
  for(const value of ['javascript:alert(1)','data:text/html,test','//example.com'])assert.equal(safeContentLink(value),false);
  assert.equal(safeContentLink('#artists'),true);
  assert.equal(safeContentLink('#artist/suprita-chatterjee'),true);
 const c=structuredClone(DEFAULT_CONTENT);c.footer.link1Url='javascript:alert(1)';assert.match(validateContent(c),/destination/);
 c.footer.link1Url='#shop';c.home.heading='a'.repeat(121);assert.match(validateContent(c),/heading/);
});
test('normalization fills partial documents, limits schema and escapes markup',()=>{
 const c=normalizeContent({brand:{name:'<script>alert(1)</script>',logo:'javascript:alert(1)'},home:{heading:'New studio'},sections:{footer:false},unknown:{admin:true}});
 assert.equal(c.brand.logo,DEFAULT_CONTENT.brand.logo);assert.equal(c.home.heading,'New studio');assert.equal(c.sections.footer,false);assert.equal(c.unknown,undefined);
 assert.ok(DEFAULT_CONTENT.pages.contactBody.includes('abhishekreddy2499@gmail.com'));
 assert.equal(normalizeContent({pages:{contactBody:'Write to hello@hehe.cafe or orders@hehe.cafe'}}).pages.contactBody,'Write to abhishekreddy2499@gmail.com or abhishekreddy2499@gmail.com');
 assert(!footerMarkup(c).includes('<script>'));assert(footerMarkup(c).includes('&lt;script&gt;'));
 assert.equal(contentCategories(c)[1].id,'clay-models');assert.equal(contentCategories(c).length,4);
});
test('unused dropdown label removed and story button label preserves arrow',()=>{
 assert.equal(CONTENT_SCHEMA.navigation.fields.collections,undefined);
 assert.equal(CONTENT_SCHEMA.collections.fields.paintingsName,undefined);
 const dom=parseHTML('<html><body><div class="story-copy"><a href="#shop"><span class="story-cta-label">Explore all artworks</span> <span>→</span></a></div></body></html>');
 const c=normalizeContent({...DEFAULT_CONTENT,story:{button:'Browse clay art'}});
 applyStoreContent(c,'home',dom.document);
 assert.equal(dom.document.querySelector('.story-cta-label').textContent,'Browse clay art');
 assert.match(dom.document.querySelector('.story-copy>a').textContent,/Browse clay art →/);
});
test('sign-in mascot is editable, can be hidden, and legacy policy copy becomes current wording',()=>{
 const c=normalizeContent({brand:{accountLogo:'assets/custom-studio.webp',showAccountMascot:false},pages:{refundsBody:LEGACY_POLICY_DEFAULTS.refundsBody}});
 assert.equal(c.pages.refundsBody,DEFAULT_CONTENT.pages.refundsBody);
 assert.match(c.pages.refundsBody,/consumer law/);
 assert.match(c.pages.refundsBody,/48 hours/);
 assert.match(DEFAULT_CONTENT.pages.contactBody,/Abhishek Reddy/);
 assert.match(DEFAULT_CONTENT.pages.contactBody,/Vagamon/);
 assert.match(DEFAULT_CONTENT.pages.contactBody,/8073 263 514/);
 assert.match(DEFAULT_CONTENT.pages.shippingBody,/40 per item/);
 assert.doesNotMatch(DEFAULT_CONTENT.pages.shippingBody,/central warehouse/i);
 assert.doesNotMatch(DEFAULT_CONTENT.pages.shippingBody,/Artist-Direct Dispatch/i);
 assert.equal(normalizeContent({pages:{shippingBody:'Intro\n\nArtist-Direct Dispatch (No Central Warehouse)\nhehe.cafe does not maintain a central warehouse or physical fulfillment hub.\n\nFooter'}}).pages.shippingBody,'Intro\n\nFooter');
 assert.match(DEFAULT_CONTENT.pages.privacyBody,/DPDP Act/);
 assert.match(DEFAULT_CONTENT.pages.termsBody,/Idukki District, Kerala/);
 assert.equal(normalizeContent({pages:{contactBody:LEGACY_POLICY_DEFAULTS.contactBody.replace(/(?:hello|orders)@hehe\.cafe/gi,'abhishekreddy2499@gmail.com')}}).pages.contactBody,DEFAULT_CONTENT.pages.contactBody);
 assert.equal(normalizeContent({pages:{shippingBody:'Custom shipping note'}}).pages.shippingBody,'Custom shipping note');
 const dom=parseHTML('<html><body><main></main></body></html>');
 dom.document.querySelector('main').innerHTML=accountMarkup(null,false);
 applyStoreContent(c,'account',dom.document);
 const panel=dom.document.querySelector('.account-welcome-art');
 assert.equal(panel.hidden,true);
 assert.equal(panel.querySelector('img').getAttribute('src'),'assets/custom-studio.webp');
 assert.equal(normalizeContent({brand:{showAccountMascot:true}}).brand.showAccountMascot,true);
});
test('footer highlight strip renders Made by artists · Unique pieces, removes location pill, and is editable and toggleable',()=>{
 const defHtml=footerMarkup(DEFAULT_CONTENT);
 assert.match(defHtml,/Original handmade art/);
 assert.match(defHtml,/Made by artists · Unique pieces/);
 assert(!defHtml.includes('Vagamon, Kerala'));
 const custom=normalizeContent({footer:{trust1Title:'Hand-sculpted works',trust1Text:'Crafted one piece at a time',trust2Visible:false}});
 const customHtml=footerMarkup(custom);
 assert.match(customHtml,/Hand-sculpted works/);
 assert.match(customHtml,/Crafted one piece at a time/);
 assert.match(customHtml,/data-trust-card="2" hidden/);
 const hiddenStrip=normalizeContent({footer:{showTrustStrip:false}});
 assert.match(footerMarkup(hiddenStrip),/footer-trust-strip"[^>]*hidden/);
});
test('legacy Silly Sensei assets migrate to hehe-emblem and sign-in page fields/toggles update live',()=>{
 const migrated=normalizeContent({brand:{logo:'assets/brand-logo.webp',mascot:'assets/silly-sensei-loading.png',accountLogo:'assets/silly-sensei-loading.webp'}});
 assert.equal(migrated.brand.logo,'assets/hehe-emblem.svg');
 assert.equal(migrated.brand.mascot,'assets/hehe-emblem.svg');
 assert.equal(migrated.brand.accountLogo,'assets/hehe-emblem.svg');

 const dom=parseHTML('<html><body><main></main></body></html>');
 dom.document.querySelector('main').innerHTML=accountMarkup(null,false,{content:DEFAULT_CONTENT});
 const customLogin=normalizeContent({
   account:{
     eyebrow:'Collector portal',
     signInHeading:'Welcome back to hehe.cafe',
     subtitle:'Custom login note.',
     googleButtonLabel:'Sign in with Google Account',
     showEmailLogin:false,
     showGoogleLogin:true
   }
 });
 applyStoreContent(customLogin,'account',dom.document);
 assert.equal(dom.document.querySelector('[data-account-field="eyebrow"]').textContent,'Collector portal');
 assert.equal(dom.document.querySelector('[data-account-field="heading"]').textContent,'Welcome back to hehe.cafe');
 assert.equal(dom.document.querySelector('[data-account-field="googleButtonLabel"]').textContent,'Sign in with Google Account');
 assert.equal(dom.document.querySelector('[data-auth-email-block]').hidden,true);
 assert.equal(dom.document.querySelector('[data-auth-google-block]').hidden,false);
});

test('sign-in card shows real product carousel by default with lazy slide loading and preserves custom uploaded art',()=>{
 const products=[
  {id:'art-1',title:'Monsoon Study',artist:'Asha Rao',stock:1,visible:true,archived:false,images:['https://example.com/monsoon.jpg']},
  {id:'art-2',title:'Sunlit Clay',artist:'Kabir Sen',stock:0,visible:true,archived:false,images:['https://example.com/clay.jpg']},
  {id:'art-dup',title:'Duplicate Image',artist:'Kabir Sen',stock:1,visible:true,archived:false,images:['https://example.com/monsoon.jpg']},
  {id:'art-svg',title:'Vector Mock',artist:'Nobody',stock:1,visible:true,archived:false,images:['assets/hehe-emblem.svg']},
  {id:'art-hidden',title:'Hidden Piece',artist:'Secret',stock:1,visible:false,archived:false,images:['https://example.com/hidden.jpg']}
 ];
 const dom=parseHTML(accountMarkup(null,false,{content:DEFAULT_CONTENT,products}));
 const carousel=dom.document.querySelector('[data-login-carousel]');
 assert.ok(carousel);
 const slides=carousel.querySelectorAll('.login-carousel-slide');
 assert.equal(slides.length,2);
 assert.equal(slides[0].querySelector('img').getAttribute('src'),'https://example.com/monsoon.jpg');
 assert.equal(slides[0].querySelector('strong').textContent,'Monsoon Study');
 assert.equal(slides[1].querySelector('img').getAttribute('src'),null);
 assert.equal(slides[1].querySelector('img').getAttribute('data-src'),'https://example.com/clay.jpg');

 const customContent=normalizeContent({brand:{accountLogo:'https://example.com/custom-studio.jpg'}});
 const customDom=parseHTML(accountMarkup(null,false,{content:customContent,products}));
 assert.equal(customDom.document.querySelector('[data-login-carousel]'),null);
 assert.equal(customDom.document.querySelector('.account-welcome-art > img').getAttribute('src'),'https://example.com/custom-studio.jpg');
});

test('signed-in account dashboard renders shell immediately while orders load and embeds gallery carousel card',()=>{
 const products=[
  {id:'sold-1',title:'Sold Out Piece',artist:'Meera',stock:0,visible:true,archived:false,images:['https://example.com/sold.jpg']},
  {id:'live-1',title:'Terracotta Dawn',artist:'Asha Rao',stock:1,visible:true,archived:false,images:['https://example.com/dawn.jpg']},
  {id:'live-dup',title:'Terracotta Dawn Copy',artist:'Asha Rao',stock:1,visible:true,archived:false,images:['https://example.com/dawn.jpg']}
 ];
 const selected=selectCarouselSlides(products,{limit:6});
 assert.equal(selected.length,2);
 assert.equal(selected[0].id,'live-1');
 assert.equal(selected[1].id,'sold-1');

 const html=accountMarkup({uid:'buyer-1',displayName:'Asha Buyer',email:'buyer@example.com'},false,{loaded:false,loading:true,products});
 const dom=parseHTML(html);
 assert.ok(dom.document.querySelector('.customer-dashboard'));
 assert.ok(dom.document.querySelector('#account-recent-list .loading-skeleton'));
 const studioCard=dom.document.querySelector('.dashboard-studio.has-product-carousel');
 assert.ok(studioCard);
 assert.ok(studioCard.querySelector('[data-product-carousel]'));
 assert.equal(studioCard.querySelector('.dashboard-studio-overlay a').getAttribute('href'),'#home');
});

test('unified retro CRT error UI renders on 404/error views and static 404 pages without leaking manager routes',()=>{
 const html=errorPageMarkup({code:'404'});
 const dom=parseHTML(html);
 assert.ok(dom.document.querySelector('.hehe-error-card'));
 assert.ok(dom.document.querySelector('svg.hehe-error-tv'));
 assert.equal(dom.document.querySelector('#hehe-error-title').textContent,'Oops!');
 assert.match(dom.document.querySelector('svg.hehe-error-tv text').textContent,/4 0 4/);
 assert.match(dom.document.querySelector('.hehe-error-btn').textContent,/Go home/);

 const static404=readFileSync(new URL('../frontend/404.html',import.meta.url),'utf8');
 assert.match(static404,/hehe-error-tv/);
 assert.match(static404,/Oops!/);
 assert.match(static404,/<header class="site-header">/);
 assert.match(static404,/<footer class="site-footer">/);

 const mgr404=readFileSync(new URL('../frontend/manager/index.html',import.meta.url),'utf8');
 assert.match(mgr404,/hehe-error-tv/);
 assert.match(mgr404,/<header class="site-header">/);
 assert.match(mgr404,/<footer class="site-footer">/);
 assert.doesNotMatch(mgr404,/manager\.js/);
 assert.doesNotMatch(mgr404,/x7k9m4p2/);
});

test('editorial footer renders social/contact icons, 3 link columns, giant brand wordmark, and preserves admin selectors',()=>{
 const dom=parseHTML(footerMarkup(DEFAULT_CONTENT));
 assert.equal(dom.document.querySelectorAll('.footer-social-row .footer-social-link').length,3);
 assert.equal(dom.document.querySelector('.footer-giant-wordmark .brand-wordmark')?.textContent,'hehe.cafe');
 assert.equal(dom.document.querySelector('.footer-top > div:first-child p')?.textContent,DEFAULT_CONTENT.footer.description);
 assert.equal(dom.document.querySelector('.footer-top > div:nth-of-type(2) h3')?.textContent,DEFAULT_CONTENT.footer.heading1);
 assert.equal(dom.document.querySelector('.footer-top > div:nth-of-type(3) h3')?.textContent,DEFAULT_CONTENT.footer.heading2);
});

test('multi-script rolling wordmark enhances hehe.cafe while keeping .cafe fixed and preserving custom names',()=>{
 assert.equal(HEHE_SCRIPTS.length,10);
 const expectedTexts=['hehe','\u0CB9\u0CBF\u0CB9\u0CBF','\u0939\u093F\u0939\u093F','\u0D39\u0D3F\u0D39\u0D3F','\u0BB9\u0BBF\u0BB9\u0BBF','\u0C39\u0C3F\u0C39\u0C3F','\u09B9\u09BF\u09B9\u09BF','\u0AB9\u0ABF\u0AB9\u0ABF','\u0A39\u0A3F\u0A39\u0A3F','\u0B39\u0B3F\u0B39\u0B3F'];
 assert.deepEqual(HEHE_SCRIPTS.map(s=>s.text),expectedTexts);
 const dom=parseHTML('<html><body data-page="home"><header class="site-header"><span class="brand-wordmark">hehe.cafe</span></header><h1 class="hero-banner-heading">hehe.cafe</h1><span class="artist-lanyard-mark">hehe.cafe</span><div class="story-symbol"><span>hehe.cafe</span></div><span class="hehe-scribble-wordmark">hehe.cafe</span><span class="brand-wordmark custom-store">Other Studio</span><footer class="site-footer"><span class="brand-wordmark">hehe.cafe</span><a class="footer-brand-link">hehe.cafe</a></footer></body></html>');
 setRollingHeheAreas(DEFAULT_ROLLING_AREAS);
 setRollingHeheEnabled(true);
 assert.equal(isRollingHeheEnabled(),true);
 assert.deepEqual(getRollingHeheAreas(),{navbar:true,footer:true,hero:false,story:false,lanyard:false,loader:false});
 const count=syncRollingHeheMarks(dom.document);
 assert.equal(count,3);
 const enhanced=dom.document.querySelectorAll('[data-hehe-roll="1"]');
 assert.equal(enhanced.length,3);
 assert.equal(dom.document.querySelector('.site-header .brand-wordmark')?.getAttribute('data-hehe-roll'),'1');
 assert.equal(dom.document.querySelector('.site-footer .brand-wordmark')?.getAttribute('data-hehe-roll'),'1');
 assert.equal(dom.document.querySelector('.site-footer .footer-brand-link')?.getAttribute('data-hehe-roll'),'1');
 assert.equal(dom.document.querySelector('.hero-banner-heading')?.hasAttribute('data-hehe-roll'),false);
 assert.equal(dom.document.querySelector('.story-symbol > span')?.hasAttribute('data-hehe-roll'),false);
 assert.equal(dom.document.querySelector('.artist-lanyard-mark')?.hasAttribute('data-hehe-roll'),false);
 assert.equal(dom.document.querySelector('.hehe-scribble-wordmark')?.hasAttribute('data-hehe-roll'),false);
 for(const el of enhanced){
  assert.equal(el.getAttribute('aria-label'),'hehe.cafe');
  const slot=el.querySelector('[data-hehe-slot]');
  assert.ok(slot);
  assert.equal(slot.style.width,'');
  const nextEl=el.querySelector('[data-hehe-next]');
  assert.ok(nextEl);
  assert.equal(nextEl.hidden,false);
  assert.equal(el.querySelector('.hehe-roll-dot')?.textContent,'.cafe');
 }
 assert.equal(dom.document.querySelector('.custom-store').textContent,'Other Studio');
 assert.equal(dom.document.querySelector('.custom-store').hasAttribute('data-hehe-roll'),false);
 const prevDocArea=globalThis.document;
 globalThis.document=dom.document;
 try{
  setRollingHeheAreas({navbar:true,footer:true,hero:true,story:true,lanyard:true,loader:true});
  assert.equal(dom.document.querySelectorAll('[data-hehe-roll="1"]').length,7);
  setRollingHeheAreas(DEFAULT_ROLLING_AREAS);
  assert.equal(dom.document.querySelectorAll('[data-hehe-roll="1"]').length,3);
 }finally{
  globalThis.document=prevDocArea;
 }
 setRollingHeheEnabled(false);
 assert.equal(isRollingHeheEnabled(),false);
 assert.equal(syncRollingHeheMarks(dom.document),0);
 assert.equal(dom.document.querySelectorAll('[data-hehe-roll="1"]').length,0);
 assert.equal(dom.document.querySelector('.site-header .brand-wordmark').textContent,'hehe.cafe');
 setRollingHeheEnabled(true);
 assert.equal(syncRollingHeheMarks(dom.document),3);
 restoreRollingHeheMarks(dom.document);
 assert.equal(dom.document.querySelectorAll('[data-hehe-roll="1"]').length,0);
 assert.equal(dom.document.querySelector('.site-header .brand-wordmark').textContent,'hehe.cafe');

 const loaderHtml=scribbleInlineMarkup({label:'Loading studio…'});
 assert.match(loaderHtml,/<span class="hehe-scribble-wordmark">hehe\.cafe<\/span>/);

 assert.equal(DEFAULT_SETTINGS.rollingBrandEnabled,true);
 assert.deepEqual(DEFAULT_SETTINGS.rollingBrandAreas,{navbar:true,footer:true,hero:false,story:false,lanyard:false,loader:false});
 assert.equal(normalizeSettings({}).rollingBrandEnabled,true);
 assert.equal(normalizeSettings({rollingBrandEnabled:false}).rollingBrandEnabled,false);
 assert.deepEqual(normalizeSettings({rollingBrandAreas:{hero:true}}).rollingBrandAreas,{navbar:true,footer:true,hero:true,story:false,lanyard:false,loader:false});
 const formDom=parseHTML(settingsForm(DEFAULT_SETTINGS));
 assert.equal(formDom.document.querySelectorAll('details[open]').length,0);
 assert.equal(formDom.document.querySelectorAll('[data-settings-heading]').length,3);
 assert.ok(formDom.document.querySelector('[data-hehe-color-status]'));
 assert.equal(formDom.document.querySelectorAll('[data-rolling-area]').length,6);
 assert.equal(formDom.document.querySelector('input[name="rollingArea_navbar"]')?.hasAttribute('checked'),true);
 assert.equal(formDom.document.querySelector('input[name="rollingArea_hero"]')?.hasAttribute('checked'),false);
 const rollInput=formDom.document.querySelector('input[name="rollingBrandEnabled"]');
 assert.ok(rollInput);
 assert.equal(rollInput.hasAttribute('checked'),true);
 const offFormDom=parseHTML(settingsForm(normalizeSettings({rollingBrandEnabled:false})));
 assert.equal(offFormDom.document.querySelector('input[name="rollingBrandEnabled"]')?.hasAttribute('checked'),false);

 assert.equal(DEFAULT_SETTINGS.heheColor,'');
 assert.equal(normalizeSettings({heheColor:'#C85A32'}).heheColor,'#c85a32');
 assert.equal(normalizeSettings({heheColor:'abc'}).heheColor,'#aabbcc');
 assert.equal(normalizeSettings({heheColor:'red'}).heheColor,'');
 assert.equal(normalizeSettings({heheColor:'javascript:alert(1)'}).heheColor,'');
 const colorInput=formDom.document.querySelector('input[name="heheColor"]');
 assert.ok(colorInput);
 assert.ok(formDom.document.querySelector('[data-hehe-color-picker]'));
 assert.ok(formDom.document.querySelectorAll('[data-hehe-swatch]').length>=6);
 assert.ok(formDom.document.querySelector('[data-hehe-color-reset]'));

 const prevDoc=globalThis.document;
 globalThis.document=dom.document;
 try{
  setRollingHeheEnabled(false);
  setHeheBrandColor('#c85a32');
  assert.equal(getHeheBrandColor(),'#c85a32');
  assert.equal(dom.document.documentElement.style.getPropertyValue('--hehe-brand-color'),'#c85a32');
  assert.equal(syncRollingHeheMarks(dom.document),0);
  assert.equal(dom.document.querySelectorAll('[data-hehe-roll="1"]').length,0);
  assert.equal(dom.document.querySelector('.site-header .brand-wordmark .hehe-static-accent')?.textContent,'hehe');
  assert.equal(dom.document.querySelector('.site-header .brand-wordmark').textContent,'hehe.cafe');
  assert.equal(dom.document.querySelector('.hero-banner-heading .hehe-static-accent'),null);
  assert.equal(dom.document.querySelector('.artist-lanyard-mark .hehe-static-accent'),null);
  const footerAccent=dom.document.querySelector('.site-footer .brand-wordmark .hehe-static-accent');
  assert.ok(footerAccent);
  assert.equal(footerAccent.textContent,'hehe');
  assert.equal(dom.document.querySelector('.site-footer .brand-wordmark').textContent,'hehe.cafe');
  assert.equal(dom.document.querySelector('.site-footer .footer-brand-link .hehe-static-accent')?.textContent,'hehe');
  setHeheBrandColor('');
  assert.equal(dom.document.querySelectorAll('.hehe-static-accent').length,0);
  assert.equal(dom.document.querySelector('.site-footer .brand-wordmark').textContent,'hehe.cafe');
  setRollingHeheEnabled(true);
  const adminDom=parseHTML('<html><body data-page="admin"><header class="site-header"><span class="brand-wordmark">hehe.cafe</span></header><div class="admin-layout"><span class="brand-wordmark">hehe.cafe</span></div><footer class="site-footer"><span class="brand-wordmark">hehe.cafe</span><a class="footer-brand-link">hehe.cafe</a></footer></body></html>');
  globalThis.document=adminDom.document;
  setHeheBrandColor('#2c6e49');
  syncRollingHeheMarks(adminDom.document);
  assert.equal(adminDom.document.querySelector('header .hehe-static-accent')?.textContent,'hehe');
  assert.equal(adminDom.document.querySelector('.admin-layout .hehe-static-accent'),null);
  assert.equal(adminDom.document.querySelector('footer .brand-wordmark .hehe-static-accent')?.textContent,'hehe');
  assert.equal(adminDom.document.querySelector('footer .footer-brand-link .hehe-static-accent')?.textContent,'hehe');
  setHeheBrandColor('');
 }finally{
  globalThis.document=prevDoc;
 }
});
