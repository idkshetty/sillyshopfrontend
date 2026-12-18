import {escapeHTML as e,money,safeImage} from './commerce.js';
import {customerDigiPin,locationLink} from './location-utils.js';
import {mapPanel} from './delivery-location.js';
import {logoutMarkup} from './logout.js';
import {steppedProgress} from './stepped-progress.js';
import {pageSkeleton,skeletonMarkup} from './skeletons.js';
import {DEFAULT_CONTENT} from './store-content.js';
import {selectCarouselSlides,productCarouselMarkup} from './product-carousel.js';
import {consentStatusSummary,getConsent,normalizeConsentCopy} from './modules/consent.js';
const googleIcon=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 262" aria-hidden="true"><path fill="#4285F4" d="M255.878 133.451c0-10.734-.871-18.567-2.756-26.69H130.55v48.448h71.947c-1.45 12.04-9.283 30.172-26.69 42.356l-.244 1.622 38.755 30.023 2.685.268c24.659-22.774 38.875-56.282 38.875-96.027"/><path fill="#34A853" d="M130.55 261.1c35.248 0 64.839-11.605 86.453-31.622l-41.196-31.913c-11.024 7.688-25.82 13.055-45.257 13.055-34.523 0-63.824-22.773-74.269-54.25l-1.531.13-40.298 31.187-.527 1.465C35.393 231.798 79.49 261.1 130.55 261.1"/><path fill="#FBBC05" d="M56.281 156.37c-2.756-8.123-4.351-16.827-4.351-25.82 0-8.994 1.595-17.697 4.206-25.82l-.073-1.73L15.26 71.312l-1.335.635C5.077 89.644 0 109.517 0 130.55s5.077 40.905 13.925 58.602l42.356-32.782"/><path fill="#EB4335" d="M130.55 50.479c24.514 0 41.05 10.589 50.479 19.438l36.844-35.974C195.245 12.91 165.798 0 130.55 0 79.49 0 35.393 29.301 13.925 71.947l42.211 32.783c10.59-31.477 39.891-54.251 74.414-54.251"/></svg>`;
const statuses={details_received:'Details received',reviewed:'Reviewed by studio',contacted:'Studio contacted you',closed:'Closed',processing:'Preparing your order',packed:'Packed',shipped:'Shipped',out_for_delivery:'Out for delivery',delivered:'Delivered',cancel_requested:'Cancellation requested',cancelled:'Cancelled'};
const date=value=>{const d=new Date(value?.seconds?value.seconds*1000:value);return Number.isNaN(+d)?'Just received':d.toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});};
const icon=path=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">${path}</svg>`;
const icons={overview:icon('<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>'),requests:icon('<path d="m3 7 9-4 9 4v10l-9 4-9-4Z M3 7l9 4 9-4 M12 11v10 M8 5l9 4"/>'),profile:icon('<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>')};
const productImageMap=products=>{
  const map=new Map();
  for(const p of products||[]){if(p?.id&&p.images?.[0])map.set(p.id,p.images[0]);}
  return map;
};
export function filterCustomerRequests(requests=[],{filter='all',query=''}={}){
  const q=String(query||'').trim().toLowerCase();
  return (requests||[]).filter(r=>{
    if(filter==='delivered'&&r.status!=='delivered')return false;
    if(filter==='in_progress'&&(['delivered','cancelled','cancel_requested','closed'].includes(r.status)||r.paymentStatus==='refunded'))return false;
    if(filter==='refunded'&&(!['cancelled','cancel_requested','closed'].includes(r.status)&&r.paymentStatus!=='refunded'))return false;
    if(!q)return true;
    const id=String(r.id||'').toLowerCase();
    const st=String(statuses[r.status]||'').toLowerCase();
    const items=(r.items||[]).map(i=>String(i.title||'').toLowerCase()).join(' ');
    return id.includes(q)||id.slice(0,8).includes(q)||st.includes(q)||items.includes(q);
  });
}
export function emailAuthCardMarkup({mode='signin',loading=false,error='',notice='',compact=false,allowRedirect=false,googleFirst=false,content=null,forgotStep='email',forgotEmail='',forgotBusy=false,forgotCooldownSec=0,forgotResetAtLabel=''}={}){
  const isSignup=mode==='signup';
  const ac=content?.account||DEFAULT_CONTENT.account;
  const showEmail=ac.showEmailLogin!==false;
  const showGoogle=ac.showGoogleLogin!==false||!showEmail;
  const googleLabel=ac.googleButtonLabel||'Continue with Google';
  if(mode==='forgot'&&showEmail){
    const cleanEmail=String(forgotEmail||'').trim().toLowerCase();
    const waitLabel=formatVerifyCooldown(forgotCooldownSec);
    const inbox=inboxLinkForEmail(cleanEmail);
    const inboxAttrs=inbox.external?' target="_blank" rel="noopener noreferrer"':'';
    const resetHint=forgotCooldownSec>0
      ?(forgotResetAtLabel?`Duplicate prevention active · Resend unlocks in ${waitLabel} (at ${e(forgotResetAtLabel)}).`:`To prevent duplicate emails, you can send another link in ${waitLabel}.`)
      :'Check your Inbox or Spam folder — only one active reset link is needed.';
    let bodyHtml='';
    if(forgotStep==='sending'){
      bodyHtml=`<div class="auth-forgot-body is-sending" role="status" aria-live="polite">
        <div class="auth-forgot-spinner" aria-hidden="true"></div>
        <p class="auth-forgot-eyebrow">Password recovery</p>
        <h3>Sending reset link…</h3>
        ${cleanEmail?`<p class="email-verify-pill-wrap"><span class="email-verify-pill">${e(cleanEmail)}</span></p>`:''}
        <p class="auth-forgot-desc">Checking your studio mail service and delivering a single reset link safely.</p>
      </div>`;
    }else if(forgotStep==='sent'){
      bodyHtml=`<div class="auth-forgot-body is-sent" role="status" aria-live="polite">
        <span class="auth-forgot-icon is-success" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg></span>
        <p class="auth-forgot-eyebrow">Reset link sent</p>
        <h3>Check your inbox!</h3>
        ${cleanEmail?`<p class="email-verify-pill-wrap"><span class="email-verify-pill">${e(cleanEmail)}</span></p>`:''}
        <p class="auth-forgot-desc">If an account exists for this email, we’ve sent a password reset link. Open it to choose your new password.</p>
        <div class="auth-forgot-actions">
          <a class="button small email-verify-inbox-btn" href="${e(inbox.href)}"${inboxAttrs}>${e(inbox.label)}${inbox.external?' ↗':''}</a>
          <button type="button" class="button outline small auth-forgot-resend-btn" data-action="forgot-resend" ${forgotBusy||forgotCooldownSec>0?'disabled':''}>${forgotBusy?'Sending…':waitLabel?`Resend in ${waitLabel}`:'Send link again'}</button>
        </div>
        <p id="forgot-notice" class="notice email-verify-notice" role="alert">${e(error||notice||'')}</p>
        <p id="forgot-cooldown-hint" class="email-verify-reset-hint">${resetHint}</p>
        <div class="auth-forgot-footer-links">
          <button type="button" class="text-link" data-action="forgot-change-email">Use a different email</button>
          <button type="button" class="text-link" data-action="auth-mode" data-auth-mode="signin">← Back to sign in</button>
        </div>
      </div>`;
    }else{
      bodyHtml=`<div class="auth-forgot-body">
        <span class="auth-forgot-icon" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/></svg></span>
        <p class="auth-forgot-eyebrow">Password recovery</p>
        <h3>Forgot your password?</h3>
        <p class="auth-forgot-desc">Enter the email address for your hehe.cafe account and we’ll email you a single reset link.</p>
        <form id="forgot-password-form" class="email-auth-form${compact?' is-compact':''}" novalidate>
          <label class="field">Email address<input id="forgot-email-input" name="email" type="email" autocomplete="email" maxlength="254" value="${e(cleanEmail)}" placeholder="you@example.com" required ${forgotBusy?'disabled':''}></label>
          <button type="submit" class="button email-auth-submit" ${forgotBusy?'disabled':''}>${forgotBusy?'Sending reset link…':'Send reset link →'}</button>
          <p id="forgot-notice" class="notice" role="alert">${e(error||notice||'')}</p>
        </form>
        <p id="forgot-cooldown-hint" class="email-verify-reset-hint">${forgotCooldownSec>0?resetHint:''}</p>
        <div class="auth-forgot-footer-links">
          <button type="button" class="text-link" data-action="auth-mode" data-auth-mode="signin">← Back to sign in</button>
        </div>
      </div>`;
    }
    return `<div class="auth-card-methods${compact?' is-compact':''}">
      <div class="auth-forgot-card"><div class="email-verify-bar" aria-hidden="true"><span></span><span></span><span></span><span></span></div>${bodyHtml}</div>
    </div>`;
  }
  const emailBlockHtml=`<div data-auth-email-block ${showEmail?'':'hidden'}>
      <div class="auth-mode-tabs" role="tablist" aria-label="Sign in or create account">
        <button type="button" class="auth-mode-tab ${!isSignup?'is-active':''}" role="tab" aria-selected="${!isSignup}" data-action="auth-mode" data-auth-mode="signin" ${loading?'disabled':''}>Sign in</button>
        <button type="button" class="auth-mode-tab ${isSignup?'is-active':''}" role="tab" aria-selected="${isSignup}" data-action="auth-mode" data-auth-mode="signup" ${loading?'disabled':''}>Create account</button>
      </div>
      <form id="email-auth-form" class="email-auth-form${compact?' is-compact':''}" data-auth-mode="${isSignup?'signup':'signin'}" novalidate>
        ${isSignup?`<label class="field">Full name<input name="name" type="text" autocomplete="name" maxlength="80" placeholder="Your name" required ${loading?'disabled':''}></label>`:''}
        <label class="field">Email address<input name="email" type="email" inputmode="email" autocapitalize="off" autocorrect="off" spellcheck="false" autocomplete="email" maxlength="254" placeholder="you@example.com" required ${loading?'disabled':''}></label>
        <label class="field">Password<div class="password-input-wrap"><input name="password" type="password" autocomplete="${isSignup?'new-password':'current-password'}" minlength="6" maxlength="128" placeholder="${isSignup?'At least 6 characters':'Enter your password'}" required ${loading?'disabled':''}><button type="button" class="password-toggle-btn" data-action="toggle-password" aria-label="Show password" aria-pressed="false">Show</button></div></label>
        ${isSignup?`<label class="field">Confirm password<div class="password-input-wrap"><input name="confirmPassword" type="password" autocomplete="new-password" minlength="6" maxlength="128" placeholder="Re-enter your password" required ${loading?'disabled':''}><button type="button" class="password-toggle-btn" data-action="toggle-password" aria-label="Show confirm password" aria-pressed="false">Show</button></div></label><p id="signup-password-hint" class="auth-password-hint" aria-live="polite"></p>`:''}
        <div class="email-auth-actions">
          <button type="submit" class="button email-auth-submit" ${loading?'disabled':''}>${loading?'Checking your account…':(isSignup?'Create account →':'Sign in with email →')}</button>
          ${!isSignup?`<button type="button" class="text-link auth-forgot-link" data-action="forgot-password" ${loading?'disabled':''}>Forgot password?</button>`:''}
        </div>
        <p id="auth-notice" class="notice" role="alert">${e(error||notice||'')}</p>
      </form>
    </div>`;
  const dividerHtml=`<div class="auth-divider" data-auth-divider aria-hidden="true" ${showEmail&&showGoogle?'':'hidden'}><span>${googleFirst?'or continue with email':'or'}</span></div>`;
  const googleBlockHtml=`<div data-auth-google-block ${showGoogle?'':'hidden'}>
      <button class="google-signin" data-action="signin" ${loading?'disabled':''}>${googleIcon} <span data-account-field="googleButtonLabel">${loading?'Checking your account…':e(googleLabel)}</span></button>
      ${allowRedirect?`<button type="button" class="text-link signin-redirect-link" data-action="signin-redirect" ${loading?'disabled':''}>Popup blocked? Sign in with redirect →</button>`:''}
    </div>`;
  return `<div class="auth-card-methods${compact?' is-compact':''}${googleFirst?' is-google-first':''}">
    ${googleFirst?`${googleBlockHtml}${dividerHtml}${emailBlockHtml}`:`${emailBlockHtml}${dividerHtml}${googleBlockHtml}`}
  </div>`;
}
function signInCard(loading,error,{mode='signin',notice='',allowRedirect=false,content=null,products=[],forgotStep='email',forgotEmail='',forgotBusy=false,forgotCooldownSec=0,forgotResetAtLabel=''}={}) {
  const isSignup=mode==='signup';
  const c=content||DEFAULT_CONTENT;
  const ac=c.account||DEFAULT_CONTENT.account;
  const rawArt=String(c.brand?.accountLogo||'').trim();
  const hasCustomArt=Boolean(rawArt&&rawArt!=='assets/hehe-emblem.svg'&&rawArt!=='./assets/hehe-emblem.svg');
  const slides=hasCustomArt?[]:selectCarouselSlides(products,{limit:8});
  const useCarousel=!hasCustomArt&&slides.length>0;
  const artSrc=safeImage(rawArt||'assets/hehe-emblem.svg','assets/hehe-emblem.svg');
  const showArt=c.brand?.showAccountMascot!==false;
  const heading=mode==='forgot'?'Reset your password':(isSignup?(ac.signUpHeading||'Create your hehe.cafe account'):(ac.signInHeading||'Sign in to hehe.cafe'));
  const artPanel=useCarousel
    ?`<div class="account-welcome-art has-login-carousel" ${showArt?'':'hidden'}>${productCarouselMarkup(slides,{variant:'showcase',extraAttr:'data-login-carousel'})}</div>`
    :`<div class="account-welcome-art" ${showArt?'':'hidden'}><img src="${e(artSrc)}" alt="hehe.cafe studio artwork"></div>`;
  return `<div class="container"><section class="account-welcome">${artPanel}<div class="account-welcome-copy"><p class="eyebrow" data-account-field="eyebrow">${e(ac.eyebrow||'Your account')}</p><h1 data-account-field="heading" data-auth-mode="${mode==='forgot'?'forgot':(isSignup?'signup':'signin')}">${e(heading)}</h1><p data-account-field="subtitle">${e(ac.subtitle||'View your artwork orders and manage your delivery details.')}</p><div class="login-benefits"><p>${icons.requests} <span data-account-field="benefit1">${e(ac.benefit1||'Follow your artwork orders')}</span></p><p>${icons.profile} <span data-account-field="benefit2">${e(ac.benefit2||'Save delivery details for next time')}</span></p></div>${emailAuthCardMarkup({mode,loading,error,notice,allowRedirect,content:c,forgotStep,forgotEmail,forgotBusy,forgotCooldownSec,forgotResetAtLabel})}<p class="small muted" data-account-field="privacyNote">${e(ac.privacyNote||'Your account is private. We only use your details to help with your orders.')}</p><a class="text-link" href="#home" data-account-field="backLinkLabel">${e(ac.backLinkLabel||'Continue exploring artworks')}</a></div></section></div>`;
}
function requestCard(request,{productImages=new Map(),open=false}={}) {
  const c=request.customer, reference=request.id.slice(0,8).toUpperCase();
  const paid=['captured','refunded'].includes(request.paymentStatus);
  const stepIds=paid?['contacted','processing','packed','shipped','out_for_delivery','delivered']:['details_received','reviewed','contacted','closed'];
  const stepLabels=paid?['Confirmed','Preparing','Packed','Shipped','Out for delivery','Delivered']:['Received','Reviewed','Contacted','Closed'];
  const step=Math.max(0,stepIds.indexOf(request.status));
  const refunded=request.paymentStatus==='refunded';
  const failed=request.paymentStatus==='failed';
  const terminal=['cancelled','cancel_requested'].includes(request.status)||(paid&&request.status==='closed')||refunded||failed;
  const terminalLabel=refunded?'Payment refunded':failed?'Payment failed':statuses[request.status]||'Request closed';
  const terminalText=refunded?' · This order is no longer in fulfilment.':failed?' · This order was cancelled because payment failed.':request.status==='cancel_requested'?' · The studio is reviewing your cancellation request.':request.status==='cancelled'?' · This request has been cancelled.':' · This order is closed.';
  const progress=terminal?`<p class="request-progress-note" role="status"><strong>${e(terminalLabel)}</strong>${terminalText}</p>`:steppedProgress(stepLabels,step+1,paid?'Order status progress':'Request status progress');
  const totalQty=(request.items||[]).reduce((n,i)=>n+i.quantity,0);
  const displayTotal=request.quote?.amount?request.quote.amount/100:(Number.isFinite(Number(request.estimatedSubtotal))?Number(request.estimatedSubtotal):0);
  const shippingIncluded=Boolean(request.quote?.shipping>0||request.quote?.freeShipping);
  const leadItem=(request.items||[])[0];
  const leadImg=leadItem?safeImage(leadItem.image||leadItem.thumbnail||productImages.get(leadItem.productId||leadItem.id),''):'';
  const paymentBlock=request.checkoutPayment&&shippingIncluded
    ?(request.paymentStatus!=='captured'&&request.paymentStatus!=='refunded'&&!['cancelled','cancel_requested','closed'].includes(request.status)
      ?`<div class="payment-info">Total due: <strong>${money(request.quote.amount/100)}</strong><p>${request.quote.freeShipping?'Includes free India Post shipping.':`Includes India Post shipping (${money(request.quote.shipping/100)}).`}</p><button class="button small" data-action="pay-request" data-id="${e(request.id)}" data-purpose="items">Pay with Razorpay</button></div>`
      :request.paymentStatus==='captured'
        ?`<div class="payment-info">Payment successful · Total paid: <strong>${money(request.quote.amount/100)}</strong><p>${request.quote.freeShipping?'Includes free India Post shipping.':`Includes India Post shipping (${money(request.quote.shipping/100)}).`}</p></div>`
        :'')
    :request.checkoutPayment
      ?(request.paymentStatus!=='captured'&&request.paymentStatus!=='refunded'&&!['cancelled','cancel_requested','closed'].includes(request.status)
        ?`<div class="payment-info">Pay for items now: <strong>${money(request.quote.amount/100)}</strong><p>Shipping will be confirmed and billed separately by the studio.</p><button class="button small" data-action="pay-request" data-id="${e(request.id)}" data-purpose="items">Pay item subtotal</button></div>`
        :request.paymentStatus==='captured'
          ?`<div class="payment-info">Payment successful · Item subtotal paid: <strong>${money(request.quote.amount/100)}</strong>${request.shippingQuote?.amount>0?request.shippingPaymentStatus==='captured'?`<p>Shipping paid: ${money(request.shippingQuote.amount/100)}</p>`:`<p>Shipping charge due: <strong>${money(request.shippingQuote.amount/100)}</strong></p><button class="button small" data-action="pay-request" data-id="${e(request.id)}" data-purpose="shipping">Pay shipping</button>`:request.shippingQuote?.amount===0?'<p>Shipping confirmed: no additional charge.</p>':'<p>Shipping will be confirmed and billed separately by the studio.</p>'}</div>`
          :'')
    :request.quote&&!['captured','refunded'].includes(request.paymentStatus)&&!['cancelled','cancel_requested','closed'].includes(request.status)
      ?`<div class="payment-info">Studio-confirmed total: <strong>${money(request.quote.amount/100)}</strong><p>Includes the agreed delivery charges. Read the <a class="text-link" href="#info/refunds">cancellation policy</a> before paying.</p><button class="button small" data-action="pay-request" data-id="${e(request.id)}" data-purpose="items">Pay with Razorpay</button></div>`
      :'';
  const statusHint=request.paymentStatus==='captured'
    ?'Payment successful'
    :request.paymentStatus==='refunded'
      ?'Payment refunded'
      :(failed||request.status==='cancelled')
        ?'Payment failed'
        :request.checkoutPayment
          ?'Payment pending'
          :'Awaiting studio quote';
  const trackingHtml=request.tracking?.number?`<div class="order-tracking-box">
    <div class="order-tracking-meta">
      <span class="order-tracking-courier">${e(request.tracking.courier||'India Post')}</span>
      <strong class="order-tracking-number">${e(request.tracking.number)}</strong>
    </div>
    <div class="order-tracking-actions">
      <button type="button" class="button outline small" data-action="copy-tracking" data-tracking="${e(request.tracking.number)}">Copy ID</button>
      <a class="button small" href="${e(request.tracking.url||'https://www.indiapost.gov.in/_layouts/15/dop.portal.tracking/trackconsignment.aspx')}" target="_blank" rel="noopener">Track parcel ↗</a>
    </div>
  </div>`:'';
  const reviewBlock=request.status==='delivered'
    ?(request.reviewStatus==='approved'
      ?`<div class="order-review-status is-approved"><strong>✓ Review published</strong><span>Thank you for sharing your collector note!</span></div>`
      :request.reviewSubmitted
        ?`<div class="order-review-status"><strong>Review submitted · ${e(request.reviewStatus==='rejected'?'Not published':'Pending studio review')}</strong><span>Thank you! You can reach out to the studio anytime.</span></div>`
        :`<form class="order-review-form" data-review-form="${e(request.id)}">
            <div class="order-review-head">
              <div><strong>Leave a collector review</strong><p class="small muted">Share how this piece looks in your space (with an optional photo).</p></div>
              <div class="review-stars-input" role="radiogroup" aria-label="Star rating">
                ${[5,4,3,2,1].map(n=>`<label><input type="radio" name="rating" value="${n}" ${n===5?'checked':''}><span>${n}★</span></label>`).join('')}
              </div>
            </div>
            <label class="field">Your review note<textarea name="comment" required minlength="5" maxlength="600" placeholder="How did it arrive? How are the details?"></textarea></label>
            <div class="order-review-bottom">
              <label class="review-photo-pick"><span>Optional photo (JPG/PNG/WebP)</span><input type="file" name="photo" accept="image/jpeg,image/png,image/webp"></label>
              <button type="submit" class="button small">Submit review →</button>
            </div>
          </form>`)
    :'';
  const cancelBlock=!['cancelled','cancel_requested','closed','packed','shipped','out_for_delivery','delivered'].includes(request.status)
    ?`<div class="cancel-form"><h3>Need to cancel this order?</h3><p class="small muted">Unpaid requests without a confirmed quote are cancelled immediately. Confirmed orders go to the studio for review.</p><label class="field">Reason (optional)<textarea maxlength="500" placeholder="Let the studio know why"></textarea></label><button class="button outline small" data-action="cancel-request" data-id="${e(request.id)}">Confirm cancellation request</button></div>`
    :'<p class="small muted">This order can no longer be cancelled online. Reach out to the studio directly if you need assistance.</p>';
  return `<details class="customer-request order-history-card" data-order-id="${e(request.id)}" ${open?'open':''}>
    <summary>
      <div class="order-thumb-box">${leadImg?`<img src="${e(leadImg)}" alt="${e(leadItem?.title||'Artwork')}" loading="lazy" decoding="async">`:`<span class="order-thumb-fallback">${icons.requests}</span>`}</div>
      <div class="order-meta-cols">
        <div class="order-meta-col"><small>Order number</small><strong>#${e(reference)}</strong></div>
        <div class="order-meta-col"><small>Ordered date</small><strong>${date(request.createdAt)}</strong></div>
        <div class="order-meta-col"><small>Status</small><span class="request-status status-${e(request.status)}">${e(statuses[request.status]||'Details received')}</span></div>
      </div>
      <div class="order-summary-right">
        <span class="order-pay-pill ${paid?'is-paid':(failed||request.status==='cancelled')?'is-failed':'is-pending'}">${e(statusHint)}</span>
        <div class="request-amount"><strong>${money(displayTotal)}</strong><span>${totalQty} ${totalQty===1?'item':'items'}</span></div>
        <span class="request-expand" aria-hidden="true"><svg viewBox="0 0 24 24" class="ui-chevron" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></span>
      </div>
    </summary>
    <div class="customer-request-body">
      <div class="order-inner-tabs" role="tablist" aria-label="Order card views">
        <button type="button" class="order-inner-tab is-active" role="tab" aria-selected="true" data-action="order-card-tab" data-order-tab="overview">Overview</button>
        <button type="button" class="order-inner-tab" role="tab" aria-selected="false" data-action="order-card-tab" data-order-tab="details">Order details</button>
        <button type="button" class="order-inner-tab" role="tab" aria-selected="false" data-action="order-card-tab" data-order-tab="track">Track</button>
        <button type="button" class="order-inner-tab" role="tab" aria-selected="false" data-action="order-card-tab" data-order-tab="help">Help with order</button>
      </div>
      <section class="order-tab-panel" data-order-panel="overview">
        <div class="order-overview-banner">
          <strong>${e(statuses[request.status]||'Details received')}</strong>
          <span>${e(statusHint)}</span>
        </div>
        ${trackingHtml}
        ${paymentBlock}
        ${request.refundStatus==='required'?'<p class="payment-info">Cancellation approved. Your refund is awaiting processing by the studio.</p>':''}
        <div class="order-items-list">
          ${(request.items||[]).map(item=>{
            const thumb=safeImage(item.image||item.thumbnail||productImages.get(item.productId||item.id),'');
            const backTxt=item.attachmentLabel?` · Backing: ${e(item.attachmentLabel)}${Number(item.attachmentPrice)>0?` (+${money(item.attachmentPrice)})`:''}`:'';
            return `<div class="order-item-row">
              <div class="order-item-thumb">${thumb?`<img src="${e(thumb)}" alt="${e(item.title)}" loading="lazy" decoding="async">`:`<span>${icons.requests}</span>`}</div>
              <div class="order-item-copy"><strong>${e(item.title)}</strong><small>${money(item.unitPrice)} × ${item.quantity}${backTxt}</small></div>
              <strong class="order-item-total">${money(item.unitPrice*item.quantity)}</strong>
            </div>`;
          }).join('')}
        </div>
        ${reviewBlock}
        <button type="button" class="text-link order-notes-trigger" data-action="request-customizations" data-id="${e(request.id)}">View product notes &amp; images</button>
        <div id="request-custom-${e(request.id)}" class="request-customizations"></div>
        <div class="order-card-footer">
          <div class="order-invoice-slot">${paid?`<button class="button outline small" data-action="download-invoice" data-id="${e(request.id)}">Download invoice</button>`:`<span class="small muted">${failed||request.status==='cancelled'?'Order cancelled · Payment failed':'Invoice ready once payment is successful'}</span>`}</div>
          <div class="order-footer-total"><span>${totalQty} ${totalQty===1?'item':'items'}</span><strong>${money(displayTotal)}</strong></div>
        </div>
      </section>
      <section class="order-tab-panel" data-order-panel="details" hidden>
        <div class="request-detail-grid">
          <section>
            <h3>Your collection</h3>
            ${(request.items||[]).map(item=>`<div class="customer-line"><span>${e(item.title)}<small>Quantity ${item.quantity}${item.attachmentLabel?` · Backing: ${e(item.attachmentLabel)}`:''}</small></span><strong>${money(item.unitPrice*item.quantity)}</strong></div>`).join('')}
          </section>
          <section>
            <h3>Delivery details</h3>
            <p class="small muted">Shipped via India Post</p>
            <p>${e(c.firstName)} ${e(c.lastName)}<br>${e(c.address)}${c.apartment?`<br>${e(c.apartment)}`:''}<br>${e(c.city)}, ${e(c.state)} ${e(c.postalCode)}<br>${e(c.phone)}</p>
            ${customerDigiPin(c)?`<p class="small"><strong>DIGIPIN:</strong> <code>${e(customerDigiPin(c))}</code></p>`:''}
            <a class="text-link" href="${e(locationLink(c))}" target="_blank" rel="noopener">View your delivery pin ↗</a>
            ${c.notes?`<h3>Your note</h3><p class="product-note-copy">${e(c.notes)}</p>`:''}
          </section>
        </div>
      </section>
      <section class="order-tab-panel" data-order-panel="track" hidden>
        ${trackingHtml}
        <div class="request-order-progress ${paid?'is-delivery-progress':''}">${progress}</div>
      </section>
      <section class="order-tab-panel" data-order-panel="help" hidden>
        <div class="order-help-grid">
          ${cancelBlock}
          <div class="order-help-links">
            <p class="small muted">Questions about shipping, framing or studio timing?</p>
            <a class="text-link" href="#info/contact">Contact hehe.cafe studio →</a>
            <a class="text-link" href="#info/refunds">Read refund &amp; cancellation policy →</a>
          </div>
        </div>
      </section>
    </div>
  </details>`;
}
function emptyRequests() {return `<div class="dashboard-empty"><span>${icons.requests}</span><h3>No orders yet</h3><p>Requests saved while signed in will appear here as the studio reviews them.</p><a class="button" href="#shop">Explore the collection →</a></div>`;}
export function ordersListMarkup(requests=[],{filter='all',query='',products=[],openFirst=true}={}){
  const list=filterCustomerRequests(requests,{filter,query});
  if(!requests.length)return emptyRequests();
  if(!list.length)return `<div class="dashboard-empty"><span>${icons.requests}</span><h3>No matching orders</h3><p>Try a different filter or search keyword.</p><button type="button" class="button outline small" data-action="account-order-filter" data-filter="all">Show all orders</button></div>`;
  const productImages=productImageMap(products);
  return list.map((req,idx)=>requestCard(req,{productImages,open:openFirst&&idx===0})).join('');
}
export function formatVerifyCooldown(seconds=0){
  const total=Math.max(0,Math.ceil(Number(seconds)||0));
  if(total<=0)return '';
  if(total<60)return `${total}s`;
  const h=Math.floor(total/3600);
  const m=Math.floor((total%3600)/60);
  const s=total%60;
  if(h>0)return m>0?`${h}h ${m}m`:`${h}h`;
  return `${m}m ${String(s).padStart(2,'0')}s`;
}
export function inboxLinkForEmail(email=''){
  const clean=String(email||'').trim().toLowerCase();
  const domain=clean.includes('@')?clean.split('@').pop()||'':'';
  if(['gmail.com','googlemail.com'].includes(domain))return {label:'Open Gmail',href:'https://mail.google.com/',external:true};
  if(['outlook.com','hotmail.com','live.com','msn.com','outlook.in'].includes(domain))return {label:'Open Outlook',href:'https://outlook.live.com/mail/',external:true};
  if(['yahoo.com','yahoo.co.in','yahoo.in','ymail.com'].includes(domain))return {label:'Open Yahoo Mail',href:'https://mail.yahoo.com/',external:true};
  if(['icloud.com','me.com','mac.com'].includes(domain))return {label:'Open iCloud Mail',href:'https://www.icloud.com/mail/',external:true};
  if(['proton.me','protonmail.com','pm.me'].includes(domain))return {label:'Open Proton Mail',href:'https://mail.proton.me/',external:true};
  if(['zoho.com','zoho.in','zohomail.in','zohomail.com'].includes(domain))return {label:'Open Zoho Mail',href:'https://mail.zoho.com/',external:true};
  if(domain==='rediffmail.com')return {label:'Open Rediffmail',href:'https://mail.rediff.com/',external:true};
  return {label:'Open mail app',href:'mailto:',external:false};
}
export function isCustomerEmailVerified(user) {
  if(!user||user.isAnonymous)return false;
  if(user.emailVerified!==false)return true;
  return String(user.email||'').trim().toLowerCase()==='test@forrazorpay.test';
}
export function emailVerificationBannerMarkup(user,state={}) {
  if(!user||user.isAnonymous||isCustomerEmailVerified(user))return '';
  const cooldown=Math.max(0,Number(state.verifyCooldownSec)||0);
  const waitLabel=formatVerifyCooldown(cooldown);
  const busy=Boolean(state.verifyBusy);
  const forCheckout=state.context==='checkout';
  const email=String(user.email||'').trim();
  const inbox=inboxLinkForEmail(email);
  const inboxAttrs=inbox.external?' target="_blank" rel="noopener noreferrer"':'';
  const resetAtLabel=String(state.verifyResetAtLabel||'').trim();
  const eyebrow=forCheckout?'Step before payment · Email check':'Confirm your inbox';
  const heading=forCheckout?'Verify your email to check out':'Verify your email address';
  const bodyCopy=forCheckout
    ?'We sent a confirmation link to your inbox. Open it to unlock your delivery address and Razorpay payment.'
    :'We sent a verification link so account recovery, order updates, and checkout stay protected.';
  const cooldownHint=cooldown>0
    ?(resetAtLabel?`Rate limit active · Resend unlocks in ${waitLabel} (at ${e(resetAtLabel)}).`:`You can request another link in ${waitLabel}. Check Spam or Promotions first.`)
    :'Didn’t receive it? Check your Spam or Promotions tab before resending.';
  const stepsHtml=forCheckout
    ?`<div class="email-verify-steps" aria-label="Verification steps"><span>1. Open ${e(inbox.label.replace(/^Open\s+/i,''))}</span><span>2. Tap “Verify my email”</span><span>3. Return &amp; tap “I’ve verified”</span></div>`
    :'';
  return `<section class="email-verify-banner ${forCheckout?'is-checkout-gate':''}" role="status" aria-live="polite">
    ${forCheckout?'<div class="email-verify-bar" aria-hidden="true"><span></span><span></span><span></span><span></span></div>':''}
    <div class="email-verify-body">
      <div class="email-verify-head">
        <span class="email-verify-icon" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg></span>
        <div class="email-verify-copy">
          <p class="email-verify-eyebrow">${eyebrow}</p>
          <strong>${heading}</strong>
          ${email?`<p class="email-verify-pill-wrap"><span class="email-verify-pill">${e(email)}</span></p>`:''}
          <p class="email-verify-desc">${bodyCopy}</p>
          ${stepsHtml}
        </div>
      </div>
      <div class="email-verify-actions">
        <a class="button small email-verify-inbox-btn" href="${e(inbox.href)}"${inboxAttrs}>${e(inbox.label)}${inbox.external?' ↗':''}</a>
        <button type="button" class="button small email-verify-refresh-btn" data-action="refresh-verification" ${busy?'disabled':''}>${forCheckout?'I’ve verified — continue →':'I’ve verified — refresh'}</button>
        <button type="button" class="button outline small email-verify-resend-btn" data-action="resend-verification" ${busy||cooldown>0?'disabled':''}>${busy?'Sending…':waitLabel?`Resend in ${waitLabel}`:'Resend verification email'}</button>
      </div>
      <p id="verify-email-notice" class="notice email-verify-notice">${e(state.verifyNotice||'')}</p>
      <p id="verify-cooldown-hint" class="email-verify-reset-hint">${cooldownHint}</p>
    </div>
  </section>`;
}
function cookiePreferencesCardMarkup(state={}) {
  const consent=state.cookieConsent?.decided?state.cookieConsent:(state.profile?.cookieConsent?.decided?state.profile.cookieConsent:getConsent());
  const summary=consentStatusSummary(consent);
  const copy=normalizeConsentCopy(state.content?.consent);
  const when=summary.updatedAt?` · Updated ${date(summary.updatedAt)}`:'';
  const expires=summary.expiresAt?` · Renews ${date(summary.expiresAt)}`:'';
  const receiptLine=summary.consentId
    ?`<div class="small muted" style="margin-top:4px;word-break:break-all">Receipt ID: <code>${e(summary.consentId)}</code> · Policy v${e(summary.policyVersion)}${e(expires)}</div>`
    :'';
  return `<div class="privacy-action-card" id="dashboard-cookie-preferences">
        <div style="flex:1 1 280px">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px">
            <strong>${e(copy.dialogTitle)}</strong>
            <span class="secure-badge" data-cookie-status-pill>${e(summary.label)}</span>
          </div>
          <p class="small muted">${e(summary.detail)}${e(when)}</p>
          ${receiptLine}
          <div style="display:grid;gap:6px;margin-top:10px">
            <label style="display:flex;align-items:flex-start;gap:8px;font-size:.86rem">
              <input type="checkbox" checked disabled style="margin-top:3px">
              <span><strong>Strictly necessary (Always active)</strong> — Cart, sign-in session &amp; checkout protection</span>
            </label>
            <label style="display:flex;align-items:flex-start;gap:8px;font-size:.86rem">
              <input type="checkbox" id="dash-consent-analytics" ${summary.analytics?'checked':''} style="margin-top:3px">
              <span><strong>${e(copy.analyticsTitle)}</strong> — ${e(copy.analyticsDesc)}</span>
            </label>
            <label style="display:flex;align-items:flex-start;gap:8px;font-size:.86rem">
              <input type="checkbox" id="dash-consent-marketing" ${summary.marketing?'checked':''} style="margin-top:3px">
              <span><strong>${e(copy.marketingTitle)}</strong> — ${e(copy.marketingDesc)}</span>
            </label>
          </div>
          <p class="small muted" style="margin:8px 0 0"><a class="text-link" href="#info/privacy">${e(copy.privacyLinkLabel)}</a> · <a class="text-link" href="#info/contact">${e(copy.grievanceLinkLabel)}</a></p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
          <button type="button" class="button small" data-action="dashboard-save-consent" ${state.privacyBusy?'disabled':''}>Save preferences</button>
          <button type="button" class="button small" data-action="dashboard-consent-accept" ${state.privacyBusy?'disabled':''}>${e(copy.acceptLabel)}</button>
          <button type="button" class="button small" data-action="dashboard-consent-essential" ${state.privacyBusy?'disabled':''}>${e(copy.essentialLabel)}</button>
          ${(summary.analytics||summary.marketing)?`<button type="button" class="button outline small" data-action="dashboard-withdraw-consent" ${state.privacyBusy?'disabled':''}>Withdraw all optional consent</button>`:''}
        </div>
      </div>`;
}
function privacyControlsPanelMarkup(state={}) {
  return `<section class="dashboard-panel privacy-data-panel" aria-labelledby="privacy-controls-heading">
    <div class="panel-heading">
      <div>
        <p class="eyebrow">Privacy &amp; your data (DPDP Act)</p>
        <h2 id="privacy-controls-heading">Manage cookies or your data</h2>
        <p class="small muted">View or change what cookies you allowed, export your saved profile and order history, clear saved address/reference uploads, or permanently close your account.</p>
      </div>
      <span class="secure-badge">Your rights</span>
    </div>
    <div class="privacy-actions-grid">
      ${cookiePreferencesCardMarkup(state)}
      <div class="privacy-action-card">
        <div>
          <strong>Download a copy of your data</strong>
          <p class="small muted">Downloads a JSON file with your account details, saved delivery pin, order history, and verified invoices.</p>
        </div>
        <button type="button" class="button outline small" data-action="export-my-data" ${state.privacyBusy?'disabled':''}>Download my data (JSON)</button>
      </div>
      <div class="privacy-action-card">
        <div>
          <strong>Delete my saved address &amp; uploads</strong>
          <p class="small muted">Erases your saved address, map pin, browser cache, and uploaded order reference images while keeping your account and order history.</p>
        </div>
        <button type="button" class="button outline small" data-action="delete-saved-data" ${state.privacyBusy?'disabled':''}>Delete my saved data</button>
      </div>
      <div class="privacy-action-card is-danger">
        <div>
          <strong>Permanently delete my account &amp; data</strong>
          <p class="small muted">Deletes your login, saved address, reference uploads, and unpaid/cancelled orders. Any past paid orders have personal details removed (anonymized) while keeping non-PII financial invoice records as required under Indian tax law. Blocked while a paid order is in transit.</p>
        </div>
        <div class="delete-account-controls">
          <label class="field">Type <code>DELETE MY ACCOUNT</code> to confirm<input id="delete-account-confirm" type="text" autocomplete="off" spellcheck="false" placeholder="DELETE MY ACCOUNT" ${state.privacyBusy?'disabled':''}></label>
          <button type="button" class="button outline small danger-button" data-action="delete-my-account" ${state.privacyBusy?'disabled':''}>Permanently delete my account</button>
        </div>
      </div>
    </div>
    <p id="privacy-notice" class="notice" role="status">${e(state.privacyNotice||'')}</p>
  </section>`;
}
function profileForm(user,profile,states) {
  const names=(user.displayName||'').trim().split(/\s+/),p={firstName:names[0]||'',lastName:names.slice(1).join(' '),...profile};
  const savedDigi=customerDigiPin(p);
  const emailHint=(user.providerData||[]).some(pr=>pr?.providerId==='google.com')?'Managed by your Google account':'Managed by your account login';
  const input=(key,label,max=100,auto='',required=false,extra='')=>`<label class="field ${key==='address'||key==='apartment'||key==='digipin'?'wide':''}">${label}<input name="${key}" value="${e(key==='digipin'?(p.digipin||savedDigi):p[key]||'')}" maxlength="${max}" autocomplete="${auto}" ${required?'required':''} ${extra}></label>`;
  return `<form id="customer-profile-form" class="dashboard-panel profile-form"><div class="panel-heading"><div><h2>Personal details</h2><p>Update your contact details.</p></div><span class="secure-badge">Private to you</span></div><div class="form-grid">${input('firstName','First name',100,'given-name',true)}${input('lastName','Last name',100,'family-name',true)}<label class="field">Email address<input value="${e(user.email||'')}" type="email" readonly><small>${emailHint}</small></label>${input('phone','Mobile number',16,'tel')}</div><hr><h2>Default delivery address</h2><p class="small muted">Enter your PIN code to auto-fill city &amp; state, type your exact house/landmark, then add your DIGIPIN or drop the pin on your roof.</p><div class="form-grid"><label class="field">PIN code<input name="postalCode" value="${e(p.postalCode||'')}" maxlength="6" autocomplete="postal-code" inputmode="numeric" pattern="[1-9][0-9]{5}" placeholder="e.g. 560001"><span id="profile-pin-hint" class="pin-lookup-hint"></span></label>${input('city','City',100,'address-level2')}<label class="field">State<select name="state" autocomplete="address-level1"><option value="">Choose state</option>${states.map(state=>`<option ${p.state===state?'selected':''}>${e(state)}</option>`).join('')}</select></label><label class="field">Country<input value="India" readonly></label>${input('address','House / Flat no., Building / Apartment &amp; Street',300,'address-line1',false,'placeholder="e.g. Flat 4B, Sai Krupa Residency, 3rd Cross"')}${input('apartment','Landmark / Floor / Locality',150,'address-line2',false,'placeholder="e.g. Opp. Apollo Pharmacy, Near Shiv Temple"')}<label class="field wide">India Post DIGIPIN (auto-filled from pin, or enter yours)<input name="digipin" value="${e(p.digipin||savedDigi)}" maxlength="12" placeholder="e.g. 39J-49L-L8T4" autocomplete="off"><span id="profile-digipin-hint" class="pin-lookup-hint">${savedDigi?`✓ DIGIPIN ${e(savedDigi)} linked`:'Auto-fills when you pin your roof below, or type your 10-char DIGIPIN to auto-pin.'}</span></label></div>${mapPanel(p.location)}<div class="profile-save"><button type="submit" class="button">Save my details →</button><p id="profile-notice" class="notice" role="status"></p></div></form>`;
}
export function accountMarkup(user,admin,state={}) {
  if(state.authLoading)return pageSkeleton('account');
  if (!user || user.isAnonymous) return signInCard(state.authLoading,state.authError,{mode:state.authMode||'signin',notice:state.authNotice||'',allowRedirect:Boolean(state.allowRedirect),content:state.content||DEFAULT_CONTENT,products:state.products||[],forgotStep:state.forgotStep||'email',forgotEmail:state.forgotEmail||'',forgotBusy:Boolean(state.forgotBusy),forgotCooldownSec:state.forgotCooldownSec||0,forgotResetAtLabel:state.forgotResetAtLabel||''});
  const tab=['requests','profile'].includes(state.tab)?state.tab:'overview',profile=state.profile||{},requests=state.requests||[],products=state.products||[];
  const studioSlides=selectCarouselSlides(products,{limit:6});
  const studioCard=studioSlides.length
    ?`<article class="dashboard-studio has-product-carousel">${productCarouselMarkup(studioSlides,{variant:'card',ariaLabel:'Gallery artwork highlights',intervalMs:4200,linkSlides:false,showCaption:false,showDots:true})}<div class="dashboard-studio-overlay"><span>hehe.cafe</span><strong>Browse the<br>gallery</strong><a href="#home">View artworks →</a></div></article>`
    :`<article class="dashboard-studio"><span>hehe.cafe</span><strong>Browse the<br>gallery</strong><a href="#home">View artworks →</a></article>`;
  const orderFilter=state.orderFilter||'all',orderQuery=state.orderQuery||'';
  const name=profile.firstName||user.displayName?.split(' ')[0]||'friend',initials=((profile.firstName||user.displayName||'H')[0]+(profile.lastName||'').slice(0,1)).toUpperCase();
  const title={overview:'Account overview',requests:'Order history',profile:'My details'}[tab];
  const subtitle=tab==='requests'
    ?`You have <strong>${requests.length} ${requests.length===1?'order':'orders'}</strong> in total`
    :tab==='profile'
      ?'Manage your personal contact information, default delivery pin, and privacy controls.'
      :'Track recent artwork orders, saved address and studio updates.';
  const verifyBanner=emailVerificationBannerMarkup(user,state);
  const loadState=(state.loading||state.loaded===false)?skeletonMarkup('rows','Loading your orders…'):state.error?`<div class="dashboard-error" role="alert"><p>${e(state.error)}</p><button class="text-link" data-action="account-refresh">Try again →</button></div>`:'';
  const ordersHtml=loadState||ordersListMarkup(requests,{filter:orderFilter,query:orderQuery,products,openFirst:true});
  const recentHtml=loadState||ordersListMarkup(requests.slice(0,3),{filter:'all',query:'',products,openFirst:false});
  const address=profile.address?`<p>${e(profile.address)}${profile.apartment?`, ${e(profile.apartment)}`:''}<br>${e(profile.city)}${profile.state?`, ${e(profile.state)}`:''} ${e(profile.postalCode)}</p>`:'<p>Add your delivery address for a quicker checkout next time.</p>';
  const filterTabs=[['all','View all'],['delivered','Delivered'],['in_progress','In progress'],['refunded','Cancelled']];
  const consentSum=consentStatusSummary(state.cookieConsent?.decided?state.cookieConsent:(profile.cookieConsent?.decided?profile.cookieConsent:getConsent()));
  const content=tab==='profile'
    ?`${state.profileError?`<p class="notice" role="alert">${e(state.profileError)}</p>`:''}${profileForm(user,profile,state.states||[])}${privacyControlsPanelMarkup(state)}`
    :tab==='requests'
      ?`<div class="order-history-toolbar">
          <div class="order-filter-pills" role="tablist" aria-label="Filter orders">
            ${filterTabs.map(([id,label])=>`<button type="button" class="order-filter-pill ${orderFilter===id?'is-active':''}" role="tab" aria-selected="${orderFilter===id?'true':'false'}" data-action="account-order-filter" data-filter="${id}">${label}</button>`).join('')}
          </div>
          <label class="order-search-box">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
            <input type="search" id="account-order-search" value="${e(orderQuery)}" placeholder="Order ID, artwork name…" aria-label="Search orders">
          </label>
        </div>
        <div id="account-orders-list">${ordersHtml}</div>
        ${state.hasMore?'<button class="button outline" data-action="account-more">Load older orders</button>':''}`
      :`<div class="dashboard-stats"><article>${icons.requests}<span>Latest request</span><strong>${requests[0]?`#${e(requests[0].id.slice(0,8).toUpperCase())}`:'No requests yet'}</strong><small>${requests[0]?e(statuses[requests[0].status]):'Your requests will appear here'}</small></article><article>${icons.profile}<span>Your details</span><strong>${profile.address?'Ready for next time':'Make checkout easier'}</strong><a href="#account/profile">${profile.address?'Manage your address':'Add delivery details'} →</a></article>${studioCard}</div><div class="section-heading"><h2>Recent orders</h2><a class="text-link" href="#account/requests">View all →</a></div><div id="account-recent-list">${recentHtml}</div><div class="dashboard-bottom"><section class="dashboard-panel"><p class="eyebrow">Delivery, made easier</p><h2>Your saved address</h2>${address}<a class="text-link" href="#account/profile">Manage details →</a></section><section class="dashboard-panel"><p class="eyebrow">Cookie &amp; privacy status</p><h2>${e(consentSum.label)}</h2><p>${e(consentSum.detail)}</p><div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center"><button type="button" class="text-link" data-action="open-consent">Change cookie choices</button><a class="text-link" href="#account/profile">Privacy controls →</a></div></section><section class="dashboard-panel"><p class="eyebrow">Support</p><h2>Need help?</h2><p>Have a question about a piece or your request? The studio is here to help.</p><a class="text-link" href="#info/contact">Get in touch →</a></section></div>`;
  return `<div class="wide-container customer-dashboard"><aside class="customer-sidebar"><a class="dashboard-identity" href="#account"><span class="customer-avatar">${e(initials)}</span><div><strong class="sidebar-greeting">Hey, ${e(name)}</strong><small class="sidebar-email">${e(user.email||'')}</small></div></a><nav aria-label="Account navigation">${[['overview','Account overview'],['requests','Order history'],['profile','My details']].map(([key,label])=>`<a href="#account${key==='overview'?'':'/'+key}" ${tab===key?'aria-current="page"':''}>${icons[key]}<span>${label}</span>${key==='requests'&&requests.length?`<span class="sidebar-nav-count">${requests.length}</span>`:''}</a>`).join('')}</nav><div class="customer-sidebar-bottom"><div class="customer-sidebar-links">${admin?'<a class="text-link" href="#admin">Open studio dashboard ↗</a>':''}<a class="text-link" href="#shop">Back to gallery ↗</a></div>${logoutMarkup()}</div></aside><section class="customer-main"><header class="dashboard-heading"><div><h1>${title}</h1><p>${subtitle}</p></div>${tab==='requests'?'<div class="dashboard-heading-actions"><button type="button" class="button outline small" data-action="account-refresh">Refresh ↻</button></div>':'<a class="button outline small" href="#shop">Continue shopping ↗</a>'}</header>${verifyBanner}${content}</section></div>`;
}
