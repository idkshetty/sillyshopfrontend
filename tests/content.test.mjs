import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DEFAULT_CONTENT,normalizeContent,validateContent,safeContentLink,contentCategories,footerMarkup,applyStoreContent,CONTENT_SCHEMA} from '../frontend/js/store-content.js';
import {parseHTML} from 'linkedom';
import {LEGACY_POLICY_DEFAULTS} from '../frontend/js/policy-legacy.js';
import {accountMarkup} from '../frontend/js/customer-dashboard.js';
import {selectCarouselSlides} from '../frontend/js/product-carousel.js';
import {errorPageMarkup} from '../frontend/js/error-view.js';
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
 assert.match(DEFAULT_CONTENT.pages.shippingBody,/central warehouse/);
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
