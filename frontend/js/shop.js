import { selectedCartLines, cartIssues, pruneCart } from './cart-state.js';
import { ORDER_STATUSES, availableStatuses, canTransition, statusHelp } from './order-workflow.js';
import './image-loading.js';
import { pageSkeleton, skeletonMarkup } from './skeletons.js';
import { deferPageRender } from './page-loading.js';
import { MAX_ITEM_QUANTITY, CATEGORIES, categoryOf, money, SHIPPING_CHARGE, shippingPaiseForQuantity, totalWithShipping, artworkColorFor, artworkThemeStyle, contrastColorFor, normalizeProduct, sortArtworks, ARTWORK_SORT_MODES, escapeHTML as e, safeImage, cardImage, progressiveImageSources, cartLines, subtotal, filterProducts, validateCustomer, PRODUCT_TYPE_PRESETS, isDiyKit } from './commerce.js';
import { isInlineImage, prepareHdUploadFile } from './image-data.js';
import { DEFAULT_ARTISTS, artistSlug, normalizeArtists, mergeArtistsWithProducts } from './artists.js';
import { shareURL } from './backend-config.js';
import { errorPageMarkup } from './error-view.js';
import * as store from './store.js';
import { mapPanel, mountDeliveryMap, lookupIndianPincode } from './delivery-location.js';
import { validCoordinates, validLocation, locationLink, encodeDigiPin, formatDigiPin } from './location-utils.js';
import { createThermalPrinterController, getUnprintedOrders } from './thermal-printer.js';
import { POLICY_TABS, normalizeAdminTab, countActionableOrders, canPrintOrderLabel, adminSidebarMarkup, policySubnavMarkup, filterOrders, orderFilterCounts, ordersToolbarMarkup, orderCardMarkup, thermalPrinterDockMarkup } from './admin-ui.js';
import { decorateCartButtons, animateCart, animateCartCheckout, playPaymentOutcome, preloadPaymentOutcomeSvg, reviewSection, mountReviews, mountHeroBanner, mountArtistScrollPrompt, sampleArtworkBgFromImage } from './shop-effects.js';
import { accountMarkup, ordersListMarkup, emailAuthCardMarkup, emailVerificationBannerMarkup, isCustomerEmailVerified, formatVerifyCooldown } from './customer-dashboard.js';
import { mountProductCarousels } from './product-carousel.js';
import { steppedProgress } from './stepped-progress.js';
import { normalizeProfile, validateProfile, checkoutDefaults } from './profile.js';
import { logoutMarkup, mountLogout, animateLogout } from './logout.js';
import { DEFAULT_SETTINGS, FALLBACK_BANNER_ARTWORKS, MOBILE_BREAKPOINT_OPTIONS, ROLLING_BRAND_AREA_OPTIONS, mobileGridBreakpointCss, normalizeSettings, normalizeRollingBrandAreas, normalizeBackAttachments, resolveBackAttachment, normalizeDiyKit, safeStoreLink, bannerMarkup, settingsToolbarMarkup, settingsForm, heheColorControlMarkup, rollingAreasControlMarkup } from './store-settings.js';
import { DEFAULT_CONTENT, normalizeContent, contentCategories, applyStoreContent, footerMarkup } from './store-content.js';
import { homeMarkup, homeFilterPanelMarkup, categoryTabsMarkup, artistsPageMarkup, artistDetailMarkup, storyMarkup, infoMarkup, productCardMarkup } from './storefront-view.js';
import { mountPilotTelemetry } from './pilot-telemetry.js';
import { initMarketingPixels, syncMarketingConsent, trackPixelPageView, trackPixelEvent } from './marketing-pixels.js';
import { customizationFields, setProductNote, addReferences, removeReference, refreshReferencePreviews, clearCustomization, checkoutCustomizations, clearCustomizations, randomId } from './customization.js';
import { DEFAULT_PROMOS, normalizePromos, calculateDiscounts, nextBundleHint } from './promotions.js';
import { hamsterLoaderMarkup } from './hamster-loader.js';
import { syncPageLoadingScreen, enterScribbleTransition, releaseScribbleTransition, isScribbleTransitionHeld } from './modules/scribble-loader.js';
import { applyRouteSEO } from './seo.js';
import { hasAnalyticsConsent, onConsentChange, mountConsentBanner, openConsentPreferences, setConsentCopy, setConsent, getConsent, getSavedConsent, hydrateConsentFromProfile, withdrawOptionalConsent } from './modules/consent.js';
import { mountRumMonitor } from './modules/rum.js';
import { mountScrollReveal } from './modules/scroll-reveal.js';
import { syncRollingHeheMarks, setRollingHeheEnabled, setRollingHeheAreas, setHeheBrandColor } from './modules/brand-roll.js';
import { initUnderlayNav, toggleUnderlayNav, closeUnderlayNav, syncUnderlayActiveRoute, isUnderlayNavOpen } from './modules/underlay-nav.js';
import { ABOUT_PAGE_URL, writeAboutCache, clearAboutAdminHint } from './modules/about-experience.js';

const cachedMods = Object.create(null);
function loadMod(key, importer) {
  if (!cachedMods[key]) {
    cachedMods[key] = Promise.resolve().then(importer).catch(err => {
      delete cachedMods[key];
      throw err;
    });
  }
  return cachedMods[key];
}
const loadDownloadsMod = () => loadMod('downloads', () => import('./downloads.js'));
const loadPaymentsMod = () => loadMod('payments', () => import('./payments.js'));
const loadQuoteEditorMod = () => loadMod('quoteEditor', () => import('./quote-editor.js'));
const loadLabelsMod = () => loadMod('labels', () => import('./labels.js'));
const loadSalesMod = () => loadMod('sales', () => import('./sales-dashboard.js'));
const loadNetworkAnalyticsMod = () => loadMod('analytics', () => import('./pilot-analytics-ui.js'));
const loadTrafficGlobeMod = () => loadMod('globe', () => import('../manager/traffic-globe.js'));
const loadContentEditorMod = () => loadMod('contentEditor', () => import('./content-editor.js'));
const loadSitePreviewMod = () => loadMod('sitePreview', () => import('./site-preview.js'));
const loadArtistStudioMod = () => loadMod('artistStudio', () => import('./artist-studio.js'));
const loadHomeLayoutMod = () => loadMod('homeLayout', () => import('./home-layout-editor.js'));
const loadPromosAdminMod = () => loadMod('promosAdmin', () => import('./promos-admin.js'));
const loadBackupExportMod = () => loadMod('backupExport', () => import('./backup-export.js'));
const loadOrdersMapMod = () => loadMod('ordersMap', () => import('./orders-map.js'));
const loadReviewEditorMod = () => loadMod('reviewEditor', () => import('./review-editor.js').then(m => { cachedMods.reviewEditorResolved = m; return m; }));
const loadInlineEditMod = () => loadMod('inlineEdit', () => import('./inline-edit.js'));
const loadAdminAccessMod = () => loadMod('adminAccess', () => import('./modules/admin-access-ui.js'));
const loadEmailerStatusMod = () => loadMod('emailerStatus', () => import('./modules/emailer-status-ui.js'));
let storeSettings = { ...DEFAULT_SETTINGS };
let settingsReady = false, settingsError = '';
let siteContent = normalizeContent(DEFAULT_CONTENT), contentDraft = null, contentEditor = null, contentReady = false, contentError = '';
let storePromos = { ...DEFAULT_PROMOS };
let appliedPromoCode = '', promoFeedback = '';
let requestedAdminPage = location.hash.startsWith('#admin/') ? location.hash.slice(1) : (location.pathname.startsWith('/admin/') ? location.pathname.replace(/^\/+|\/+$/g, '') : 'admin');
let deliveryMap, stopReviews = () => { }, stopHeroBanner = () => { }, stopArtistPrompt = () => { }, stopProductCarousels = () => { }, stopScrollReveal = () => { }, stopPolicyScrollSpy = () => { };

const $ = id => document.getElementById(id);
const CHECKBOX_SVG_MARKUP = `<span class="check" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 18 18"><path d="M1,9 L1,3.5 C1,2 2,1 3.5,1 L14.5,1 C16,1 17,2 17,3.5 L17,14.5 C17,16 16,17 14.5,17 L3.5,17 C2,17 1,16 1,14.5 L1,9 Z"></path><polyline points="1 9 7 14 15 4"></polyline></svg></span>`;
function enhanceCheckboxes(root = document) {
  if (!root?.querySelectorAll) return;
  for (const input of root.querySelectorAll('label.checkbox input[type="checkbox"],label.visibility-toggle input[type="checkbox"],label.order-select-check input[type="checkbox"],label.thermal-toggle input[type="checkbox"]')) {
    input.classList.add('hehe-cbx-input');
    if (!input.nextElementSibling || !input.nextElementSibling.classList?.contains('check')) {
      input.insertAdjacentHTML('afterend', CHECKBOX_SVG_MARKUP);
    }
  }
}
if (typeof document !== 'undefined' && typeof MutationObserver === 'function' && document.body) {
  enhanceCheckboxes(document);
  new MutationObserver(() => enhanceCheckboxes(document)).observe(document.body, { childList: true, subtree: true });
}
document.querySelector('.skip-link').addEventListener('click', event => { event.preventDefault(); $('main').focus(); $('main').scrollIntoView({ behavior: 'instant' }); });
const cartKey = 'silly-shop-cart-v1';
const pendingCheckoutKey = 'silly-shop-pending-payment-v1';
const STARTER_PRODUCTS = FALLBACK_BANNER_ARTWORKS.map((item, idx) => normalizeProduct({ ...item, displayOrder: idx + 1, stock: 1, visible: true }));
let products = [], artists = [...DEFAULT_ARTISTS], cart = [], user = null, isAdmin = false, isMasterAdmin = false, catalogReady = false, catalogSynced = false, catalogError = '', unsubscribeProducts, catalogGeneration = 0;
let filter = { sort: '', available: false, discounted: false, productType: '', search: '' }, adminTab = 'products', adminSearch = '', adminCategory = '';
let requestList = [], requestsLoaded = false, requestsError = '', requestsCursor = null, requestsHasMore = false, requestsLoadingMore = false, editingId = null, editingImages = [], editingBackups = [], editingArtistId = null, artistPromptDismissed = false;
const selectedLabelOrders = new Set();
let cartCleanupNotes = [], smoothCheckoutNav = false;
let ordersMapController = null, labelTemplateController = null, settingsDirty = false;
let artistStudioController = null, settingsPreviewController = null, productsPreviewController = null, modalPreviewController = null, productsPreviewOpen = false, bannerPreviewObjectUrl = '';
let promosAdminController = null, homeLayoutController = null, networkAnalyticsController = null;
let adminAccessController = null, emailerStatusController = null, adminRenderGen = 0, emailStatusByOrder = Object.create(null);
const openAttachPreviewIds = new Set();
let activePolicyTab = 'contact', orderSearch = '', orderStatusFilter = 'all';
let highlightedOrderId = null, inlinePriceEditId = null;
let publicReviews = [], adminReviewsList = [], adminReviewsLoaded = false, adminReviewFilter = 'pending', adminAuditList = [], adminAuditLoaded = false, adminAuditQuery = '', thermalDockExpanded = false;
const expandedOrderIds = new Set();
const previousPositiveStock = new Map();
const rememberedProducts = new Map();
let checkoutProducts = [];
let checkoutDraft = {}, checkoutId = randomId(), completedRequest = null, submitting = false, paymentSceneActive = false, checkoutStep = 1, lastRenderedPage = '', activeProductTab = 'desc';
function isAnimationPlaying() {
  return paymentSceneActive || Boolean(document.querySelector(
    '.cart-button[aria-busy="true"], .cart-checkout-flow.is-checking-out, .pos-transaction-container.is-animating, .apple-pay-submit.is-animating, .logoutButton.clicked, .payment-outcome-scene, .product-wash-transition'
  ));
}
function isUserInteractingInMain() {
  const el = document.activeElement;
  const main = $('main');
  if (!el || !main || !main.contains(el)) return false;
  return ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) || Boolean(el.isContentEditable);
}
const checkoutTouched = new Set();
let checkoutStepMotionToken = 0, checkoutStepAnimations = [];
let toastTimer, toastHideTimer, orderNote = '';
let authLoading = true, authError = '', authMode = 'signin', authNotice = '', accountState = { requests: [], profile: {}, loaded: false, loading: false, orderFilter: 'all', orderQuery: '' }, profileDraftLocation = undefined;
let verifyCooldownUntil = 0, verifyCooldownTimer = null, verifyBusy = false, verifyNotice = '', verifyResetAtLabel = '', verifyBannerUid = '', privacyBusy = false, privacyNotice = '';
let forgotStep = 'email', forgotEmail = '', forgotBusy = false, forgotCooldownUntil = 0, forgotCooldownTimer = null, forgotResetAtLabel = '', emailAuthBusy = false;
const forgotCooldownByEmail = new Map();
function renderAuthSurface() {
  const page = route().page;
  if (page === 'checkout') renderCheckout();
  else if (page === 'account') renderAccount();
  else render();
}
function clearForgotCooldown() {
  clearInterval(forgotCooldownTimer);
  forgotCooldownTimer = null;
  forgotCooldownUntil = 0;
  forgotResetAtLabel = '';
}
function syncForgotCountdownDom() {
  const sec = Math.max(0, Math.ceil((forgotCooldownUntil - Date.now()) / 1000));
  const wait = formatVerifyCooldown(sec);
  document.querySelectorAll('[data-action="forgot-resend"]').forEach(btn => {
    btn.disabled = Boolean(forgotBusy || sec > 0);
    btn.textContent = forgotBusy ? 'Sending…' : (wait ? `Resend in ${wait}` : 'Send link again');
  });
  const noticeEl = $('forgot-notice');
  if (noticeEl) noticeEl.textContent = authError || authNotice || '';
  const hintEl = $('forgot-cooldown-hint');
  if (hintEl) {
    if (sec > 0) {
      hintEl.textContent = forgotResetAtLabel
        ? `Duplicate prevention active · Resend unlocks in ${wait} (at ${forgotResetAtLabel}).`
        : `To prevent duplicate emails, you can send another link in ${wait}.`;
    } else {
      hintEl.textContent = forgotStep === 'sent'
        ? 'Check your Inbox or Spam folder — only one active reset link is needed.'
        : '';
    }
  }
}
function startForgotCooldown(email, seconds = 60, { resetAtMs = 0, resetAtIst = '' } = {}) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const sec = Math.max(1, Math.ceil(Number(seconds) || (resetAtMs ? (resetAtMs - Date.now()) / 1000 : 60)));
  forgotCooldownUntil = resetAtMs > Date.now() ? resetAtMs : (Date.now() + sec * 1000);
  forgotResetAtLabel = resetAtIst || (resetAtMs > Date.now() ? formatIstClock(resetAtMs) : '');
  if (cleanEmail) forgotCooldownByEmail.set(cleanEmail, { until: forgotCooldownUntil, resetAtIst: forgotResetAtLabel });
  clearInterval(forgotCooldownTimer);
  syncForgotCountdownDom();
  forgotCooldownTimer = setInterval(() => {
    if (Date.now() >= forgotCooldownUntil) {
      clearInterval(forgotCooldownTimer);
      forgotCooldownTimer = null;
      forgotCooldownUntil = 0;
      forgotResetAtLabel = '';
    }
    syncForgotCountdownDom();
  }, 1000);
}
function restoreForgotCooldownFor(email) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const saved = cleanEmail ? forgotCooldownByEmail.get(cleanEmail) : null;
  if (saved && saved.until > Date.now()) {
    startForgotCooldown(cleanEmail, Math.ceil((saved.until - Date.now()) / 1000), { resetAtMs: saved.until, resetAtIst: saved.resetAtIst || '' });
  } else {
    clearForgotCooldown();
  }
}
async function runForgotPasswordSend(rawEmail) {
  const cleanEmail = String(rawEmail || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    authError = 'Please enter a valid email address.';
    if ($('forgot-notice')) $('forgot-notice').textContent = authError;
    $('forgot-email-input')?.focus();
    return;
  }
  if (forgotBusy) return;
  const activeEntry = forgotCooldownByEmail.get(cleanEmail);
  if (activeEntry && activeEntry.until > Date.now()) {
    const sec = Math.max(1, Math.ceil((activeEntry.until - Date.now()) / 1000));
    const wait = formatVerifyCooldown(sec);
    forgotEmail = cleanEmail;
    authError = `A reset link was already sent to ${cleanEmail}. Wait ${wait}${activeEntry.resetAtIst ? ` (resets at ${activeEntry.resetAtIst})` : ''} to avoid duplicate emails.`;
    startForgotCooldown(cleanEmail, sec, { resetAtMs: activeEntry.until, resetAtIst: activeEntry.resetAtIst || '' });
    if (forgotStep === 'email') renderAuthSurface();
    return;
  }
  forgotEmail = cleanEmail;
  forgotBusy = true;
  forgotStep = 'sending';
  authError = ''; authNotice = '';
  renderAuthSurface();
  try {
    await store.resetPassword(cleanEmail);
    forgotBusy = false;
    forgotStep = 'sent';
    authError = ''; authNotice = '';
    renderAuthSurface();
    startForgotCooldown(cleanEmail, 60);
    toast('Password reset link sent.');
  } catch (error) {
    forgotBusy = false;
    authError = store.friendlyError(error);
    if (error?.retryAfterSec || error?.resetAt) {
      renderAuthSurface();
      startForgotCooldown(cleanEmail, error.retryAfterSec || Math.ceil((error.resetAt - Date.now()) / 1000), { resetAtMs: error.resetAt || 0, resetAtIst: error.resetAtIst || '' });
    } else if (error?.code === 'auth/too-many-requests') {
      renderAuthSurface();
      startForgotCooldown(cleanEmail, 300);
    } else {
      forgotStep = 'email';
      renderAuthSurface();
      $('forgot-email-input')?.focus();
    }
    toast(authError);
  }
}
function formatIstClock(ms = 0) {
  if (!Number.isFinite(ms) || ms <= 0) return '';
  const d = new Date(ms + 330 * 60_000);
  const h24 = d.getUTCHours();
  const m = String(d.getUTCMinutes()).padStart(2, '0');
  return `${h24 % 12 || 12}:${m} ${h24 >= 12 ? 'PM' : 'AM'} IST`;
}
function clearVerifyCooldown() {
  clearInterval(verifyCooldownTimer);
  verifyCooldownTimer = null;
  verifyCooldownUntil = 0;
  verifyResetAtLabel = '';
}
function syncVerifyCountdownDom() {
  const sec = Math.max(0, Math.ceil((verifyCooldownUntil - Date.now()) / 1000));
  const wait = formatVerifyCooldown(sec);
  document.querySelectorAll('[data-action="resend-verification"]').forEach(btn => {
    btn.disabled = Boolean(verifyBusy || sec > 0);
    btn.textContent = verifyBusy ? 'Sending…' : (wait ? `Resend in ${wait}` : 'Resend verification email');
  });
  document.querySelectorAll('[data-action="refresh-verification"]').forEach(btn => {
    btn.disabled = Boolean(verifyBusy);
  });
  const noticeEl = $('verify-email-notice');
  if (noticeEl) {
    noticeEl.textContent = verifyNotice || '';
    noticeEl.classList.toggle('is-ok', Boolean(verifyNotice && /sent!|already verified/i.test(verifyNotice)));
  }
  const hintEl = $('verify-cooldown-hint');
  if (hintEl) {
    hintEl.textContent = sec > 0
      ? (verifyResetAtLabel ? `Rate limit active · Resend unlocks in ${wait} (at ${verifyResetAtLabel}).` : `You can request another link in ${wait}. Check Spam or Promotions first.`)
      : 'Didn’t receive it? Check your Spam or Promotions tab before resending.';
  }
}
function startVerifyCooldown(seconds = 60, { resetAtMs = 0, resetAtIst = '' } = {}) {
  const sec = Math.max(1, Math.ceil(Number(seconds) || (resetAtMs ? (resetAtMs - Date.now()) / 1000 : 60)));
  verifyCooldownUntil = resetAtMs > Date.now() ? resetAtMs : (Date.now() + sec * 1000);
  verifyResetAtLabel = resetAtIst || (resetAtMs > Date.now() ? formatIstClock(resetAtMs) : '');
  clearInterval(verifyCooldownTimer);
  syncVerifyCountdownDom();
  verifyCooldownTimer = setInterval(() => {
    if (Date.now() >= verifyCooldownUntil) {
      clearInterval(verifyCooldownTimer);
      verifyCooldownTimer = null;
      verifyCooldownUntil = 0;
      verifyResetAtLabel = '';
    }
    syncVerifyCountdownDom();
  }, 1000);
}
try { const saved = JSON.parse(localStorage.getItem(cartKey)); if (Array.isArray(saved)) { const seen = new Set(); cart = saved.filter(c => c && typeof c.id === 'string' && !seen.has(c.id) && Number.isInteger(c.quantity) && c.quantity > 0 && seen.add(c.id)).map(c => ({ id: c.id, quantity: Math.min(c.quantity, MAX_ITEM_QUANTITY), ...(typeof c.attachmentId === 'string' && c.attachmentId.trim() ? { attachmentId: c.attachmentId.trim() } : {}) })); } } catch { }
const visible = () => sortArtworks(products.filter(p => p.visible && !p.archived && (storeSettings.diyKitEnabled === true || !isDiyKit(p))), storeSettings.artworkSort || 'manual');
const imageOf = p => cardImage(p?.backupImages?.[0] || p?.images?.[0], categoryOf(p?.category)?.image);
const SPA_TOP_ROUTES = new Set(['home', 'shop', 'artists', 'artist', 'product', 'info', 'collection', 'search', 'account', 'checkout', 'admin']);
function canonicalRoutePath(raw) {
  if (typeof raw !== 'string') return null;
  let val = raw.trim();
  if (!val) return null;
  if (/^(?:mailto:|tel:|javascript:|data:|blob:|https?:\/\/)/i.test(val)) {
    if (/^https?:\/\//i.test(val)) {
      try {
        const u = new URL(val);
        if (u.origin !== location.origin) return null;
        val = u.pathname + u.search + u.hash;
      } catch { return null; }
    } else { return null; }
  }
  if (val === '#main' || val === '#artworks') return null;
  if (/^\/?about(?:\/|$|#)/i.test(val) || val === '#about') return null;
  let search = '';
  if (val.startsWith('#')) {
    val = val.slice(1);
    const qIdx = val.indexOf('?');
    if (qIdx >= 0) { search = val.slice(qIdx); val = val.slice(0, qIdx); }
  } else {
    const hIdx = val.indexOf('#');
    if (hIdx >= 0) val = val.slice(0, hIdx);
    const qIdx = val.indexOf('?');
    if (qIdx >= 0) { search = val.slice(qIdx); val = val.slice(0, qIdx); }
  }
  if (/\.html$/i.test(val) && !/^\/?(?:index|shop)\.html$/i.test(val)) return null;
  if (val.startsWith('/')) val = val.replace(/^\/+/, '');
  val = val.replace(/\/+$/, '');
  if (!val || val === 'home' || val === 'index.html') return '/' + search;
  if (val === 'shop.html') return '/shop' + search;
  const top = val.split('/')[0].toLowerCase();
  if (!SPA_TOP_ROUTES.has(top)) return null;
  return '/' + val + search;
}
function currentRouteUrl() {
  return (location.pathname || '/') + (location.search || '');
}
function navigateTo(target, { replace = false, trigger = true } = {}) {
  const nextUrl = canonicalRoutePath(target);
  if (!nextUrl) return false;
  const curUrl = currentRouteUrl();
  if (replace || nextUrl === curUrl) history.replaceState(null, '', nextUrl);
  else history.pushState(null, '', nextUrl);
  if (trigger && typeof handleRouteTransition === 'function') handleRouteTransition();
  return true;
}
if (location.hash && !['#main', '#artworks'].includes(location.hash)) {
  const normalizedInitial = canonicalRoutePath(location.hash);
  if (normalizedInitial) {
    const mergedUrl = normalizedInitial.includes('?') ? normalizedInitial : (normalizedInitial + (location.search || ''));
    history.replaceState(null, '', mergedUrl);
  }
}
const route = () => {
  const hashRaw = location.hash && !['#main', '#artworks'].includes(location.hash) ? location.hash.slice(1).split('?')[0] : '';
  if (hashRaw) {
    const parts = hashRaw.split('/').filter(Boolean);
    return { page: parts[0] || 'home', id: parts.slice(1).join('/') };
  }
  const cleanPath = String(location.pathname || '/').replace(/^\/+|\/+$/g, '').split('?')[0];
  if (!cleanPath || cleanPath === 'index.html') return { page: 'home', id: '' };
  if (cleanPath === 'shop.html') return { page: 'shop', id: '' };
  const parts = cleanPath.split('/').filter(Boolean);
  return { page: parts[0] || 'home', id: parts.slice(1).join('/') };
};
function canCurrentUserSeeAbout() {
  return storeSettings.aboutAdminOnly ? Boolean(isAdmin) : Boolean(storeSettings.aboutVisible);
}
let categoryLinks = `<a href="/">Home</a><a href="/shop">All Artworks</a><a href="/artists">Artists</a><a href="/about/" data-about-link${canCurrentUserSeeAbout() ? '' : ' hidden'}>About hehe.cafe</a>`;
$('collection-menu').innerHTML = categoryLinks;
$('mobile-menu').innerHTML = `<a href="/">Home</a><a href="/shop">All artworks</a><a href="/artists">Artists</a><a href="/about/" data-about-link${canCurrentUserSeeAbout() ? '' : ' hidden'}>About hehe.cafe</a><a href="/account">My account</a><a href="/info/contact">Contact</a>`;
$('footer').innerHTML = footerMarkup(siteContent, { showSystemStatus: isAdmin });
initUnderlayNav();
document.body.dataset.cartBtnMode = storeSettings.cartButtonMode || 'black';
function applyAboutPageVisibility() {
  const show = canCurrentUserSeeAbout();
  document.querySelectorAll('.desktop-nav a[data-about-link],.desktop-nav a[href="#about"],.desktop-nav a[href="/about/"],#collection-menu a[data-about-link],#collection-menu a[href="#about"],#collection-menu a[href="/about/"],#mobile-menu a[data-about-link],#mobile-menu a[href="#about"],#mobile-menu a[href="/about/"],#underlay-nav a[data-about-link],#underlay-nav a[href="#about"],#underlay-nav a[href="/about/"],#footer a[data-about-link],#footer a[href="#about"],#footer a[href="/about/"]').forEach(el => { el.hidden = !show; });
}
let aboutNavTimer = 0;
function navigateToStandaloneAbout({ replace = false } = {}) {
  if (!canCurrentUserSeeAbout()) return false;
  closeUnderlayNav();
  const aboutArtists = mergeArtistsWithProducts(artists, products, { includeHidden: false });
  writeAboutCache({ content: siteContent, products: visible(), artists: aboutArtists, settings: storeSettings, isAdmin });
  const dest = ABOUT_PAGE_URL;
  if (aboutNavTimer) {
    clearTimeout(aboutNavTimer);
    aboutNavTimer = 0;
  }
  if (replace || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    if (replace) location.replace(dest);
    else location.href = dest;
    return true;
  }
  enterScribbleTransition({ maxHoldMs: 5000 });
  aboutNavTimer = window.setTimeout(() => {
    aboutNavTimer = 0;
    location.href = dest;
  }, 480);
  return true;
}
function applyMobileBreakpoint() {
  const rawBp = Math.round(Number(storeSettings.mobileBreakpoint));
  const bp = Number.isInteger(rawBp) && rawBp >= 320 && rawBp <= 840 ? rawBp : 580;
  let styleEl = $('dynamic-mobile-breakpoint');
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = 'dynamic-mobile-breakpoint';
    document.head.append(styleEl);
  }
  const nextCss = mobileGridBreakpointCss(bp);
  if (styleEl.textContent !== nextCss) styleEl.textContent = nextCss;
  const width = Math.round(Number(window.innerWidth || document.documentElement?.clientWidth || 0));
  document.body.dataset.mobileBreakpoint = String(bp);
  if (width > 0) {
    document.body.dataset.viewportMode = width <= bp ? 'mobile' : width <= 900 ? 'tablet' : 'desktop';
  }
}
const SURFACE_TEXTURES_KEY = 'hehe-surface-textures-v1';
function readSavedSurfaceTextures() {
  try {
    const raw = JSON.parse(localStorage.getItem(SURFACE_TEXTURES_KEY) || 'null');
    if (!raw || typeof raw !== 'object') return null;
    return {
      pageTextureMode: raw.pageTextureMode === 'none' ? 'none' : 'texture',
      navbarTextureMode: ['frosty', 'texture', 'none'].includes(raw.navbarTextureMode) ? raw.navbarTextureMode : 'frosty',
      ...(typeof raw.pageTextureImage === 'string' && raw.pageTextureImage.trim() ? { pageTextureImage: raw.pageTextureImage.trim() } : {}),
      ...(typeof raw.navbarTextureImage === 'string' && raw.navbarTextureImage.trim() ? { navbarTextureImage: raw.navbarTextureImage.trim() } : {})
    };
  } catch { return null; }
}
function writeSavedSurfaceTextures(s = storeSettings) {
  try {
    localStorage.setItem(SURFACE_TEXTURES_KEY, JSON.stringify({
      pageTextureMode: s?.pageTextureMode === 'none' ? 'none' : 'texture',
      navbarTextureMode: ['frosty', 'texture', 'none'].includes(s?.navbarTextureMode) ? s.navbarTextureMode : 'frosty',
      pageTextureImage: s?.pageTextureImage || DEFAULT_SETTINGS.pageTextureImage,
      navbarTextureImage: s?.navbarTextureImage || DEFAULT_SETTINGS.navbarTextureImage
    }));
  } catch { }
}
function resolveCssAssetUrl(src = '') {
  const clean = String(src || '').trim();
  if (!clean || /^https?:|^data:/i.test(clean)) return clean;
  try {
    if (typeof document === 'object' && document.baseURI) return new URL(clean, new URL('/', document.baseURI)).href;
  } catch {}
  return clean;
}
function applySurfaceTextures(s = storeSettings) {
  const pageMode = s?.pageTextureMode === 'none' ? 'none' : 'texture';
  const navMode = ['frosty', 'texture', 'none'].includes(s?.navbarTextureMode) ? s.navbarTextureMode : 'frosty';
  const pageImg = resolveCssAssetUrl(safeImage(s?.pageTextureImage, DEFAULT_SETTINGS.pageTextureImage));
  const navImg = resolveCssAssetUrl(safeImage(s?.navbarTextureImage, DEFAULT_SETTINGS.navbarTextureImage));
  document.body.dataset.pageTexture = pageMode;
  document.body.dataset.navTexture = navMode;
  document.documentElement.style.setProperty('--page-texture-url', `url("${String(pageImg).replace(/"/g, '\\"')}")`);
  document.documentElement.style.setProperty('--nav-texture-url', `url("${String(navImg).replace(/"/g, '\\"')}")`);
}
const savedSurfaceTex = readSavedSurfaceTextures();
if (savedSurfaceTex) storeSettings = normalizeSettings({ ...storeSettings, ...savedSurfaceTex });
applyAboutPageVisibility();
applyMobileBreakpoint();
applySurfaceTextures();
window.addEventListener('resize', applyMobileBreakpoint, { passive: true });
window.addEventListener('orientationchange', applyMobileBreakpoint, { passive: true });
window.visualViewport?.addEventListener('resize', applyMobileBreakpoint, { passive: true });

const scrollStorageKey = 'silly-shop-scroll-v1';
const routeScrollMemory = new Map();
try {
  if (typeof history !== 'undefined' && 'scrollRestoration' in history) history.scrollRestoration = 'manual';
  const savedScroll = JSON.parse(sessionStorage.getItem(scrollStorageKey) || '{}');
  if (savedScroll && typeof savedScroll === 'object') {
    for (const [k, v] of Object.entries(savedScroll)) {
      if (k === 'info' || k.startsWith('info/')) continue;
      if (Number.isFinite(v) && v >= 0) routeScrollMemory.set(k, Math.round(v));
    }
  }
} catch { }
function routeScrollKey(raw) {
  const source = raw !== undefined ? raw : (location.hash && !['#main', '#artworks'].includes(location.hash) ? location.hash : location.pathname);
  const h = String(source || '').split('?')[0].replace(/^[#/]+/, '').replace(/\/+$/, '').trim();
  if (!h || h === 'home' || h === 'index.html' || h === 'artworks' || h === 'main') return 'home';
  if (h === 'shop.html') return 'shop';
  return h;
}
let activeScrollRouteKey = routeScrollKey(), lastRenderedRouteKey = '', lastBrowseHash = '/', isRestoringScroll = false, scrollSaveTimer = null, navResetScrollPending = false, activeViewTransition = false, suppressNextViewTransition = false, smoothRouteEnterPending = false, underlayRouteTimer = 0, routeEnterTimer = 0;
function persistScrollMemory() {
  clearTimeout(scrollSaveTimer);
  scrollSaveTimer = setTimeout(() => {
    try { sessionStorage.setItem(scrollStorageKey, JSON.stringify(Object.fromEntries(routeScrollMemory))); } catch { }
  }, 120);
}
function saveRouteScroll(key = activeScrollRouteKey, y = window.scrollY) {
  if (!key || key === 'info' || key.startsWith('info/') || isRestoringScroll) return;
  const mainEl = $('main');
  if (mainEl && (mainEl.hasAttribute('data-loading') || mainEl.querySelector('.loading-skeleton'))) return;
  const cleanY = Math.max(0, Math.round(Number(y) || 0));
  routeScrollMemory.set(key, cleanY);
  persistScrollMemory();
}
function restoreRouteScroll(key = activeScrollRouteKey, { fallbackTop = null } = {}) {
  const saved = routeScrollMemory.get(key);
  const targetY = Number.isFinite(saved) ? saved : (fallbackTop !== null ? fallbackTop : null);
  if (targetY === null) return;
  isRestoringScroll = true;
  window.scrollTo({ top: targetY, behavior: 'instant' });
  requestAnimationFrame(() => {
    window.scrollTo({ top: targetY, behavior: 'instant' });
    requestAnimationFrame(() => { isRestoringScroll = false; });
  });
}
window.addEventListener('scroll', () => { if (!isRestoringScroll) saveRouteScroll(activeScrollRouteKey, window.scrollY); }, { passive: true });
window.addEventListener('pagehide', () => { saveRouteScroll(activeScrollRouteKey, window.scrollY); try { sessionStorage.setItem(scrollStorageKey, JSON.stringify(Object.fromEntries(routeScrollMemory))); } catch { } });

function toast(message) {
  const el = $('toast');
  if (!el) return;
  clearTimeout(toastTimer);
  clearTimeout(toastHideTimer);
  el.textContent = message;
  el.hidden = false;
  try {
    if (typeof el.showPopover === 'function' && !el.matches(':popover-open')) el.showPopover();
  } catch { }
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    el.classList.add('is-visible');
  } else {
    void el.offsetWidth;
    requestAnimationFrame(() => { if (!el.hidden) el.classList.add('is-visible'); });
  }
  toastTimer = setTimeout(() => {
    el.classList.remove('is-visible');
    const finishHide = () => {
      try { if (typeof el.hidePopover === 'function' && el.matches(':popover-open')) el.hidePopover(); } catch { }
      el.hidden = true;
    };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) finishHide();
    else toastHideTimer = setTimeout(finishHide, 360);
  }, 5200);
}
let busyDepth = 0;
function setBusyOverlay(active, message = 'Saving changes…') {
  let overlay = $('admin-saving-overlay');
  if (active) {
    busyDepth += 1;
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'admin-saving-overlay';
      overlay.className = 'saving-overlay';
      overlay.setAttribute('role', 'status');
      overlay.setAttribute('aria-live', 'polite');
      overlay.innerHTML = `<div class="saving-overlay-card">${hamsterLoaderMarkup({ size: 'md', label: message })}<span class="saving-overlay-text"></span></div>`;
    }
    const host = document.querySelector('dialog[open]') || document.body;
    if (overlay.parentElement !== host) host.append(overlay);
    const label = overlay.querySelector('.saving-overlay-text');
    if (label) label.textContent = message;
    overlay.hidden = false;
    requestAnimationFrame(() => overlay.classList.add('is-visible'));
    return;
  }
  busyDepth = Math.max(0, busyDepth - 1);
  if (busyDepth === 0 && overlay) {
    overlay.classList.remove('is-visible');
    overlay.hidden = true;
    if (overlay.parentElement && overlay.parentElement !== document.body) document.body.append(overlay);
  }
}
async function withSavingOverlay(message, fn) {
  setBusyOverlay(true, message);
  try { return await fn(); }
  finally { setBusyOverlay(false); }
}
function createLoaderController() {
  let visible = false;
  return {
    show(message) {
      if (!visible) {
        visible = true;
        setBusyOverlay(true, message);
        return;
      }
      const label = $('admin-saving-overlay')?.querySelector('.saving-overlay-text');
      if (label) label.textContent = message;
    },
    hide() {
      if (!visible) return;
      visible = false;
      setBusyOverlay(false);
    }
  };
}
let bagSessionId = '';
try { bagSessionId = localStorage.getItem('silly-bag-session-v1') || ''; if (!/^[a-zA-Z0-9_-]{8,64}$/.test(bagSessionId)) { bagSessionId = randomId(); localStorage.setItem('silly-bag-session-v1', bagSessionId); } } catch { bagSessionId = randomId(); }
let bagSyncTimer = null, bagHasSynced = false, lastBagPayloadKey = '';
function bagCustomerSnapshot() {
  const prof = accountState.profile || {};
  const fn = String(checkoutDraft.firstName ?? prof.firstName ?? '').trim();
  const ln = String(checkoutDraft.lastName ?? prof.lastName ?? '').trim();
  const full = [fn, ln].filter(Boolean).join(' ').trim() || String(user && !user.isAnonymous ? (user.displayName || '') : '').trim();
  return {
    name: full,
    email: String(checkoutDraft.email ?? prof.email ?? (user && !user.isAnonymous ? user.email : '') ?? '').trim(),
    phone: String(checkoutDraft.phone ?? prof.phone ?? '').trim(),
    city: String(checkoutDraft.city ?? prof.city ?? '').trim(),
    state: String(checkoutDraft.state ?? prof.state ?? '').trim()
  };
}
function scheduleBagSync(stage = 'browsing', { immediate = false, orderId = '' } = {}) {
  if (!cart.length && !bagHasSynced && stage !== 'ordered') return;
  clearTimeout(bagSyncTimer);
  const run = () => {
    if (!cart.length && !bagHasSynced && stage !== 'ordered') return;
    const customer = bagCustomerSnapshot();
    const payload = {
      sessionId: bagSessionId,
      stage,
      ...(orderId ? { orderId } : {}),
      promoCode: appliedPromoCode || '',
      items: stage === 'ordered' ? [] : cart.map(c => ({ productId: c.id, quantity: c.quantity, ...(c.attachmentId ? { attachmentId: c.attachmentId } : {}) })),
      customer
    };
    const key = JSON.stringify(payload);
    if (key === lastBagPayloadKey && stage !== 'ordered') return;
    lastBagPayloadKey = key;
    bagHasSynced = true;
    void store.trackBagSnapshot(payload);
  };
  if (immediate) { run(); return; }
  bagSyncTimer = setTimeout(run, 1500);
}
function persistCart() { try { localStorage.setItem(cartKey, JSON.stringify(cart)); } catch { toast('Your browser could not save your bag. Keep this tab open.'); } updateCartBadge(); scheduleBagSync(route().page === 'checkout' ? 'checkout' : 'browsing'); }
function clearPendingCheckout() { try { localStorage.removeItem(pendingCheckoutKey); } catch { } }
function lines() { return selectedCartLines(cart, products, [...rememberedProducts.values()], storeSettings); }
function bagPricing(entries = lines()) {
  const subtotalPaise = Math.round(subtotal(entries) * 100);
  const totalQty = entries.reduce((sum, item) => sum + item.quantity, 0);
  const baseShippingPaise = shippingPaiseForQuantity(totalQty);
  const pricing = calculateDiscounts({
    subtotalPaise,
    totalQty,
    shippingPaise: baseShippingPaise,
    promoCode: appliedPromoCode,
    promos: storePromos
  });
  return { ...pricing, totalQty, baseShippingPaise, itemDuePaise: pricing.totalPaise };
}
function bagOffersMarkup(entries, pricing, context = 'cart') {
  const totalQty = entries.reduce((sum, item) => sum + item.quantity, 0);
  const hint = nextBundleHint(totalQty, storePromos);
  const bundleHtml = pricing.bundleDiscountPaise > 0
    ? `<div class="bundle-savings-pill is-unlocked"><strong>Bundle unlocked · −${money(pricing.bundleDiscountPaise / 100)}</strong><span>${e(pricing.bundleLabel || 'Multi-artwork bundle')} applied automatically</span></div>`
    : (hint ? `<div class="bundle-savings-pill"><strong>Add ${hint.remaining} more ${hint.remaining === 1 ? 'artwork' : 'artworks'} to unlock bundle pricing</strong><span>${e(hint.label)}</span></div>` : '');
  const codeStatus = pricing.appliedCode && !pricing.promoError
    ? `<p class="promo-feedback is-ok"><strong>${e(pricing.appliedCode)}</strong> applied${pricing.freeShipping ? ' · Free India Post shipping' : pricing.codeDiscountPaise ? ` · −${money(pricing.codeDiscountPaise / 100)} off` : ''}</p>`
    : ((pricing.promoError || promoFeedback) ? `<p class="promo-feedback is-err">${e(pricing.promoError || promoFeedback)}</p>` : '');
  const boxHtml = `<div class="promo-code-box"><label class="promo-code-label" for="${context}-promo-input"><svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2M13 17v2M13 11v2"/></svg><span>Promo or studio code</span></label><div class="promo-code-row"><input id="${context}-promo-input" type="text" maxlength="24" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="Enter code (e.g. HEHE10)" value="${e(appliedPromoCode)}"><button type="button" class="button outline small" data-action="apply-promo" data-context="${context}">Apply</button>${(appliedPromoCode || pricing.appliedCode) ? '<button type="button" class="text-link" data-action="remove-promo">Remove</button>' : ''}</div>${codeStatus}</div>`;
  if (context === 'checkout') {
    const isOpen = Boolean(appliedPromoCode || pricing.appliedCode || pricing.promoError || promoFeedback);
    return `${bundleHtml}<details class="promo-disclosure"${isOpen ? ' open' : ''}><summary class="promo-disclosure-summary"><span>${pricing.appliedCode ? `Code ${e(pricing.appliedCode)} applied` : 'Have a promo or studio code?'}</span><span class="promo-disclosure-icon" aria-hidden="true">+</span></summary>${boxHtml}</details>`;
  }
  return `${bundleHtml}${boxHtml}`;
}
function discountTotalRowsMarkup(pricing, qtyLabel = 'Artworks subtotal') {
  const rows = [`<div class="total-row"><span>${e(qtyLabel)}</span><strong>${money(pricing.subtotalPaise / 100)}</strong></div>`];
  if (pricing.bundleDiscountPaise > 0) rows.push(`<div class="total-row is-discount"><span>${e(pricing.bundleLabel || 'Bundle savings')}</span><strong>−${money(pricing.bundleDiscountPaise / 100)}</strong></div>`);
  if (pricing.codeDiscountPaise > 0) rows.push(`<div class="total-row is-discount"><span>Promo (${e(pricing.appliedCode)})</span><strong>−${money(pricing.codeDiscountPaise / 100)}</strong></div>`);
  rows.push(`<div class="total-row"><span>India Post shipping (${pricing.totalQty || 1} × ₹${SHIPPING_CHARGE})</span><strong>${pricing.freeShipping ? `Free <del>${money((pricing.baseShippingPaise || SHIPPING_CHARGE * 100) / 100)}</del>` : money(pricing.shippingPaise / 100)}</strong></div>`);
  rows.push(`<div class="total-row grand"><span>Total</span><strong>${money(pricing.totalPaise / 100)}</strong></div>`);
  return rows.join('');
}
function paymentAnimationItems(orderItems, fallbackCart = cart) {
  const fallback = fallbackCart.map(({ id, quantity }) => {
    const product = checkoutProducts.find(item => item.id === id) || products.find(item => item.id === id) || rememberedProducts.get(id);
    return { productId: id, title: product?.title || 'Item', image: product ? imageOf(product) : 'assets/paintings.svg', quantity };
  });
  const source = Array.isArray(orderItems) && orderItems.length ? orderItems : fallback;
  return source.map(item => {
    const product = item?.productId ? (checkoutProducts.find(candidate => candidate.id === item.productId) || products.find(candidate => candidate.id === item.productId) || rememberedProducts.get(item.productId)) : null;
    const savedProduct = fallback.find(candidate => candidate.productId === item?.productId);
    const image = String(item?.image || (product ? imageOf(product) : '') || savedProduct?.image || 'assets/paintings.svg');
    return { title: String(item?.title || item?.name || savedProduct?.title || 'Item'), image, quantity: Number.isInteger(item?.quantity) && item.quantity > 0 ? item.quantity : savedProduct?.quantity || 1 };
  });
}
function cartCleanupBannerMarkup() {
  if (!cartCleanupNotes.length) return '';
  return `<div class="cart-cleanup-note" role="status"><div class="cart-cleanup-note-body"><strong>Bag updated</strong><ul>${cartCleanupNotes.map(note => `<li>${e(note)}</li>`).join('')}</ul></div><button type="button" class="icon-button cart-cleanup-dismiss" data-action="dismiss-cart-notice" aria-label="Dismiss bag notice"><svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></button></div>`;
}
function syncInBagButtons(root = document) {
  const inBag = new Set(cart.map(c => c.id));
  root.querySelectorAll('[data-action="add"],[data-action="add-detail"]').forEach(button => {
    if (!button || button.hasAttribute('disabled') && !button.getAttribute('aria-busy')) return;
    const id = button.dataset.id;
    const has = Boolean(id && inBag.has(id));
    button.dataset.inBag = has ? 'true' : '';
    if (button.getAttribute('aria-busy') === 'true') return;
    button.classList.toggle('is-in-bag', has);
    const labelSpan = button.querySelector('.add-to-cart');
    const nextText = has ? 'In your bag ✓' : 'Add to bag';
    if (labelSpan) labelSpan.textContent = nextText;
    else if (!button.querySelector('span')) button.textContent = nextText;
    button.setAttribute('aria-label', has ? 'Already in your bag — view bag' : 'Add artwork to bag');
  });
}
let bagPopTimer = 0;
function updateCartBadge({ pop = false } = {}) {
  const count = cart.reduce((n, c) => n + c.quantity, 0);
  $('cart-count').textContent = count; $('cart-count').hidden = !count;
  if ($('cart-header-count')) { $('cart-header-count').textContent = count; $('cart-header-count').hidden = !count; }
  syncInBagButtons();
  if (pop && count > 0 && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const targets = [document.querySelector('.bag-button'), $('cart-count')].filter(Boolean);
    targets.forEach(el => { el.classList.remove('is-bag-pop'); void el.offsetWidth; el.classList.add('is-bag-pop'); });
    clearTimeout(bagPopTimer);
    bagPopTimer = setTimeout(() => targets.forEach(el => el.classList.remove('is-bag-pop')), 380);
  }
}
function reconcileCart() {
  if (submitting || paymentSceneActive) { updateCartBadge(); return; }
  if (catalogSynced && catalogReady && !catalogError && products.length && cart.length) {
    const { cart: cleaned, changed, notes, removedIds } = pruneCart(cart, products, [...rememberedProducts.values()]);
    if (changed) {
      removedIds.forEach(id => clearCustomization(id));
      cart = cleaned; persistCart();
      for (const note of notes) { if (!cartCleanupNotes.includes(note)) cartCleanupNotes.push(note); }
      if (notes.length && !submitting) toast(notes[0]);
      if ($('cart-dialog')?.open) renderCart();
      if (route().page === 'checkout' && !submitting && !paymentSceneActive) { captureCheckout(); renderCheckout(); }
    }
  }
  updateCartBadge(); updateCheckoutAvailability();
}
function updateCheckoutAvailability() {
  if (!$('checkout-form') || submitting || paymentSceneActive) return;
  const issues = cartIssues(cart, products, checkoutProducts), notice = $('checkout-availability');
  const messages = catalogError ? ['Availability could not refresh. Your bag and delivery details are saved. Retry before submitting.'] : !catalogReady ? ['Checking current availability…'] : issues;
  if (notice) { notice.textContent = messages.join(' '); notice.hidden = !messages.length; }
  const review = $('review-checkout-cart'); if (review) review.hidden = !messages.length;
  const submit = $('checkout-submit'); if (submit) submit.disabled = submitting || messages.length > 0;
}
function syncModalStageDepth(excluding = null) {
  const el = $('cart-dialog');
  const hasStageModal = Boolean(el && el !== excluding && el.open && !el.classList.contains('is-closing'));
  document.documentElement.classList.toggle('has-modal-open', hasStageModal);
}
function setPopoverOpen(panel, open, trigger = null) {
  if (!panel) return;
  clearTimeout(panel._closeTimer);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (open) {
    panel.classList.remove('is-closing');
    panel.hidden = false;
    trigger?.setAttribute('aria-expanded', 'true');
    return;
  }
  trigger?.setAttribute('aria-expanded', 'false');
  if (panel.hidden) return;
  if (reduced) {
    panel.classList.remove('is-closing');
    panel.hidden = true;
    return;
  }
  panel.classList.add('is-closing');
  panel._closeTimer = window.setTimeout(() => {
    panel.classList.remove('is-closing');
    panel.hidden = true;
  }, 215);
}
function openDialog(id, opts = {}) {
  const dialog = $(id); if (!dialog) return;
  if (isUnderlayNavOpen()) closeUnderlayNav({ immediateOriginClear: true });
  document.querySelectorAll('dialog[open]').forEach(other => {
    if (other !== dialog) void closeDialog(other, { immediate: true });
  });
  if (id === 'cart-dialog' && cart.length) scheduleBagSync('bag_open');
  clearTimeout(dialog._closeTimer);
  dialog.classList.remove('is-closing', 'is-closing-down', 'is-dragging', 'is-flip-opening');
  dialog.style.transform = '';
  if (id === 'search-dialog') dialog.style.transformOrigin = '';
  if (id === 'image-dialog') dialog._zoomFromRect = opts.fromRect || null;
  if (!dialog.open) {
    dialog.classList.remove('is-open');
    dialog.showModal();
    syncModalStageDepth();
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (id === 'search-dialog') {
      const form = $('search-form');
      const hasQ = Boolean($('search-input')?.value.trim());
      if (form) form.classList.toggle('has-query', hasQ);
      const clearBtn = $('search-clear-btn');
      if (clearBtn) {
        clearBtn.setAttribute('tabindex', hasQ ? '0' : '-1');
        clearBtn.setAttribute('aria-hidden', String(!hasQ));
      }
    }
    if (id === 'image-dialog' && opts.fromRect && !reduced) {
      dialog.classList.add('is-flip-opening');
      requestAnimationFrame(() => {
        if (!dialog.open) return;
        const fromRect = opts.fromRect;
        const toRect = dialog.getBoundingClientRect();
        if (toRect.width > 20 && toRect.height > 20 && fromRect.width > 10 && fromRect.height > 10) {
          const dx = (fromRect.left + fromRect.width / 2) - (toRect.left + toRect.width / 2);
          const dy = (fromRect.top + fromRect.height / 2) - (toRect.top + toRect.height / 2);
          const s = Math.max(0.25, Math.min(1, Math.min(fromRect.width / toRect.width, fromRect.height / toRect.height)));
          dialog.animate(
            [
              { transform: `translate3d(${dx}px, ${dy}px, 0) scale(${s})`, opacity: 0.45 },
              { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 1 }
            ],
            { duration: 420, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
          ).finished.catch(() => { }).finally(() => dialog.classList.remove('is-flip-opening'));
        } else {
          dialog.classList.remove('is-flip-opening');
        }
      });
    }
    void dialog.offsetWidth;
    requestAnimationFrame(() => requestAnimationFrame(() => { if (dialog.open) dialog.classList.add('is-open'); }));
  } else {
    syncModalStageDepth();
    dialog.classList.add('is-open');
  }
}
function closeDialog(dialog, { immediate = false, fromDrag = false } = {}) {
  if (!dialog || !dialog.open) return Promise.resolve();
  clearTimeout(dialog._closeTimer);
  syncModalStageDepth(dialog);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isCart = dialog.classList.contains('cart-drawer');
  const isSearch = dialog.classList.contains('search-dialog');
  const isImage = dialog.classList.contains('image-dialog');
  const isAnimatedModal = isCart || isSearch || isImage;
  if (immediate || !isAnimatedModal || reducedMotion) {
    dialog.classList.remove('is-open', 'is-closing', 'is-closing-down', 'is-dragging', 'is-flip-opening');
    dialog.style.transform = '';
    dialog.close();
    syncModalStageDepth();
    return Promise.resolve();
  }
  dialog.classList.remove('is-open', 'is-dragging', 'is-flip-opening');
  dialog.classList.add('is-closing');
  if (isImage) {
    const liveOrigin = $('product-main-image')?.getBoundingClientRect();
    const toRect = (liveOrigin && liveOrigin.width > 10 && liveOrigin.height > 10 && liveOrigin.bottom > 0 && liveOrigin.top < innerHeight)
      ? liveOrigin
      : dialog._zoomFromRect;
    const fromRect = dialog.getBoundingClientRect();
    if (toRect && toRect.width > 10 && toRect.height > 10 && fromRect.width > 20 && fromRect.height > 20) {
      const dx = (toRect.left + toRect.width / 2) - (fromRect.left + fromRect.width / 2);
      const dy = (toRect.top + toRect.height / 2) - (fromRect.top + fromRect.height / 2);
      const s = Math.max(0.2, Math.min(0.95, Math.min(toRect.width / fromRect.width, toRect.height / fromRect.height)));
      return dialog.animate(
        [
          { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 1 },
          { transform: `translate3d(${dx}px, ${dy}px, 0) scale(${s})`, opacity: 0 }
        ],
        { duration: 280, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' }
      ).finished.catch(() => { }).then(() => {
        dialog.classList.remove('is-closing', 'is-closing-down', 'is-dragging', 'is-flip-opening');
        dialog.style.transform = '';
        if (dialog.open) dialog.close();
        syncModalStageDepth();
      });
    }
  }
  if (fromDrag && isCart) {
    if (window.innerWidth <= 760) dialog.classList.add('is-closing-down');
    requestAnimationFrame(() => { dialog.style.transform = ''; });
  }
  const maxWait = isCart ? 400 : isSearch ? 530 : 270;
  return new Promise(resolve => {
    const finish = () => {
      clearTimeout(dialog._closeTimer);
      dialog.removeEventListener('transitionend', onEnd);
      dialog.removeEventListener('animationend', onAnimEnd);
      dialog.classList.remove('is-closing', 'is-closing-down', 'is-dragging', 'is-flip-opening');
      dialog.style.transform = '';
      if (dialog.open) dialog.close();
      syncModalStageDepth();
      resolve();
    };
    const onEnd = ev => { if (ev.target === dialog && ev.propertyName === 'transform') finish(); };
    const onAnimEnd = ev => { if (ev.target === dialog) finish(); };
    dialog.addEventListener('transitionend', onEnd);
    dialog.addEventListener('animationend', onAnimEnd);
    dialog._closeTimer = setTimeout(finish, maxWait);
  });
}
function closeDialogs(opts) { return Promise.all([...document.querySelectorAll('dialog[open]')].map(d => closeDialog(d, opts))); }
$('cart-dialog')?.addEventListener('cancel', event => { event.preventDefault(); closeDialog($('cart-dialog')); });
$('search-dialog')?.addEventListener('cancel', event => { event.preventDefault(); closeDialog($('search-dialog')); });
$('search-dialog')?.addEventListener('keydown', event => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closeDialog($('search-dialog')); } }, true);
$('image-dialog')?.addEventListener('cancel', event => { event.preventDefault(); closeDialog($('image-dialog')); });
(function mountCartDrawerSwipeToClose() {
  const dialog = $('cart-dialog');
  if (!dialog) return;
  let startY = 0, startX = 0, startTime = 0, dragD = 0, mode = 'vertical', active = false, dragging = false, pointerId = null, fromHandle = false, suppressClickUntil = 0;
  const canStartFromTarget = target => {
    if (!dialog.open || dialog.classList.contains('is-closing')) return false;
    if (target.closest('button,a,input,textarea,select,label,.cart-slide-checkout')) return false;
    return true;
  };
  const begin = (clientX, clientY, target, pid = null, pType = '') => {
    if (!canStartFromTarget(target)) return false;
    const isMobile = typeof window !== 'undefined' && window.innerWidth <= 760;
    const inHandle = Boolean(target.closest('.drawer-header,.cart-sheet-handle'));
    if (isMobile) {
      const content = $('cart-content');
      const atTop = !content || content.scrollTop <= 2;
      if (!inHandle && !atTop) return false;
      mode = 'vertical';
    } else {
      if (pType === 'mouse' && !inHandle && target.closest('p,h2,h3,span,strong,small')) return false;
      mode = 'horizontal';
    }
    active = true;
    dragging = false;
    fromHandle = inHandle;
    pointerId = pid;
    startX = clientX;
    startY = clientY;
    startTime = performance.now();
    dragD = 0;
    return true;
  };
  const move = (clientX, clientY, ev) => {
    if (!active) return;
    const dy = clientY - startY;
    const dx = clientX - startX;
    if (!dragging) {
      if (mode === 'vertical') {
        if (dy < 6) return;
        if (!fromHandle && (dy <= Math.abs(dx) || ($('cart-content')?.scrollTop || 0) > 2)) {
          active = false;
          return;
        }
      } else {
        if (dx < 6) return;
        if (dx <= Math.abs(dy) * 1.15) {
          active = false;
          return;
        }
      }
      dragging = true;
      dialog.classList.add('is-dragging');
    }
    if (ev?.cancelable) ev.preventDefault();
    if (mode === 'vertical') {
      dragD = Math.max(0, dy);
      dialog.style.transform = `translate3d(0, ${dragD}px, 0)`;
    } else {
      dragD = Math.max(0, dx);
      dialog.style.transform = `translate3d(${dragD}px, 0, 0)`;
    }
  };
  const end = () => {
    if (!active) return;
    const wasDragging = dragging;
    active = false;
    dragging = false;
    pointerId = null;
    if (!wasDragging) return;
    dialog.classList.remove('is-dragging');
    if (dragD >= 8) suppressClickUntil = performance.now() + 260;
    const elapsed = Math.max(1, performance.now() - startTime);
    const vel = dragD / elapsed;
    const distThresh = mode === 'vertical' ? 90 : 100;
    const flickThresh = mode === 'vertical' ? 35 : 40;
    if (dragD > distThresh || (dragD > flickThresh && vel > 0.4)) {
      closeDialog(dialog, { fromDrag: true });
    } else {
      dialog.style.transform = '';
    }
  };
  dialog.addEventListener('pointerdown', ev => {
    if (ev.pointerType === 'mouse' && ev.button !== 0) return;
    if (begin(ev.clientX, ev.clientY, ev.target, ev.pointerId, ev.pointerType)) {
      if (fromHandle) { try { dialog.setPointerCapture?.(ev.pointerId); } catch { } }
    }
  });
  dialog.addEventListener('pointermove', ev => {
    if (!active || (pointerId !== null && ev.pointerId !== pointerId)) return;
    move(ev.clientX, ev.clientY, ev);
  });
  dialog.addEventListener('pointerup', ev => {
    if (pointerId !== null && ev.pointerId !== pointerId) return;
    try { if (dialog.hasPointerCapture?.(ev.pointerId)) dialog.releasePointerCapture(ev.pointerId); } catch { }
    end();
  });
  dialog.addEventListener('pointercancel', () => { end(); });
  dialog.addEventListener('touchstart', ev => {
    if (ev.touches.length !== 1) return;
    const t = ev.touches[0];
    if (!active) begin(t.clientX, t.clientY, ev.target, null);
  }, { passive: true });
  dialog.addEventListener('touchmove', ev => {
    if (!active || ev.touches.length !== 1) return;
    const t = ev.touches[0];
    move(t.clientX, t.clientY, ev);
  }, { passive: false });
  dialog.addEventListener('touchend', () => { end(); }, { passive: true });
  dialog.addEventListener('touchcancel', () => { end(); }, { passive: true });
  dialog.addEventListener('click', ev => {
    if (performance.now() < suppressClickUntil) {
      ev.preventDefault();
      ev.stopPropagation();
    }
  }, true);
})();
function quantityControl(id, value, max, context = 'cart') { return `<div class="quantity"><button type="button" data-action="quantity" data-id="${e(id)}" data-context="${context}" data-delta="-1" aria-label="Decrease quantity" ${value <= 1 ? 'disabled' : ''}><svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg></button><input type="number" aria-label="${context === 'product' ? 'Quantity' : `Quantity for ${products.find(p => p.id === id)?.title || 'item'}`}" value="${value}" min="1" max="${Math.min(MAX_ITEM_QUANTITY, max)}" data-quantity="${e(id)}" data-context="${context}"><button type="button" data-action="quantity" data-id="${e(id)}" data-context="${context}" data-delta="1" aria-label="Increase quantity" ${value >= Math.min(MAX_ITEM_QUANTITY, max) ? 'disabled' : ''}><svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14"/><path d="M5 12h14"/></svg></button></div>`; }
function addToCart(id, quantity = 1, open = false) {
  if (!catalogSynced) return toast('Syncing live stock — please wait a moment.');
  const product = visible().find(p => p.id === id); if (!product || product.stock < 1) return toast('This item is sold out.');
  const current = cart.find(c => c.id === id);
  if (current) return toast(`Limit ${MAX_ITEM_QUANTITY} per artwork — this piece is already in your bag.`);
  const defaultAttachment = storeSettings.backAttachmentsEnabled ? (resolveBackAttachment('', storeSettings)?.id || '') : '';
  cart.push({ id, quantity: MAX_ITEM_QUANTITY, ...(defaultAttachment ? { attachmentId: defaultAttachment } : {}) });
  completedRequest = null; checkoutId = randomId(); persistCart(); updateCartBadge({ pop: true }); renderCart(); if (open) openDialog('cart-dialog');
  return true;
}
function emptyBagMarkup({ inDialog = false } = {}) {
  const tag = inDialog ? 'h2' : 'h1';
  const closeAttr = inDialog ? ' data-action="close-dialog"' : '';
  return `<div class="empty-state empty-bag-state"><svg class="empty-bag-art" viewBox="0 0 220 148" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M126 62c16 8 24 22 14 33s-24 6-34-8" fill="none"/><path d="M98 106c12 12 29 14 36 4 6-9-1-22-14-31" stroke-width="8" stroke="var(--bag-face,#ffffff)"/><path d="M98 106c12 12 29 14 36 4 6-9-1-22-14-31" fill="none"/><path d="M101 97l27-35c3-4 9-1 9 4v11c0 3-1 5-3 7l-27 33c-3 4-9 2-9-3V99l3-2Z" fill="var(--bag-hole,#3a3d42)"/><path d="M63 24c3-2 7-2 10 0l54 27c4 2 5 7 3 11l-22 33c-2 3-7 5-11 3L43 70c-4-2-5-7-3-11L59 27l4-3Z" fill="var(--bag-face,#ffffff)"/><path d="M40 66v12c0 3 2 5 4 6l52 27c4 2 8 1 11-2l2-3-3-11" fill="var(--bag-face,#ffffff)"/><path d="M40 66l11 9-11 3M96 97l6 12"/><path d="M106 60c-9-6-17-3-20 4-3 8 3 18 15 26 9 6 19 8 23 2" fill="none" stroke-width="7.5" stroke="var(--bag-face,#ffffff)"/><path d="M106 60c-9-6-17-3-20 4-3 8 3 18 15 26 9 6 19 8 23 2" fill="none"/></g><path d="M129 76c14 2 24-4 22-11-2-6-12-4-11 3 1 8 15 7 24-6" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="4 4.5" stroke-linecap="round"/><g class="empty-bag-fly" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="169" cy="43" rx="6.2" ry="4" transform="rotate(-38 169 43)" fill="var(--bag-face,#ffffff)"/><path d="M167 40c-7-4-12-1-9 5 2 3 6 2 9-5Zm4 5c4 7 1 12-5 9-3-2-2-6 5-9Z" fill="var(--bag-face,#ffffff)"/><path d="M173 38l3-5m-1 7l5-2"/></g></svg><${tag}>Your Bag is Empty</${tag}><p>Looks like your bag is empty.<br>Browse our artworks and add your favorite pieces.</p><a href="/" class="button empty-bag-cta"${closeAttr}>Browse Artworks</a></div>`;
}
let iosHapticLabel = null;
function triggerHaptic(kind = 'tick') {
  try {
    if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      const patterns = { grab: 8, tick: 5, snap: 10, success: [14, 32, 22] };
      navigator.vibrate(patterns[kind] ?? 6);
      return;
    }
    const ua = typeof navigator !== 'undefined' ? (navigator.userAgent || '') : '';
    const isAppleTouch = /iPhone|iPad|iPod/i.test(ua) || (typeof navigator !== 'undefined' && navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (isAppleTouch && typeof document !== 'undefined' && document.body) {
      if (!iosHapticLabel || !iosHapticLabel.isConnected) {
        iosHapticLabel = document.createElement('label');
        iosHapticLabel.setAttribute('aria-hidden', 'true');
        iosHapticLabel.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;pointer-events:none;width:1px;height:1px';
        const sw = document.createElement('input');
        sw.type = 'checkbox';
        sw.setAttribute('switch', '');
        sw.tabIndex = -1;
        iosHapticLabel.append(sw);
        document.body.append(iosHapticLabel);
      }
      iosHapticLabel.click();
    }
  } catch { }
}
async function runCartCheckout(btn) {
  if (!btn || btn.dataset.busy === '1') return;
  btn.dataset.busy = '1';
  btn.setAttribute('aria-disabled', 'true');
  const flow = btn.closest('.cart-checkout-flow');
  await animateCartCheckout(flow);
  if (!btn.isConnected) return;
  smoothCheckoutNav = true;
  $('main').dataset.smoothNav = 'checkout';
  try {
    if (route().page === 'checkout') { render(); window.scrollTo({ top: 0, behavior: 'instant' }); }
    else { navigateTo('checkout'); }
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    await closeDialog($('cart-dialog'));
  } finally {
    smoothCheckoutNav = false;
    delete $('main').dataset.smoothNav;
  }
  $('main').focus({ preventScroll: true });
}
(function mountCartSlideCheckout() {
  const dialog = $('cart-dialog');
  if (!dialog) return;
  let activeBtn = null, pointerId = null, startX = 0, startTime = 0, maxTravel = 0, currentX = 0, maxMoved = 0, lastNotch = 0;
  const maxTravelFor = btn => {
    const thumb = btn?.querySelector('.cart-slide-thumb');
    return Math.max(24, (btn?.clientWidth || 0) - (thumb?.offsetWidth || 78) - 10);
  };
  const setSlide = (btn, x, p) => {
    btn.style.setProperty('--slide-x', `${Math.round(x * 10) / 10}px`);
    btn.style.setProperty('--slide-p', String(Math.max(0, Math.min(1, p)).toFixed(4)));
  };
  const notchFor = p => (p >= 0.95 ? 4 : p >= 0.75 ? 3 : p >= 0.5 ? 2 : p >= 0.25 ? 1 : 0);
  const completeSlide = btn => {
    const travel = maxTravelFor(btn);
    btn.classList.remove('is-sliding');
    btn.classList.add('is-completed');
    setSlide(btn, travel, 1);
    btn._handledPointerUntil = performance.now() + 650;
    triggerHaptic('success');
    const delay = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 520;
    setTimeout(() => { if (btn.isConnected) void runCartCheckout(btn); }, delay);
  };
  dialog.addEventListener('pointerdown', ev => {
    if (ev.pointerType === 'mouse' && ev.button !== 0) return;
    const btn = ev.target.closest('.cart-slide-checkout');
    if (!btn || btn.dataset.busy === '1' || btn.classList.contains('is-completed')) return;
    activeBtn = btn;
    pointerId = ev.pointerId;
    startX = ev.clientX;
    startTime = performance.now();
    maxTravel = maxTravelFor(btn);
    currentX = 0;
    maxMoved = 0;
    lastNotch = 0;
    btn.classList.add('is-sliding');
    try { btn.setPointerCapture?.(ev.pointerId); } catch { }
    triggerHaptic('grab');
  });
  dialog.addEventListener('pointermove', ev => {
    if (!activeBtn || (pointerId !== null && ev.pointerId !== pointerId)) return;
    const dx = ev.clientX - startX;
    maxMoved = Math.max(maxMoved, Math.abs(dx));
    currentX = Math.max(0, Math.min(maxTravel, dx));
    const p = maxTravel > 0 ? currentX / maxTravel : 0;
    setSlide(activeBtn, currentX, p);
    const notch = notchFor(p);
    if (notch !== lastNotch) {
      lastNotch = notch;
      triggerHaptic('tick');
    }
  });
  const endSlide = (ev, cancelled = false) => {
    if (!activeBtn || (ev?.pointerId != null && pointerId !== null && ev.pointerId !== pointerId)) return;
    const btn = activeBtn;
    const pid = pointerId;
    activeBtn = null;
    pointerId = null;
    try { if (pid !== null && btn.hasPointerCapture?.(pid)) btn.releasePointerCapture(pid); } catch { }
    btn.classList.remove('is-sliding');
    if (cancelled) {
      setSlide(btn, 0, 0);
      btn._handledPointerUntil = performance.now() + 300;
      triggerHaptic('snap');
      return;
    }
    const p = maxTravel > 0 ? currentX / maxTravel : 0;
    const elapsed = Math.max(1, performance.now() - startTime);
    const vx = currentX / elapsed;
    if (maxMoved < 6) {
      completeSlide(btn);
      return;
    }
    if (p >= 0.70 || (p >= 0.45 && vx > 0.45)) {
      completeSlide(btn);
      return;
    }
    setSlide(btn, 0, 0);
    btn._handledPointerUntil = performance.now() + 350;
    triggerHaptic('snap');
  };
  dialog.addEventListener('pointerup', ev => endSlide(ev, false));
  dialog.addEventListener('pointercancel', ev => endSlide(ev, true));
  dialog.addEventListener('keydown', ev => {
    if (ev.key !== 'Enter' && ev.key !== ' ') return;
    const btn = ev.target.closest('.cart-slide-checkout');
    if (!btn || btn.dataset.busy === '1') return;
    ev.preventDefault();
    completeSlide(btn);
  });
})();
function renderCart() {
  updateCartBadge();
  if (cart.length && !catalogReady) { $('cart-content').innerHTML = catalogError ? catalogErrorMarkup() : skeletonMarkup('rows', 'Loading your art bag…'); return; }
  const entries = lines();
  const cleanupBanner = cartCleanupBannerMarkup();
  if (!entries.length) { $('cart-content').innerHTML = `<div class="cart-sheet-handle" aria-hidden="true"></div>${cleanupBanner}${emptyBagMarkup({ inDialog: true })}`; return; }
  const pricing = bagPricing(entries);
  const bagTotal = pricing.totalPaise / 100;
  const shortAttachPrice = v => { const n = Number(v) || 0; return Number.isInteger(n) ? `₹${n}` : money(n); };
  const rows = entries.map(({ product: p, quantity, total, attachment, attachmentPrice }) => {
    const backEnabled = Boolean(storeSettings.backAttachmentsEnabled);
    const backOpts = backEnabled ? normalizeBackAttachments(storeSettings.backAttachmentOptions).filter(o => o.enabled) : [];
    const previewOpen = openAttachPreviewIds.has(p.id);
    const backHtml = backEnabled && backOpts.length ? `<div class="bag-attach-box"><div class="bag-attach-head"><span class="bag-attach-label">Back attachment</span>${attachment ? `<button type="button" class="bag-attach-preview-btn ${previewOpen ? 'is-open' : ''}" data-action="toggle-bag-attach-preview" data-id="${e(p.id)}">${previewOpen ? 'Hide photo ▴' : 'Preview ▾'}</button>` : ''}</div><div class="bag-attach-chips" role="radiogroup" aria-label="Back attachment for ${e(p.title)}">${backOpts.map(opt => { const sel = attachment?.id === opt.id; const pTxt = opt.price > 0 ? `+${shortAttachPrice(opt.price)}` : 'Included'; return `<button type="button" role="radio" aria-checked="${sel}" class="bag-attach-chip ${sel ? 'is-active' : ''}" data-action="set-bag-attachment" data-id="${e(p.id)}" data-attachment-id="${e(opt.id)}"><span class="bag-attach-name">${e(opt.shortLabel || opt.label)}</span><small class="bag-attach-price">${e(pTxt)}</small></button>`; }).join('')}</div>${previewOpen && attachment ? `<div class="bag-attach-preview"><img src="${e(safeImage(attachment.image, 'assets/attachments/magnet-placeholder.svg'))}" alt="${e(attachment.label)}"><div class="bag-attach-preview-body"><div class="bag-attach-preview-head"><strong>${e(attachment.label)}</strong><span class="bag-attach-preview-price">${attachment.price > 0 ? `+${shortAttachPrice(attachment.price)}` : 'Included'}</span></div><p>${e(attachment.description || 'Placeholder preview — final back attachment photo coming soon.')}</p></div></div>` : ''}</div>` : '';
    return `<div class="cart-row"><a class="cart-thumb-ring" href="/product/${e(p.id)}" data-action="close-dialog"><img src="${e(imageOf(p))}" alt="${e(p.title)}"></a><div class="cart-row-main"><div class="cart-row-head"><div><h3><a href="/product/${e(p.id)}" data-action="close-dialog">${e(p.title)}</a></h3><p class="cart-artist-meta">by ${e(p.artist || 'Suprita Chatterjee')}${attachment ? ` · ${e(attachment.shortLabel || attachment.label)}${attachmentPrice > 0 ? ` (+${shortAttachPrice(attachmentPrice)})` : ''}` : ''}</p></div><span class="cart-price-pill">${money(total)}</span></div>${backHtml}<div class="cart-row-tools"><span class="cart-qty-pill" aria-label="Quantity ${quantity}">Qty ${quantity}</span><button class="remove-button" data-action="remove" data-id="${e(p.id)}" aria-label="Remove ${e(p.title)}">Remove</button></div></div></div>`;
  }).join('');
  const ticket = `<div class="cart-ticket-card"><div class="cart-ticket-left"><div class="cart-ticket-row"><span>Artworks subtotal</span><strong>${money(pricing.subtotalPaise / 100)}</strong></div>${pricing.bundleDiscountPaise > 0 ? `<div class="cart-ticket-row is-saving"><span>${e(pricing.bundleLabel || 'Bundle savings')}</span><strong>−${money(pricing.bundleDiscountPaise / 100)}</strong></div>` : ''}${pricing.codeDiscountPaise > 0 ? `<div class="cart-ticket-row is-saving"><span>Promo (${e(pricing.appliedCode)})</span><strong>−${money(pricing.codeDiscountPaise / 100)}</strong></div>` : ''}<div class="cart-ticket-row"><span>India Post shipping (${pricing.totalQty} × ₹${SHIPPING_CHARGE})</span><strong>${pricing.freeShipping ? 'Free' : money(pricing.shippingPaise / 100)}</strong></div><div class="cart-ticket-total"><small>Total</small><strong>INR ${e(money(bagTotal).replace(/^₹/, ''))}</strong></div></div><div class="cart-ticket-collage" aria-hidden="true">${entries.slice(0, 3).map(({ product: p }) => `<img src="${e(imageOf(p))}" alt="">`).join('')}</div></div>`;
  $('cart-content').innerHTML = `<div class="cart-checkout-flow cart-dark-sheet"><div class="cart-sheet-handle" aria-hidden="true"></div><div class="cart-checkout-pile"><section class="cart-checkout-card cart-checkout-current">${cleanupBanner}<div class="cart-checkout-items">${rows}</div>${bagOffersMarkup(entries, pricing, 'cart')}<label class="cart-note cart-dark-note" for="order-note">Note for hehe.cafe <span class="muted">(optional)</span><textarea id="order-note" maxlength="1000" placeholder="Gift note, framing preference, or delivery instructions…">${e(orderNote)}</textarea></label>${ticket}<p class="small cart-limit-note">Limit ${MAX_ITEM_QUANTITY} per artwork · add as many artworks as you like.</p></section><section class="cart-checkout-card cart-checkout-confirmed" aria-hidden="true"><span class="cart-checkout-ready-icon" aria-hidden="true"><svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l4 4L19 7"/></svg></span><h2>Opening checkout…</h2><p>Confirm your address to complete your order.</p></section></div><div class="cart-checkout-button cart-pill-checkout cart-slide-checkout" role="button" tabindex="0" data-action="cart-checkout" aria-label="Slide to checkout · ${money(bagTotal)}" style="--slide-x:0px;--slide-p:0"><span class="cart-slide-fill" aria-hidden="true"></span><span class="cart-slide-thumb cart-pill-chevrons" aria-hidden="true"><span class="cart-slide-thumb-icons"><svg class="cart-checkout-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h2l2.1 11.5a2 2 0 0 0 2 1.6h8.7a2 2 0 0 0 2-1.5L22 8H6"/><circle cx="10" cy="20" r="1.2"/><circle cx="18" cy="20" r="1.2"/></svg><svg class="ui-icon ui-chevrons" viewBox="0 0 22 16" aria-hidden="true"><path d="m2 3 5 5-5 5"/><path d="m9 3 5 5-5 5"/><path d="m16 3 5 5-5 5"/></svg></span><svg class="cart-slide-thumb-check" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></span><span class="cart-checkout-label">Slide to checkout · ${money(bagTotal)}</span><span class="cart-slide-confirmed-label" aria-hidden="true">Confirmed</span></div><button class="text-link full cart-dark-browse" data-action="close-dialog" style="display:block;margin:14px auto 4px">Continue browsing</button></div>`;
}
function breadcrumbs(current, extra = '') { return `<div class="breadcrumbs"><a href="/">hehe.cafe</a><span>/</span>${extra}<span>${e(current)}</span></div>`; }
function productCard(p, idx = 99) { return productCardMarkup(p, siteContent, { index: idx, settings: storeSettings }); }
function story() { return storyMarkup(); }
let stockSchedule = null, stockRefreshTriggeredFor = 0, stockClockTimer = null;
function formatStockCountdown(ms) {
  const sec = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(sec / 86400);
  const h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  const pad = n => String(n).padStart(2, '0');
  return d > 0 ? `${d}d ${pad(h)}h ${pad(m)}m ${pad(s)}s` : `${pad(h)}h ${pad(m)}m ${pad(s)}s`;
}
function syncStockRefreshBar() {
  const bar = $('stock-refresh-top-bar');
  if (!bar) return;
  const nextAt = Number(stockSchedule?.nextRefreshAt) || 0;
  const visible = Boolean(stockSchedule && stockSchedule.showTimerOnSite === true && stockSchedule.autoRefreshEnabled === true && stockSchedule.paused !== true && nextAt > 0 && route().page !== 'admin');
  bar.hidden = !visible;
  if (visible) bar.dataset.nextRefresh = String(nextAt);
  else delete bar.dataset.nextRefresh;
}
function tickStockRefreshClock() {
  syncStockRefreshBar();
  const bar = $('stock-refresh-top-bar');
  if (bar?.hidden) return;
  const clock = bar?.querySelector('[data-stock-refresh-clock]') || document.querySelector('[data-stock-refresh-clock]');
  const nextAt = Number(stockSchedule?.nextRefreshAt) || 0;
  if (!stockSchedule || stockSchedule.showTimerOnSite !== true || stockSchedule.autoRefreshEnabled !== true || stockSchedule.paused === true || nextAt <= 0) {
    return;
  }
  const rem = nextAt - Date.now();
  if (rem > 0) {
    if (clock) clock.textContent = formatStockCountdown(rem);
    return;
  }
  if (clock) clock.textContent = 'Refreshing stock…';
  if (stockRefreshTriggeredFor !== nextAt) {
    stockRefreshTriggeredFor = nextAt;
    void (async () => {
      const res = await store.triggerStockRefreshCheck();
      if (res?.schedule) stockSchedule = res.schedule;
      await store.refreshPublicStoreNow();
      syncStockRefreshBar();
      if (['home', 'shop'].includes(route().page) && !isAnimationPlaying()) render();
    })();
  }
}
function startStockClockTicker() {
  tickStockRefreshClock();
  if (stockClockTimer) return;
  stockClockTimer = setInterval(tickStockRefreshClock, 1000);
}
let siteVisitorId = '';
const ATTR_STORAGE_KEY = 'hehe_attr_v1';
function ensureVisitorId() {
  if (/^[a-zA-Z0-9_-]{8,64}$/.test(siteVisitorId)) return siteVisitorId;
  try {
    const existing = localStorage.getItem('silly-visitor-v1') || '';
    if (/^[a-zA-Z0-9_-]{8,64}$/.test(existing)) { siteVisitorId = existing; return siteVisitorId; }
    siteVisitorId = randomId();
    localStorage.setItem('silly-visitor-v1', siteVisitorId);
  } catch { siteVisitorId = siteVisitorId || randomId(); }
  return siteVisitorId;
}
ensureVisitorId();
function captureAttribution() {
  if (!hasAnalyticsConsent()) return {};
  const vid = ensureVisitorId();
  try {
    const rawSearch = (location.search || '') + '&' + (location.hash.includes('?') ? location.hash.split('?')[1] : '');
    const sp = new URLSearchParams(rawSearch.replace(/^\?/, ''));
    const utmSource = String(sp.get('utm_source') || '').trim().slice(0, 80);
    const utmMedium = String(sp.get('utm_medium') || '').trim().slice(0, 60);
    const utmCampaign = String(sp.get('utm_campaign') || '').trim().slice(0, 80);
    const refHost = (() => { try { return document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, '') : ''; } catch { return ''; } })();
    const existing = JSON.parse(localStorage.getItem(ATTR_STORAGE_KEY) || 'null') || {};
    const next = {
      visitorId: vid,
      firstSource: existing.firstSource || utmSource || refHost || 'Direct',
      firstCampaign: existing.firstCampaign || utmCampaign || '',
      source: utmSource || existing.source || refHost || 'Direct',
      medium: utmMedium || existing.medium || (utmSource ? 'utm' : (refHost ? 'referral' : 'direct')),
      campaign: utmCampaign || existing.campaign || '',
      referrer: refHost || existing.referrer || 'Direct',
      landingPath: existing.landingPath || (location.pathname || '/').slice(0, 120)
    };
    localStorage.setItem(ATTR_STORAGE_KEY, JSON.stringify(next));
    return next;
  } catch { return { visitorId: vid }; }
}
function readAttribution() {
  if (!hasAnalyticsConsent()) return {};
  const vid = ensureVisitorId();
  try { return JSON.parse(localStorage.getItem(ATTR_STORAGE_KEY) || 'null') || captureAttribution(); } catch { return { visitorId: vid }; }
}
let searchTrackTimer = null;
let lastTrackedQuery = '';
let lastTrackedQueryAt = 0;
function noteSearchBeacon(query, resultCount) {
  const q = String(query || '').trim().slice(0, 80);
  if (q.length < 2) return;
  if (searchTrackTimer) clearTimeout(searchTrackTimer);
  searchTrackTimer = setTimeout(() => {
    const now = Date.now();
    if (q.toLowerCase() === lastTrackedQuery && (now - lastTrackedQueryAt) < 30000) return;
    lastTrackedQuery = q.toLowerCase();
    lastTrackedQueryAt = now;
    sendSiteBeacon('search', { query: q, resultCount: Math.max(0, Number(resultCount) || 0), page: route().page || 'search' });
    trackPixelEvent('search', { searchTerm: q });
  }, 750);
}
const clickedProductsAt = new Map();
const ESSENTIAL_BEACON_TYPES = new Set(['visit', 'click', 'batch', 'engage', 'ping']);
function sendSiteBeacon(type, extra = {}) {
  const analyticsAllowed = hasAnalyticsConsent();
  if ((!analyticsAllowed && !ESSENTIAL_BEACON_TYPES.has(type)) || route().page === 'admin' || liveSiteEditor?.isActive?.() || heatmapOverlay?.isActive?.()) return;
  const vid = ensureVisitorId();
  if (!vid) return;
  const rawSearch = (location.search || '') + '&' + (location.hash.includes('?') ? location.hash.split('?')[1] : '');
  const sp = new URLSearchParams(rawSearch.replace(/^\?/, ''));
  const utmSource = analyticsAllowed ? String(sp.get('utm_source') || '').trim().slice(0, 60) : '';
  const utmCampaign = analyticsAllowed ? String(sp.get('utm_campaign') || '').trim().slice(0, 60) : '';
  void store.trackSiteEvent({
    type,
    visitorId: vid,
    path: location.pathname || '/',
    referrer: document.referrer || '',
    device: window.innerWidth <= 820 ? 'Mobile' : 'Desktop',
    viewportW: window.innerWidth || 0,
    viewportH: window.innerHeight || 0,
    ...(utmSource ? { utmSource } : {}),
    ...(utmCampaign ? { utmCampaign } : {}),
    ...extra
  });
}
function trackProductClick(productId) {
  if (!productId) return;
  if (pilotTelemetry?.noteProductView) { pilotTelemetry.noteProductView(productId); return; }
  const now = Date.now();
  if (now - (clickedProductsAt.get(productId) || 0) < 15000) return;
  clickedProductsAt.set(productId, now);
  sendSiteBeacon('click', { productId, page: route().page || 'product', section: 'product', targetLabel: 'View artwork' });
}
const isPublicDataPending = () => ((!catalogReady && !catalogError) || (!settingsReady && !settingsError) || (!contentReady && !contentError));
function renderHome() {
  if (isPublicDataPending()) { $('main').innerHTML = pageSkeleton('home'); return; }
  $('main').innerHTML = homeMarkup(products, storeSettings, siteContent, { catalogLoading: !catalogReady && !catalogError, catalogError, filter, artists, customerReviews: publicReviews, stockSchedule });
  startStockClockTicker();
}
function shopQuickStripMarkup() {
  const diyAllowed = storeSettings?.diyKitEnabled === true;
  const pub = (Array.isArray(products) ? products : []).filter(p => p && p.visible && !p.archived && (diyAllowed || !isDiyKit(p)));
  const totalCount = pub.length;
  const availCount = pub.filter(p => Number(p.stock) > 0).length;
  const hasAnyFilter = Boolean(filter.sort || filter.available || filter.discounted || filter.productType || filter.search);
  return `<div class="shop-quick-strip" id="shop-quick-strip" role="group" aria-label="Quick artwork filters">
    <button type="button" class="shop-quick-chip ${!hasAnyFilter ? 'is-active' : ''}" data-action="reset-filters">All${totalCount ? ` (${totalCount})` : ''}</button>
    <button type="button" class="shop-quick-chip ${filter.available ? 'is-active' : ''}" data-action="toggle-filter-available">In stock${availCount ? ` (${availCount})` : ''}</button>
    <a class="shop-quick-chip" href="/artists">Artists →</a>
  </div>`;
}
function renderShop() {
  if (isPublicDataPending()) { $('main').innerHTML = pageSkeleton('shop'); return; }
  const { page, id } = route();
  const search = page === 'search' ? decodeURIComponent(id) : (filter.search || '');
  const title = page === 'search' ? `Search: “${search}”` : 'All artworks at hehe.cafe';
  $('main').innerHTML = `<div class="container"><div class="page-head home-intro-row"><div>${breadcrumbs(page === 'search' ? 'Search' : 'All artworks')}<h1>${e(title)}</h1><p>Original paintings, small-batch studio pieces and tactile art.</p></div>${homeFilterPanelMarkup(products, filter, storeSettings)}</div>${shopQuickStripMarkup()}${categoryTabsMarkup(visible(), filter, storeSettings)}<hr class="section-rule rule-terracotta" aria-hidden="true"><div id="product-results"></div></div>`;
  renderProductResults();
}
function refreshFilterUI(keepOpen = false) {
  const wrap = document.querySelector('.home-filter-wrap');
  if (wrap) {
    const activeCount = Number(Boolean(filter.sort)) + Number(Boolean(filter.discounted)) + Number(Boolean(filter.available)) + Number(Boolean(filter.productType));
    const btn = wrap.querySelector('[data-action="toggle-filter-menu"]');
    if (btn) {
      btn.classList.toggle('has-active', activeCount > 0);
      let dot = btn.querySelector('.filter-count-dot');
      if (activeCount > 0) {
        if (!dot) {
          dot = document.createElement('span');
          dot.className = 'filter-count-dot';
          btn.append(dot);
        }
        dot.textContent = String(activeCount);
      } else {
        dot?.remove();
      }
      btn.setAttribute('aria-expanded', String(Boolean(keepOpen)));
    }
    const panel = wrap.querySelector('#home-filter-panel');
    if (panel) {
      setPopoverOpen(panel, Boolean(keepOpen));
      panel.querySelectorAll('[data-action="set-filter-sort"]').forEach(chip => {
        chip.classList.toggle('is-active', (chip.dataset.sort || '') === (filter.sort || ''));
      });
      panel.querySelectorAll('[data-action="toggle-filter-discounted"]').forEach(chip => {
        chip.classList.toggle('is-active', Boolean(filter.discounted));
      });
      panel.querySelectorAll('[data-action="toggle-filter-available"]').forEach(chip => {
        chip.classList.toggle('is-active', Boolean(filter.available));
      });
      panel.querySelectorAll('[data-action="set-filter-type"]').forEach(chip => {
        chip.classList.toggle('is-active', (chip.dataset.type || '') === (filter.productType || ''));
      });
      const footerEl = panel.querySelector('.filter-panel-footer');
      if (footerEl) {
        let resetBtn = footerEl.querySelector('[data-action="reset-filters"]');
        if (activeCount > 0 && !resetBtn) {
          resetBtn = document.createElement('button');
          resetBtn.type = 'button';
          resetBtn.className = 'text-link';
          resetBtn.dataset.action = 'reset-filters';
          resetBtn.textContent = 'Reset all';
          footerEl.append(resetBtn);
        } else if (activeCount === 0 && resetBtn) {
          resetBtn.remove();
        }
      }
    }
  }
  const quickStrip = $('shop-quick-strip');
  if (quickStrip) {
    const tmpQuick = document.createElement('div');
    tmpQuick.innerHTML = shopQuickStripMarkup();
    if (tmpQuick.firstElementChild) quickStrip.replaceWith(tmpQuick.firstElementChild);
  }
  const catHost = $('store-cat-tabs');
  if (catHost) {
    const tmpCat = document.createElement('div');
    tmpCat.innerHTML = categoryTabsMarkup(visible(), filter, storeSettings);
    if (tmpCat.firstElementChild) catHost.replaceWith(tmpCat.firstElementChild);
  }
  renderProductResults();
  decorateCartButtons(); syncInBagButtons();
}
function renderArtists() {
  if (isPublicDataPending()) { $('main').innerHTML = pageSkeleton('artists'); return; }
  $('main').innerHTML = artistsPageMarkup(artists, products, siteContent);
}
function renderArtistProfile(slug) {
  if (isPublicDataPending()) { $('main').innerHTML = pageSkeleton('artist'); return; }
  const allArtists = mergeArtistsWithProducts(artists, products);
  const artist = allArtists.find(a => a.id === slug);
  if (!artist) return renderNotFound();
  const artistProducts = filterProducts(products, { artist: artist.id, sort: storeSettings.artworkSort || 'manual' });
  $('main').innerHTML = artistDetailMarkup(artist, artistProducts, siteContent, { settings: storeSettings });
}
function renderProductResults({ refreshReveal = false } = {}) {
  if (!$('product-results')) return;
  if (!catalogReady && !catalogError) { if ($('product-count')) $('product-count').textContent = ''; $('product-results').innerHTML = skeletonMarkup('products', 'Loading artworks…'); return; }
  const { page, id } = route();
  const activeSearch = page === 'search' ? decodeURIComponent(id) : (filter.search || '');
  const sortMode = filter.sort || storeSettings.artworkSort || 'manual';
  const list = filterProducts(visible(), { ...filter, sort: sortMode, category: '', search: activeSearch });
  if ($('product-count')) $('product-count').textContent = catalogReady ? `${list.length} ${list.length === 1 ? 'artwork' : 'artworks'}` : '';
  $('product-results').innerHTML = list.length ? `<div class="product-grid">${list.map(p => productCard(p)).join('')}</div>` : catalogError ? catalogErrorMarkup() : `<div class="empty-state"><h2>No matching artworks found.</h2><p>Try clearing your filters or showing all pieces.</p><button type="button" class="button outline" data-action="reset-filters">Show all artworks</button></div>`;
  if (!refreshReveal) {
    $('product-results').querySelectorAll('.product-card').forEach(card => card.classList.add('is-revealed', 'is-reveal-settled'));
  }
  stopScrollReveal();
  stopScrollReveal = mountScrollReveal({ page, isSameRoute: !refreshReveal, instantAboveFold: !refreshReveal });
}
function catalogErrorMarkup() { return errorPageMarkup({ code: 'ERR', heading: 'Oops!', message: "We couldn't load the gallery right now. Check your connection and try again.", ctaLabel: 'Try again', ctaAction: 'retry', secondaryLabel: 'Go home', secondaryHref: '#home' }); }
let lastProductWashContext = { id: '', bg: '#f3cfa8' };
function applyProductWash(hex) {
  if (!hex) return;
  lastProductWashContext.bg = hex;
  const ink = contrastColorFor(hex);
  document.body.style.setProperty('--art-accent', hex);
  document.body.style.setProperty('--art-ink', ink);
  const pageEl = document.querySelector('.product-immersive-page');
  if (pageEl) {
    pageEl.style.setProperty('--art-accent', hex);
    pageEl.style.setProperty('--art-ink', ink);
  }
}
function sampleAndWashProductImage(img) {
  if (!img) return;
  const apply = () => {
    const sampled = sampleArtworkBgFromImage(img);
    if (sampled) applyProductWash(sampled);
  };
  if (img.complete && img.naturalWidth > 0) apply();
  else img.addEventListener('load', apply, { once: true });
}
function renderProduct() {
  if (isPublicDataPending()) { $('main').innerHTML = pageSkeleton('product'); return; }
  const p = visible().find(p => p.id === route().id); if (!p) { if (catalogError) { $('main').innerHTML = `<div class="container">${catalogErrorMarkup()}</div>`; return; } if (!catalogReady) { $('main').innerHTML = pageSkeleton('product'); return; } return renderNotFound(); }
  trackProductClick(p.id);
  trackPixelEvent('view_item', { itemId: p.id, itemName: p.title, value: Number(p.price) || 0 });
  const artist = p.artist || 'Suprita Chatterjee';
  const slug = artistSlug(artist);
  const productType = p.productType || 'Fridge Magnet';
  const themeStyle = artworkThemeStyle(p);
  const bgColor = artworkColorFor(p);
  const inkColor = contrastColorFor(bgColor);
  const soldOut = p.stock < 1;
  if (!['desc', 'details', 'care'].includes(activeProductTab)) activeProductTab = 'desc';
  document.body.dataset.productWash = 'true';
  lastProductWashContext = { id: p.id, bg: bgColor };
  applyProductWash(bgColor);
  const mainProg = progressiveImageSources(p, 0, categoryOf(p.category)?.image);
  $('main').innerHTML = `<div class="product-immersive-page" style="${themeStyle};--art-accent:${e(bgColor)};--art-ink:${e(inkColor)}">
    <div class="product-immersive-hero"><div class="container">
      <div class="product-topbar">
        <a href="${e(lastBrowseHash || '/')}" class="product-float-btn" aria-label="Back to all artworks"><svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg></a>
        <span class="product-topbar-title">${e(p.title)}</span>
        <div class="product-topbar-right">
          <button type="button" class="product-float-btn" data-action="share-page" data-share-kind="product" data-share-title="${e(`${p.title} by ${artist}`)}" data-share-subtitle="${e(`${artist} · ${productType} · ${money(p.price)}`)}" data-share-image="${e(mainProg.hdSrc || mainProg.src)}" data-share-text="${e(`Look at "${p.title}" (${productType}) by ${artist} on hehe.cafe — ${money(p.price)}`)}" data-share-url="${e(shareURL('product', p.id, { shareOrigin: storeSettings.shareOrigin }))}" aria-label="Share ${e(p.title)}"><svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4"/><path d="m15.4 6.5-6.8 4"/></svg></button>
          <button type="button" class="product-float-btn" data-action="zoom" aria-label="Zoom ${e(p.title)} image"><svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 3h6v6"/><path d="M9 21H3v-6"/><path d="M21 3l-7 7"/><path d="M3 21l7-7"/></svg></button>
        </div>
      </div>
      <div class="product-immersive-grid" data-product-card style="${themeStyle}">
        <div class="product-stage-column">
          <button class="product-blended-stage" data-action="zoom" aria-label="Zoom ${e(p.title)} image">
            <img id="product-main-image" src="${e(mainProg.src)}"${mainProg.hdSrc ? ` data-hd-src="${e(mainProg.hdSrc)}"` : ''}${mainProg.fallbackSrc ? ` data-fallback-src="${e(mainProg.fallbackSrc)}"` : ''} alt="${e(p.title)} by ${e(artist)}" fetchpriority="high" decoding="async" data-artwork-img>
          </button>
          ${p.images.length > 1 ? `<div class="product-gallery-dots thumbs">${p.images.map((img, i) => `<button type="button" data-action="thumbnail" data-index="${i}" class="${i === 0 ? 'active is-active' : ''}" aria-label="View image ${i + 1}"></button>`).join('')}</div>` : ''}
        </div>
        <div class="product-detail-panel">
          <div class="product-title-row">
            <h1>${e(p.title)}</h1>
            <span class="product-dim-note artwork-type-pill">${e(p.dimensions || productType)}</span>
          </div>
          <div class="product-submeta">
            <p class="detail-artist-line">by <a class="artist-link" href="/artist/${e(slug)}">${e(artist)}</a> · ${e(productType)}</p>
            <div class="product-submeta-actions">
              ${soldOut ? '<span class="card-sold-out-pill detail-sold-pill">Sold out</span>' : ''}
            </div>
          </div>
          ${isDiyKit(p) ? (() => { const diyCfg = normalizeDiyKit(storeSettings.diyKit); return `<p class="diy-kit-banner"><strong>${e(diyCfg.badgeText)}</strong> · ${e(diyCfg.includesText)}</p>`; })() : ''}
          <div class="product-tabs" role="tablist" aria-label="Artwork details">
            <button type="button" class="product-tab ${activeProductTab === 'desc' ? 'is-active' : ''}" role="tab" aria-selected="${activeProductTab === 'desc'}" data-action="product-tab" data-tab="desc">Description</button>
            <button type="button" class="product-tab ${activeProductTab === 'details' ? 'is-active' : ''}" role="tab" aria-selected="${activeProductTab === 'details'}" data-action="product-tab" data-tab="details">Details</button>
            <button type="button" class="product-tab ${activeProductTab === 'care' ? 'is-active' : ''}" role="tab" aria-selected="${activeProductTab === 'care'}" data-action="product-tab" data-tab="care">Care &amp; Framing</button>
          </div>
          <div class="product-tab-panels">
            <div class="product-tab-panel" data-tab-panel="desc" ${activeProductTab === 'desc' ? '' : 'hidden'}>
              <p class="description">${e(p.description || 'An original piece created at hehe.cafe.')}</p>
            </div>
            <div class="product-tab-panel" data-tab-panel="details" ${activeProductTab === 'details' ? '' : 'hidden'}>
              <dl class="artwork-meta-grid"><div><dt>Artwork Name</dt><dd>${e(p.title)}</dd></div><div><dt>Category</dt><dd>${e(productType)}</dd></div><div><dt>Artist</dt><dd><a class="artist-link" href="/artist/${e(slug)}">${e(artist)}</a></dd></div><div><dt>Medium / Material</dt><dd>${e(p.material || 'Original studio medium')}</dd></div><div><dt>Dimensions</dt><dd>${e(p.dimensions || 'Standard gallery format')}</dd></div><div><dt>Shipping</dt><dd>₹${SHIPPING_CHARGE} per item via India Post · <a class="text-link" href="/info/shipping">Delivery policy</a></dd></div></dl>
            </div>
            <div class="product-tab-panel" data-tab-panel="care" ${activeProductTab === 'care' ? '' : 'hidden'}>
              <p class="description">${e(p.care || 'Keep out of direct moisture and harsh midday sun. Ships in acid-free protective gallery sleeves.')}</p>
            </div>
          </div>
          <div class="product-purchase-bar">
            <div class="product-purchase-price">
              <small>Price${p.comparePrice > p.price ? ` <del>${money(p.comparePrice)}</del>` : ''}</small>
              <strong>${money(p.price)}</strong>
              <span>+ ₹${SHIPPING_CHARGE} per item India Post shipping</span>
              ${storeSettings.backAttachmentsEnabled === true ? '<span class="product-attach-hint">Customize back attachment in bag (Magnet / Tape / Desk Stand)</span>' : ''}
            </div>
            ${soldOut ? `<button type="button" class="product-cart-pill is-sold-out" disabled>Sold out</button>` : `<div class="product-purchase-btns"><button class="button product-cart-pill artwork-cart-btn" data-action="add-detail" data-id="${e(p.id)}" data-artwork-btn style="${themeStyle}">Add to bag</button><button type="button" class="product-buy-link" data-action="buy-now" data-id="${e(p.id)}">Buy now →</button></div>`}
          </div>
        </div>
      </div>
    </div></div>
    <div class="product-related-band"><div class="container">
      <hr class="section-rule rule-terracotta" aria-hidden="true">
      <section class="related"><div class="section-heading"><h2>More artworks from hehe.cafe</h2><a href="/" class="text-link">View all artworks →</a></div><div class="product-grid">${[...visible().filter(item => item.id !== p.id)].sort((a, b) => Number((Number(b.stock) || 0) > 0) - Number((Number(a.stock) || 0) > 0)).slice(0, 3).map(productCard).join('')}</div></section>
    </div></div>
  </div>`;
  sampleAndWashProductImage($('product-main-image'));
}
const states = ['Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chhattisgarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal'];
const STATE_ALIASES = { 'nct of delhi': 'Delhi', 'orissa': 'Odisha', 'pondicherry': 'Puducherry', 'uttaranchal': 'Uttarakhand', 'jammu & kashmir': 'Jammu and Kashmir', 'andaman & nicobar islands': 'Andaman and Nicobar Islands', 'dadra & nagar haveli': 'Dadra and Nagar Haveli and Daman and Diu', 'daman & diu': 'Dadra and Nagar Haveli and Daman and Diu', 'dadra and nagar haveli': 'Dadra and Nagar Haveli and Daman and Diu', 'daman and diu': 'Dadra and Nagar Haveli and Daman and Diu' };
function resolveIndiaState(raw) {
  const clean = String(raw || '').trim(); if (!clean) return '';
  const low = clean.toLowerCase();
  if (STATE_ALIASES[low]) return STATE_ALIASES[low];
  return states.find(s => s.toLowerCase() === low) || '';
}
async function handlePinAutofill(form, rawPin, hintEl) {
  const pin = String(rawPin || '').trim();
  if (!hintEl) return;
  if (!/^[1-9]\d{5}$/.test(pin)) {
    hintEl.className = 'pin-lookup-hint';
    hintEl.textContent = pin.length === 6 ? 'PIN code cannot start with 0.' : '';
    return;
  }
  hintEl.className = 'pin-lookup-hint';
  hintEl.textContent = 'Checking PIN code…';
  const info = await lookupIndianPincode(pin);
  if (!form?.isConnected || String(form.elements.postalCode?.value || '').trim() !== pin) return;
  if (!info) { hintEl.textContent = ''; return; }
  const cityEl = form.elements.city, stateEl = form.elements.state;
  if (cityEl && info.city && (!cityEl.value.trim() || cityEl.dataset.autofilled === 'true')) {
    cityEl.value = info.city; cityEl.dataset.autofilled = 'true';
    if (form.id === 'checkout-form') checkoutTouched.add('city');
  }
  const matchedState = resolveIndiaState(info.state);
  if (stateEl && matchedState && (!stateEl.value || stateEl.dataset.autofilled === 'true')) {
    stateEl.value = matchedState; stateEl.dataset.autofilled = 'true';
    if (form.id === 'checkout-form') checkoutTouched.add('state');
  }
  if (form.id === 'checkout-form') captureCheckout();
  deliveryMap?.focusArea?.(`${pin} ${info.area} ${info.city}`);
  hintEl.className = 'pin-lookup-hint is-ok';
  hintEl.textContent = `✓ ${[info.area, info.city, matchedState || info.state].filter(Boolean).join(', ')}`;
}
function handleDigiPinFieldInput(form, inputEl, hintEl) {
  const raw = String(inputEl?.value || '').trim();
  if (!hintEl) return;
  if (!raw) { hintEl.className = 'pin-lookup-hint'; hintEl.textContent = 'Auto-fills from map pin, or enter yours.'; return; }
  const formatted = formatDigiPin(raw);
  if (formatted) {
    if (inputEl.value !== formatted) inputEl.value = formatted;
    const pinned = deliveryMap?.setDigiPin?.(formatted);
    hintEl.className = 'pin-lookup-hint is-ok';
    hintEl.textContent = pinned ? `✓ DIGIPIN ${formatted} pinned on map` : `✓ Valid DIGIPIN (${formatted})`;
    return;
  }
  const stripped = raw.toUpperCase().replace(/[^0-9A-Z]/g, '');
  hintEl.className = stripped.length >= 10 ? 'pin-lookup-hint is-warn' : 'pin-lookup-hint';
  hintEl.textContent = stripped.length >= 10
    ? 'DIGIPIN uses only 2-9 and C, F, J, K, L, M, P, T (no 0, 1, O, I).'
    : `${10 - stripped.length} more character${10 - stripped.length === 1 ? '' : 's'} needed (e.g. 39J-49L-L8T4).`;
}
function field(name, label, options = {}) {
  const tag = options.optional
    ? `<span class="field-opt">${e(options.optTag || 'Optional')}</span>`
    : '';
  const header = `<span class="field-label-row"><span>${label}</span>${tag}</span>`;
  const extra = [
    options.auto ? `autocomplete="${options.auto}"` : '',
    options.pattern ? `pattern="${options.pattern}"` : '',
    options.mode ? `inputmode="${options.mode}"` : '',
    options.autocap ? `autocapitalize="${options.autocap}"` : '',
    options.autocorrect ? `autocorrect="${options.autocorrect}"` : '',
    options.spellcheck !== undefined ? `spellcheck="${options.spellcheck}"` : '',
    options.enterkeyhint ? `enterkeyhint="${options.enterkeyhint}"` : ''
  ].filter(Boolean).join(' ');
  const inputHtml = `<input id="${name}" name="${name}" type="${options.type || 'text'}" ${options.optional ? '' : 'required'} maxlength="${options.max || 100}" ${extra} value="${e(checkoutDraft[name] || '')}" placeholder="${e(options.placeholder || label)}">`;
  const wrapped = options.showValidMark ? `<span class="field-input-wrap">${inputHtml}<span class="field-valid-mark" aria-hidden="true">✓</span></span>` : inputHtml;
  const hintHtml = options.hint ? `<span class="field-hint">${e(options.hint)}</span>` : '';
  return `<label class="field ${options.wide ? 'wide' : ''}" for="${name}">${header}${wrapped}${hintHtml}<span class="field-error" id="err-${name}" role="alert" aria-live="polite"></span></label>`;
}
function checkoutProgress(step) {
  const steps = [{ n: 1, num: '01', label: 'Contact' }, { n: 2, num: '02', label: 'Delivery' }, { n: 3, num: '03', label: 'Review & Pay' }];
  const current = Math.max(1, Math.min(steps.length, Number(step) || 1));
  const progress = Math.round((current / steps.length) * 100);
  return `<div id="checkout-progress"><nav class="checkout-rail" aria-label="Checkout progress"><ol class="checkout-rail-list">${steps.map(s => {
    const done = s.n < current, active = s.n === current;
    return `<li class="checkout-rail-item ${done ? 'is-complete' : ''} ${active ? 'is-active' : ''}" ${active ? 'aria-current="step"' : ''}><button type="button" class="checkout-rail-btn" data-action="checkout-edit-step" data-step="${s.n}" ${done ? '' : 'disabled'}><span class="checkout-rail-num">${s.num}</span><span class="checkout-rail-label">${s.label}</span></button></li>`;
  }).join('')}</ol><div class="checkout-rail-track" aria-hidden="true"><span style="width:${progress}%"></span></div></nav></div>`;
}
function updateCheckoutProgress(step) {
  const rail = $('checkout-progress')?.querySelector('.checkout-rail'); if (!rail) return;
  const items = [...rail.querySelectorAll('.checkout-rail-item')], current = Math.max(1, Math.min(items.length, Number(step) || 1));
  const fill = rail.querySelector('.checkout-rail-track span');
  if (fill) fill.style.width = `${items.length ? Math.round((current / items.length) * 100) : 0}%`;
  items.forEach((item, index) => {
    const number = index + 1, complete = number < current, active = number === current, btn = item.querySelector('.checkout-rail-btn');
    item.classList.toggle('is-complete', complete); item.classList.toggle('is-active', active);
    if (active) item.setAttribute('aria-current', 'step'); else item.removeAttribute('aria-current');
    if (btn) btn.disabled = !complete;
  });
}
function cancelCheckoutStepMotion(form) {
  checkoutStepMotionToken++;
  checkoutStepAnimations.forEach(animation => animation.cancel()); checkoutStepAnimations = [];
  const stage = form.querySelector('.checkout-step-stage');
  if (stage) { stage.style.height = ''; stage.style.overflow = ''; }
  form.querySelectorAll('[data-checkout-step]').forEach(page => { page.style.zIndex = ''; });
  form.classList.remove('is-step-transitioning');
}
function checkoutProfileDefaults(profile = accountState.profile) {
  return checkoutDefaults(profile, user, accountState.requests);
}
function applyCheckoutProfile(profile = accountState.profile) {
  const form = $('checkout-form'); if (!form || !user || user.isAnonymous) return;
  const defaults = checkoutProfileDefaults(profile);
  for (const key of ['email', 'firstName', 'lastName', 'phone', 'address', 'apartment', 'city', 'state', 'postalCode', 'digipin']) {
    const input = form.elements.namedItem(key);
    if (input && !checkoutTouched.has(key) && !String(input.value || '').trim() && defaults[key]) input.value = defaults[key];
  }
  if (!checkoutDraft.location && !checkoutTouched.has('location') && validLocation(defaults.location)) {
    checkoutDraft.location = { ...defaults.location };
    deliveryMap?.setSavedLocation(checkoutDraft.location);
  }
  captureCheckout();
  if (checkoutStep === 3) { renderCheckoutReview(); void loadPaymentsMod().then(m => m.preloadRazorpay()); preloadPaymentOutcomeSvg().catch(() => { }); }
}
function checkoutSummaryAsideMarkup(entries, pricing, { showPromos = true, showEditBag = true } = {}) {
  const orderTotal = pricing.totalPaise / 100;
  const itemCount = entries.reduce((n, l) => n + l.quantity, 0);
  return `<aside class="checkout-summary summary-collapsed" aria-labelledby="summary-title"><button type="button" class="summary-toggle" data-action="toggle-summary" aria-expanded="false" aria-controls="checkout-summary-content"><span class="summary-toggle-label">Order summary <svg viewBox="0 0 24 24" class="ui-chevron" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></span><strong>${money(orderTotal)}</strong></button><div class="checkout-summary-collapse"><div class="checkout-summary-collapse-inner"><div id="checkout-summary-content"><div class="section-heading checkout-summary-head"><h2 id="summary-title">Order summary</h2>${showEditBag ? '<button type="button" class="text-link" data-action="cart">Edit bag</button>' : ''}</div><div class="checkout-summary-items">${entries.map(({ product: p, quantity, total, attachment, attachmentPrice }) => `<div class="checkout-item"><div class="checkout-item-image"><img src="${e(imageOf(p))}" alt="${e(p.title)}" loading="eager" decoding="async"></div><div class="checkout-item-copy"><strong class="checkout-item-title">${e(p.title)}</strong><small class="checkout-item-artist">by ${e(p.artist || 'Suprita Chatterjee')}${quantity > 1 ? ` · Qty ${quantity}` : ''}${attachment ? ` · ${e(attachment.shortLabel || attachment.label)}${attachmentPrice > 0 ? ` (+${money(attachmentPrice)})` : ''}` : ''}</small></div><span class="checkout-item-price">${money(total)}</span></div>`).join('')}</div>${showPromos ? bagOffersMarkup(entries, pricing, 'checkout') : ''}${discountTotalRowsMarkup(pricing, `Subtotal · ${itemCount} ${itemCount === 1 ? 'piece' : 'pieces'}`)}<p class="checkout-summary-trust"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 4 6.5v5.5c0 5 3.4 8.7 8 10 4.6-1.3 8-5 8-10V6.5L12 3Z"/><path d="m9 12 2 2 4-4"/></svg><span>Protected checkout · Reserved on payment verification</span></p></div></div></div></aside>`;
}
function renderCheckout() {
  if (deferPageRender(render)) return;
  if (user && !user.isAnonymous) {
    const defaults = checkoutProfileDefaults();
    for (const key of ['email', 'firstName', 'lastName', 'phone', 'address', 'apartment', 'city', 'state', 'postalCode', 'digipin']) if (checkoutDraft[key] === undefined && !checkoutTouched.has(key) && defaults[key]) checkoutDraft[key] = defaults[key];
    if (!checkoutDraft.location && !checkoutTouched.has('location') && validLocation(defaults.location)) checkoutDraft.location = { ...defaults.location };
  }
  deliveryMap?.destroy(); deliveryMap = null;
  if (completedRequest && !submitting && !paymentSceneActive) return renderSuccess();
  if (authLoading || (cart.length && !catalogReady && !catalogError)) { $('main').innerHTML = pageSkeleton('checkout'); return; }
  if (cart.length && !catalogReady && catalogError) { $('main').innerHTML = `<div class="container">${catalogErrorMarkup()}</div>`; return; }
  const cleanupBanner = cartCleanupBannerMarkup();
  const entries = lines(); checkoutProducts = entries.map(l => ({ ...l.product, unitPrice: l.unitPrice ?? l.product.price })); if (!entries.length) { $('main').innerHTML = `<div class="container checkout-wrap checkout-empty-wrap">${cleanupBanner}${emptyBagMarkup({ inDialog: false })}</div>`; return; }
  const pricing = bagPricing(entries);
  const orderSub = pricing.subtotalPaise / 100;
  const orderTotal = pricing.totalPaise / 100;
  const orderSavingsPaise = (pricing.bundleDiscountPaise || 0) + (pricing.codeDiscountPaise || 0);
  if (!user || user.isAnonymous) {
    const forgotCooldownSec = Math.max(0, Math.ceil((forgotCooldownUntil - Date.now()) / 1000));
    $('main').innerHTML = `<div class="checkout-wrap">${cleanupBanner}<div class="checkout-layout"><div class="checkout-pane-main checkout-signin-pane"><div class="checkout-signin-pane-inner"><h1 class="checkout-editorial-title">Sign in to <em>continue.</em></h1><p class="checkout-step-sub">Your art bag is saved — sign in to reserve your pieces.</p>${authLoading ? '<p role="status">Checking your sign-in…</p>' : emailAuthCardMarkup({ mode: authMode, loading: authLoading, error: authError, notice: authNotice, compact: true, allowRedirect: store.canUseRedirectAuth(), googleFirst: true, forgotStep, forgotEmail, forgotBusy, forgotCooldownSec, forgotResetAtLabel })}</div></div>${checkoutSummaryAsideMarkup(entries, pricing, { showPromos: false, showEditBag: true })}</div></div>`;
    if (authMode === 'forgot') syncForgotCountdownDom();
    return;
  }
  if (!isCustomerEmailVerified(user)) {
    const verifyCooldownSec = Math.max(0, Math.ceil((verifyCooldownUntil - Date.now()) / 1000));
    $('main').innerHTML = `<div class="checkout-wrap">${cleanupBanner}<div class="checkout-layout"><div class="checkout-pane-main checkout-verify-pane"><div class="checkout-verify-pane-inner"><h1 class="checkout-editorial-title">Verify your <em>email.</em></h1><p class="checkout-step-sub">Confirm your email once to continue. Your bag is saved.</p>${emailVerificationBannerMarkup(user, { verifyBusy, verifyNotice, verifyCooldownSec, verifyResetAtLabel, context: 'checkout' })}</div></div>${checkoutSummaryAsideMarkup(entries, pricing, { showPromos: false, showEditBag: true })}</div></div>`;
    syncVerifyCountdownDom();
    return;
  }
  const consentChecked = checkoutDraft.consent === true;
  const noteVal = checkoutDraft.notes ?? orderNote;
  const cleanNote = String(noteVal || '').trim();
  const notePreviewText = cleanNote ? `${cleanNote.slice(0, 54)}${cleanNote.length > 54 ? '…' : ''}` : 'Add a delivery or gift note';
  $('main').innerHTML = `<div class="checkout-wrap">${cleanupBanner}<div class="checkout-layout"><div class="checkout-pane-main"><form id="checkout-form" class="checkout-form" novalidate>${checkoutProgress(checkoutStep)}<div class="checkout-step-stage"><section class="checkout-step" data-checkout-step="1" aria-labelledby="checkout-contact-heading"><h2 id="checkout-contact-heading" tabindex="-1">Contact <em>details.</em></h2><p class="checkout-step-sub">For order confirmation &amp; India Post tracking updates.</p><div class="form-grid">${field('email', 'Email', { type: 'email', mode: 'email', auto: 'email', autocap: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'next', showValidMark: true, wide: true, max: 254, placeholder: 'you@example.com' })}${field('phone', 'Mobile number', { type: 'tel', mode: 'tel', auto: 'tel', enterkeyhint: 'next', showValidMark: true, wide: true, max: 16, placeholder: '+91 98765 43210', hint: 'Only for India Post delivery SMS.' })}${field('firstName', 'First name', { auto: 'given-name', autocap: 'words', enterkeyhint: 'next' })}${field('lastName', 'Last name', { auto: 'family-name', autocap: 'words', enterkeyhint: 'done' })}</div></section><section class="checkout-step" data-checkout-step="2" aria-labelledby="checkout-delivery-heading"><h2 id="checkout-delivery-heading" tabindex="-1">Where should we <em>send it?</em></h2><p class="checkout-step-sub">Shipping across India via tracked India Post · PIN code auto-fills city &amp; state.</p><div class="form-grid"><input id="country" name="country" type="hidden" value="India"><label class="field" for="postalCode"><span class="field-label-row"><span>PIN code</span></span><span class="field-input-wrap"><input id="postalCode" name="postalCode" type="text" required maxlength="6" autocomplete="postal-code" pattern="[1-9][0-9]{5}" inputmode="numeric" enterkeyhint="next" value="${e(checkoutDraft.postalCode || '')}" placeholder="560001"><span class="field-valid-mark" aria-hidden="true">✓</span></span><span id="checkout-pin-hint" class="pin-lookup-hint"></span><span class="field-error" id="err-postalCode" role="alert" aria-live="polite"></span></label>${field('city', 'City', { auto: 'address-level2', autocap: 'words', enterkeyhint: 'next' })}<label class="field wide" for="state"><span class="field-label-row"><span>State</span></span><select id="state" name="state" autocomplete="address-level1" required><option value="">Select state</option>${states.map(s => `<option ${checkoutDraft.state === s ? 'selected' : ''}>${s}</option>`).join('')}</select><span class="field-error" id="err-state" role="alert" aria-live="polite"></span></label>${field('address', 'House / Flat no., Apartment & Street', { auto: 'address-line1', autocap: 'sentences', enterkeyhint: 'next', wide: true, max: 300, placeholder: 'e.g. Flat 4B, Sai Krupa Residency, 100ft Rd' })}${field('apartment', 'Landmark / Floor / Locality', { auto: 'address-line2', autocap: 'sentences', enterkeyhint: 'done', optional: true, optTag: 'Optional', wide: true, max: 150, placeholder: 'e.g. Near Metro station, 2nd floor' })}</div>${mapPanel(checkoutDraft.location)}<details class="digipin-manual-disclosure"><summary>Enter DIGIPIN manually</summary><label class="field wide" for="digipin"><span class="field-label-row"><span>DIGIPIN</span><span class="field-opt">Auto-fills from map</span></span><input id="digipin" name="digipin" type="text" maxlength="12" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="done" value="${e(checkoutDraft.digipin || '')}" placeholder="39J-49L-L8T4"><span id="checkout-digipin-hint" class="pin-lookup-hint">${checkoutDraft.digipin ? `✓ ${e(checkoutDraft.digipin)} linked` : 'Auto-fills when you drop a pin on the map.'}</span></label></details></section><section class="checkout-step" data-checkout-step="3" aria-labelledby="checkout-review-heading"><h2 id="checkout-review-heading" tabindex="-1">Review your <em>order.</em></h2><div id="checkout-review" class="checkout-review"></div><div class="review-note-disclosure${cleanNote ? ' is-open' : ''}"><button type="button" class="review-note-trigger" data-action="toggle-checkout-note" aria-expanded="${Boolean(cleanNote)}"><span class="review-label">Order note</span><span class="review-note-preview${cleanNote ? ' is-filled' : ''}" id="checkout-note-preview">${e(notePreviewText)}</span><span class="review-change-link">${cleanNote ? 'Done' : 'Add'}</span></button><div class="review-note-collapse"><div class="review-note-collapse-inner"><div class="review-note-editor"><textarea id="checkout-notes" name="notes" maxlength="1000" aria-label="Order note (optional)" placeholder="Delivery instructions, framing request, or gift note…">${e(noteVal)}</textarea><span id="checkout-notes-count" class="note-char-count">${String(noteVal).length} / 1000</span></div></div></div></div><div class="review-totals"><div class="review-total-row"><span>Subtotal</span><span>${money(orderSub)}</span></div>${orderSavingsPaise > 0 ? `<div class="review-total-row is-saving"><span>Savings</span><span>−${money(orderSavingsPaise / 100)}</span></div>` : ''}<div class="review-total-row"><span>Shipping · India Post</span><span>${pricing.freeShipping ? 'Free' : money(pricing.shippingPaise / 100)}</span></div><div class="review-total-row is-grand"><span>Total</span><strong>${money(orderTotal)}</strong></div></div><label class="checkbox checkout-consent-box"><input name="consent" type="checkbox" class="hehe-cbx-input" required ${consentChecked ? 'checked' : ''}>${CHECKBOX_SVG_MARKUP}<span>I agree to the <a href="/info/terms" class="text-link">Terms</a>, <a href="/info/shipping" class="text-link">Shipping</a>, <a href="/info/refunds" class="text-link">Returns</a>, and <a href="/info/privacy" class="text-link">Privacy</a> policies.</span></label><span class="field-error checkout-consent-error" id="err-consent" role="alert" aria-live="polite"></span></section></div><div class="checkout-step-actions"><button id="checkout-prev" type="button" class="button outline checkout-back-btn" data-action="checkout-previous" hidden>← Back</button><button id="checkout-next" type="button" class="button checkout-next-btn" data-action="checkout-next">Continue →</button><button id="checkout-submit" type="submit" class="apple-pay-submit" hidden aria-label="Place order · ${money(orderTotal)}"><span class="apple-pay-idle"><svg class="apple-pay-lock" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8.5 11V7.5a3.5 3.5 0 0 1 7 0V11"/></svg><span>Place order · ${money(orderTotal)}</span></span><span class="apple-pay-busy" aria-hidden="true"><span class="apple-pay-spinner"></span><span>Securing…</span></span></button></div><div class="checkout-razorpay-cue" id="checkout-razorpay-cue" ${checkoutStep === 3 ? '' : 'hidden'}><p class="checkout-upi-methods">UPI (GPay · PhonePe · Paytm) · Cards · Netbanking via Razorpay</p><p class="checkout-upi-refund">Failed UPI debits are auto-refunded by your bank in 3–5 business days.</p></div><p id="checkout-availability" class="notice" role="alert" hidden></p><button id="review-checkout-cart" type="button" class="text-link" data-action="review-checkout-cart" hidden>Review updated bag</button><p id="checkout-notice" class="notice" role="alert"></p></form></div>${checkoutSummaryAsideMarkup(entries, pricing, { showPromos: true, showEditBag: true })}</div></div>`;
  mountCheckoutMap();
  applyCheckoutProfile();
  ['email', 'phone', 'postalCode'].forEach(key => { const el = $(key); if (el && String(el.value || '').trim()) validateCheckoutControl(el, { showError: false }); });
  if (user && !user.isAnonymous && (!accountState.loaded || accountState.error || accountState.profileError) && !accountState.loading) void fetchCustomerAccount();
  setCheckoutStep(checkoutStep, { focus: false });
}
function setCheckoutStep(step, { focus = true } = {}) {
  const previousStep = checkoutStep, nextStep = Math.max(1, Math.min(3, step));
  if (nextStep === 2) pilotTelemetry?.noteFunnel?.('checkout_step_2');
  else if (nextStep === 3) pilotTelemetry?.noteFunnel?.('checkout_step_3');
  const form = $('checkout-form'); if (!form) return;
  captureCheckout();
  const pages = [...form.querySelectorAll('[data-checkout-step]')], from = pages.find(page => !page.hidden && Number(page.dataset.checkoutStep) === previousStep) || pages.find(page => !page.hidden), to = pages.find(page => Number(page.dataset.checkoutStep) === nextStep);
  cancelCheckoutStepMotion(form); checkoutStep = nextStep; updateCheckoutProgress(checkoutStep);
  if (checkoutStep === 3) { renderCheckoutReview(); void loadPaymentsMod().then(m => m.preloadRazorpay()); preloadPaymentOutcomeSvg().catch(() => { }); }
  const stage = form.querySelector('.checkout-step-stage'), canAnimate = previousStep !== nextStep && from && to && stage && typeof from.animate === 'function' && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (canAnimate) {
    pages.forEach(page => { page.hidden = page !== from && page !== to; }); to.hidden = false;
    from.style.zIndex = '1'; to.style.zIndex = '2';
    stage.style.overflow = 'hidden'; const startHeight = from.getBoundingClientRect().height; stage.style.height = `${startHeight}px`; const endHeight = to.getBoundingClientRect().height;
    form.classList.add('is-step-transitioning'); const forward = nextStep > previousStep;
    const leave = from.animate([{ opacity: 1, transform: 'translate3d(0, 0, 0)' }, { opacity: 0, transform: `translate3d(${forward ? -18 : 18}px, 0, 0)` }], { duration: 340, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'both' });
    const enter = to.animate([{ opacity: 0, transform: `translate3d(${forward ? 18 : -18}px, 0, 0)` }, { opacity: 1, transform: 'translate3d(0, 0, 0)' }], { duration: 460, delay: 40, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'both' });
    const resize = stage.animate([{ height: `${startHeight}px` }, { height: `${endHeight}px` }], { duration: 460, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'both' });
    if (form.getBoundingClientRect().top < 84) form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    checkoutStepAnimations = [leave, enter, resize]; const token = checkoutStepMotionToken;
    let done = false;
    const finish = () => {
      if (done || token !== checkoutStepMotionToken) return;
      done = true; clearTimeout(fallbackTimer);
      from.hidden = true; checkoutStepAnimations.forEach(animation => animation.cancel()); checkoutStepAnimations = [];
      stage.style.height = ''; stage.style.overflow = ''; form.classList.remove('is-step-transitioning');
    };
    const fallbackTimer = setTimeout(finish, 580);
    Promise.all(checkoutStepAnimations.map(animation => animation.finished.catch(() => { }))).then(finish);
  } else pages.forEach(page => { page.hidden = Number(page.dataset.checkoutStep) !== checkoutStep; });
  const previous = $('checkout-prev'), next = $('checkout-next'), submit = $('checkout-submit'), cue = $('checkout-razorpay-cue');
  previous.hidden = checkoutStep === 1; next.hidden = checkoutStep === 3; submit.hidden = checkoutStep !== 3; if (cue) cue.hidden = checkoutStep !== 3;
  updateCheckoutAvailability();
  if (focus) form.querySelector(`[data-checkout-step="${checkoutStep}"] h2`)?.focus({ preventScroll: canAnimate });
}
function renderCheckoutReview() {
  const review = $('checkout-review'); if (!review) return;
  const value = id => $(id)?.value?.trim() || '';
  const name = [value('firstName'), value('lastName')].filter(Boolean).join(' ');
  const address = [value('address'), value('apartment'), value('city'), value('state'), value('postalCode'), value('country')].filter(Boolean).join(', ');
  const pinOk = validLocation(checkoutDraft.location);
  const digi = formatDigiPin(value('digipin') || checkoutDraft.location?.digipin) || (pinOk ? encodeDigiPin(checkoutDraft.location.latitude, checkoutDraft.location.longitude) : '');
  review.innerHTML = `
    <div class="checkout-review-row">
      <span class="review-label">Shipping to</span>
      <div class="review-body">
        <strong>${e(name || 'Recipient')}</strong>
        ${address ? `<span class="review-sub">${e(address)}</span>` : ''}
        <span class="review-pin-status ${pinOk ? 'is-ok' : 'is-warn'}"><span class="review-pin-dot" aria-hidden="true"></span><span>${pinOk ? `Pin confirmed${digi ? ` · ${e(digi)}` : ''}` : 'Delivery pin needed'}</span></span>
      </div>
      <button type="button" class="review-change-link" data-action="checkout-edit-step" data-step="2">Change</button>
    </div>
    <div class="checkout-review-row">
      <span class="review-label">Contact</span>
      <div class="review-body"><strong>${e(value('email') || 'No email')}</strong>${value('phone') ? `<span class="review-sub">${e(value('phone'))}</span>` : ''}</div>
      <button type="button" class="review-change-link" data-action="checkout-edit-step" data-step="1">Change</button>
    </div>`;
}
function formatIndianPhoneDisplay(raw) {
  const s = String(raw || '').trim();
  const digits = s.replace(/\D/g, '');
  if (digits.length === 10 && /^[6-9]/.test(digits)) return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
  if (digits.length === 12 && digits.startsWith('91') && /^[6-9]/.test(digits.slice(2))) return `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`;
  return s;
}
function validateCheckoutControl(control, { showError = true } = {}) {
  if (!control || control.type === 'hidden') return true;
  const name = control.name;
  if (!name || ['notes', 'digipin', 'apartment'].includes(name)) return true;
  const wrap = control.closest('.field, .checkbox');
  const errEl = $('err-' + name);
  const raw = String(control.value || '').trim();
  let errorMsg = '';
  if (name === 'consent') {
    if (!control.checked) errorMsg = 'Please accept the store policies to continue.';
  } else if (name === 'email') {
    if (!raw) errorMsg = 'Enter your email address.';
    else if (control.validity.typeMismatch || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(raw)) errorMsg = 'Enter a valid email address (e.g. name@example.com).';
  } else if (name === 'phone') {
    if (!raw) errorMsg = 'Enter your 10-digit Indian mobile number.';
    else if (!/^(?:\+91[ -]?)?[6-9]\d{9}$/.test(raw.replace(/\s/g, ''))) errorMsg = 'Enter a valid 10-digit Indian mobile number.';
  } else if (name === 'firstName') {
    if (!raw) errorMsg = 'Enter your first name.';
  } else if (name === 'lastName') {
    if (!raw) errorMsg = 'Enter your last name.';
  } else if (name === 'postalCode') {
    if (!raw) errorMsg = 'Enter your 6-digit PIN code.';
    else if (!/^[1-9]\d{5}$/.test(raw)) errorMsg = 'Enter a valid 6-digit Indian PIN code.';
  } else if (name === 'city') {
    if (!raw) errorMsg = 'Enter your city.';
  } else if (name === 'state') {
    if (!raw) errorMsg = 'Select your state.';
  } else if (name === 'address') {
    if (!raw) errorMsg = 'Enter your house/flat no., apartment, and street.';
  }
  const ok = !errorMsg;
  const markable = ['email', 'phone', 'postalCode'].includes(name);
  if (ok) {
    wrap?.classList.remove('is-field-invalid');
    wrap?.classList.toggle('is-field-valid', Boolean(markable && raw));
    control.removeAttribute('aria-invalid');
    if (errEl) errEl.textContent = '';
  } else {
    wrap?.classList.remove('is-field-valid');
    if (showError) {
      wrap?.classList.add('is-field-invalid');
      control.setAttribute('aria-invalid', 'true');
      if (errEl) errEl.textContent = errorMsg;
    }
  }
  return ok;
}
function checkoutStepValid() {
  const form = $('checkout-form'), page = form?.querySelector(`[data-checkout-step="${checkoutStep}"]`); if (!page) return false;
  form.querySelectorAll('.is-field-invalid').forEach(el => el.classList.remove('is-field-invalid'));
  let firstBad = null;
  for (const control of page.querySelectorAll('input,select,textarea')) {
    if (!validateCheckoutControl(control, { showError: true }) && !firstBad) firstBad = control;
  }
  if (firstBad) {
    if ($('checkout-notice')) $('checkout-notice').textContent = '';
    firstBad.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
    firstBad.focus({ preventScroll: true });
    return false;
  }
  if (checkoutStep === 2) {
    captureCheckout();
    if (deliveryMap?.needsConfirmation()) {
      document.querySelector('.delivery-pin-card')?.classList.add('is-field-invalid');
      $('checkout-notice').textContent = 'Set your delivery pin to continue.';
      deliveryMap.focus();
      return false;
    }
  }
  $('checkout-notice').textContent = ''; captureCheckout(); return true;
}
function mountCheckoutMap() {
  deliveryMap = mountDeliveryMap(document.querySelector('.delivery-pin'), {
    initial: checkoutDraft.location,
    getAddress: () => { captureCheckout(); return checkoutDraft; },
    onChange: point => {
      checkoutTouched.add('location');
      if (point) checkoutDraft.location = point; else delete checkoutDraft.location;
      if (validLocation(point)) document.querySelector('.delivery-pin-card')?.classList.remove('is-field-invalid');
      const digi = formatDigiPin(point?.digipin) || (validCoordinates(point?.latitude, point?.longitude) ? encodeDigiPin(point.latitude, point.longitude) : '');
      if (digi) {
        checkoutDraft.digipin = digi;
        if ($('digipin')) $('digipin').value = digi;
        if ($('checkout-digipin-hint')) { $('checkout-digipin-hint').className = 'pin-lookup-hint is-ok'; $('checkout-digipin-hint').textContent = `✓ ${digi} linked`; }
      }
      const notice = $('checkout-notice'); if (validLocation(point) && notice && /delivery pin/i.test(notice.textContent || '')) notice.textContent = '';
    },
    onAddress: address => { for (const key of ['address', 'city', 'state', 'postalCode']) { if (!address[key] || !$(key)) continue; const next = key === 'state' ? (resolveIndiaState(address[key]) || address[key]) : address[key]; if (key === 'state' && !states.includes(next)) continue; $(key).value = next; checkoutTouched.add(key); } captureCheckout(); },
  });
  updateCheckoutAvailability();
}

function captureCheckout() { const form = $('checkout-form'); if (!form) return; const data = new FormData(form); const point = checkoutDraft.location; checkoutDraft = Object.fromEntries(data); if (point) checkoutDraft.location = point; checkoutDraft.consent = data.get('consent') === 'on'; }
async function checkoutFingerprint(customer) {
  const value = JSON.stringify({ uid: user.uid, customer, promoCode: appliedPromoCode || '', cart: cart.map(item => ({ id: item.id, quantity: item.quantity })).sort((a, b) => a.id.localeCompare(b.id)) });
  if (globalThis.crypto?.subtle?.digest) {
    const digest = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
    return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('');
  }
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < value.length; i++) { const ch = value.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}
function renderSuccess() {
  const canInvoice = ['captured', 'refunded'].includes(completedRequest?.paymentStatus);
  const ref = e(completedRequest.id.slice(0, 8).toUpperCase());
  const rawItems = Array.isArray(completedRequest?.items) ? completedRequest.items : [];
  const collected = rawItems.map(item => {
    const pid = item?.productId || item?.id || '';
    const product = pid ? (checkoutProducts.find(p => p.id === pid) || products.find(p => p.id === pid) || rememberedProducts.get(pid)) : null;
    const qty = Number(item?.quantity) > 0 ? Number(item.quantity) : 1;
    const unit = Number(item?.unitPrice ?? product?.unitPrice ?? product?.price ?? 0);
    const img = String(item?.image || (product ? imageOf(product) : '') || 'assets/paintings.svg');
    const artist = String(item?.artist || product?.artist || 'Suprita Chatterjee');
    return { title: String(item?.title || item?.name || product?.title || 'Artwork'), artist, image: img, qty, total: unit * qty };
  });
  const shippingCopy = completedRequest.quote?.freeShipping
    ? 'Includes free India Post shipping'
    : (completedRequest.quote?.shipping > 0 ? `Includes India Post shipping (${money(completedRequest.quote.shipping / 100)})` : 'India Post tracked delivery');
  $('main').innerHTML = `<div class="container success-wrap"><section class="success-card"><div class="success-seal" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5 9.5 17 19 7.5"/></svg></div><p class="eyebrow">Order confirmed · #${ref}</p><h1>It’s yours, <em>${e(completedRequest.customer.firstName)}.</em></h1><p class="checkout-step-sub">Ships tracked via India Post in protective studio packaging.</p>${collected.length ? `<div class="success-artworks">${collected.map(it => `<div class="success-art-row"><div class="success-art-thumb"><img src="${e(it.image)}" alt="${e(it.title)}" decoding="async"></div><div class="success-art-copy"><strong>${e(it.title)}</strong><span class="success-art-artist">by ${e(it.artist)}${it.qty > 1 ? ` · Qty ${it.qty}` : ''}</span></div><span class="success-art-price">${money(it.total)}</span></div>`).join('')}</div>` : ''}<div class="success-paid-bar"><div class="success-paid-meta"><strong>Total paid</strong><span>${e(shippingCopy)}</span></div><strong class="success-paid-amount">${money(completedRequest.quote.amount / 100)}</strong></div><div class="success-card-actions">${canInvoice ? `<button type="button" class="button outline success-invoice-btn" data-action="download-invoice" data-id="${e(completedRequest.id)}">Download PDF invoice</button>` : ''}<a class="button success-explore-btn" href="/">Keep exploring →</a></div><a href="/account/requests" class="text-link success-orders-link">View my orders →</a><section id="save-address-prompt" class="save-address-prompt"><h2>Save this address for next time?</h2><p>Your delivery details stay with this order either way.</p><div class="save-address-actions"><button type="button" class="button" data-action="save-checkout-address">${user && !user.isAnonymous ? 'Save address' : 'Sign in & save address'}</button><button type="button" class="text-link" data-action="skip-save-address">Not now</button></div><p class="notice" role="status"></p></section></section></div>`;
}
function showPaymentPreviewChoice() {
  let dialog = $('payment-preview-dialog');
  if (!dialog) {
    dialog = document.createElement('dialog'); dialog.id = 'payment-preview-dialog'; dialog.className = 'checkout-payment-dialog';
    dialog.setAttribute('aria-labelledby', 'payment-preview-title');
    dialog.innerHTML = '<p class="eyebrow">Payment preview</p><h2 id="payment-preview-title">Choose a result</h2><p>This is a simulation only. It will not contact Razorpay, create an order, or change stock.</p><div class="checkout-payment-dialog-actions"><button type="button" class="button" data-action="preview-payment-outcome" data-outcome="success">Preview successful payment</button><button type="button" class="button outline" data-action="preview-payment-outcome" data-outcome="failure">Preview failed payment</button><button type="button" class="text-link" data-action="cancel-payment-preview">Cancel</button></div>';
    document.body.append(dialog);
  }
  if (typeof dialog.showModal === 'function') dialog.showModal(); else dialog.setAttribute('open', '');
  dialog.querySelector('[data-outcome="success"]')?.focus();
}
async function waitForCheckoutButtonAnimation(button) {
  const pause = ms => new Promise(resolve => window.setTimeout(resolve, ms));
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { await pause(80); return; }
  if (button?.classList.contains('apple-pay-submit')) { await pause(420); return; }
  if (typeof button.getAnimations !== 'function' || typeof window.requestAnimationFrame !== 'function') { await pause(1650); return; }
  await new Promise(resolve => window.requestAnimationFrame(() => window.requestAnimationFrame(resolve)));
  const animations = button.getAnimations({ subtree: true }).filter(a => a.playState === 'running' || a.playState === 'pending');
  if (animations.length) await Promise.race([Promise.all(animations.map(a => a.finished.catch(() => { }))), pause(1850)]);
  else await pause(1650);
  if (button.isConnected) await pause(120);
}
async function submitCheckout(event) {
  event.preventDefault(); if (submitting) return;
  if (checkoutStep < 3) { if (checkoutStepValid()) setCheckoutStep(checkoutStep + 1); return; }
  captureCheckout(); updateCheckoutAvailability();
  if (!catalogReady || catalogError || cartIssues(cart, products, checkoutProducts).length) return;
  if (!user || user.isAnonymous) { $('checkout-notice').textContent = 'Sign in above to save and pay for your request.'; return; }
  if (!isCustomerEmailVerified(user)) {
    $('checkout-notice').textContent = 'Please verify your email address before placing your order. Use the verification banner above to resend or refresh once verified.';
    document.querySelector('.email-verify-banner')?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
    return;
  }
  if (deliveryMap?.needsConfirmation()) { $('checkout-notice').textContent = 'Choose and confirm your delivery pin on the map before paying.'; setCheckoutStep(2); deliveryMap.focus(); return; }
  const customer = Object.fromEntries(Object.entries(checkoutDraft).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v]));
  const error = validateCustomer(customer); if (error) { $('checkout-notice').textContent = error; if (!customer.consent) { validateCheckoutControl($('checkout-form').elements.consent, { showError: true }); $('checkout-form').elements.consent.focus(); } return; }
  // Snapshot names and quantities before payment reserves stock and live catalogue updates can hide cart lines.
  const cartSnapshot = cart.map(item => ({ ...item }));
  const animationItems = paymentAnimationItems(null, cartSnapshot);
  submitting = true; const button = $('checkout-submit'); button.disabled = true; button.setAttribute('aria-busy', 'true'); button.classList.add('is-animating'); $('checkout-notice').textContent = '';
  const loader = createLoaderController();
  let popupOpened = false, checkoutDone = false;
  const buttonAnim = waitForCheckoutButtonAnimation(button).then(() => {
    button.classList.remove('is-animating');
    if (!popupOpened && !checkoutDone) loader.show('Opening secure checkout…');
  });
  preloadPaymentOutcomeSvg().catch(() => { });
  try {
    const paymentConfig = await store.checkoutPaymentConfig();
    if (paymentConfig.paymentPreviewEnabled) {
      checkoutDone = true;
      await buttonAnim;
      loader.hide();
      showPaymentPreviewChoice();
      return;
    }
    if (!paymentConfig.paymentsEnabled) throw new Error('Razorpay payments are not enabled yet. No order or payment was created.');
    const fingerprint = await checkoutFingerprint(customer); let pending = null;
    try { pending = JSON.parse(localStorage.getItem(pendingCheckoutKey) || 'null'); } catch { }
    if (pending?.uid === user.uid) {
      let oldRequest = accountState.requests.find(request => request.id === pending.id);
      if (!oldRequest) { const history = await store.loadCustomerRequests(); oldRequest = history.requests.find(request => request.id === pending.id); }
      if (!oldRequest || ['cancelled', 'closed'].includes(oldRequest.status) || (oldRequest.paymentStatus === 'captured' && oldRequest.status !== 'cancel_requested')) { clearPendingCheckout(); pending = null; checkoutId = randomId(); }
      else if (pending.fingerprint !== fingerprint) throw new Error('An unpaid checkout already exists for this account. Finish or cancel it under My account before starting a different checkout.');
      else checkoutId = pending.id;
    }
    const promoForOrder = bagPricing(lines()).appliedCode;
    const totalInrForPixel = bagPricing(lines()).totalPaise / 100;
    trackPixelEvent('begin_checkout', { value: totalInrForPixel, numItems: cartSnapshot.reduce((n, i) => n + i.quantity, 0) });
    const attrPayload = hasAnalyticsConsent() ? { ...readAttribution(), visitorId: ensureVisitorId() } : {};
    let saved = await store.saveCheckout(checkoutId, customer, cart, checkoutProducts, checkoutCustomizations(cart), true, promoForOrder, attrPayload);
    if (saved.status === 'cancelled') {
      clearPendingCheckout(); checkoutId = randomId();
      saved = await store.saveCheckout(checkoutId, customer, cart, checkoutProducts, checkoutCustomizations(cart), true, promoForOrder, attrPayload);
    }
    if (['cancel_requested', 'closed'].includes(saved.status)) throw new Error('This checkout has a pending cancellation. Wait for the studio to release it before starting another order.');
    if (saved.paymentStatus === 'captured') {
      checkoutDone = true;
      pilotTelemetry?.noteFunnel?.('order_complete');
      pilotTelemetry?.flushNow?.();
      scheduleBagSync('ordered', { immediate: true, orderId: saved.id });
      await buttonAnim;
      loader.hide();
      clearPendingCheckout(); completedRequest = saved; deliveryMap?.destroy(); deliveryMap = null;
      paymentSceneActive = true;
      try { await playPaymentOutcome('success', { items: animationItems }); } finally { paymentSceneActive = false; }
      cart = []; persistCart(); clearCustomizations(); checkoutDraft = {}; checkoutTouched.clear(); orderNote = ''; appliedPromoCode = ''; promoFeedback = ''; checkoutId = randomId(); renderSuccess(); window.scrollTo({ top: 0, behavior: 'smooth' }); $('main').focus({ preventScroll: true }); return;
    }
    try { localStorage.setItem(pendingCheckoutKey, JSON.stringify({ id: saved.id, uid: user.uid, fingerprint })); } catch { }
    requestsLoaded = false; accountState.loaded = false;
    try {
      const { payRequest } = await loadPaymentsMod();
      await payRequest(saved.id, 'items', {
        beforeOpen: async () => { await buttonAnim; },
        onOpen: () => { popupOpened = true; loader.hide(); },
        onVerifying: () => { popupOpened = true; loader.show('Verifying payment…'); }
      });
    } catch (paymentError) {
      popupOpened = true; checkoutDone = true;
      button.classList.remove('is-animating');
      loader.show('Checking payment status…');
      const cancelResult = await store.callBackend('cancelFailedPayment', { requestId: saved.id, purpose: 'items', reason: paymentError?.message || 'Payment failed' }).catch(() => null);
      if (cancelResult?.paid === true) {
        loader.hide();
        scheduleBagSync('ordered', { immediate: true, orderId: saved.id });
        completedRequest = saved; deliveryMap?.destroy(); deliveryMap = null;
        paymentSceneActive = true;
        try { await playPaymentOutcome('success', { items: animationItems }); } finally { paymentSceneActive = false; }
        clearPendingCheckout(); cart = []; persistCart(); clearCustomizations(); checkoutDraft = {}; checkoutTouched.clear(); orderNote = ''; appliedPromoCode = ''; promoFeedback = ''; checkoutId = randomId();
        if (route().page === 'checkout') { renderSuccess(); window.scrollTo({ top: 0, behavior: 'smooth' }); $('main').focus({ preventScroll: true }); }
        else { render(); toast('Payment successful. Thank you!'); }
        return;
      }
      if (cancelResult?.pendingCapture === true) {
        loader.hide();
        toast('Your UPI payment is being confirmed by Razorpay. Check My account → Orders in a moment.');
        navigateTo('account/requests');
        return;
      }
      loader.hide();
      cartCleanupNotes.length = 0;
      cart = cartSnapshot.map(item => ({ ...item })); persistCart();
      for (const item of cartSnapshot) {
        const pre = checkoutProducts.find(p => p.id === item.id);
        const cur = products.find(p => p.id === item.id);
        if (pre && cur && cur.stock < pre.stock) { cur.stock = pre.stock; rememberedProducts.set(cur.id, cur); }
      }
      clearPendingCheckout(); completedRequest = null; checkoutId = randomId(); requestsLoaded = false; accountState.loaded = false;
      deliveryMap?.destroy(); deliveryMap = null;
      paymentSceneActive = true;
      try { await playPaymentOutcome('failure', { message: 'Payment failed. This order was cancelled and your items are still in your cart if you want to try again.', items: animationItems }); } finally { paymentSceneActive = false; }
      return;
    }
    checkoutDone = true;
    loader.hide();
    pilotTelemetry?.noteFunnel?.('order_complete');
    pilotTelemetry?.flushNow?.();
    trackPixelEvent('purchase', { transactionId: saved.id, value: (Number(saved.quote?.amount || 0) / 100) || Number(saved.estimatedSubtotal || 0), items: animationItems.map(it => ({ item_id: it.productId || '', item_name: it.title, quantity: it.quantity || 1 })) });
    scheduleBagSync('ordered', { immediate: true, orderId: saved.id });
    completedRequest = saved; deliveryMap?.destroy(); deliveryMap = null;
    paymentSceneActive = true;
    try { await playPaymentOutcome('success', { items: animationItems }); } finally { paymentSceneActive = false; }
    clearPendingCheckout(); cart = []; persistCart(); clearCustomizations(); checkoutDraft = {}; checkoutTouched.clear(); orderNote = ''; appliedPromoCode = ''; promoFeedback = ''; checkoutId = randomId();
    if (route().page === 'checkout') { renderSuccess(); window.scrollTo({ top: 0, behavior: 'smooth' }); $('main').focus({ preventScroll: true }); }
    else { render(); toast('Payment successful. Thank you!'); }
  } catch (error) {
    checkoutDone = true;
    button.classList.remove('is-animating');
    loader.hide();
    if ($('checkout-notice')) $('checkout-notice').textContent = store.friendlyError(error); else toast(store.friendlyError(error));
  } finally {
    checkoutDone = true;
    button.classList.remove('is-animating');
    loader.hide();
    submitting = false;
    $('checkout-submit')?.removeAttribute('aria-busy');
    $('checkout-submit')?.classList.remove('is-paying');
    updateCheckoutAvailability();
  }
}
function mountProfileMap() {
  const form = $('customer-profile-form');
  const pinRoot = form?.querySelector('.delivery-pin');
  if (!pinRoot) return;
  profileDraftLocation = validLocation(accountState.profile?.location) ? { ...accountState.profile.location } : null;
  deliveryMap = mountDeliveryMap(pinRoot, {
    initial: profileDraftLocation,
    getAddress: () => { const current = $('customer-profile-form'); return current ? Object.fromEntries(new FormData(current)) : {}; },
    onChange: point => {
      profileDraftLocation = point;
      const current = $('customer-profile-form');
      const digi = formatDigiPin(point?.digipin) || (validCoordinates(point?.latitude, point?.longitude) ? encodeDigiPin(point.latitude, point.longitude) : '');
      if (current && digi && current.elements.digipin) {
        current.elements.digipin.value = digi;
        const hint = $('profile-digipin-hint');
        if (hint) { hint.className = 'pin-lookup-hint is-ok'; hint.textContent = `✓ DIGIPIN ${digi} synced from your map pin`; }
      }
    },
    onAddress: address => {
      const current = $('customer-profile-form'); if (!current) return;
      for (const key of ['address', 'city', 'state', 'postalCode']) {
        if (!address[key] || !current.elements[key]) continue;
        const next = key === 'state' ? (resolveIndiaState(address[key]) || address[key]) : address[key];
        if (key === 'state' && !states.includes(next)) continue;
        current.elements[key].value = next;
      }
    }
  });
}
function renderAccount() {
  if (deferPageRender(render)) return;
  stopProductCarousels();
  deliveryMap?.destroy(); deliveryMap = null;
  const verifyCooldownSec = Math.max(0, Math.ceil((verifyCooldownUntil - Date.now()) / 1000));
  const forgotCooldownSec = Math.max(0, Math.ceil((forgotCooldownUntil - Date.now()) / 1000));
  $('main').innerHTML = accountMarkup(user, isAdmin, { ...accountState, cookieConsent: getConsent(), products, content: siteContent, tab: route().id, states, authLoading, authError, authMode, authNotice, verifyBusy, verifyNotice, verifyCooldownSec, verifyResetAtLabel, forgotStep, forgotEmail, forgotBusy, forgotCooldownSec, forgotResetAtLabel, privacyBusy, privacyNotice, allowRedirect: store.canUseRedirectAuth() }); applyStoreContent(siteContent, 'account'); syncVerifyCountdownDom(); if (authMode === 'forgot') syncForgotCountdownDom(); syncRollingHeheMarks(); mountLogout(); stopProductCarousels = mountProductCarousels($('main'));
  mountProfileMap();
  if (user && !user.isAnonymous && !accountState.loaded && !accountState.loading) fetchCustomerAccount();
}
const CUSTOMER_STATUS_LABELS = { details_received: 'Details received', reviewed: 'Reviewed by studio', contacted: 'Studio contacted you', closed: 'Closed', processing: 'Preparing your order', packed: 'Packed', shipped: 'Shipped', out_for_delivery: 'Out for delivery', delivered: 'Delivered', cancel_requested: 'Cancellation requested', cancelled: 'Cancelled' };
let customerOrdersUnsub = null, customerOrdersPollTimer = null, customerOrdersSyncUid = null, customerLiveRefreshTimer = null, customerSyncBootAt = 0;
function stopCustomerOrdersRealtime() {
  clearInterval(customerOrdersPollTimer); customerOrdersPollTimer = null;
  clearTimeout(customerLiveRefreshTimer); customerLiveRefreshTimer = null;
  if (typeof customerOrdersUnsub === 'function') { try { customerOrdersUnsub(); } catch { } }
  customerOrdersUnsub = null;
  customerOrdersSyncUid = null;
}
function captureOpenOrderCardsState(container) {
  const openIds = new Set();
  const activeTabs = new Map();
  if (!container) return { openIds, activeTabs };
  container.querySelectorAll('details.customer-request[data-order-id]').forEach(el => {
    const orderId = el.dataset.orderId;
    if (!orderId) return;
    if (el.open) openIds.add(orderId);
    const activeTab = el.querySelector('[data-action="order-card-tab"].is-active')?.dataset.orderTab;
    if (activeTab) activeTabs.set(orderId, activeTab);
  });
  return { openIds, activeTabs };
}
function restoreOpenOrderCardsState(container, { openIds, activeTabs }) {
  if (!container) return;
  container.querySelectorAll('details.customer-request[data-order-id]').forEach(el => {
    const orderId = el.dataset.orderId;
    if (!orderId) return;
    if (openIds.has(orderId)) el.open = true;
    const tab = activeTabs.get(orderId);
    if (tab) {
      el.querySelectorAll('[data-action="order-card-tab"]').forEach(b => {
        const on = b.dataset.orderTab === tab;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-selected', String(on));
      });
      el.querySelectorAll('[data-order-panel]').forEach(p => { p.hidden = p.dataset.orderPanel !== tab; });
    }
  });
}
let customerOrdersBackoffUntil = 0;
async function refreshCustomerOrdersLive() {
  if (!user || user.isAnonymous || accountState.loading) return;
  if (Date.now() < customerOrdersBackoffUntil) return;
  const uid = user.uid;
  try {
    const fresh = await store.loadCustomerRequests(null);
    if (user?.uid !== uid || !Array.isArray(fresh?.requests)) return;
    const prevById = new Map((accountState.requests || []).map(r => [r.id, r]));
    const freshIds = new Set(fresh.requests.map(r => r.id));
    const merged = accountState.cursor ? [...fresh.requests, ...accountState.requests.filter(r => !freshIds.has(r.id))] : fresh.requests;
    if (JSON.stringify(merged) === JSON.stringify(accountState.requests)) return;
    const changes = fresh.requests.filter(r => {
      const prev = prevById.get(r.id);
      return prev && (prev.status !== r.status || prev.paymentStatus !== r.paymentStatus);
    });
    accountState.requests = merged;
    if (!accountState.cursor) accountState.hasMore = fresh.hasMore;
    accountState.loaded = true;
    if (changes.length) {
      const first = changes[0];
      const statusText = CUSTOMER_STATUS_LABELS[first.status] || first.status;
      toast(`Order #${first.id.slice(0, 8).toUpperCase()} updated: ${statusText}`);
    }
    if (route().page === 'account') {
      const listHost = $('account-orders-list'), recentHost = $('account-recent-list');
      if (listHost) {
        const saved = captureOpenOrderCardsState(listHost);
        refreshAccountOrdersList();
        restoreOpenOrderCardsState(listHost, saved);
      } else if (recentHost) {
        const saved = captureOpenOrderCardsState(recentHost);
        recentHost.innerHTML = ordersListMarkup(merged.slice(0, 3), { filter: 'all', query: '', products, openFirst: false });
        restoreOpenOrderCardsState(recentHost, saved);
      }
      const navCount = document.querySelector('.customer-sidebar nav a[href="/account/requests"] .sidebar-nav-count');
      if (navCount) navCount.textContent = String(merged.length);
      const latestCard = document.querySelector('.dashboard-stats article:first-child');
      if (latestCard && merged[0]) {
        const strongEl = latestCard.querySelector('strong'), smallEl = latestCard.querySelector('small');
        if (strongEl) strongEl.textContent = `#${merged[0].id.slice(0, 8).toUpperCase()}`;
        if (smallEl) smallEl.textContent = CUSTOMER_STATUS_LABELS[merged[0].status] || merged[0].status;
      }
    }
  } catch (err) { if (err?.status === 429 || err?.code === 'resource-exhausted') customerOrdersBackoffUntil = Date.now() + 60000; }
}
function scheduleLiveCustomerRefresh() {
  clearTimeout(customerLiveRefreshTimer);
  customerLiveRefreshTimer = setTimeout(() => void refreshCustomerOrdersLive(), 220);
}
function startCustomerOrdersRealtime(uid) {
  if (!uid) return;
  if (customerOrdersSyncUid === uid && customerOrdersUnsub) return;
  stopCustomerOrdersRealtime();
  customerOrdersSyncUid = uid;
  customerSyncBootAt = Date.now();
  store.observeCustomerOrdersSignal(uid, signal => {
    if (!signal) return;
    if (Date.now() - customerSyncBootAt < 1200) return;
    scheduleLiveCustomerRefresh();
  }, () => { }).then(unsub => {
    if (customerOrdersSyncUid !== uid) { try { unsub?.(); } catch { } return; }
    customerOrdersUnsub = unsub;
  }).catch(() => { });
  customerOrdersPollTimer = setInterval(() => {
    if (route().page === 'account' && document.visibilityState === 'visible') void refreshCustomerOrdersLive();
  }, 60000);
}
function refreshAccountOrdersList() {
  const host = $('account-orders-list');
  if (!host) return;
  host.innerHTML = ordersListMarkup(accountState.requests, { filter: accountState.orderFilter || 'all', query: accountState.orderQuery || '', products, openFirst: true });
  document.querySelectorAll('[data-action="account-order-filter"]').forEach(btn => {
    const active = (btn.dataset.filter || 'all') === (accountState.orderFilter || 'all');
    btn.classList.toggle('is-active', active);
    if (btn.getAttribute('role') === 'tab') btn.setAttribute('aria-selected', String(active));
  });
}
async function fetchCustomerAccount(more = false) {
  if (!user || user.isAnonymous || accountState.loading) return;
  const uid = user.uid; accountState.loading = true; accountState.error = '';
  if (route().page === 'account') renderAccount();
  try {
    const [history, profile] = await Promise.allSettled([store.loadCustomerRequests(more ? accountState.cursor : null), more ? Promise.resolve(accountState.profile) : store.loadProfile()]);
    if (user?.uid !== uid) return;
    if (history.status === 'fulfilled') {
      accountState.requests = more ? [...accountState.requests, ...history.value.requests] : history.value.requests;
      accountState.cursor = history.value.cursor; accountState.hasMore = history.value.hasMore;
    } else accountState.error = store.friendlyError(history.reason);
    if (profile.status === 'fulfilled') {
      accountState.profile = profile.value;
      accountState.profileError = '';
      if (accountState.profile?.cookieConsent?.decided) {
        hydrateConsentFromProfile(accountState.profile.cookieConsent);
      } else {
        const localConsent = getSavedConsent();
        if (localConsent?.decided) void store.saveCookieConsent(localConsent).catch(() => { });
      }
    }
    else accountState.profileError = store.friendlyError(profile.reason);
  } catch (error) {
    if (user?.uid === uid) accountState.error = store.friendlyError(error);
  } finally {
    if (user?.uid === uid) { accountState.loading = false; accountState.loaded = true; }
  }
  if (route().page === 'account') renderAccount();
  if (route().page === 'checkout' && $('checkout-form') && !submitting) applyCheckoutProfile(accountState.profile);
  if (cart.length) scheduleBagSync(route().page === 'checkout' ? 'checkout' : 'browsing');
}
async function submitCustomerProfile(event) {
  event.preventDefault(); const form = event.target, button = form.querySelector('[type="submit"]'), notice = $('profile-notice');
  if (profileDraftLocation && !validLocation(profileDraftLocation)) {
    notice.classList.remove('is-success');
    notice.textContent = 'Confirm your delivery pin on the map before saving your details.';
    deliveryMap?.focus();
    return;
  }
  const payload = { ...accountState.profile, ...Object.fromEntries(new FormData(form)) };
  if (profileDraftLocation !== undefined) payload.location = profileDraftLocation ?? null;
  const profile = normalizeProfile(payload), error = validateProfile(profile);
  if (error) { notice.textContent = error; return; }
  button.disabled = true; notice.classList.remove('is-success'); notice.textContent = 'Saving your details…';
  try { await store.saveProfile(profile); accountState.profile = profile; notice.classList.add('is-success'); notice.textContent = validLocation(profile.location) ? 'Your address and confirmed delivery pin are saved for next time.' : 'Your details are saved for next time.'; }
  catch (error) { notice.textContent = store.friendlyError(error); } finally { button.disabled = false; }
}
function applyStoreBanners() {
  const announcement = document.querySelector('.announcement');
  announcement.hidden = !storeSettings.announcementVisible;
  announcement.innerHTML = `<a href="${e(storeSettings.announcementLink)}"><span class="announcement-text">${e(storeSettings.announcementText)}</span> <span aria-hidden="true">→</span></a>`;
  document.body.dataset.cartBtnMode = storeSettings.cartButtonMode || 'black';
  setRollingHeheAreas(storeSettings.rollingBrandAreas);
  setRollingHeheEnabled(storeSettings.rollingBrandEnabled !== false);
  setHeheBrandColor(storeSettings.heheColor || '');
  applyAboutPageVisibility();
  applyMobileBreakpoint();
  applySurfaceTextures();
}
function readSettingsImageValue(form, fieldName, fallback = '') {
  const ctrl = form?.elements?.[fieldName];
  const typed = String(ctrl?.value || '').trim();
  if (typed) return typed;
  if (form?._inlineImages?.[fieldName]) return form._inlineImages[fieldName];
  if (ctrl?.dataset?.savedImage === 'true') return fallback;
  return fallback;
}
function draftSettingsFromForm() {
  const form = $('banner-form');
  if (!form) return storeSettings;
  const data = new FormData(form);
  const draft = { ...storeSettings };
  for (const key of ['announcementText', 'announcementLink', 'bannerEyebrow', 'bannerTitle', 'bannerText', 'bannerArtistLabel', 'bannerArtistLink', 'bannerButton', 'bannerLink', 'bannerButtonStyle', 'bannerButtonPosition', 'bannerImage', 'metaPixelId', 'ga4MeasurementId', 'pageTextureMode', 'navbarTextureMode']) {
    if (data.has(key)) draft[key] = String(data.get(key) || '');
  }
  draft.bannerImage = readSettingsImageValue(form, 'bannerImage', storeSettings.bannerImage);
  if (data.has('pageTextureImage')) draft.pageTextureImage = readSettingsImageValue(form, 'pageTextureImage', storeSettings.pageTextureImage || DEFAULT_SETTINGS.pageTextureImage);
  if (data.has('navbarTextureImage')) draft.navbarTextureImage = readSettingsImageValue(form, 'navbarTextureImage', storeSettings.navbarTextureImage || DEFAULT_SETTINGS.navbarTextureImage);
  draft.announcementVisible = data.get('announcementVisible') === 'on';
  draft.bannerVisible = data.get('bannerVisible') === 'on';
  draft.bannerShowArtist = data.get('bannerShowArtist') === 'on';
  draft.bannerButtonVisible = data.get('bannerButtonVisible') === 'on';
  draft.reviewsVisible = data.get('reviewsVisible') === 'on';
  draft.aboutAdminOnly = data.get('aboutAdminOnly') === 'on';
  draft.aboutVisible = draft.aboutAdminOnly ? false : data.get('aboutVisible') === 'on';
  draft.storyVisible = data.get('storyVisible') === 'on';
  draft.rollingBrandEnabled = data.get('rollingBrandEnabled') === 'on';
  draft.rollingBrandAreas = normalizeRollingBrandAreas(
    Object.fromEntries(ROLLING_BRAND_AREA_OPTIONS.map(([k]) => [k, form.elements[`rollingArea_${k}`] ? Boolean(form.elements[`rollingArea_${k}`].checked) : Boolean(storeSettings.rollingBrandAreas?.[k])]))
  );
  draft.heheColor = String(data.get('heheColor') || '').trim();
  draft.backAttachmentsEnabled = data.get('backAttachmentsEnabled') === 'on';
  draft.diyKitEnabled = data.get('diyKitEnabled') === 'on';
  draft.diyKit = normalizeDiyKit({
    ...(storeSettings.diyKit || {}),
    showHomepageBanner: data.has('diyKitTitle') ? data.get('diyKitShowBanner') === 'on' : storeSettings.diyKit?.showHomepageBanner !== false,
    title: data.has('diyKitTitle') ? data.get('diyKitTitle') : storeSettings.diyKit?.title,
    badgeText: data.has('diyKitBadge') ? data.get('diyKitBadge') : storeSettings.diyKit?.badgeText,
    priceHint: data.has('diyKitPriceHint') ? data.get('diyKitPriceHint') : storeSettings.diyKit?.priceHint,
    image: data.has('diyKitImage') ? readSettingsImageValue(form, 'diyKitImage', storeSettings.diyKit?.image) : storeSettings.diyKit?.image,
    subtitle: data.has('diyKitSubtitle') ? data.get('diyKitSubtitle') : storeSettings.diyKit?.subtitle,
    includesText: data.has('diyKitIncludes') ? data.get('diyKitIncludes') : storeSettings.diyKit?.includesText
  });
  draft.backAttachmentOptions = normalizeBackAttachments(storeSettings.backAttachmentOptions).map(opt => ({
    ...opt,
    enabled: data.has(`attach_${opt.id}_label`) ? data.get(`attach_${opt.id}_enabled`) === 'on' : opt.enabled,
    label: data.has(`attach_${opt.id}_label`) ? String(data.get(`attach_${opt.id}_label`) || opt.label).trim() : opt.label,
    shortLabel: data.has(`attach_${opt.id}_shortLabel`) ? String(data.get(`attach_${opt.id}_shortLabel`) || opt.shortLabel).trim() : opt.shortLabel,
    price: data.has(`attach_${opt.id}_price`) ? Math.max(0, Math.round(Number(data.get(`attach_${opt.id}_price`) || 0))) : opt.price,
    image: data.has(`attach_${opt.id}_image`) ? readSettingsImageValue(form, `attach_${opt.id}_image`, opt.image) : opt.image,
    description: data.has(`attach_${opt.id}_description`) ? String(data.get(`attach_${opt.id}_description`) || opt.description).trim() : opt.description
  }));
  if (data.has('mobileBreakpoint')) draft.mobileBreakpoint = Number(data.get('mobileBreakpoint'));
  draft.bannerButtonOffsetX = Number(data.get('bannerButtonOffsetX') || 0);
  draft.bannerButtonOffsetY = Number(data.get('bannerButtonOffsetY') || 0);
  if (homeLayoutController) {
    const lv = homeLayoutController.getValue();
    draft.homeSectionOrder = lv.homeSectionOrder;
    draft.promoBlocks = lv.promoBlocks;
  } else {
    try { if (data.get('homeSectionOrderJson')) draft.homeSectionOrder = JSON.parse(String(data.get('homeSectionOrderJson'))); } catch { }
    try { if (data.get('promoBlocksJson')) draft.promoBlocks = JSON.parse(String(data.get('promoBlocksJson'))); } catch { }
  }
  try {
    const mod = cachedMods.reviewEditorResolved;
    draft.reviewImages = mod ? mod.collectReviews(form) : (storeSettings.reviewImages || []);
  } catch { }
  const pickedFile = form.elements.bannerFile?.files?.[0];
  if (pickedFile && pickedFile.type?.startsWith('image/')) {
    if (bannerPreviewObjectUrl) URL.revokeObjectURL(bannerPreviewObjectUrl);
    bannerPreviewObjectUrl = URL.createObjectURL(pickedFile);
    return { ...normalizeSettings(draft), bannerImage: bannerPreviewObjectUrl };
  }
  return normalizeSettings(draft);
}
async function submitBanners(event) {
  event.preventDefault(); if (!isAdmin) return;
  const form = event.target, data = new FormData(form), button = form.querySelector('[type="submit"]'), topBtn = document.querySelector('[data-settings-save-top]'), notice = $('banner-notice'), noticeTop = $('banner-notice-top');
  const setNotice = (msg, ok = false) => {
    [notice, noticeTop].forEach(el => { if (!el) return; el.classList.toggle('is-success', ok); el.textContent = msg; });
  };
  const setSavingDisabled = disabled => {
    if (button) button.disabled = disabled;
    if (topBtn) topBtn.disabled = disabled;
  };
  const value = Object.fromEntries(data); delete value.bannerFile;
  value.bannerImage = readSettingsImageValue(form, 'bannerImage', storeSettings.bannerImage);
  value.pageTextureMode = data.get('pageTextureMode') === 'none' ? 'none' : 'texture';
  value.navbarTextureMode = ['frosty', 'texture', 'none'].includes(String(data.get('navbarTextureMode') || '')) ? String(data.get('navbarTextureMode')) : 'frosty';
  value.pageTextureImage = data.has('pageTextureImage') ? readSettingsImageValue(form, 'pageTextureImage', storeSettings.pageTextureImage || DEFAULT_SETTINGS.pageTextureImage) : (storeSettings.pageTextureImage || DEFAULT_SETTINGS.pageTextureImage);
  value.navbarTextureImage = data.has('navbarTextureImage') ? readSettingsImageValue(form, 'navbarTextureImage', storeSettings.navbarTextureImage || DEFAULT_SETTINGS.navbarTextureImage) : (storeSettings.navbarTextureImage || DEFAULT_SETTINGS.navbarTextureImage);
  value.announcementVisible = data.get('announcementVisible') === 'on'; value.bannerVisible = data.get('bannerVisible') === 'on';
  value.bannerShowArtist = data.get('bannerShowArtist') === 'on';
  value.bannerButtonVisible = data.get('bannerButtonVisible') === 'on';
  value.reviewsVisible = data.get('reviewsVisible') === 'on';
  value.aboutAdminOnly = data.get('aboutAdminOnly') === 'on';
  value.aboutVisible = value.aboutAdminOnly ? false : data.get('aboutVisible') === 'on';
  value.storyVisible = data.get('storyVisible') === 'on';
  value.rollingBrandEnabled = data.get('rollingBrandEnabled') === 'on';
  value.rollingBrandAreas = normalizeRollingBrandAreas(
    Object.fromEntries(ROLLING_BRAND_AREA_OPTIONS.map(([k]) => [k, form.elements[`rollingArea_${k}`] ? Boolean(form.elements[`rollingArea_${k}`].checked) : Boolean(storeSettings.rollingBrandAreas?.[k])]))
  );
  for (const [k] of ROLLING_BRAND_AREA_OPTIONS) delete value[`rollingArea_${k}`];
  value.heheColor = String(data.get('heheColor') || '').trim();
  value.backAttachmentsEnabled = data.get('backAttachmentsEnabled') === 'on';
  value.diyKitEnabled = data.get('diyKitEnabled') === 'on';
  value.diyKit = normalizeDiyKit({
    ...(storeSettings.diyKit || {}),
    showHomepageBanner: data.has('diyKitTitle') ? data.get('diyKitShowBanner') === 'on' : storeSettings.diyKit?.showHomepageBanner !== false,
    title: data.has('diyKitTitle') ? data.get('diyKitTitle') : storeSettings.diyKit?.title,
    badgeText: data.has('diyKitBadge') ? data.get('diyKitBadge') : storeSettings.diyKit?.badgeText,
    priceHint: data.has('diyKitPriceHint') ? data.get('diyKitPriceHint') : storeSettings.diyKit?.priceHint,
    image: data.has('diyKitImage') ? readSettingsImageValue(form, 'diyKitImage', storeSettings.diyKit?.image) : storeSettings.diyKit?.image,
    subtitle: data.has('diyKitSubtitle') ? data.get('diyKitSubtitle') : storeSettings.diyKit?.subtitle,
    includesText: data.has('diyKitIncludes') ? data.get('diyKitIncludes') : storeSettings.diyKit?.includesText
  });
  for (const fk of ['diyKitShowBanner', 'diyKitTitle', 'diyKitBadge', 'diyKitPriceHint', 'diyKitImage', 'diyKitSubtitle', 'diyKitIncludes']) delete value[fk];
  const baseBackOpts = normalizeBackAttachments(storeSettings.backAttachmentOptions);
  value.backAttachmentOptions = baseBackOpts.map(opt => {
    const next = {
      ...opt,
      enabled: data.has(`attach_${opt.id}_label`) ? data.get(`attach_${opt.id}_enabled`) === 'on' : opt.enabled,
      label: data.has(`attach_${opt.id}_label`) ? String(data.get(`attach_${opt.id}_label`) || opt.label).trim() : opt.label,
      shortLabel: data.has(`attach_${opt.id}_shortLabel`) ? String(data.get(`attach_${opt.id}_shortLabel`) || opt.shortLabel).trim() : opt.shortLabel,
      price: data.has(`attach_${opt.id}_price`) ? Math.max(0, Math.round(Number(data.get(`attach_${opt.id}_price`) || 0))) : opt.price,
      image: data.has(`attach_${opt.id}_image`) ? readSettingsImageValue(form, `attach_${opt.id}_image`, opt.image) : opt.image,
      description: data.has(`attach_${opt.id}_description`) ? String(data.get(`attach_${opt.id}_description`) || opt.description).trim() : opt.description
    };
    delete value[`attach_${opt.id}_enabled`];
    delete value[`attach_${opt.id}_label`];
    delete value[`attach_${opt.id}_shortLabel`];
    delete value[`attach_${opt.id}_price`];
    delete value[`attach_${opt.id}_image`];
    delete value[`attach_${opt.id}_description`];
    return next;
  });
  value.announcementText = String(value.announcementText || '').trim() || storeSettings.announcementText || DEFAULT_SETTINGS.announcementText;
  value.announcementLink = String(value.announcementLink || '').trim() || storeSettings.announcementLink || DEFAULT_SETTINGS.announcementLink;
  value.bannerEyebrow = String(value.bannerEyebrow || '').trim();
  value.bannerArtistLabel = String(value.bannerArtistLabel || '').trim();
  value.bannerArtistLink = String(value.bannerArtistLink || '').trim();
  value.bannerLink = String(value.bannerLink || '').trim() || '#artworks';
  value.bannerButtonOffsetX = Number(value.bannerButtonOffsetX || 0);
  value.bannerButtonOffsetY = Number(value.bannerButtonOffsetY || 0);
  value.artworkSort = storeSettings.artworkSort || 'manual';
  value.cartButtonMode = storeSettings.cartButtonMode || 'black';
  value.bannerLimit = Number.isInteger(storeSettings.bannerLimit) ? storeSettings.bannerLimit : 8;
  value.mobileBreakpoint = data.has('mobileBreakpoint') ? Number(data.get('mobileBreakpoint')) : (Number.isInteger(storeSettings.mobileBreakpoint) ? storeSettings.mobileBreakpoint : 580);
  if (homeLayoutController) {
    const lv = homeLayoutController.getValue();
    value.homeSectionOrder = lv.homeSectionOrder;
    value.promoBlocks = lv.promoBlocks;
  } else {
    try { if (value.homeSectionOrderJson) value.homeSectionOrder = JSON.parse(String(value.homeSectionOrderJson)); } catch { }
    try { if (value.promoBlocksJson) value.promoBlocks = JSON.parse(String(value.promoBlocksJson)); } catch { }
  }
  delete value.homeSectionOrderJson;
  delete value.promoBlocksJson;
  try {
    const mod = cachedMods.reviewEditorResolved || await loadReviewEditorMod();
    value.reviewImages = mod.collectReviews(form);
  } catch (error) { setNotice(error.message, false); return; }
  if (value.reviewsVisible && !value.reviewImages.length) { setNotice('Add at least one review image or hide this section.', false); return; }
  if (safeStoreLink(value.announcementLink) !== value.announcementLink) { setNotice('Use a store link such as #shop or a valid HTTPS URL for the announcement link.', false); return; }
  if (value.bannerLink && safeStoreLink(value.bannerLink) !== value.bannerLink) { setNotice('Use a store link such as #artworks or a valid HTTPS URL for the banner button link.', false); return; }
  if (value.bannerArtistLink && safeStoreLink(value.bannerArtistLink) !== value.bannerArtistLink) { setNotice('Use a store link such as #artists or a valid HTTPS URL for the artist credit link.', false); return; }
  setSavingDisabled(true); setNotice('Saving banners…', false);
  try {
    await withSavingOverlay('Saving store settings…', async () => {
      const file = data.get('bannerFile');
      if (file?.size) value.bannerImage = await store.uploadImage(file, 'store-banner');
      else if (value.bannerImage && safeImage(value.bannerImage, '') !== value.bannerImage) throw new Error('Use an HTTPS image URL or choose an image file.');
      await store.saveSettings(normalizeSettings(value)); storeSettings = normalizeSettings(value);
      writeSavedSurfaceTextures(storeSettings);
      applyStoreBanners();
      writeAboutCache({ content: siteContent, products: visible(), artists: mergeArtistsWithProducts(artists, products, { includeHidden: false }), settings: storeSettings, isAdmin });
      settingsDirty = false;
      setNotice('Settings saved cleanly and live on hehe.cafe.', true);
      if ($('banner-preview')) $('banner-preview').innerHTML = bannerMarkup({ ...storeSettings, bannerVisible: true });
      settingsPreviewController?.update();
    });
  } catch (error) { setNotice(store.friendlyError(error), false); } finally { setSavingDisabled(false); }
}
async function showProductCustomizations(id) {
  if (!user || user.isAnonymous) return;
  const target = $(`request-custom-${id}`), request = (isAdmin && route().page === 'admin' ? requestList : accountState.requests).find(o => o.id === id); if (!target || !request) return;
  target.innerHTML = skeletonMarkup('rows', 'Loading product notes…');
  try {
    const entries = await store.loadCustomizations(id);
    const sections = [];
    for (const entry of entries) {
      const photos = [];
      for (const path of entry.images) {
        try { const url = await store.referenceImageURL(path); photos.push(`<a href="${e(url)}" target="_blank" rel="noopener"><img src="${e(url)}" alt="Customer reference image"></a>`); } catch { photos.push('<p class="small">Image could not load. Try again or check access to this request.</p>'); }
      }
      sections.push(`<section><h3>${e(request.items.find(item => item.productId === entry.productId)?.title || entry.productId)}</h3><p class="product-note-copy">${e(entry.note || 'Reference images only.')}</p><div class="reference-gallery">${photos.join('')}</div></section>`);
    }
    target.innerHTML = sections.join('') || '<p class="muted">No product notes or reference images were added.</p>';
  } catch (error) { target.textContent = store.friendlyError(error); }
}
function safeDestroyController(ctrl) {
  try {
    if (typeof ctrl === 'function') ctrl();
    else ctrl?.destroy?.();
  } catch { }
}
function destroyAdminControllers() {
  safeDestroyController(contentEditor); contentEditor = null;
  safeDestroyController(ordersMapController); ordersMapController = null;
  safeDestroyController(labelTemplateController); labelTemplateController = null;
  safeDestroyController(artistStudioController); artistStudioController = null;
  safeDestroyController(settingsPreviewController); settingsPreviewController = null;
  safeDestroyController(productsPreviewController); productsPreviewController = null;
  safeDestroyController(promosAdminController); promosAdminController = null;
  safeDestroyController(homeLayoutController); homeLayoutController = null;
  safeDestroyController(networkAnalyticsController); networkAnalyticsController = null;
  safeDestroyController(adminAccessController); adminAccessController = null;
  safeDestroyController(emailerStatusController); emailerStatusController = null;
  if (bannerPreviewObjectUrl) { URL.revokeObjectURL(bannerPreviewObjectUrl); bannerPreviewObjectUrl = ''; }
}
function hasUnsavedAdminChanges() {
  return Boolean(contentEditor?.isDirty?.() || labelTemplateController?.isDirty?.() || artistStudioController?.isDirty?.() || promosAdminController?.isDirty?.() || (adminTab === 'settings' && settingsDirty));
}
async function syncProductsPreview() {
  const host = $('admin-products-preview');
  const btn = document.querySelector('[data-action="toggle-products-preview"]');
  if (btn) btn.textContent = productsPreviewOpen ? 'Hide storefront preview' : 'Preview storefront 👁';
  if (!host) return;
  host.hidden = !productsPreviewOpen;
  if (!productsPreviewOpen) {
    productsPreviewController?.destroy(); productsPreviewController = null;
    host.innerHTML = '';
    return;
  }
  if (!productsPreviewController) {
    const gen = adminRenderGen;
    const { mountSitePreviewPanel } = await loadSitePreviewMod();
    if (gen !== adminRenderGen || !productsPreviewOpen || !host.isConnected) return;
    productsPreviewController = mountSitePreviewPanel(host, {
      getContent: () => siteContent,
      getProducts: () => products,
      getSettings: () => storeSettings,
      getHeader: () => document.querySelector('.site-header').outerHTML,
      getArtists: () => artists,
      initialPage: 'home',
      title: 'Live storefront preview',
      height: 460
    });
  } else {
    productsPreviewController.update();
  }
}
function confirmLeaveAdminTab() {
  if (!hasUnsavedAdminChanges()) return true;
  return window.confirm('You have unsaved changes in this tab. Leave without saving?');
}
function updateAdminOrdersBadge() {
  const badge = $('admin-orders-badge');
  if (!badge) return;
  const count = countActionableOrders(requestList);
  badge.textContent = count;
  badge.hidden = !count;
}
function renderAdmin() {
  if (authLoading) { $('main').innerHTML = pageSkeleton('admin'); return; }
  if (!isAdmin) { renderAccount(); return; }
  const routeId = route().id;
  if (routeId) {
    const resolved = normalizeAdminTab(routeId);
    adminTab = resolved.tab;
    if (resolved.policyTab) activePolicyTab = resolved.policyTab;
  }
  destroyAdminControllers();
  if (!requestsLoaded) void fetchRequests();
  const existingNav = document.querySelector('.admin-layout .admin-nav');
  if (existingNav && $('admin-content')) {
    existingNav.querySelectorAll('.admin-tab[data-tab]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === adminTab);
    });
    updateAdminOrdersBadge();
    const activeBtn = existingNav.querySelector('.admin-tab.active');
    if (activeBtn) {
      const left = activeBtn.offsetLeft, right = left + activeBtn.offsetWidth;
      if (left < existingNav.scrollLeft) existingNav.scrollLeft = Math.max(0, left - 12);
      else if (right > existingNav.scrollLeft + existingNav.clientWidth) existingNav.scrollLeft = right - existingNav.clientWidth + 12;
    }
    renderAdminContent();
    return;
  }
  $('main').innerHTML = `<div class="wide-container admin-layout">${adminSidebarMarkup({ activeTab: adminTab, actionableCount: countActionableOrders(requestList), user, logoutHtml: logoutMarkup() })}<section class="admin-main" id="admin-content"></section></div>`; renderAdminContent(); mountLogout();
  document.querySelector('.admin-layout .admin-tab.active')?.scrollIntoView({ behavior: 'instant', inline: 'center', block: 'nearest' });
}
async function renderAdminContent() {
  if (deferPageRender(render)) return;
  if (!$('admin-content')) { render(); return; }
  destroyAdminControllers();
  const gen = ++adminRenderGen;
  const host = $('admin-content');
  const guard = () => gen === adminRenderGen && route().page === 'admin' && host.isConnected;
  try {
  if (adminTab === 'sales') {
    host.innerHTML = skeletonMarkup('cards', 'Loading sales analytics…');
    const { mountSalesDashboard } = await loadSalesMod();
    if (!guard()) return;
    mountSalesDashboard(host, { load: store.loadSales, getProducts: () => products });
  } else if (adminTab === 'analytics') {
    host.innerHTML = skeletonMarkup('cards', 'Loading traffic & health…');
    const [{ mountNetworkAnalyticsPanel }, { mountTrafficGlobe, resolveLocationCoords }] = await Promise.all([
      loadNetworkAnalyticsMod(),
      loadTrafficGlobeMod()
    ]);
    if (!guard()) return;
    networkAnalyticsController = mountNetworkAnalyticsPanel(host, {
      loadTraffic: opts => store.callBackend('managerSiteTraffic', opts),
      loadHealth: opts => store.loadSystemHealth(opts),
      callBackend: (name, data) => store.callBackend(name, data),
      mountGlobeFn: mountTrafficGlobe,
      resolveCoordsFn: resolveLocationCoords,
      onOpenHeatmap: () => { navigateTo('home?heatmap=1'); }
    });
  } else if (adminTab === 'emailer') {
    host.innerHTML = skeletonMarkup('rows', 'Loading emailer & delivery queue…');
    const { mountEmailerStatusTab } = await loadEmailerStatusMod();
    if (!guard()) return;
    emailerStatusController = mountEmailerStatusTab(host, {
      load: opts => store.loadEmailStatus(opts),
      onOpenOrder: orderId => {
        highlightedOrderId = orderId;
        expandedOrderIds.add(orderId);
        orderSearch = '';
        orderStatusFilter = 'all';
        adminTab = 'requests';
        navigateTo('admin/requests');
      }
    });
  } else if (adminTab === 'access') {
    host.innerHTML = skeletonMarkup('form', 'Loading team access…');
    const { mountAdminAccessTab } = await loadAdminAccessMod();
    if (!guard()) return;
    adminAccessController = mountAdminAccessTab(host, {
      load: () => store.loadAdminAccess(),
      save: payload => store.saveAdminAccess(payload),
      toast: msg => toast(msg)
    });
  } else if (adminTab === 'promos') {
    host.innerHTML = skeletonMarkup('cards', 'Loading promos & bundles…');
    const { mountPromosAdmin } = await loadPromosAdminMod();
    if (!guard()) return;
    promosAdminController = mountPromosAdmin(host, {
      getPromos: () => storePromos,
      onSavePromos: async next => {
        const updated = normalizePromos(next);
        await withSavingOverlay('Saving promos & bundles…', () => store.savePromos(updated));
        storePromos = updated;
      }
    });
  } else if (adminTab === 'backup') {
    host.innerHTML = skeletonMarkup('cards', 'Loading backup & restore…');
    const { mountBackupExport } = await loadBackupExportMod();
    if (!guard()) return;
    mountBackupExport(host, {
      getSnapshot: async () => {
        const [ordersRes, salesRes] = await Promise.allSettled([
          requestsLoaded ? Promise.resolve(requestList) : store.loadRequests(),
          store.loadSales()
        ]);
        if (ordersRes.status === 'fulfilled') {
          requestList = ordersRes.value;
          requestsLoaded = true;
        }
        return {
          products,
          artists,
          content: siteContent,
          settings: storeSettings,
          promos: storePromos,
          orders: ordersRes.status === 'fulfilled' ? ordersRes.value : requestList,
          sales: salesRes.status === 'fulfilled' ? salesRes.value : []
        };
      },
      onRestore: async (kind, payload) => {
        if (kind === 'content') {
          const normalized = normalizeContent(payload);
          await withSavingOverlay('Restoring storefront copy…', () => store.saveContent(normalized));
          siteContent = normalized;
          refreshStoreContent();
        } else if (kind === 'settings') {
          const normalized = normalizeSettings(payload);
          await withSavingOverlay('Restoring homepage & banners…', () => store.saveSettings(normalized));
          storeSettings = normalized;
          applyStoreBanners();
        } else if (kind === 'artists') {
          const normalized = normalizeArtists(payload);
          await withSavingOverlay('Restoring artist pages…', () => store.saveArtists(normalized));
          artists = normalized;
        } else if (kind === 'promos') {
          const normalized = normalizePromos(payload);
          await withSavingOverlay('Restoring promos & bundles…', () => store.savePromos(normalized));
          storePromos = normalized;
        } else {
          throw new Error('Unsupported backup section.');
        }
      }
    });
  } else if (adminTab === 'labels') {
    host.innerHTML = skeletonMarkup('form', 'Loading label studio…');
    const { mountLabelTemplate } = await loadLabelsMod();
    if (!guard()) return;
    labelTemplateController = mountLabelTemplate(host, { load: store.loadLabel, save: store.saveLabel });
  } else if (adminTab === 'artists') {
    host.innerHTML = skeletonMarkup('cards', 'Loading artist studio…');
    const { mountArtistStudio } = await loadArtistStudioMod();
    if (!guard()) return;
    artistStudioController = mountArtistStudio(host, {
      getArtists: () => artists,
      getProducts: () => products,
      getContent: () => siteContent,
      getSettings: () => storeSettings,
      getHeader: () => document.querySelector('.site-header').outerHTML,
      onUpload: file => store.uploadImage(file, 'artists'),
      onSaveArtists: async next => {
        const updated = normalizeArtists(next);
        await withSavingOverlay('Saving artist pages…', () => store.saveArtists(updated));
        artists = updated;
      }
    });
  } else if (adminTab === 'orders-map') {
    host.innerHTML = skeletonMarkup('cards', 'Loading delivery map…');
    const [{ mountOrdersMap }, { openLabel }] = await Promise.all([
      loadOrdersMapMod(),
      loadLabelsMod()
    ]);
    if (!guard()) return;
    ordersMapController = mountOrdersMap(host, {
      getOrders: async (force = false) => { if (force || !requestsLoaded) await fetchRequests(); return requestList; },
      onPrintLabel: request => openLabel(request, { load: store.loadLabel, save: store.saveLabel, thermalPrinter, onPrinted: ids => markOrdersPrinted(ids) }),
      onViewOrder: orderId => {
        highlightedOrderId = orderId;
        expandedOrderIds.add(orderId);
        orderSearch = '';
        orderStatusFilter = 'all';
        adminTab = 'requests';
        navigateTo('admin/requests');
      }
    });
  } else if (adminTab === 'products') {
    if (!catalogReady) { host.innerHTML = `<div class="admin-title"><h1>Your artworks</h1></div>${catalogError ? catalogErrorMarkup() : skeletonMarkup('table', 'Loading artworks…')}`; return; }
    const activeSort = storeSettings.artworkSort || 'manual';
    const btnMode = storeSettings.cartButtonMode || 'black';
    const bannerLimit = Number.isInteger(storeSettings.bannerLimit) ? storeSettings.bannerLimit : 8;
    const mobileBp = Number.isInteger(storeSettings.mobileBreakpoint) ? storeSettings.mobileBreakpoint : 580;
    const limitOptions = [[3, '3 artworks'], [5, '5 artworks'], [8, '8 artworks (default)'], [10, '10 artworks'], [12, '12 artworks'], [15, '15 artworks'], [20, '20 artworks'], [0, 'No limit (all banner pieces)']];
    host.innerHTML = `<div class="admin-title"><div><h1>Your artworks</h1><p>Manage your artworks, homepage &amp; banner visibility, stock, pricing and display order.</p></div><div class="admin-title-actions"><button type="button" class="button outline small" data-action="toggle-products-preview">${productsPreviewOpen ? 'Hide storefront preview' : 'Preview storefront 👁'}</button><button class="button" data-action="new-product">+ Add artwork</button></div></div><div class="stats-grid"><div class="stat"><span>Total artworks</span><strong id="admin-total-count">${products.length}</strong></div><div class="stat"><span>Published</span><strong id="admin-published-count">${products.filter(p => p.visible).length}</strong></div><div class="stat"><span>Sold out</span><strong id="admin-sold-count">${products.filter(p => !p.stock).length}</strong></div></div><div id="admin-products-preview" class="products-preview-panel" ${productsPreviewOpen ? '' : 'hidden'}></div><div class="admin-filters"><input id="admin-search" aria-label="Search admin products" placeholder="Search artworks by title, artist or SKU…" value="${e(adminSearch)}"><label class="admin-sort-control"><span>Storefront order</span><select id="admin-artwork-sort" aria-label="Storefront artwork display order">${ARTWORK_SORT_MODES.map(([val, label]) => `<option value="${e(val)}" ${activeSort === val ? 'selected' : ''}>${e(label)}</option>`).join('')}</select></label><label class="admin-sort-control"><span>Add to cart buttons</span><select id="admin-cart-btn-mode" aria-label="Add to cart button style"><option value="black" ${btnMode === 'black' ? 'selected' : ''}>Black buttons (default)</option><option value="artwork" ${btnMode === 'artwork' ? 'selected' : ''}>Match artwork color</option></select></label><label class="admin-sort-control"><span>Banner limit</span><select id="admin-banner-limit" aria-label="Maximum artworks shown in banner">${limitOptions.map(([val, label]) => `<option value="${val}" ${bannerLimit === val ? 'selected' : ''}>${e(label)}</option>`).join('')}</select></label><label class="admin-sort-control"><span>Mobile 1-per-row size</span><select id="admin-mobile-breakpoint" aria-label="Mobile 1-per-row screen size threshold">${MOBILE_BREAKPOINT_OPTIONS.map(([val, label]) => `<option value="${val}" ${mobileBp === val ? 'selected' : ''}>${e(label)}</option>`).join('')}</select></label></div><div id="admin-product-table"></div>`; renderAdminTable(); void syncProductsPreview();
    if (isMasterAdmin) {
      $('admin-product-table').insertAdjacentHTML('beforebegin', `<section class="master-storage-panel"><div><span class="master-admin-pill">Master Admin</span><h2>Artwork image storage</h2><p>Firebase inline storage remains active until you switch to Freeimage.host (configure FREEIMAGE_API_KEY on the Worker first). Existing photos keep their links.</p></div><label class="admin-sort-control"><span>New artwork photos</span><select id="admin-image-storage" aria-label="Artwork image storage provider"><option value="firebase" ${storeSettings.productImageStorage === 'firebase' ? 'selected' : ''}>Firebase (current)</option><option value="freeimage" ${storeSettings.productImageStorage === 'freeimage' ? 'selected' : ''}>Freeimage.host</option></select></label></section>`);
    }
  } else if (adminTab === 'requests') {
    host.innerHTML = `<div class="admin-title"><div><h1>Orders & requests</h1><p>Search, filter, update fulfilment, add India Post tracking, print thermal/A4 labels, and process refunds. Shipping is ₹${SHIPPING_CHARGE} per item.</p></div><div class="admin-title-actions">${isMasterAdmin ? '<span class="master-admin-pill">Master Admin</span>' : ''}<button class="button outline small" data-action="refresh-requests">Refresh</button></div></div><div id="requests-shell">${requestsLoaded ? '' : skeletonMarkup('rows', 'Loading requests…')}</div>`;
    if (requestsLoaded) renderRequests(); else fetchRequests();
  } else if (adminTab === 'reviews') {
    renderAdminReviewsTab();
  } else if (adminTab === 'audit') {
    renderAdminAuditTab();
  } else if (adminTab === 'policies') {
    if (!contentReady && !contentError) { host.innerHTML = skeletonMarkup('editor', 'Loading your published pages…'); return; }
    host.innerHTML = `<div class="admin-title"><div><h1>Pages &amp; policies</h1><p>Edit your contact page, About page visibility, wordmark styling, and store policies from one place.</p></div></div><section class="admin-quick-controls-card"><div class="admin-quick-toggles"><label class="visibility-toggle admin-about-toggle"><input type="checkbox" id="admin-toggle-about-page" ${storeSettings.aboutVisible ? 'checked' : ''}><span>Show "About hehe.cafe" page &amp; menu links on storefront</span></label><label class="visibility-toggle admin-about-toggle"><input type="checkbox" id="admin-toggle-about-admin-only" ${storeSettings.aboutAdminOnly ? 'checked' : ''}><span>Show "About hehe.cafe" page only to admins</span></label><label class="visibility-toggle admin-about-toggle"><input type="checkbox" id="admin-toggle-story-section" ${storeSettings.storyVisible !== false ? 'checked' : ''}><span>Show "Welcome to hehe.cafe" story section on homepage</span></label><label class="visibility-toggle admin-about-toggle"><input type="checkbox" id="admin-toggle-rolling-brand" ${storeSettings.rollingBrandEnabled !== false ? 'checked' : ''}><span>Roll "hehe" across Indian languages (off = normal hehe.cafe only)</span></label></div>${rollingAreasControlMarkup({ areas: storeSettings.rollingBrandAreas, enabled: storeSettings.rollingBrandEnabled !== false, idPrefix: 'admin-roll-area', instant: true })}${heheColorControlMarkup({ color: storeSettings.heheColor || '', inputName: '', idPrefix: 'admin-hehe-color', instant: true })}</section>${policySubnavMarkup(activePolicyTab)}<div id="admin-policy-editor"></div>`;
    const { mountContentEditor } = await loadContentEditorMod();
    if (!guard() || !$('admin-policy-editor')) return;
    contentEditor = mountContentEditor($('admin-policy-editor'), siteContent, {
      pageOnly: activePolicyTab,
      draft: contentDraft, loadError: contentError, products: () => products, settings: () => storeSettings, header: () => document.querySelector('.site-header').outerHTML, artists: () => artists,
      onDraft: value => { contentDraft = value; },
      onUpload: file => store.uploadImage(file, 'store-content'),
      onPublish: async value => { if (!isAdmin) throw new Error('Sign in with an administrator account to publish.'); try { await store.saveContent(value); } catch (error) { throw new Error(store.friendlyError(error)); } siteContent = normalizeContent(value); refreshStoreContent(); }
    });
  } else if (adminTab === 'content') {
    if (!contentReady && !contentError) { host.innerHTML = skeletonMarkup('editor', 'Loading your published pages…'); return; }
    host.innerHTML = skeletonMarkup('editor', 'Loading storefront editor…');
    const { mountContentEditor } = await loadContentEditorMod();
    if (!guard()) return;
    contentEditor = mountContentEditor(host, siteContent, {
      pageOnly: '',
      draft: contentDraft, loadError: contentError, products: () => products, settings: () => storeSettings, header: () => document.querySelector('.site-header').outerHTML, artists: () => artists,
      onDraft: value => { contentDraft = value; },
      onUpload: file => store.uploadImage(file, 'store-content'),
      onPublish: async value => { if (!isAdmin) throw new Error('Sign in with an administrator account to publish.'); try { await store.saveContent(value); } catch (error) { throw new Error(store.friendlyError(error)); } siteContent = normalizeContent(value); refreshStoreContent(); }
    });
  } else {
    if (!settingsReady) { host.innerHTML = settingsError ? `<p class="notice" role="alert">${e(settingsError)}</p>` : skeletonMarkup('form', 'Loading store settings…'); return; }
    settingsDirty = false;
    host.innerHTML = `<div class="admin-title"><div><h1>Homepage &amp; banners</h1><p>Edit hero banner, back attachments, DIY Paint Kits, homepage layout, announcement bar, and customer reviews with a live preview.</p></div></div>${settingsToolbarMarkup(storeSettings)}<div class="ce-mobile-view-switch" role="tablist" aria-label="Switch settings view"><button type="button" class="is-active" data-ce-mobile-view="edit" role="tab" aria-selected="true">Settings</button><button type="button" data-ce-mobile-view="preview" role="tab" aria-selected="false">Live preview</button></div><div class="content-workspace settings-workspace">${settingsForm(storeSettings)}<div id="settings-live-preview"></div></div>`;
    const [{ mountReviewEditor }, { mountSitePreviewPanel }, { mountHomeLayoutEditor }, { flashControl }] = await Promise.all([
      loadReviewEditorMod(),
      loadSitePreviewMod(),
      loadHomeLayoutMod(),
      loadInlineEditMod()
    ]);
    if (!guard() || !$('settings-live-preview')) return;
    mountReviewEditor(host, storeSettings.reviewImages);
    const resolveBannerCtrl = id => {
      const f = $('banner-form');
      if (!f || !id) return null;
      if (id.startsWith('promo:')) {
        const [, pid, key] = id.split(':');
        return $('home-layout-editor-slot')?.querySelector(`[data-promo-id="${CSS.escape(pid)}"][data-promo-field="${CSS.escape(key)}"]`) || null;
      }
      if (id.startsWith('settings:')) return f.elements[id.slice(9)] || null;
      return f.elements[id] || null;
    };
    const revealBannerCtrl = id => {
      const ctrl = resolveBannerCtrl(id);
      const card = ctrl?.closest?.('.settings-acc-card');
      if (card) { card.hidden = false; card.open = true; }
      return ctrl;
    };
    const syncBannerInline = (id, text) => {
      const f = $('banner-form');
      if (!f || !id) return;
      if (id.startsWith('promo:')) {
        const [, pid, key] = id.split(':');
        homeLayoutController?.setBlockField?.(pid, key, text);
        return;
      }
      const fieldName = id.startsWith('settings:') ? id.slice(9) : id;
      const ctrl = f.elements[fieldName];
      if (ctrl && ctrl.value !== text) ctrl.value = text;
      settingsDirty = true;
    };
    const bannerInlineTargets = () => {
      const d = draftSettingsFromForm();
      const list = [
        { id: 'settings:announcementText', selector: '.announcement .announcement-text, .announcement', kinds: ['home'], max: 160, value: d.announcementText || '' },
        { id: 'settings:bannerEyebrow', selector: '.hero-banner-eyebrow', kinds: ['home'], max: 80, value: d.bannerEyebrow || '' },
        { id: 'settings:bannerTitle', selector: '.hero-banner-heading', kinds: ['home'], max: 100, value: d.bannerTitle || '' },
        { id: 'settings:bannerText', selector: '.hero-banner-subtext', kinds: ['home'], multiline: true, max: 400, value: d.bannerText || '' },
        { id: 'settings:bannerArtistLabel', selector: '.hero-banner-artist', kinds: ['home'], max: 160, allowMismatch: true },
        { id: 'settings:bannerButton', selector: '.hero-banner-cta .hero-cta-label', kinds: ['home'], max: 50, allowMismatch: true }
      ];
      for (const b of d.promoBlocks || []) {
        if (!b?.id || b.enabled === false) continue;
        const base = `[data-promo-block="${b.id}"]`;
        if (b.eyebrow) list.push({ id: `promo:${b.id}:eyebrow`, selector: `${base} .promo-block-copy .eyebrow`, kinds: ['home'], max: 80, value: b.eyebrow });
        if (b.heading) list.push({ id: `promo:${b.id}:heading`, selector: `${base} .promo-block-copy h2`, kinds: ['home'], max: 120, value: b.heading });
        if (b.body) list.push({ id: `promo:${b.id}:body`, selector: `${base} .promo-block-body`, kinds: ['home'], multiline: true, max: 600, value: b.body });
        if (b.buttonLabel) list.push({ id: `promo:${b.id}:buttonLabel`, selector: `${base} .promo-cta-label`, kinds: ['home'], max: 50, value: b.buttonLabel });
      }
      list.push(
        { id: 'goto:catalog', selector: '.home-artworks-section .home-intro h2, .home-artworks-section .home-intro .eyebrow', kinds: ['home'], type: 'goto', tab: 'content', tabLabel: 'Storefront editor', label: 'Catalogue headings' },
        { id: 'goto:story', selector: '.story-block', kinds: ['home'], type: 'goto', tab: 'content', tabLabel: 'Storefront editor', label: 'The story section' },
        { id: 'goto:footer', selector: '#footer', kinds: ['home'], type: 'goto', tab: 'content', tabLabel: 'Storefront editor', label: 'The footer' },
        { id: 'goto:products', selector: '.product-card', kinds: ['home'], type: 'goto', tab: 'products', tabLabel: 'Your artworks', label: 'Artwork cards' }
      );
      return list;
    };
    settingsPreviewController = mountSitePreviewPanel($('settings-live-preview'), {
      getContent: () => siteContent,
      getProducts: () => products,
      getSettings: draftSettingsFromForm,
      getHeader: () => document.querySelector('.site-header').outerHTML,
      getArtists: () => artists,
      initialPage: 'home',
      title: 'Live homepage preview',
      height: 580,
      inlineTargets: bannerInlineTargets,
      onInlineStart: t => flashControl(revealBannerCtrl(t.id)),
      onInlineInput: (t, text) => syncBannerInline(t.id, text),
      onInlineCommit: (t, text) => syncBannerInline(t.id, text),
      onInlinePick: t => {
        if (t.tab) {
          const notice = $('banner-notice');
          if (notice) {
            const link = document.createElement('a'); link.className = 'text-link'; link.href = `/admin/${t.tab}`; link.textContent = t.tabLabel;
            notice.classList.remove('is-success');
            notice.replaceChildren(document.createTextNode(`${t.label} is edited in `), link, document.createTextNode('.'));
          }
          return;
        }
        flashControl(revealBannerCtrl(t.id), { focus: true });
      }
    });
    const layoutSlot = $('home-layout-editor-slot');
    if (layoutSlot) {
      homeLayoutController = mountHomeLayoutEditor(layoutSlot, {
        initialOrder: storeSettings.homeSectionOrder,
        initialBlocks: storeSettings.promoBlocks,
        onUpload: file => store.uploadImage(file, 'store-promo'),
        onChange: ({ homeSectionOrder, promoBlocks }) => {
          const f = $('banner-form');
          if (f?.elements.homeSectionOrderJson) f.elements.homeSectionOrderJson.value = JSON.stringify(homeSectionOrder);
          if (f?.elements.promoBlocksJson) f.elements.promoBlocksJson.value = JSON.stringify(promoBlocks);
          settingsDirty = true;
          settingsPreviewController?.update();
        },
        onHighlight: selector => {
          settingsPreviewController?.highlight?.(selector, { page: 'home' });
        }
      });
    }
    const bannerFormEl = $('banner-form');
    if (bannerFormEl) {
      const highlightBannerControl = el => {
        if (!el || el.closest('#home-layout-editor-slot')) return;
        const name = el.name || '';
        const map = {
          announcementVisible: '.announcement',
          announcementText: '.announcement',
          announcementLink: '.announcement',
          bannerVisible: '[data-hero-banner]',
          bannerImage: '[data-hero-banner]',
          bannerFile: '[data-hero-banner]',
          bannerEyebrow: '.hero-banner-eyebrow || .hero-text-plate',
          bannerTitle: '.hero-banner-heading || .hero-text-plate',
          bannerText: '.hero-banner-subtext || .hero-text-plate',
          bannerShowArtist: '.hero-banner-artist || .hero-text-plate',
          bannerArtistLabel: '.hero-banner-artist || .hero-text-plate',
          bannerArtistLink: '.hero-banner-artist || .hero-text-plate',
          bannerButtonVisible: '.hero-banner-cta || [data-hero-banner]',
          bannerButton: '.hero-banner-cta || [data-hero-banner]',
          bannerLink: '.hero-banner-cta || [data-hero-banner]',
          bannerButtonStyle: '.hero-banner-cta || [data-hero-banner]',
          bannerButtonPosition: '.hero-banner-cta || [data-hero-banner]',
          bannerButtonOffsetX: '.hero-banner-cta || [data-hero-banner]',
          bannerButtonOffsetY: '.hero-banner-cta || [data-hero-banner]',
          reviewsVisible: '#reviews || .reviews-section'
        };
        const sel = el.closest('[data-action="pick-banner-cta-pos"],[data-action="pick-banner-cta-style"],[data-action="reset-banner-cta-pos"]')
          ? '.hero-banner-cta || [data-hero-banner]'
          : (el.closest('.review-editor-card,#review-editor-list,[data-review-slot]') ? '#reviews || .reviews-section' : map[name]);
        if (sel) settingsPreviewController?.highlight?.(sel, { page: 'home' });
      };
      bannerFormEl.addEventListener('focusin', ev => {
        const ctrl = ev.target.closest('input,textarea,select');
        if (ctrl) highlightBannerControl(ctrl);
      });
      bannerFormEl.addEventListener('click', ev => {
        if (ev.target.closest('summary, select, option')) return;
        const ctrl = ev.target.closest('[data-action="pick-banner-cta-pos"],[data-action="pick-banner-cta-style"],[data-action="reset-banner-cta-pos"],input[type=checkbox],input[type=file]');
        if (ctrl) {
          highlightBannerControl(ctrl);
          setTimeout(() => { if ($('banner-form')) settingsPreviewController?.update(); }, 60);
        }
      });
      const adminRoot = $('admin-content');
      const settingsWs = adminRoot.querySelector('.settings-workspace');
      adminRoot.querySelectorAll('[data-ce-mobile-view]').forEach(btn => {
        btn.addEventListener('click', () => {
          const showPreview = btn.dataset.ceMobileView === 'preview';
          settingsWs?.classList.toggle('is-mobile-preview', showPreview);
          adminRoot.querySelectorAll('[data-ce-mobile-view]').forEach(b => {
            const on = b === btn;
            b.classList.toggle('is-active', on);
            b.setAttribute('aria-selected', String(on));
          });
          if (showPreview) settingsPreviewController?.update?.();
        });
      });
      const syncSettingsHeadings = () => {
        bannerFormEl.querySelectorAll('[data-settings-heading]').forEach(hd => {
          const grp = hd.dataset.settingsHeading;
          const anyVisible = [...bannerFormEl.querySelectorAll(`.settings-acc-card[data-settings-cat-group="${CSS.escape(grp)}"]`)].some(c => !c.hidden);
          hd.hidden = !anyVisible;
        });
      };
      const applySettingsCat = (catKey = 'all', { openMatch = true } = {}) => {
        adminRoot.querySelectorAll('[data-settings-cat]').forEach(btn => btn.classList.toggle('is-active', btn.dataset.settingsCat === catKey));
        const cards = [...bannerFormEl.querySelectorAll('.settings-acc-card')];
        if (catKey === 'all') {
          cards.forEach(card => {
            card.hidden = false;
            card.removeAttribute('name');
          });
          syncSettingsHeadings();
          return;
        }
        cards.forEach(card => {
          const match = card.dataset.settingsSec === catKey;
          card.hidden = !match;
          if (match && openMatch) card.open = true;
        });
        syncSettingsHeadings();
      };
      const settingsSearch = adminRoot.querySelector('[data-settings-search]');
      if (settingsSearch) {
        settingsSearch.addEventListener('input', () => {
          const q = settingsSearch.value.trim().toLowerCase();
          adminRoot.querySelectorAll('[data-settings-cat]').forEach(btn => btn.classList.toggle('is-active', btn.dataset.settingsCat === 'all'));
          if (!q) {
            bannerFormEl.querySelectorAll('.settings-acc-card').forEach(c => { c.open = false; });
            applySettingsCat('all');
            return;
          }
          bannerFormEl.querySelectorAll('.settings-acc-card').forEach(card => {
            card.removeAttribute('name');
            const meta = `${card.dataset.settingsKeywords || ''} ${card.querySelector('.settings-acc-sum')?.textContent || ''}`.toLowerCase();
            const hit = meta.includes(q);
            card.hidden = !hit;
            if (hit) card.open = true;
          });
          syncSettingsHeadings();
        });
      }
      adminRoot.querySelectorAll('[data-settings-cat]').forEach(btn => {
        btn.addEventListener('click', () => {
          if (settingsSearch) settingsSearch.value = '';
          applySettingsCat(btn.dataset.settingsCat || 'all', { focus: true });
        });
      });
      bannerFormEl._inlineImages = {};
      if (isInlineImage(storeSettings.bannerImage)) bannerFormEl._inlineImages.bannerImage = storeSettings.bannerImage;
      if (isInlineImage(storeSettings.diyKit?.image)) bannerFormEl._inlineImages.diyKitImage = storeSettings.diyKit.image;
      if (isInlineImage(storeSettings.pageTextureImage)) bannerFormEl._inlineImages.pageTextureImage = storeSettings.pageTextureImage;
      if (isInlineImage(storeSettings.navbarTextureImage)) bannerFormEl._inlineImages.navbarTextureImage = storeSettings.navbarTextureImage;
      for (const opt of normalizeBackAttachments(storeSettings.backAttachmentOptions)) {
        if (isInlineImage(opt.image)) bannerFormEl._inlineImages[`attach_${opt.id}_image`] = opt.image;
      }
      bannerFormEl.addEventListener('change', async ev => {
        const up = ev.target?.closest?.('input[data-settings-upload]');
        if (up) {
          const target = up.dataset.settingsUpload, file = up.files?.[0];
          if (!target || !file) return;
          const statusEl = bannerFormEl.querySelector(`[data-upload-status="${CSS.escape(target)}"]`);
          if (statusEl) { statusEl.classList.remove('is-error'); statusEl.textContent = 'Preparing photo…'; }
          try {
            const url = await store.uploadImage(file, 'store-settings');
            if (!bannerFormEl.isConnected) return;
            bannerFormEl._inlineImages[target] = url;
            const urlInput = bannerFormEl.elements[target];
            if (urlInput) {
              urlInput.value = '';
              urlInput.dataset.savedImage = 'true';
              urlInput.placeholder = 'Uploaded photo ready · click Save settings to publish';
            }
            bannerFormEl.querySelectorAll(`[data-image-preview="${CSS.escape(target)}"]`).forEach(img => { img.src = url; });
            if (statusEl) statusEl.textContent = 'Photo ready · click Save';
            settingsDirty = true;
            if (target === 'pageTextureImage' || target === 'navbarTextureImage') {
              const draftTex = draftSettingsFromForm();
              storeSettings = normalizeSettings({ ...storeSettings, pageTextureMode: draftTex.pageTextureMode, navbarTextureMode: draftTex.navbarTextureMode, pageTextureImage: draftTex.pageTextureImage, navbarTextureImage: draftTex.navbarTextureImage });
              writeSavedSurfaceTextures(storeSettings);
              applySurfaceTextures(storeSettings);
            }
            settingsPreviewController?.update();
          } catch (err) {
            if (statusEl) { statusEl.classList.add('is-error'); statusEl.textContent = err?.message || 'Could not upload photo.'; }
          } finally { up.value = ''; }
          return;
        }
        const cb = ev.target;
        if (cb?.type !== 'checkbox') return;
        const card = cb.closest('.settings-acc-card');
        const pillEl = card?.querySelector('.settings-status-pill');
        if (pillEl && ['bannerVisible', 'backAttachmentsEnabled', 'diyKitEnabled', 'announcementVisible', 'reviewsVisible'].includes(cb.name)) {
          pillEl.textContent = cb.checked ? 'ON' : 'OFF';
          pillEl.classList.toggle('is-on', cb.checked);
          pillEl.classList.toggle('is-off', !cb.checked);
        }
        if (cb.name === 'backAttachmentsEnabled') {
          const chip = adminRoot.querySelector('[data-settings-cat="attachments"]');
          if (chip) chip.textContent = `Back attachments${cb.checked ? ' · ON' : ''}`;
        } else if (cb.name === 'diyKitEnabled') {
          const chip = adminRoot.querySelector('[data-settings-cat="diy"]');
          if (chip) chip.textContent = `DIY Paint Kit${cb.checked ? ' · ON' : ''}`;
        }
      });
      bannerFormEl.addEventListener('input', ev => {
        const urlInput = ev.target?.closest?.('input[data-image-url]');
        if (!urlInput) return;
        const target = urlInput.dataset.imageUrl, val = urlInput.value.trim();
        if (!target) return;
        delete bannerFormEl._inlineImages[target];
        urlInput.dataset.savedImage = 'false';
        const statusEl = bannerFormEl.querySelector(`[data-upload-status="${CSS.escape(target)}"]`);
        if (statusEl) { statusEl.classList.remove('is-error'); statusEl.textContent = ''; }
        if (/^(?:https:\/\/|assets\/)/i.test(val)) {
          bannerFormEl.querySelectorAll(`[data-image-preview="${CSS.escape(target)}"]`).forEach(img => { img.src = val; });
          if (target === 'pageTextureImage' || target === 'navbarTextureImage') {
            const draftTex = draftSettingsFromForm();
            storeSettings = normalizeSettings({ ...storeSettings, pageTextureMode: draftTex.pageTextureMode, navbarTextureMode: draftTex.navbarTextureMode, pageTextureImage: draftTex.pageTextureImage, navbarTextureImage: draftTex.navbarTextureImage });
            writeSavedSurfaceTextures(storeSettings);
            applySurfaceTextures(storeSettings);
            settingsDirty = true;
            settingsPreviewController?.update();
          }
        }
      });
      bannerFormEl.addEventListener('click', ev => {
        const resetBtn = ev.target?.closest?.('[data-settings-image-reset]');
        if (!resetBtn) return;
        const target = resetBtn.dataset.settingsImageReset;
        if (!target) return;
        delete bannerFormEl._inlineImages[target];
        const urlInput = bannerFormEl.elements[target];
        const defImg = urlInput?.dataset?.defaultImage || '';
        if (urlInput) {
          urlInput.value = defImg;
          urlInput.dataset.savedImage = 'false';
        }
        if (defImg) bannerFormEl.querySelectorAll(`[data-image-preview="${CSS.escape(target)}"]`).forEach(img => { img.src = defImg; });
        const statusEl = bannerFormEl.querySelector(`[data-upload-status="${CSS.escape(target)}"]`);
        if (statusEl) { statusEl.classList.remove('is-error'); statusEl.textContent = 'Default restored'; }
        settingsDirty = true;
        const draftTex = draftSettingsFromForm();
        storeSettings = normalizeSettings({ ...storeSettings, pageTextureMode: draftTex.pageTextureMode, navbarTextureMode: draftTex.navbarTextureMode, pageTextureImage: draftTex.pageTextureImage, navbarTextureImage: draftTex.navbarTextureImage });
        writeSavedSurfaceTextures(storeSettings);
        applySurfaceTextures(storeSettings);
        const texPill = bannerFormEl.querySelector('[data-texture-status-pill]');
        if (texPill) texPill.textContent = storeSettings.navbarTextureMode === 'frosty' ? 'Frosty nav' : storeSettings.navbarTextureMode === 'texture' ? 'Textured nav' : 'Flat nav';
        settingsPreviewController?.update();
      });
      bannerFormEl.addEventListener('change', ev => {
        if (['pageTextureMode', 'navbarTextureMode', 'pageTextureImage', 'navbarTextureImage'].includes(ev.target?.name)) {
          const draftTex = draftSettingsFromForm();
          storeSettings = normalizeSettings({ ...storeSettings, pageTextureMode: draftTex.pageTextureMode, navbarTextureMode: draftTex.navbarTextureMode, pageTextureImage: draftTex.pageTextureImage, navbarTextureImage: draftTex.navbarTextureImage });
          writeSavedSurfaceTextures(storeSettings);
          applySurfaceTextures(storeSettings);
          const texPill = bannerFormEl.querySelector('[data-texture-status-pill]');
          if (texPill) texPill.textContent = storeSettings.navbarTextureMode === 'frosty' ? 'Frosty nav' : storeSettings.navbarTextureMode === 'texture' ? 'Textured nav' : 'Flat nav';
          settingsDirty = true;
          settingsPreviewController?.update();
        }
      });
      const reqSec = new URLSearchParams((location.search || '') + '&' + (location.hash.split('?')[1] || '')).get('sec');
      if (reqSec && bannerFormEl.querySelector(`.settings-acc-card[data-settings-sec="${CSS.escape(reqSec)}"]`)) {
        applySettingsCat(reqSec, { focus: true });
      }
    }
  }
  } catch (error) {
    if (!guard()) return;
    host.innerHTML = `<div class="empty-state"><h2>Could not load this admin section</h2><p class="small muted">${e(store.friendlyError(error))}</p><button type="button" class="button outline small" data-action="admin-tab" data-tab="${e(adminTab)}">Try again</button></div>`;
  }
}
function renderAdminReviewsList() {
  const host = $('admin-reviews-host');
  if (!host) return;
  const list = (adminReviewsList || []).filter(r => adminReviewFilter === 'all' || r.status === adminReviewFilter);
  if (!list.length) {
    host.innerHTML = `<div class="empty-state"><h2>No ${adminReviewFilter === 'all' ? '' : e(adminReviewFilter) + ' '}reviews</h2><p>Buyer reviews submitted on delivered orders appear here for moderation.</p></div>`;
    return;
  }
  host.innerHTML = `<div class="admin-reviews-grid">${list.map(r => {
    const stars = '★'.repeat(Math.max(1, Math.min(5, Number(r.rating) || 5))) + '☆'.repeat(5 - Math.max(1, Math.min(5, Number(r.rating) || 5)));
    const titles = Array.isArray(r.artworkTitles) && r.artworkTitles.length ? r.artworkTitles.join(', ') : 'Original artwork';
    return `<article class="dashboard-panel admin-review-card">
      <div class="admin-review-head">
        <div>
          <strong>${e(r.authorName || 'Collector')}</strong>
          <span class="small muted">Order #${e(String(r.requestId || r.id).slice(0, 8).toUpperCase())} · ${e(titles)}</span>
        </div>
        <span class="status-pill ${r.status === 'approved' ? 'is-paid' : r.status === 'rejected' ? 'is-refunded' : 'is-unpaid'}">${e(r.status || 'pending')}</span>
      </div>
      <div class="buyer-review-stars">${stars}</div>
      <p class="admin-review-comment">“${e(r.comment || '')}”</p>
      ${r.photo ? `<div class="admin-review-photo"><img src="${e(safeImage(r.photo))}" alt="Buyer photo"></div>` : ''}
      <div class="admin-review-actions">
        ${r.status !== 'approved' ? `<button type="button" class="button small" data-action="moderate-review" data-id="${e(r.id)}" data-decision="approved">Approve &amp; publish</button>` : ''}
        ${r.status !== 'rejected' ? `<button type="button" class="button outline small" data-action="moderate-review" data-id="${e(r.id)}" data-decision="rejected">Hide / reject</button>` : ''}
        <button type="button" class="text-link danger-link" data-action="moderate-review" data-id="${e(r.id)}" data-decision="deleted">Delete</button>
      </div>
    </article>`;
  }).join('')}</div>`;
}
async function renderAdminReviewsTab(forceLoad = !adminReviewsLoaded) {
  const host = $('admin-content');
  if (!host) return;
  const counts = {
    pending: (adminReviewsList || []).filter(r => r.status === 'pending').length,
    approved: (adminReviewsList || []).filter(r => r.status === 'approved').length,
    rejected: (adminReviewsList || []).filter(r => r.status === 'rejected').length,
    all: (adminReviewsList || []).length
  };
  host.innerHTML = `<div class="admin-title"><div><p class="eyebrow">Social proof</p><h1>Buyer photo reviews</h1><p>Approve collector reviews from delivered orders to display them live on the storefront.</p></div><div class="admin-title-actions"><button type="button" class="button outline small" data-action="refresh-admin-reviews">Refresh</button></div></div>
  <div class="orders-filter-chips" style="margin-bottom:16px" role="group" aria-label="Filter buyer reviews">
    ${[['pending', 'Pending'], ['approved', 'Approved'], ['rejected', 'Rejected'], ['all', 'All']].map(([k, label]) => `<button type="button" class="orders-filter-chip ${adminReviewFilter === k ? 'is-active' : ''}" data-action="set-review-filter" data-filter="${k}">${label} <span>${counts[k]}</span></button>`).join('')}
  </div>
  <div id="admin-reviews-host">${forceLoad ? skeletonMarkup('rows', 'Loading buyer reviews…') : ''}</div>`;
  if (forceLoad) {
    try {
      adminReviewsList = await store.loadCustomerReviewsAdmin();
      adminReviewsLoaded = true;
      if (adminTab === 'reviews') renderAdminReviewsTab(false);
    } catch (error) {
      if ($('admin-reviews-host')) $('admin-reviews-host').innerHTML = `<p class="notice" role="alert">${e(store.friendlyError(error))}</p>`;
    }
  } else {
    renderAdminReviewsList();
  }
}
function renderAdminAuditRows() {
  const host = $('admin-audit-host');
  if (!host) return;
  const q = adminAuditQuery.trim().toLowerCase();
  const list = (adminAuditList || []).filter(a => !q || `${a.action || ''} ${a.actorEmail || a.actor || ''} ${a.targetId || ''} ${a.summary || ''}`.toLowerCase().includes(q));
  if (!list.length) {
    host.innerHTML = '<div class="empty-state"><h2>No matching activity</h2><p>Studio admin actions appear here chronologically.</p></div>';
    return;
  }
  host.innerHTML = `<div class="table-wrap"><table class="admin-audit-table"><thead><tr><th>Time (IST)</th><th>Actor</th><th>Action</th><th>Summary</th><th>Target</th></tr></thead><tbody>${list.map(a => {
    const dt = a.createdAt ? new Date(Number(a.createdAt)).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : 'Just now';
    return `<tr><td>${e(dt)}</td><td>${e(a.actorEmail || a.actorUid || a.actor || 'system')}</td><td><span class="audit-action-pill">${e(a.action || 'event')}</span></td><td>${e(a.summary || '—')}</td><td><code>${e(a.targetId || a.requestId || a.productId || '')}</code></td></tr>`;
  }).join('')}</tbody></table></div>`;
}
async function renderAdminAuditTab(forceLoad = !adminAuditLoaded) {
  const host = $('admin-content');
  if (!host) return;
  host.innerHTML = `<div class="admin-title"><div><p class="eyebrow">Operations trail</p><h1>Activity audit log</h1><p>Server-verified history of artwork edits, order updates, tracking, refunds and chain manager actions.</p></div><div class="admin-title-actions"><button type="button" class="button outline small" data-action="refresh-admin-audit">Refresh</button></div></div>
  <div class="orders-search-row" style="margin-bottom:16px"><input id="admin-audit-search" type="search" value="${e(adminAuditQuery)}" placeholder="Search by actor email, action, summary, or ID…" aria-label="Search activity log"></div>
  <div id="admin-audit-host">${forceLoad ? skeletonMarkup('rows', 'Loading audit history…') : ''}</div>`;
  if (forceLoad) {
    try {
      adminAuditList = await store.loadAdminAudit();
      adminAuditLoaded = true;
      if (adminTab === 'audit') renderAdminAuditTab(false);
    } catch (error) {
      if ($('admin-audit-host')) $('admin-audit-host').innerHTML = `<p class="notice" role="alert">${e(store.friendlyError(error))}</p>`;
    }
  } else {
    renderAdminAuditRows();
  }
}
function openShareDialog({ kind = 'product', title = 'hehe.cafe', subtitle = '', image = '', text = '', url = location.href } = {}) {
  const cleanUrl = String(url || location.href);
  const shareText = String(text || title);
  const thumb = safeImage(image, '');
  const waUrl = `https://wa.me/?text=${encodeURIComponent(`${shareText}\n${cleanUrl}`)}`;
  const helperCopy = kind === 'artist'
    ? 'Share this artist profile on WhatsApp or Instagram.'
    : 'Send this original piece on WhatsApp or Instagram.';
  $('editor-dialog').innerHTML = `<div class="drawer-header"><div><p class="eyebrow">Share</p><h2 id="editor-title">${e(title)}</h2></div><button class="icon-button" data-action="close-dialog" aria-label="Close share dialog"><svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></button></div>
  <div class="share-sheet-body">
    <div class="share-preview-card">
      ${thumb && !/\.svg(?:\?|$)/i.test(thumb) && !thumb.startsWith('data:image/svg') ? `<img class="share-preview-thumb" src="${e(thumb)}" alt="${e(title)}">` : ''}
      <div class="share-preview-meta">
        <span class="eyebrow">hehe.cafe link preview</span>
        <strong>${e(title)}</strong>
        ${subtitle ? `<p class="small muted">${e(subtitle)}</p>` : ''}
      </div>
    </div>
    <p class="small muted">${helperCopy}</p>
    <div class="share-url-preview"><code>${e(cleanUrl)}</code></div>
    <div class="share-sheet-actions">
      <a class="button" href="${e(waUrl)}" target="_blank" rel="noopener">Share on WhatsApp ↗</a>
      <button type="button" class="button outline" data-action="copy-share-link" data-share-url="${e(cleanUrl)}">Copy link</button>
      <button type="button" class="button outline" data-action="copy-share-caption" data-share-text="${e(shareText)}" data-share-url="${e(cleanUrl)}">Copy caption + link</button>
      ${typeof navigator.share === 'function' ? `<button type="button" class="button outline" data-action="native-share" data-share-title="${e(title)}" data-share-text="${e(shareText)}" data-share-url="${e(cleanUrl)}">More apps…</button>` : ''}
    </div>
  </div>`;
  openDialog('editor-dialog');
}
function openRefundDialog(orderId) {
  const o = requestList.find(r => r.id === orderId);
  if (!o) return;
  const totalPaise = Number(o.quote?.amount) || 0;
  const refundedPaise = Math.max(0, Number(o.refundedAmount) || 0);
  const maxRupees = Math.max(0, (totalPaise - refundedPaise) / 100);
  if (maxRupees < 1) { toast('No refundable Razorpay balance remains on this order.'); return; }
  $('editor-dialog').innerHTML = `<div class="drawer-header"><div><p class="eyebrow">Razorpay refund · #${e(o.id.slice(0, 8).toUpperCase())}</p><h2 id="editor-title">Issue Razorpay refund</h2></div><button class="icon-button" data-action="close-dialog" aria-label="Close refund dialog"><svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></button></div>
  <form id="refund-form" data-refund-id="${e(o.id)}">
    <p class="small muted" style="margin-bottom:14px">Paid: ${money(totalPaise / 100)} · Refunded so far: ${money(refundedPaise / 100)} · Max refundable: <strong>${money(maxRupees)}</strong></p>
    <div class="form-grid">
      <label class="field">Refund amount (₹)<input name="amountRupees" type="number" step="0.01" min="1" max="${maxRupees.toFixed(2)}" value="${maxRupees.toFixed(2)}" required></label>
      <label class="field">Reason (saved in audit log &amp; Razorpay notes)<input name="reason" maxlength="200" placeholder="e.g. Customer requested return or shipping adjustment"></label>
    </div>
    <p id="refund-notice" class="notice" role="alert"></p>
    <div class="editor-actions"><span></span><button type="submit" class="button danger-button">Process Razorpay refund →</button></div>
  </form>`;
  openDialog('editor-dialog');
}
function renderAdminTable() { const activeSort = storeSettings.artworkSort || 'manual'; const isManual = activeSort === 'manual'; const ordered = sortArtworks(products, activeSort); const list = ordered.filter(p => `${p.title} ${p.artist || ''} ${p.productType || ''} ${p.sku} ${p.refNumber || ''}`.toLowerCase().includes(adminSearch.toLowerCase())); $('admin-product-table').innerHTML = list.length ? `<div class="table-wrap"><table class="admin-products-table"><thead><tr><th>Order</th><th>Artwork</th><th>Show in</th><th>Inventory</th><th>Price</th><th></th></tr></thead><tbody>${list.map(p => { const pos = ordered.findIndex(item => item.id === p.id); const onHome = p.visible === true && !p.archived; const onBanner = p.inBanner !== false && !p.archived; const stockCell = `<button type="button" class="stock-toggle-pill ${p.stock ? 'is-in-stock' : 'is-sold-out'}" data-action="toggle-stock" data-id="${e(p.id)}" title="Click to toggle availability">${p.stock ? `${p.stock} in stock` : 'Sold out'}</button>`; const priceCell = inlinePriceEditId === p.id ? `<form class="inline-price-form" data-inline-price-id="${e(p.id)}"><input type="number" name="price" min="0.01" max="10000000" step="0.01" value="${e(p.price)}" aria-label="New price for ${e(p.title)}" required><button type="submit" class="inline-price-save" aria-label="Save price"><svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l4 4L19 7"/></svg></button><button type="button" class="inline-price-cancel" data-action="cancel-inline-price" aria-label="Cancel price edit"><svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></button></form>` : `<div class="price-cell-wrap"><strong>${money(p.price)}</strong><button type="button" class="inline-price-btn" data-action="edit-inline-price" data-id="${e(p.id)}" aria-label="Quick edit price for ${e(p.title)}" title="Quick edit price"><svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg></button></div>`; return `<tr><td data-label="Order"><div class="admin-order-controls"><span class="order-rank-badge">#${pos + 1}</span>${isManual ? `<button type="button" class="order-move-btn" data-action="move-product" data-id="${e(p.id)}" data-dir="-1" aria-label="Move ${e(p.title)} up" ${pos === 0 ? 'disabled' : ''}><svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5"/><path d="m5 12 7-7 7 7"/></svg></button><button type="button" class="order-move-btn" data-action="move-product" data-id="${e(p.id)}" data-dir="1" aria-label="Move ${e(p.title)} down" ${pos === ordered.length - 1 ? 'disabled' : ''}><svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14"/><path d="m19 12-7 7-7-7"/></svg></button>` : ''}</div></td><td data-label="Artwork"><div class="table-product"><img src="${e(imageOf(p))}" alt=""><span><strong>${e(p.title)}${p.featured ? ' <span title="Featured">✳</span>' : ''}</strong><small class="table-product-sub">${e(p.productType || 'Fridge Magnet')} · ${e(p.artist || 'Suprita Chatterjee')}${p.refNumber ? ` · Ref ${e(p.refNumber)}` : ''}</small></span></div></td><td data-label="Show in"><div class="admin-flag-group"><button type="button" class="admin-flag-toggle ${onHome ? 'is-on' : ''}" data-action="toggle-product-flag" data-id="${e(p.id)}" data-field="visible" aria-pressed="${onHome ? 'true' : 'false'}"><span class="toggle-track" aria-hidden="true"></span><span>Homepage</span></button><button type="button" class="admin-flag-toggle is-banner ${onBanner ? 'is-on' : ''}" data-action="toggle-product-flag" data-id="${e(p.id)}" data-field="inBanner" aria-pressed="${onBanner ? 'true' : 'false'}"><span class="toggle-track" aria-hidden="true"></span><span>Banner</span></button></div></td><td data-label="Inventory">${stockCell}</td><td data-label="Price">${priceCell}</td><td class="table-action-cell"><button class="table-action" data-action="edit-product" data-id="${e(p.id)}" aria-label="Edit ${e(p.title)}">Edit artwork</button><button type="button" class="table-action is-danger" data-action="delete-product" data-id="${e(p.id)}" aria-label="Remove ${e(p.title)}">Remove</button></td></tr>`; }).join('')}</tbody></table></div>` : '<div class="empty-state"><h2>No artworks yet.</h2><p>Add an artwork or change your search.</p></div>'; }
async function quickToggleStock(id) {
  if (!isAdmin) return;
  const idx = products.findIndex(p => p.id === id);
  if (idx < 0) return;
  const current = products[idx];
  const prevSnapshot = { ...current };
  if (current.stock > 0) previousPositiveStock.set(id, current.stock);
  const nextStock = current.stock > 0 ? 0 : (previousPositiveStock.get(id) || 1);
  const nextProduct = { ...current, stock: nextStock, archived: false };
  products = products.map((item, i) => i === idx ? nextProduct : item);
  renderAdminTable();
  if ($('admin-sold-count')) $('admin-sold-count').textContent = products.filter(p => !p.stock).length;
  try {
    await withSavingOverlay('Updating inventory…', () => store.saveProduct(nextProduct, id));
    toast(nextStock ? `"${current.title}" marked in stock (${nextStock}).` : `"${current.title}" marked sold out.`);
  } catch (error) {
    products = products.map((item, i) => i === idx ? prevSnapshot : item);
    renderAdminTable();
    if ($('admin-sold-count')) $('admin-sold-count').textContent = products.filter(p => !p.stock).length;
    toast(store.friendlyError(error));
  }
}
async function saveInlinePrice(id, rawPrice) {
  if (!isAdmin) return;
  const idx = products.findIndex(p => p.id === id);
  if (idx < 0) return;
  const nextPrice = Number(rawPrice);
  if (!Number.isFinite(nextPrice) || nextPrice <= 0 || nextPrice > 10000000) { toast('Enter a valid price greater than zero.'); return; }
  const current = products[idx];
  const prevSnapshot = { ...current };
  const nextCompare = current.comparePrice && current.comparePrice > nextPrice ? current.comparePrice : 0;
  const nextProduct = { ...current, price: nextPrice, comparePrice: nextCompare, archived: false };
  inlinePriceEditId = null;
  products = products.map((item, i) => i === idx ? nextProduct : item);
  renderAdminTable();
  try {
    await withSavingOverlay('Updating price…', () => store.saveProduct(nextProduct, id));
    toast(`Price for "${current.title}" updated to ${money(nextPrice)}.`);
  } catch (error) {
    products = products.map((item, i) => i === idx ? prevSnapshot : item);
    renderAdminTable();
    toast(store.friendlyError(error));
  }
}
async function toggleProductFlag(id, field) {
  if (!isAdmin || !['visible', 'inBanner'].includes(field)) return;
  const idx = products.findIndex(p => p.id === id);
  if (idx < 0) return;
  const current = products[idx];
  const prevSnapshot = { ...current };
  const nextVal = field === 'visible' ? !current.visible : !(current.inBanner !== false);
  const nextProduct = { ...current, [field]: nextVal, archived: false };
  if (field === 'inBanner' && nextVal && !current.visible) nextProduct.visible = true;
  products = products.map((item, i) => i === idx ? nextProduct : item);
  renderAdminTable();
  if ($('admin-published-count')) $('admin-published-count').textContent = products.filter(p => p.visible).length;
  try {
    await withSavingOverlay(field === 'visible' ? 'Updating homepage visibility…' : 'Updating banner visibility…', () => store.saveProduct(nextProduct, id));
    if (field === 'visible') toast(nextVal ? `"${current.title}" shown on homepage.` : `"${current.title}" hidden from homepage.`);
    else toast(nextVal ? `"${current.title}" added to homepage banner.` : `"${current.title}" removed from homepage banner.`);
  } catch (error) {
    products = products.map((item, i) => i === idx ? prevSnapshot : item);
    renderAdminTable();
    if ($('admin-published-count')) $('admin-published-count').textContent = products.filter(p => p.visible).length;
    toast(store.friendlyError(error));
  }
}
function renderAdminArtists() {
  const list = mergeArtistsWithProducts(artists, products);
  $('admin-content').innerHTML = `<div class="admin-title"><div><h1>Artists</h1><p>Customize each artist’s photo, signature style name and bio for their storefront page.</p></div><button class="button" data-action="new-artist">+ Add artist</button></div><div class="admin-artist-grid">${list.map(a => `<article class="admin-artist-card"><div class="admin-artist-head"><img src="${e(safeImage(a.coverImage, 'https://iili.io/ofJ6Nr7.jpg'))}" alt="${e(a.name)}"><div><span class="artist-style-pill">${e(a.style || 'Independent Studio Artist')}</span><h2>${e(a.name)}</h2><p class="small muted">${a.artworkCount} published ${a.artworkCount === 1 ? 'artwork' : 'artworks'}</p></div></div><p class="admin-artist-oneliner">${e(a.oneLiner || '')}</p><div class="admin-artist-actions"><a class="text-link" href="/artist/${e(a.id)}">View page ↗</a><button type="button" class="table-action" data-action="edit-artist" data-id="${e(a.id)}">Edit profile</button></div></article>`).join('')}</div>`;
}
function openArtistEditor(id) {
  if (!isAdmin) return;
  const all = mergeArtistsWithProducts(artists, products);
  const existing = id ? all.find(a => a.id === id) : null;
  editingArtistId = existing ? existing.id : null;
  const a = existing || { name: '', style: '', oneLiner: '', about: '', photo: '' };
  $('editor-dialog').innerHTML = `<div class="drawer-header"><div><p class="eyebrow">hehe.cafe / Artists</p><h2 id="editor-title">${existing ? 'Edit artist profile' : 'Add artist'}</h2></div><button class="icon-button" data-action="close-dialog" aria-label="Close artist editor"><svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></button></div><form id="artist-form"><div class="form-grid"><label class="field">Artist name<input name="name" required maxlength="120" value="${e(a.name)}" placeholder="e.g. Suprita Chatterjee"></label><label class="field">Signature style name<input name="style" required maxlength="120" value="${e(a.style)}" placeholder="e.g. Hand-Sculpted Clay &amp; Watercolour"></label><label class="field wide">One-liner for artist card<input name="oneLiner" required maxlength="220" value="${e(a.oneLiner)}" placeholder="Short poetic summary shown on the Artists directory card…"></label><label class="field wide">About the artist (shown on their page banner)<textarea name="about" maxlength="2000" placeholder="Share their story, mediums and inspirations…">${e(a.about)}</textarea></label><label class="field wide">Photo URL or leave existing saved photo<input name="photo" maxlength="100000" data-saved-photo="${e(a.photo || '')}" placeholder="https://… or upload below" value="${a.photo && !a.photo.startsWith('data:') ? e(a.photo) : ''}"></label><label class="field wide">Or upload artist photo · JPG, PNG, WebP · up to 6 MB<input id="artist-photo-file" name="photoFile" type="file" accept="image/jpeg,image/png,image/webp"></label></div><div class="image-preview-grid" id="artist-photo-preview">${a.photo ? `<img src="${e(safeImage(a.photo))}" alt="Artist photo preview">` : ''}</div><div class="editor-actions">${existing && artists.length > 1 ? `<button type="button" class="danger-link" data-action="delete-artist" data-id="${e(existing.id)}">Remove artist</button>` : '<span></span>'}<button id="save-artist" class="button" type="submit">${existing ? 'Save artist' : 'Add artist'} →</button></div><p id="artist-notice" class="notice" role="alert"></p></form>`;
  openDialog('editor-dialog');
}
async function submitArtist(event) {
  event.preventDefault(); if (!isAdmin) return;
  const form = event.target, data = new FormData(form), notice = $('artist-notice'), button = $('save-artist');
  const name = String(data.get('name') || '').trim();
  const style = String(data.get('style') || '').trim();
  const oneLiner = String(data.get('oneLiner') || '').trim();
  const about = String(data.get('about') || '').trim();
  if (!name || !style || !oneLiner) { notice.textContent = 'Enter the artist name, style and one-liner.'; return; }
  let photo = String(data.get('photo') || '').trim() || form.elements.photo?.dataset.savedPhoto || '';
  const file = data.get('photoFile');
  button.disabled = true; button.textContent = 'Saving…'; notice.textContent = '';
  try {
    await withSavingOverlay('Saving artist profile…', async () => {
      if (file?.size) photo = await store.uploadImage(file, 'artists');
      const nextId = editingArtistId || artistSlug(name);
      const entry = { id: nextId, name, style, oneLiner, about, photo };
      const base = normalizeArtists(artists).filter(a => a.id !== nextId);
      const updated = normalizeArtists([entry, ...base]);
      await store.saveArtists(updated);
      artists = updated;
      $('editor-dialog').close();
      if (adminTab === 'artists') renderAdminArtists();
      toast(`Saved artist profile for ${name}.`);
    });
  } catch (error) {
    notice.textContent = store.friendlyError(error);
  } finally {
    button.disabled = false; button.textContent = 'Save artist →';
  }
}
async function moveProductOrder(id, direction) {
  if (!isAdmin) return;
  const ordered = sortArtworks(products);
  const idx = ordered.findIndex(p => p.id === id);
  const targetIdx = idx + direction;
  if (idx < 0 || targetIdx < 0 || targetIdx >= ordered.length) return;
  const reordered = [...ordered];
  const [moved] = reordered.splice(idx, 1);
  reordered.splice(targetIdx, 0, moved);
  const changed = [];
  reordered.forEach((item, i) => {
    const nextOrder = i + 1;
    if (item.displayOrder !== nextOrder) {
      item.displayOrder = nextOrder;
      changed.push(item);
    }
  });
  products = reordered;
  renderAdminTable();
  try {
    await withSavingOverlay('Updating artwork order…', async () => {
      for (const item of changed) {
        await store.saveProduct({ ...item, displayOrder: item.displayOrder }, item.id);
      }
    });
    toast(`Moved "${moved.title}" to #${targetIdx + 1}.`);
    syncProductsPreview();
  } catch (error) {
    toast(store.friendlyError(error));
  }
}
const thermalPrinter = createThermalPrinterController({ onStateChange: () => syncThermalDockUI() });
let cachedLabelTemplate = null, adminOrdersPollTimer = null, autoPrintRunning = false;
const notifiedUnprintedIds = new Set();
async function loadCachedLabelTemplate() {
  if (cachedLabelTemplate) return cachedLabelTemplate;
  cachedLabelTemplate = await store.loadLabel();
  return cachedLabelTemplate;
}
function applyPrintedFlagLocally(ids, reset = false) {
  const set = new Set(ids);
  const nowMs = Date.now();
  requestList = requestList.map(o => {
    if (!set.has(o.id)) return o;
    return reset
      ? { ...o, labelPrintedAt: null, labelPrintCount: 0 }
      : { ...o, labelPrintedAt: o.labelPrintedAt || nowMs, labelPrintCount: (Number(o.labelPrintCount) || 0) + 1 };
  });
}
async function markOrdersPrinted(ids, reset = false) {
  const clean = [...new Set((ids || []).filter(Boolean))];
  if (!clean.length) return;
  applyPrintedFlagLocally(clean, reset);
  if ($('orders-cards-wrap')) renderOrdersCards();
  else syncThermalDockUI();
  try { await store.markLabelsPrinted(clean, reset); } catch { }
}
function syncThermalDockUI() {
  const wrap = $('thermal-dock-wrap');
  if (!wrap) return;
  const printableOrders = requestList.filter(o => canPrintOrderLabel(o));
  const unprinted = getUnprintedOrders(printableOrders, { paidOnly: false });
  const unprintedPaid = getUnprintedOrders(printableOrders, { paidOnly: true });
  wrap.innerHTML = thermalPrinterDockMarkup(thermalPrinter.getState(), { unprintedCount: unprinted.length, unprintedPaidCount: unprintedPaid.length, expanded: thermalDockExpanded });
}
async function runContinuousAutoPrint() {
  if (!isAdmin || autoPrintRunning) return;
  const state = thermalPrinter.getState();
  if (!state.autoPrint) return;
  const eligible = getUnprintedOrders(requestList.filter(o => canPrintOrderLabel(o)), { paidOnly: state.autoPrintPaidOnly !== false });
  if (!eligible.length) return;
  if (!thermalPrinter.isHardwareConnected()) {
    const fresh = eligible.filter(o => !notifiedUnprintedIds.has(o.id));
    if (fresh.length) {
      fresh.forEach(o => notifiedUnprintedIds.add(o.id));
      toast(`${fresh.length} new unprinted ${fresh.length === 1 ? 'label' : 'labels'} ready in Orders.`);
    }
    return;
  }
  autoPrintRunning = true;
  try {
    const template = await loadCachedLabelTemplate().catch(() => ({}));
    for (const order of eligible) {
      if (!thermalPrinter.getState().autoPrint || !thermalPrinter.isHardwareConnected()) break;
      if (thermalPrinter.hasInFlight(order.id)) continue;
      await thermalPrinter.printLabel(order, template);
      await markOrdersPrinted([order.id]);
      toast(`Auto-printed label #${order.id.slice(0, 8).toUpperCase()}`);
    }
  } catch (error) {
    toast(error?.message || 'Continuous thermal printing paused.');
  } finally {
    autoPrintRunning = false;
    syncThermalDockUI();
  }
}
function stopAdminOrdersLivePoll() {
  clearInterval(adminOrdersPollTimer); adminOrdersPollTimer = null;
}
let adminOrdersBackoffUntil = 0;
let requestsInFlight = false;
function syncAdminOrdersLivePoll() {
  const state = thermalPrinter.getState();
  const shouldPoll = Boolean(isAdmin && (state.autoPrint || (route().page === 'admin' && adminTab === 'requests')));
  if (!shouldPoll) { stopAdminOrdersLivePoll(); return; }
  if (adminOrdersPollTimer) return;
  adminOrdersPollTimer = setInterval(() => {
    if (Date.now() < adminOrdersBackoffUntil) return;
    if (document.visibilityState === 'visible' || thermalPrinter.getState().autoPrint) void fetchRequests({ silent: true });
  }, 15000);
}
async function fetchRequests({ silent = false, more = false } = {}) {
  if (!isAdmin || (more && requestsLoadingMore)) return;
  if (silent && Date.now() < adminOrdersBackoffUntil) return;
  if (!more && requestsInFlight) return;
  if (!more) requestsInFlight = true;
  if (more) requestsLoadingMore = true;
  try {
    const [res, emailStatus] = await Promise.all([
      store.loadRequests(more ? requestsCursor : null, { paginated: true }),
      more ? Promise.resolve(null) : store.loadEmailStatus({ limit: 150 }).catch(() => null)
    ]);
    if (emailStatus?.byOrder && typeof emailStatus.byOrder === 'object') {
      emailStatusByOrder = emailStatus.byOrder;
    }
    const pageRequests = Array.isArray(res) ? res : (res?.requests || []);
    const nextCursor = Array.isArray(res) ? null : (res?.cursor || null);
    const hasMore = Array.isArray(res) ? false : Boolean(res?.hasMore);
    requestsError = '';
    requestsLoaded = true;
    if (more) {
      const existingIds = new Set(requestList.map(r => r.id));
      requestList = [...requestList, ...pageRequests.filter(r => !existingIds.has(r.id))];
      requestsCursor = nextCursor;
      requestsHasMore = hasMore;
      updateAdminOrdersBadge();
      if ($('orders-cards-wrap')) renderOrdersCards();
      else if ($('requests-shell')) renderRequests();
      return;
    }
    const freshIds = new Set(pageRequests.map(r => r.id));
    const merged = requestsCursor ? [...pageRequests, ...requestList.filter(r => !freshIds.has(r.id))] : pageRequests;
    if (!requestsCursor) { requestsCursor = nextCursor; requestsHasMore = hasMore; }
    if (silent) {
      if (JSON.stringify(merged) === JSON.stringify(requestList)) {
        void runContinuousAutoPrint();
        return;
      }
      requestList = merged;
      updateAdminOrdersBadge();
      if ($('orders-cards-wrap')) renderOrdersCards();
      else if ($('requests-shell')) renderRequests();
      void runContinuousAutoPrint();
      return;
    }
    requestList = merged;
  } catch (error) {
    if (error?.status === 429 || error?.code === 'resource-exhausted') adminOrdersBackoffUntil = Date.now() + 60000;
    if (!silent && !more) { requestsError = store.friendlyError(error); requestsLoaded = true; }
    else if (more) toast(store.friendlyError(error));
  } finally {
    if (more) requestsLoadingMore = false;
    else requestsInFlight = false;
  }
  updateAdminOrdersBadge();
  if ($('requests-shell')) renderRequests();
  void runContinuousAutoPrint();
}
function manualPaymentControls(o) {
  const manual = o.paymentMethod === 'manual', captured = o.paymentStatus === 'captured', refunded = o.paymentStatus === 'refunded';
  const canPaid = o.status === 'contacted' && !!o.quote && o.inventoryReserved && !['pending', 'captured', 'refunded'].includes(o.paymentStatus) && !o.razorpayOrderId;
  const canUnpaid = manual && captured && ['contacted', 'processing'].includes(o.status);
  const help = canPaid ? 'Only record money already received.' : o.razorpayOrderId || o.paymentStatus === 'failed' || o.paymentStatus === 'pending' ? 'A Razorpay session already exists; verify its result in Razorpay before recording an offline payment.' : !o.quote || !o.inventoryReserved ? 'Confirm the total and reserve stock first.' : o.status !== 'contacted' ? 'This request must be contacted before payment can be recorded.' : 'Payment status is controlled by the verified Razorpay record.';
  let controls = '';
  if (manual && captured && o.status === 'cancelled' && o.refundStatus === 'required') controls = '<button class="button outline small" data-action="manual-refund" data-id="' + e(o.id) + '">Mark offline refund complete</button><p class="small muted">Return the funds first.</p>';
  else if (canUnpaid) controls = '<button class="button outline small" data-action="manual-unpaid" data-id="' + e(o.id) + '">Mark unpaid</button>';
  else if (!captured && !refunded) controls = '<button type="button" class="button small" data-action="manual-paid" data-id="' + e(o.id) + '" ' + (canPaid ? '' : 'disabled') + '>Mark paid</button><button type="button" class="button outline small" disabled>Mark unpaid</button><p class="small muted">' + e(help) + '</p>';
  else controls = '<p class="small muted">' + (manual ? 'Offline payment recorded · ' + e(o.manualPayment?.method || 'Payment') + ' · Reference ' + e(o.manualPayment?.reference || '') : 'Razorpay payment is verified. Use Razorpay refund controls for any reversal.') + '</p>';
  const isClosedOrFailed = o.paymentStatus === 'failed' || ['cancelled', 'closed'].includes(o.status);
  const paymentTitle = captured ? 'Payment successful' : refunded ? 'Payment refunded' : (isClosedOrFailed && (o.paymentStatus === 'failed' || o.checkoutPayment || o.razorpayOrderId)) ? 'Payment failed' : (o.checkoutPayment || o.razorpayOrderId) ? 'Payment pending' : 'Unpaid';
  if (!captured && !refunded) return '<section class="manual-payment-controls"><h3>Payment status · ' + paymentTitle + '</h3><label class="field">Offline method<select name="manual-method"><option value="upi">UPI</option><option value="cash">Cash</option><option value="bank_transfer">Bank transfer</option><option value="other">Other</option></select></label><label class="field">Receipt / transaction reference<input name="manual-reference" minlength="3" maxlength="100" autocomplete="off" placeholder="UPI UTR or receipt number"></label>' + controls + '</section>';
  return '<section class="manual-payment-controls"><h3>Payment status · ' + paymentTitle + (manual ? ' · Offline' : '') + '</h3>' + controls + '</section>';
}
function updateBatchLabelBar() {
  const validIds = new Set(requestList.filter(o => canPrintOrderLabel(o)).map(o => o.id));
  for (const id of [...selectedLabelOrders]) if (!validIds.has(id)) selectedLabelOrders.delete(id);
  const count = selectedLabelOrders.size;
  const countEl = $('batch-label-count');
  if (countEl) countEl.textContent = count ? `${count} ${count === 1 ? 'order' : 'orders'} selected` : 'Select orders to print batch labels';
  const batchBar = document.querySelector('.batch-label-bar');
  if (batchBar) { batchBar.classList.toggle('is-has-selection', count > 0); batchBar.classList.toggle('is-empty', count === 0); }
  const clearBtn = document.querySelector('[data-action="select-labels-clear"]');
  const a4Btn = document.querySelector('[data-action="print-batch-a4"]');
  const twoInBtn = document.querySelector('[data-action="print-batch-2in"]');
  const thermalBtn = document.querySelector('[data-action="print-batch-thermal"]');
  if (clearBtn) clearBtn.disabled = count === 0;
  if (a4Btn) { a4Btn.disabled = count === 0; a4Btn.textContent = `Print A4 4-in-1${count ? ` (${count})` : ''} ↗`; }
  if (twoInBtn) { twoInBtn.disabled = count === 0; twoInBtn.textContent = `Print 2" label${count ? ` (${count})` : ''} ↗`; }
  if (thermalBtn) { thermalBtn.disabled = count === 0; thermalBtn.textContent = `Print 4×6" thermal${count ? ` (${count})` : ''} ↗`; }
  document.querySelectorAll('[data-select-label-order]').forEach(cb => {
    const checked = selectedLabelOrders.has(cb.dataset.selectLabelOrder);
    cb.checked = checked;
    cb.closest('.order-card')?.classList.toggle('is-label-selected', checked);
  });
}
function renderRequests() {
  const shell = $('requests-shell'); if (!shell) return;
  const validIds = new Set(requestList.filter(o => canPrintOrderLabel(o)).map(o => o.id));
  for (const id of [...selectedLabelOrders]) if (!validIds.has(id)) selectedLabelOrders.delete(id);
  if (requestsError) { shell.innerHTML = `<p class="notice" role="alert">${e(requestsError)}</p>`; return; }
  const dangerZone = isMasterAdmin ? `<details class="orders-danger-zone"><summary>Danger zone · Master Admin bulk tools</summary><p class="small muted">Permanently erase every order and its sales records. Any reserved stock is restored.</p><button type="button" class="button outline small danger-button" data-action="delete-all-orders">Delete all orders</button></details>` : '';
  if (!requestList.length) {
    shell.innerHTML = `<div id="thermal-dock-wrap"></div><div class="empty-state"><span class="empty-icon">↘</span><h2>All quiet for now.</h2><p>Saved checkout requests will appear here.</p></div>${dangerZone}`;
    syncThermalDockUI();
    return;
  }
  shell.innerHTML = `<div id="thermal-dock-wrap"></div><div id="orders-toolbar-wrap">${ordersToolbarMarkup({ counts: orderFilterCounts(requestList), query: orderSearch, status: orderStatusFilter, selectedCount: selectedLabelOrders.size })}</div><div id="orders-cards-wrap"></div>${dangerZone}`;
  renderOrdersCards();
}
function renderOrdersCards() {
  syncThermalDockUI();
  const wrap = $('orders-cards-wrap'); if (!wrap) return;
  const validIds = new Set(requestList.filter(o => canPrintOrderLabel(o)).map(o => o.id));
  for (const id of [...selectedLabelOrders]) if (!validIds.has(id)) selectedLabelOrders.delete(id);
  const counts = orderFilterCounts(requestList);
  document.querySelectorAll('[data-action="set-order-filter"]').forEach(btn => {
    const key = btn.dataset.status || 'all';
    const active = key === orderStatusFilter;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
    const span = btn.querySelector('span');
    if (span && Object.hasOwn(counts, key)) span.textContent = counts[key];
  });
  updateBatchLabelBar();
  const filtered = filterOrders(requestList, { query: orderSearch, status: orderStatusFilter });
  wrap.innerHTML = filtered.length ? filtered.map(o => {
    const statusOptionsHtml = ORDER_STATUSES.filter(([value]) => !['cancel_requested', 'cancelled'].includes(value)).map(([value, label]) => `<option value="${value}" ${o.status === value ? 'selected' : ''} ${value !== o.status && !canTransition(o, value) ? 'disabled' : ''}>${label}</option>`).join('');
    return orderCardMarkup(o, {
      selected: selectedLabelOrders.has(o.id),
      open: expandedOrderIds.has(o.id),
      highlighted: highlightedOrderId === o.id,
      manualPaymentHtml: manualPaymentControls(o),
      statusOptionsHtml,
      statusSelectDisabled: availableStatuses(o).length < 2,
      statusHelpText: statusHelp(o),
      locationUrl: locationLink(o.customer),
      hasPin: validLocation(o.customer.location),
      shippingNote: o.quote?.shipping ? ` · Shipping ${money(o.quote.shipping / 100)}` : o.quote?.freeShipping ? ' · Free shipping' : '',
      isMasterAdmin,
      refByProductId: Object.fromEntries(products.map(p => [p.id, p.refNumber])),
      emailEvents: emailStatusByOrder[o.id] || []
    });
  }).join('') + (requestsHasMore ? '<div class="admin-orders-more-wrap"><button type="button" class="button outline" data-action="admin-load-more-orders">Load older orders</button></div>' : '') : '<div class="empty-state"><h2>No matching orders</h2><p>Try another search term or status filter.</p></div>';
  if (highlightedOrderId) {
    const targetId = highlightedOrderId;
    const card = wrap.querySelector(`[data-order-id="${CSS.escape(targetId)}"]`);
    if (card) {
      card.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
      setTimeout(() => { card.classList.remove('is-highlighted'); if (highlightedOrderId === targetId) highlightedOrderId = null; }, 2400);
    }
  }
}
function openEditor(id) {
  if (!isAdmin) return; editingId = id || null; const ordered = sortArtworks(products); const currentIndex = id ? ordered.findIndex(item => item.id === id) : -1; const defaultOrder = currentIndex >= 0 ? (Number.isInteger(ordered[currentIndex].displayOrder) && ordered[currentIndex].displayOrder < 1000 ? ordered[currentIndex].displayOrder : currentIndex + 1) : ordered.length + 1; const p = products.find(p => p.id === id) || { title: '', artist: 'Suprita Chatterjee', productType: 'Fridge Magnet', tag: '', displayOrder: defaultOrder, bgColor: '', description: '', category: 'paintings', price: '', stock: 1, visible: true, inBanner: true, images: [], backupImages: [], material: '', dimensions: '', care: '', sku: '' }; editingImages = [...p.images]; editingBackups = Array.isArray(p.backupImages) && p.backupImages.length ? [...p.backupImages] : p.images.map(img => String(img || '').startsWith('data:') ? img : '');
  const orderVal = Number.isInteger(p.displayOrder) && p.displayOrder < 1000 ? p.displayOrder : defaultOrder;
  const artistChoices = mergeArtistsWithProducts(artists, products, { includeHidden: true });
  $('editor-dialog').innerHTML = `<div class="drawer-header"><div><p class="eyebrow">hehe.cafe / Artworks</p><h2 id="editor-title">${id ? 'Edit artwork' : 'Add artwork'}</h2></div><button class="icon-button" data-action="close-dialog" aria-label="Close artwork editor"><svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></button></div><form id="product-form"><input type="hidden" name="category" value="${e(p.category || 'paintings')}"><input type="hidden" id="product-bg-color" name="bgColor" value="${e(p.bgColor || '')}"><datalist id="artist-name-options">${artistChoices.map(a => `<option value="${e(a.name)}">`).join('')}</datalist><div class="editor-modal-layout"><div class="editor-form-col"><fieldset class="editor-section"><legend>Artwork basics</legend><div class="form-grid"><label class="field">Artwork name<input name="title" required maxlength="120" value="${e(p.title)}" placeholder="e.g. Monsoon Window II"></label><label class="field">Artist name<input name="artist" list="artist-name-options" required maxlength="120" value="${e(p.artist || 'Suprita Chatterjee')}" placeholder="e.g. Suprita Chatterjee"></label><label class="field">Category (shown on card)<input name="productType" list="product-type-options" required maxlength="60" value="${e(p.productType || 'Fridge Magnet')}" placeholder="e.g. Fridge Magnet"><datalist id="product-type-options"><option value="Fridge Magnet"><option value="Clay Frame"><option value="Original Painting"><option value="DIY Kit"><option value="Coaster"><option value="Keychain"><option value="Ceramic Study"></datalist></label><label class="field">Product tag / badge (optional)<input name="tag" maxlength="60" value="${e(p.tag || '')}" placeholder="e.g. Special edition (leave blank for none)"></label><label class="field wide">Artwork description &amp; story<textarea name="description" maxlength="3000" placeholder="Describe the artwork, inspiration, texture and story…">${e(p.description)}</textarea></label></div></fieldset><fieldset class="editor-section"><legend>Pricing &amp; inventory</legend><div class="form-grid"><label class="field">Price (₹)<input name="price" type="number" required min="0.01" max="10000000" step="0.01" value="${e(p.price)}"></label><label class="field">Compare-at price (₹, optional)<input name="comparePrice" type="number" min="0" max="10000000" step="0.01" value="${p.comparePrice || ''}"></label><label class="field">Available quantity (0 = Sold out, 1 = In stock)<input name="stock" type="number" required min="0" max="100000" step="1" value="${p.stock}"></label><label class="field">Display order (1 = first)<input name="displayOrder" type="number" min="1" max="10000" step="1" value="${e(orderVal)}"></label><label class="field">Artwork reference<input value="${e(p.refNumber || 'Assigned after save')}" readonly aria-label="Artwork reference"></label><label class="field">Catalogue ref / SKU (optional)<input name="sku" maxlength="80" value="${e(p.sku)}"></label></div></fieldset><fieldset class="editor-section"><legend>Materials &amp; care</legend><div class="form-grid"><label class="field">Medium / Material (optional)<input name="material" maxlength="150" value="${e(p.material)}" placeholder="e.g. Gouache on 300gsm cotton paper"></label><label class="field">Dimensions (optional)<input name="dimensions" maxlength="150" value="${e(p.dimensions)}" placeholder="e.g. 12 × 16 inches"></label><label class="field wide">Care &amp; framing notes (optional)<input name="care" maxlength="500" value="${e(p.care)}"></label></div></fieldset><fieldset class="editor-section"><legend>Artwork photos</legend><div class="form-grid"><label class="field wide">Additional image URLs (one per line)<textarea id="product-image-urls" name="imageUrls" placeholder="https://…"></textarea></label><label class="field wide">Or upload artwork photos · JPG, PNG, WebP · up to 6 MB each<input id="product-files" name="images" type="file" accept="image/jpeg,image/png,image/webp" multiple ></label></div><div id="editor-saved-images" class="image-preview-grid"></div><div id="editor-image-preview" class="image-preview-grid"></div><p class="small muted" style="margin-top:10px">Up to 8 images. The first image is your cover — its background color is detected automatically.</p></fieldset></div><div class="editor-preview-col"><section class="editor-card-preview-wrap" aria-label="Live artwork card preview"><p class="eyebrow">Live storefront card preview</p><div id="editor-card-preview" class="editor-card-preview"></div></section><div class="editor-visibility-box"><label class="checkbox"><input type="checkbox" name="visible" ${p.visible ? 'checked' : ''}>Show on homepage</label><label class="checkbox"><input type="checkbox" name="inBanner" ${p.inBanner !== false ? 'checked' : ''}>Show in homepage banner</label><label class="checkbox"><input type="checkbox" name="featured" ${p.featured ? 'checked' : ''}>Feature on homepage</label></div><div class="editor-actions">${id ? `<div class="admin-title-actions"><button type="button" class="danger-link" data-action="archive-product" data-id="${e(id)}">Archive artwork</button><button type="button" class="danger-link" data-action="delete-product" data-id="${e(id)}">Remove artwork</button></div>` : '<span></span>'}<button id="save-product" class="button" type="submit">${id ? 'Save changes' : 'Add artwork'} →</button></div><p id="product-notice" class="notice" role="alert"></p></div></div></form>`; renderSavedProductImages(); renderEditorCardPreview(); openDialog('editor-dialog');
  const fileLabel = $('product-files').closest('label');
  fileLabel.firstChild.textContent = 'Upload artwork photos · JPG, PNG, WebP · Freeimage.host HD + Firebase Base64 backup';
}
function renderEditorCardPreview() {
  const host = $('editor-card-preview'), form = $('product-form');
  if (!host || !form) return;
  const data = new FormData(form);
  const firstUploaded = $('editor-image-preview')?.querySelector('img')?.src;
  const urls = String(data.get('imageUrls') || '').split(/\r?\n/).map(v => v.trim()).filter(v => safeImage(v, '') === v);
  const imgList = [...editingImages, ...urls, ...(firstUploaded ? [firstUploaded] : [])];
  const price = Number(data.get('price')), comparePrice = Number(data.get('comparePrice') || 0), stock = Number(data.get('stock'));
  const draft = normalizeProduct({
    id: editingId || 'preview-art',
    title: String(data.get('title') || 'Untitled Artwork').trim() || 'Untitled Artwork',
    artist: String(data.get('artist') || 'Suprita Chatterjee').trim() || 'Suprita Chatterjee',
    productType: String(data.get('productType') || 'Fridge Magnet').trim() || 'Fridge Magnet',
    tag: String(data.get('tag') || '').trim(),
    bgColor: String(data.get('bgColor') || '').trim(),
    description: String(data.get('description') || 'Original handmade artwork from hehe.cafe.').trim(),
    material: String(data.get('material') || '').trim(),
    dimensions: String(data.get('dimensions') || '').trim(),
    price: Number.isFinite(price) && price > 0 ? price : 250,
    comparePrice: Number.isFinite(comparePrice) && comparePrice > 0 ? comparePrice : 0,
    stock: Number.isInteger(stock) && stock >= 0 ? stock : 1,
    visible: data.get('visible') === 'on',
    images: imgList.length ? imgList : ['https://iili.io/ofJ6Nr7.jpg']
  });
  host.innerHTML = productCardMarkup(draft, siteContent);
}
function renderSavedProductImages() {
  $('editor-saved-images').innerHTML = editingImages.map((img, i) => `<div class="saved-product-image"><img src="${e(safeImage(img))}" ${editingBackups[i] && editingBackups[i] !== img ? `data-fallback-src="${e(safeImage(editingBackups[i]))}"` : ''} alt="Saved product photo ${i + 1}"><button type="button" class="text-link" data-action="remove-product-image" data-index="${i}" aria-label="Remove saved photo ${i + 1}">Remove</button></div>`).join('');
}
async function submitProduct(event) {
  event.preventDefault(); if (!isAdmin) return; const form = event.target; const data = new FormData(form); const price = Number(data.get('price')), comparePrice = Number(data.get('comparePrice') || 0), stock = Number(data.get('stock'));
  const urls = String(data.get('imageUrls') || '').split(/\r?\n/).map(v => v.trim()).filter(Boolean); const files = [...$('product-files').files];
  const fail = m => $('product-notice').textContent = m;
  if (!String(data.get('title')).trim()) return fail('Enter an artwork name.');
  if (!Number.isFinite(price) || price <= 0 || !Number.isInteger(stock) || stock < 0) return fail('Enter a valid price and whole-number stock quantity.');
  if (comparePrice && comparePrice <= price) return fail('The compare-at price must be higher than the selling price.');
  if (editingImages.length + urls.length + files.length > 8) return fail('Use up to 8 images.');
  if (urls.some(url => safeImage(url, '') !== url)) return fail('Use HTTPS image URLs.');
  const button = $('save-product'); button.disabled = true; button.textContent = 'Saving…'; fail('');
  try {
    await withSavingOverlay('Saving artwork…', async () => {
      const id = editingId || randomId();
      const uploadResults = await Promise.all(files.map(async file => {
        const [base64Backup, hdFile] = await Promise.all([store.uploadImage(file), prepareHdUploadFile(file)]);
        let remoteUrl = '';
        try { remoteUrl = await store.uploadProductImage(hdFile, 'freeimage'); } catch { }
        return { primary: remoteUrl || base64Backup, backup: base64Backup };
      }));
      const uploaded = uploadResults.map(r => r.primary);
      const uploadedBackups = uploadResults.map(r => r.backup);
      const existing = editingId ? products.find(item => item.id === editingId) : null;
      const rawOrder = Number(data.get('displayOrder'));
      const displayOrder = Number.isInteger(rawOrder) && rawOrder >= 1 && rawOrder <= 100000 ? rawOrder : (existing?.displayOrder ?? products.length + 1);
      const finalImages = [...editingImages, ...urls, ...uploaded];
      const finalBackups = [...editingBackups, ...urls.map(() => ''), ...uploadedBackups].map((b, idx) => b || (String(finalImages[idx] || '').startsWith('data:') ? finalImages[idx] : '')).filter(Boolean);
      const p = { title: String(data.get('title')).trim(), artist: String(data.get('artist') || 'Suprita Chatterjee').trim() || 'Suprita Chatterjee', productType: String(data.get('productType') || 'Fridge Magnet').trim().slice(0, 60) || 'Fridge Magnet', tag: String(data.get('tag') || '').trim().slice(0, 60), displayOrder, bgColor: String(data.get('bgColor') || '').trim(), description: String(data.get('description')).trim(), category: data.get('category') || 'paintings', price, comparePrice, stock, sku: String(data.get('sku')).trim(), material: String(data.get('material')).trim(), dimensions: String(data.get('dimensions')).trim(), care: String(data.get('care')).trim(), visible: data.get('visible') === 'on', inBanner: data.get('inBanner') === 'on', featured: data.get('featured') === 'on', archived: false, images: finalImages, backupImages: finalBackups, ...(existing?.updatedAt ? { updatedAt: existing.updatedAt } : {}) };
      if (!editingId) p.createdAt = Date.now();
      await store.saveProduct(p, id);
    });
    $('editor-dialog').close(); toast('Artwork saved.');
    syncProductsPreview();
  } catch (error) { fail(store.friendlyError(error)); } finally { button.disabled = false; button.textContent = 'Save changes →'; }
}
let policySpyLockUntil = 0;
function mountPolicyScrollSpy() {
  const toc = document.querySelector('.policy-toc');
  const chips = [...document.querySelectorAll('.policy-toc-chip[data-target]')];
  const headings = [...document.querySelectorAll('.policy-sec-heading[id]')];
  const currentLabel = document.querySelector('.policy-toc-current');
  if (!toc || !chips.length || !headings.length) return () => { };
  let activeId = '';
  let rafId = 0;
  const setActive = id => {
    if (!id || id === activeId) return;
    activeId = id;
    let activeChip = null;
    for (const chip of chips) {
      const on = chip.dataset.target === id;
      chip.classList.toggle('is-active', on);
      if (on) activeChip = chip;
    }
    if (currentLabel && activeChip) {
      const titleText = activeChip.querySelector('.policy-toc-title')?.textContent?.trim() || activeChip.textContent.trim();
      if (titleText) currentLabel.textContent = titleText;
    }
    if (activeChip && window.innerWidth >= 960 && toc.scrollHeight > toc.clientHeight + 4) {
      const top = activeChip.offsetTop;
      const bottom = top + activeChip.offsetHeight;
      if (top < toc.scrollTop + 16 || bottom > toc.scrollTop + toc.clientHeight - 16) {
        toc.scrollTo({ top: Math.max(0, top - toc.clientHeight * 0.35), behavior: 'smooth' });
      }
    }
  };
  const update = () => {
    rafId = 0;
    if (performance.now() < policySpyLockUntil) return;
    const cutoff = window.innerWidth <= 959 ? 164 : 168;
    let chosen = headings[0].id;
    for (const h of headings) {
      if (h.getBoundingClientRect().top <= cutoff) chosen = h.id;
      else break;
    }
    setActive(chosen);
  };
  const onScroll = () => {
    if (!rafId) rafId = requestAnimationFrame(update);
  };
  update();
  window.addEventListener('scroll', onScroll, { passive: true });
  return () => {
    if (rafId) cancelAnimationFrame(rafId);
    window.removeEventListener('scroll', onScroll);
  };
}
function renderInfo() { const markup = infoMarkup(siteContent, route().id); if (!markup) return renderNotFound(); $('main').innerHTML = markup; stopPolicyScrollSpy = mountPolicyScrollSpy(); }
function renderNotFound() {
  const msg = route().page === 'product'
    ? "We couldn't find the artwork you were looking for"
    : "We couldn't find the page you were looking for";
  $('main').innerHTML = `<div class="container">${errorPageMarkup({ code: '404', heading: 'Oops!', message: msg, ctaLabel: 'Go home', ctaHref: '#home' })}</div>`;
}
function render() {
  const nextRouteKey = routeScrollKey();
  const isSameRoute = nextRouteKey === lastRenderedRouteKey;
  if (isSameRoute && window.scrollY > 0) saveRouteScroll(nextRouteKey, window.scrollY);
  $('main').removeAttribute('data-loading');
  delete $('main').dataset.smoothNav;
  delete document.body.dataset.productWash;
  document.body.style.removeProperty('--art-accent');
  document.body.style.removeProperty('--art-ink');
  destroyAdminControllers();
  const { page } = route();
  const hideAboutForVisitor = page === 'about' && !canCurrentUserSeeAbout();
  const waitingForAboutGate = hideAboutForVisitor && ((!settingsReady && !settingsError) || (storeSettings.aboutAdminOnly && authLoading));
  deliveryMap?.destroy(); deliveryMap = null; stopReviews(); stopHeroBanner(); stopArtistPrompt(); stopProductCarousels(); stopScrollReveal(); stopPolicyScrollSpy();
  if (page !== 'checkout' && lastRenderedPage === 'checkout') checkoutStep = 1; lastRenderedPage = page; lastRenderedRouteKey = nextRouteKey; activeScrollRouteKey = nextRouteKey;
  if (['home', 'shop', 'collection', 'search', 'artists', 'artist'].includes(page)) lastBrowseHash = location.pathname || '/';
  document.body.dataset.page = hideAboutForVisitor ? 'not-found' : page; document.querySelectorAll('.desktop-nav>a').forEach(a => { const lk = routeScrollKey(a.getAttribute('href') || ''); a.toggleAttribute('aria-current', lk === page || (page === 'artist' && lk === 'artists')); }); document.querySelectorAll('.desktop-nav>a[aria-current]').forEach(a => a.setAttribute('aria-current', 'page'));
  syncUnderlayActiveRoute(page);
  document.title = `${page === 'home' ? 'Original artworks & prints' : page === 'artists' || page === 'artist' ? 'Artists' : page === 'admin' ? 'Studio admin' : page === 'checkout' ? 'Checkout' : page === 'account' ? 'Your account' : 'Art gallery'} · hehe.cafe`;
  if (deferPageRender(render)) return;
  if (page === 'info' && !contentReady && !contentError) { $('main').innerHTML = pageSkeleton(page); syncPageLoadingScreen({ page, isFullPageSkeleton: true }); return; }
  if (waitingForAboutGate) { $('main').innerHTML = pageSkeleton('home'); syncPageLoadingScreen({ page: 'home', isFullPageSkeleton: true }); return; }
  if (page === 'home') renderHome(); else if (['shop', 'collection', 'search'].includes(page)) renderShop(); else if (page === 'artists') renderArtists(); else if (page === 'artist') renderArtistProfile(route().id); else if (page === 'product') renderProduct(); else if (page === 'checkout') renderCheckout(); else if (page === 'admin') renderAdmin(); else if (page === 'account') renderAccount(); else if (page === 'about') { if (hideAboutForVisitor) { renderNotFound(); if (isScribbleTransitionHeld()) releaseScribbleTransition({ fast: true }); } else { navigateToStandaloneAbout({ replace: true }); return; } } else if (page === 'info') renderInfo(); else renderNotFound();
  syncPageLoadingScreen({ page, isFullPageSkeleton: Boolean($('main').querySelector('[data-full-page-loading="true"]')) });
  const curRoute = route();
  const usePathUrl = !location.hash && location.pathname !== '/' && location.pathname !== '/index.html';
  applyAboutPageVisibility(); applyMobileBreakpoint(); applyStoreContent(siteContent, page); syncRollingHeheMarks(); applyRouteSEO({ page, id: curRoute.id, products: visible(), artists: mergeArtistsWithProducts(artists, products, { includeHidden: false }), content: siteContent, reviews: publicReviews, usePathUrl }); trackPixelPageView(location.pathname + (location.hash || ''), document.title); decorateCartButtons(); syncInBagButtons(); syncStockRefreshBar(); startStockClockTicker(); stopReviews = mountReviews(); stopHeroBanner = mountHeroBanner(); mountLogout(); syncAdminOrdersLivePoll();
  if (page === 'home' || page === 'shop') stopArtistPrompt = mountArtistScrollPrompt({ dismissed: artistPromptDismissed, onDismiss: () => { artistPromptDismissed = true; } });
  liveSiteEditor?.sync();
  heatmapOverlay?.sync();
  if (isAdmin && page !== 'admin' && (location.search.includes('heatmap=1') || location.hash.includes('heatmap=1')) && !heatmapOverlay?.isActive?.()) {
    void heatmapOverlay.open();
  }
  if (navResetScrollPending || page === 'info') {
    window.scrollTo({ top: 0, behavior: 'instant' });
  } else if (routeScrollMemory.has(nextRouteKey) && !$('main').querySelector('.loading-skeleton')) {
    restoreRouteScroll(nextRouteKey);
  }
  stopScrollReveal = mountScrollReveal({ page, isSameRoute, instantAboveFold: activeViewTransition || smoothRouteEnterPending || Boolean(pendingProductWashExit) });
}
function updateBanner() { const banner = $('connection-banner'); banner.hidden = !catalogError; banner.innerHTML = catalogError ? 'The catalogue could not load. <button class="text-link" data-action="retry">Try again</button>' : ''; }
function mergeWithStarterProducts(remoteList = []) {
  return (Array.isArray(remoteList) ? remoteList : []).filter(p => p && p.id && !String(p.images?.[0] || '').endsWith('.svg'));
}
function onCatalogUpdated() {
  if (submitting || isAnimationPlaying()) return;
  const page = route().page;
  if (page === 'checkout' && $('checkout-form')) { captureCheckout(); updateCheckoutAvailability(); return; }
  if (page === 'account') {
    if (!authLoading && !isUserInteractingInMain() && !$('main')?.querySelector('[data-product-carousel]')) {
      renderAccount();
    }
    return;
  }
  if (page === 'admin') {
    if (adminTab === 'products' && !inlinePriceEditId) {
      if ($('admin-product-table')) {
        if ($('admin-total-count')) $('admin-total-count').textContent = products.length;
        if ($('admin-published-count')) $('admin-published-count').textContent = products.filter(p => p.visible).length;
        if ($('admin-sold-count')) $('admin-sold-count').textContent = products.filter(p => !p.stock).length;
        renderAdminTable();
        syncProductsPreview();
      } else renderAdminContent();
    } else if (adminTab === 'artists' && !artistStudioController?.isDirty?.()) {
      if (artistStudioController) artistStudioController.refresh();
      else renderAdminContent();
    } else {
      settingsPreviewController?.update();
      modalPreviewController?.update();
    }
    return;
  }
  if (!isUserInteractingInMain()) render();
}
async function startCatalog() { const generation = ++catalogGeneration; if (unsubscribeProducts) unsubscribeProducts(); catalogError = ''; updateBanner(); if (!catalogReady) { render(); if ($('cart-dialog').open) renderCart(); if ($('search-dialog').open) renderSearch(); } try { const stop = await store.observeProducts(isAdmin, list => { if (generation !== catalogGeneration) return; products = mergeWithStarterProducts(list); for (const p of products) rememberedProducts.set(p.id, p); catalogReady = true; catalogSynced = true; catalogError = ''; reconcileCart(); updateBanner(); onCatalogUpdated(); if ($('cart-dialog').open) renderCart(); if ($('search-dialog').open) renderSearch(); }, error => { if (generation !== catalogGeneration) return; catalogReady = false; catalogSynced = false; catalogError = 'The gallery catalogue could not load. Check your connection and try again.'; reconcileCart(); updateBanner(); if (route().page === 'checkout' && $('checkout-form')) updateCheckoutAvailability(); else onCatalogUpdated(); if ($('cart-dialog').open) renderCart(); if ($('search-dialog').open) renderSearch(); }); if (generation !== catalogGeneration) stop(); else unsubscribeProducts = stop; } catch (error) { if (generation !== catalogGeneration) return; catalogReady = false; catalogSynced = false; catalogError = 'The gallery catalogue could not load. Check your connection and try again.'; reconcileCart(); updateBanner(); onCatalogUpdated(); if ($('cart-dialog').open) renderCart(); if ($('search-dialog').open) renderSearch(); } }

const productWashOrigins = new Map();
let productWashToken = 0;
let productWashNavTimer = 0;

function launchProductWashTransition(card, href, clickOrigin = null) {
  saveRouteScroll(activeScrollRouteKey, window.scrollY);
  routeScrollMemory.set(routeScrollKey(href), 0);
  if (!href || matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  clearPendingProductWashExit({ removeOverlay: true });
  clearTimeout(productWashNavTimer);
  const token = ++productWashToken;
  document.querySelectorAll('.product-wash-transition').forEach(el => el.remove());
  const sampled = sampleArtworkBgFromImage(card?.querySelector('img'));
  const bg = sampled || card?.dataset?.bgColor || card?.style?.getPropertyValue('--artwork-bg')?.trim() || '#f3cfa8';
  const originEl = card?.closest?.('[data-hero-banner]') || card;
  const rect = originEl?.getBoundingClientRect?.() || { left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 };
  const hasOrigin = clickOrigin && Number.isFinite(clickOrigin.x) && Number.isFinite(clickOrigin.y) && (clickOrigin.x > 0 || clickOrigin.y > 0);
  const cx = hasOrigin ? clickOrigin.x : (rect.left + rect.width / 2);
  const cy = hasOrigin ? clickOrigin.y : (rect.top + rect.height / 2);
  const productId = String(href || '').replace(/^#?product\//, '').split(/[?#]/)[0];
  const relX = rect.width > 0 ? Math.min(1, Math.max(0, (cx - rect.left) / rect.width)) : 0.5;
  const relY = rect.height > 0 ? Math.min(1, Math.max(0, (cy - rect.top) / rect.height)) : 0.5;
  const sourceType = card?.closest?.('[data-hero-banner]') ? 'hero' : (card?.matches?.('[data-product-card]') ? 'card' : 'point');
  if (productId) {
    productWashOrigins.set(productId, {
      sourceRouteKey: activeScrollRouteKey,
      scrollY: Math.round(window.scrollY || 0),
      sourceType,
      cx,
      cy,
      relX,
      relY
    });
  }
  const wash = document.createElement('div');
  wash.className = 'product-wash-transition';
  wash.style.setProperty('--wash-bg', bg);
  document.body.append(wash);
  $('main').dataset.smoothNav = 'product';
  activeProductTab = 'desc';
  const maxR = Math.hypot(Math.max(cx, innerWidth - cx), Math.max(cy, innerHeight - cy));
  wash.animate(
    [{ clipPath: `circle(24px at ${cx}px ${cy}px)`, opacity: .82 }, { clipPath: `circle(${Math.ceil(maxR)}px at ${cx}px ${cy}px)`, opacity: 1 }],
    { duration: 740, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' }
  );
  productWashNavTimer = setTimeout(() => {
    productWashNavTimer = 0;
    if (token !== productWashToken) { wash.remove(); return; }
    navigateTo(href);
    requestAnimationFrame(() => {
      if (token !== productWashToken) { wash.remove(); return; }
      const pageEl = document.querySelector('.product-immersive-page');
      if (pageEl) {
        pageEl.classList.add('is-wash-entering');
        requestAnimationFrame(() => {
          if (!pageEl.isConnected || token !== productWashToken) return;
          pageEl.classList.add('is-wash-revealing');
          pageEl.classList.remove('is-wash-entering');
          setTimeout(() => { if (pageEl.isConnected) pageEl.classList.remove('is-wash-revealing'); }, 700);
        });
      }
      requestAnimationFrame(() => {
        delete $('main').dataset.smoothNav;
        wash.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 480, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' }).finished.catch(() => { }).finally(() => wash.remove());
      });
    });
  }, 420);
  return true;
}

let pendingProductWashExit = null;

function clampViewportPoint(x, y) {
  return {
    cx: Math.min(innerWidth, Math.max(0, x)),
    cy: Math.min(innerHeight, Math.max(0, y))
  };
}

function resolveProductExitOrigin(productId = '', fallbackOrigin = null) {
  const saved = productId ? productWashOrigins.get(productId) : null;
  if (
    saved
    && saved.sourceRouteKey === activeScrollRouteKey
    && Math.abs(Math.round(window.scrollY || 0) - (saved.scrollY || 0)) <= 4
    && Number.isFinite(saved.cx)
    && Number.isFinite(saved.cy)
  ) {
    return clampViewportPoint(saved.cx, saved.cy);
  }
  if (saved?.sourceType === 'hero') {
    const hero = document.querySelector('[data-hero-banner]');
    const rect = hero?.getBoundingClientRect?.();
    if (rect && rect.width > 10 && rect.height > 10 && rect.bottom > -80 && rect.top < innerHeight + 80) {
      return clampViewportPoint(rect.left + rect.width * saved.relX, rect.top + rect.height * saved.relY);
    }
  }
  if (productId) {
    const cards = Array.from(document.querySelectorAll(`[data-product-card][data-product-id="${CSS.escape(productId)}"]`));
    for (const card of cards) {
      const prevTransition = card.style.getPropertyValue('transition');
      const prevTransitionPri = card.style.getPropertyPriority('transition');
      const prevTransform = card.style.getPropertyValue('transform');
      const prevTransformPri = card.style.getPropertyPriority('transform');
      card.style.setProperty('transition', 'none', 'important');
      card.style.setProperty('transform', 'none', 'important');
      card.classList.add('is-revealed', 'is-reveal-settled');
      void card.offsetHeight;
      const rect = card.getBoundingClientRect();
      let txY = 0;
      if (typeof DOMMatrixReadOnly === 'function') {
        for (let el = card.parentElement; el && el.nodeType === 1; el = el.parentElement) {
          const tr = getComputedStyle(el).transform;
          if (tr && tr !== 'none') txY += new DOMMatrixReadOnly(tr).m42 || 0;
        }
      }
      if (prevTransition) card.style.setProperty('transition', prevTransition, prevTransitionPri);
      else card.style.removeProperty('transition');
      if (prevTransform) card.style.setProperty('transform', prevTransform, prevTransformPri);
      else card.style.removeProperty('transform');
      const top = rect.top - txY;
      if (rect.width > 10 && rect.height > 10 && rect.bottom - txY > -80 && top < innerHeight + 80) {
        if (saved?.sourceType === 'card') {
          return clampViewportPoint(rect.left + rect.width * saved.relX, top + rect.height * saved.relY);
        }
        return clampViewportPoint(rect.left + rect.width / 2, top + rect.height / 2);
      }
    }
  }
  if (saved && Number.isFinite(saved.cx) && Number.isFinite(saved.cy)) {
    return clampViewportPoint(saved.cx, saved.cy);
  }
  return clampViewportPoint(
    fallbackOrigin?.x ?? innerWidth / 2,
    fallbackOrigin?.y ?? innerHeight * 0.45
  );
}

function mountProductWashExitOverlay(bgColor) {
  document.querySelectorAll('.product-wash-transition').forEach(el => el.remove());
  const wash = document.createElement('div');
  wash.className = 'product-wash-transition';
  wash.style.setProperty('--wash-bg', bgColor || '#f3cfa8');
  document.body.append(wash);
  return wash;
}

function clearPendingProductWashExit({ removeOverlay = false } = {}) {
  if (!pendingProductWashExit) return;
  clearTimeout(pendingProductWashExit.timer);
  clearTimeout(pendingProductWashExit.navTimer);
  if (removeOverlay && pendingProductWashExit.wash?.isConnected) pendingProductWashExit.wash.remove();
  pendingProductWashExit = null;
}

function launchProductWashExitTransition(href, triggerEl = null) {
  if (!href || route().page !== 'product' || matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  clearTimeout(productWashNavTimer);
  ++productWashToken;
  clearPendingProductWashExit({ removeOverlay: true });
  const pageEl = document.querySelector('.product-immersive-page');
  const productId = route().id || lastProductWashContext.id || '';
  const bg = pageEl?.style?.getPropertyValue('--art-accent')?.trim()
    || document.body.style.getPropertyValue('--art-accent')?.trim()
    || lastProductWashContext.bg
    || '#f3cfa8';
  const trigRect = triggerEl?.getBoundingClientRect?.();
  const fallbackOrigin = trigRect && trigRect.width > 0 && trigRect.height > 0
    ? { x: trigRect.left + trigRect.width / 2, y: trigRect.top + trigRect.height / 2 }
    : { x: innerWidth / 2, y: innerHeight * 0.45 };

  const wash = mountProductWashExitOverlay(bg);
  $('main').dataset.smoothNav = 'product-exit';
  if (pageEl) pageEl.classList.add('is-wash-exiting');
  wash.animate(
    [{ opacity: 0 }, { opacity: 1 }],
    { duration: 260, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' }
  );

  const navTimer = setTimeout(() => {
    if (!pendingProductWashExit) return;
    navigateTo(href);
  }, 225);

  const safetyTimer = setTimeout(() => {
    delete $('main').dataset.smoothNav;
    clearPendingProductWashExit({ removeOverlay: true });
  }, 2200);

  pendingProductWashExit = { productId, bg, wash, fallbackOrigin, navTimer, timer: safetyTimer };
  return true;
}

function completeProductWashExitTransition() {
  if (!pendingProductWashExit) return;
  const { productId, wash, fallbackOrigin, timer, navTimer } = pendingProductWashExit;
  clearTimeout(timer);
  clearTimeout(navTimer);
  pendingProductWashExit = null;
  $('main')?.classList.remove('is-route-entering');

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      delete $('main').dataset.smoothNav;
      if (!wash?.isConnected) return;
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
        wash.remove();
        return;
      }
      const { cx, cy } = resolveProductExitOrigin(productId, fallbackOrigin);
      const maxR = Math.ceil(Math.hypot(Math.max(cx, innerWidth - cx), Math.max(cy, innerHeight - cy)));
      wash.animate(
        [
          { clipPath: `circle(${maxR}px at ${cx}px ${cy}px)`, opacity: 1 },
          { clipPath: `circle(24px at ${cx}px ${cy}px)`, opacity: .86, offset: .8 },
          { clipPath: `circle(0px at ${cx}px ${cy}px)`, opacity: 0 }
        ],
        { duration: 660, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' }
      ).finished.catch(() => { }).finally(() => wash.remove());
    });
  });
}

let pendingArtistPassFlight = null;
let pendingArtistReturnFlight = null;

function captureArtistReturnOrigin(fallbackArtistId = '') {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  const cur = route();
  const artistId = cur.page === 'artist' ? cur.id : fallbackArtistId;
  const passEl = document.querySelector('.artist-pass-stage .artist-lanyard-pass');
  if (!artistId || !passEl) return false;
  const fromRect = passEl.getBoundingClientRect();
  if (fromRect.width < 10 || fromRect.height < 10) return false;
  if (pendingArtistReturnFlight) {
    clearTimeout(pendingArtistReturnFlight.timer);
    pendingArtistReturnFlight = null;
  }
  pendingArtistReturnFlight = {
    artistId,
    fromRect,
    timer: setTimeout(() => {
      pendingArtistReturnFlight = null;
    }, 1400)
  };
  return true;
}

function completeArtistReturnFlight() {
  if (!pendingArtistReturnFlight) return;
  const { artistId, fromRect, timer } = pendingArtistReturnFlight;
  clearTimeout(timer);
  pendingArtistReturnFlight = null;
  if (route().page !== 'artists') return;
  const destCard = document.querySelector(`.artist-lanyard-card[data-artist-id="${CSS.escape(artistId)}"]`);
  const destPass = destCard?.querySelector('.artist-lanyard-pass');
  if (!destCard || !destPass) return;

  destCard.dataset.flightActive = '1';
  destCard.classList.add('is-revealed', 'is-reveal-settled');
  destCard.style.transform = '';
  destPass.style.transform = '';
  const toRect = destPass.getBoundingClientRect();
  if (toRect.width < 10 || toRect.height < 10) {
    delete destCard.dataset.flightActive;
    return;
  }

  const originY = window.innerWidth <= 760 ? 14 : 18;
  const initialScale = Math.min(2.2, Math.max(0.8, fromRect.width / toRect.width));
  const rawDx = (fromRect.left + fromRect.width / 2) - (toRect.left + toRect.width / 2);
  const rawDy = (fromRect.top + originY * initialScale) - (toRect.top + originY);
  const dx = Math.max(-720, Math.min(720, rawDx));
  const dy = Math.max(-720, Math.min(720, rawDy));
  const dir = Math.abs(dx) < 12 ? 1 : (dx >= 0 ? -1 : 1);

  destCard._lanyardBody?.launchArrival({
    dx,
    dy,
    scale: initialScale,
    fadeIn: false,
    dir
  });

  const pageHead = document.querySelector('.artists-page .page-head');
  const rule = document.querySelector('.artists-page > hr.section-rule');
  if (pageHead) {
    [pageHead, ...pageHead.querySelectorAll('[data-reveal]'), ...(rule ? [rule] : [])].forEach(el => {
      el.classList.add('is-revealed', 'is-reveal-settled');
    });
    const returnTargets = [
      ...pageHead.querySelectorAll(':scope > :not(.breadcrumbs)'),
      ...(rule ? [rule] : [])
    ];
    returnTargets.forEach(el => {
      el.animate(
        [
          { transform: 'translate3d(0, -22px, 0) scale(1.08)', opacity: 0, filter: 'blur(3px)' },
          { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 1, filter: 'blur(0px)' }
        ],
        { duration: 560, delay: 20, easing: 'cubic-bezier(0.22, 0.61, 0.36, 1)', fill: 'both' }
      );
    });
  }
}

function animateArtistsHeaderExit() {
  document.querySelectorAll('.artists-head-exit-ghost').forEach(el => el.remove());
  const pageHead = document.querySelector('.artists-page .page-head');
  if (!pageHead) return;
  const rule = document.querySelector('.artists-page > hr.section-rule');
  const headRect = pageHead.getBoundingClientRect();
  if (headRect.width < 10 || headRect.height < 10) return;

  const ghost = document.createElement('div');
  ghost.className = 'artists-head-exit-ghost artists-page';
  ghost.setAttribute('aria-hidden', 'true');
  ghost.style.top = `${headRect.top}px`;
  ghost.style.left = `${headRect.left}px`;
  ghost.style.width = `${headRect.width}px`;
  ghost.append(pageHead.cloneNode(true));
  if (rule) ghost.append(rule.cloneNode(true));
  document.body.append(ghost);

  ghost.animate(
    [
      { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 1, filter: 'blur(0px)', offset: 0 },
      { transform: 'translate3d(0, -16px, 0) scale(1.06)', opacity: 0.38, filter: 'blur(1.5px)', offset: 0.48 },
      { transform: 'translate3d(0, -34px, 0) scale(1.12)', opacity: 0, filter: 'blur(4px)', offset: 1 }
    ],
    { duration: 500, easing: 'cubic-bezier(0.22, 0.61, 0.36, 1)', fill: 'forwards' }
  ).finished.catch(() => {}).finally(() => ghost.remove());
}

function launchArtistPassTransition(triggerEl, href) {
  saveRouteScroll(activeScrollRouteKey, window.scrollY);
  routeScrollMemory.set(routeScrollKey(href), 0);
  if (!triggerEl || !href || matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  const isCard = triggerEl.matches('.artist-lanyard-card');
  const passEl = isCard ? (triggerEl.querySelector('.artist-lanyard-pass') || triggerEl) : null;
  let fromRect;
  if (passEl) {
    const prevTransform = passEl.style.transform;
    passEl.style.transform = '';
    fromRect = passEl.getBoundingClientRect();
    passEl.style.transform = prevTransform;
  } else {
    fromRect = triggerEl.getBoundingClientRect();
  }
  if (fromRect.width < 4 || fromRect.height < 4) return false;
  if (pendingArtistPassFlight) {
    clearTimeout(pendingArtistPassFlight.timer);
    pendingArtistPassFlight = null;
  }
  pendingArtistPassFlight = {
    fromRect,
    fromCard: Boolean(passEl),
    timer: setTimeout(() => {
      pendingArtistPassFlight = null;
    }, 1400)
  };
  if (isCard) animateArtistsHeaderExit();
  navigateTo(href);
  return true;
}

function completeArtistPassFlight() {
  if (!pendingArtistPassFlight) return;
  const { fromRect, fromCard, timer } = pendingArtistPassFlight;
  clearTimeout(timer);
  pendingArtistPassFlight = null;
  const destWrap = document.querySelector('.artist-pass-stage .artist-lanyard-wrap');
  const destPass = destWrap?.querySelector('.artist-lanyard-pass');
  const destStrap = destWrap?.querySelector('.lanyard-strap');
  const destOverlay = destPass?.querySelector('.artist-lanyard-overlay');
  const details = document.querySelector('.artist-pass-details');
  const works = document.querySelector('.artist-works-reveal');
  const detailPage = document.querySelector('.artist-detail-page');
  if (!destWrap || !destPass) return;

  if (detailPage) detailPage.dataset.artistFlightActive = '1';

  // Mark detail cards as already revealed so scroll-reveal doesn't slide them
  details?.querySelectorAll('.artist-profile-banner, .artist-custom-section-card').forEach(el => {
    el.classList.add('is-revealed', 'is-reveal-settled');
  });

  const toRect = destPass.getBoundingClientRect();
  if (toRect.width < 10 || toRect.height < 10) {
    if (detailPage) delete detailPage.dataset.artistFlightActive;
    return;
  }

  const originY = 18;
  const initialScale = fromCard ? Math.min(1, Math.max(0.45, fromRect.width / toRect.width)) : 0.64;
  const rawDx = (fromRect.left + fromRect.width / 2) - (toRect.left + toRect.width / 2);
  const rawDy = (fromRect.top + originY * initialScale) - (toRect.top + originY);
  const dx = Math.max(-480, Math.min(480, rawDx));
  const dy = Math.max(-420, Math.min(420, rawDy));
  const dir = Math.abs(dx) < 12 ? 1 : (dx >= 0 ? -1 : 1);

  // Hand entire flight + jiggle to LanyardBody's single continuous physics loop (zero seam!)
  destWrap._lanyardBody?.launchArrival({
    dx: fromCard ? dx : dx * 0.55,
    dy: fromCard ? dy : dy * 0.45 + 32,
    scale: initialScale,
    fadeIn: !fromCard,
    dir
  });

  destOverlay?.animate(
    [{ opacity: 0 }, { opacity: 1 }],
    { duration: 360, delay: 130, easing: 'cubic-bezier(0.22, 0.61, 0.36, 1)', fill: 'both' }
  );

  if (!fromCard) {
    destStrap?.animate(
      [{ opacity: 0 }, { opacity: 1 }],
      { duration: 400, delay: 80, easing: 'cubic-bezier(0.22, 0.61, 0.36, 1)', fill: 'both' }
    );
  }

  // Intro card & artworks grid slowly spawn in place (no sliding/jumping transform)
  details?.animate(
    [{ opacity: 0 }, { opacity: 1 }],
    { duration: 540, delay: 110, easing: 'cubic-bezier(0.22, 0.61, 0.36, 1)', fill: 'both' }
  );

  works?.animate(
    [{ opacity: 0 }, { opacity: 1 }],
    { duration: 600, delay: 180, easing: 'cubic-bezier(0.22, 0.61, 0.36, 1)', fill: 'both' }
  );

  setTimeout(() => {
    if (detailPage?.isConnected) delete detailPage.dataset.artistFlightActive;
  }, 780);
}

document.addEventListener('click', async event => {
  if (liveSiteEditor?.isActive?.() && !event.target.closest('.live-site-editor-ui') && !event.target.closest('dialog')) return;
  const navLink = event.target.closest('.site-header a[href], #underlay-nav a[href]');
  if (navLink && canonicalRoutePath(navLink.getAttribute('href') || '') && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
    const href = navLink.getAttribute('href') || '/';
    const targetKey = routeScrollKey(href);
    routeScrollMemory.set(targetKey, 0);
    persistScrollMemory();
    navResetScrollPending = true;
    if (targetKey === activeScrollRouteKey) {
      event.preventDefault();
      closeUnderlayNav();
      navResetScrollPending = false;
      window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
      return;
    } else if (navLink.closest('#underlay-nav') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      event.preventDefault();
      if (underlayRouteTimer) { clearTimeout(underlayRouteTimer); underlayRouteTimer = 0; }
      document.body.classList.add('is-route-switching');
      closeUnderlayNav();
      underlayRouteTimer = window.setTimeout(() => {
        underlayRouteTimer = 0;
        const stage = document.getElementById('site-stage');
        if (stage) stage.style.transformOrigin = '';
        suppressNextViewTransition = true;
        smoothRouteEnterPending = true;
        navResetScrollPending = true;
        navigateTo(href);
      }, 240);
      return;
    }
  }
  const aboutLink = event.target.closest('a[data-about-link], a[href="/about/"], a[href="/about"], a[href="#about"]');
  if (aboutLink && !event.target.closest('[data-action]') && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
    if (navigateToStandaloneAbout()) {
      event.preventDefault();
      return;
    }
  }
  const artistReturnLink = event.target.closest('a[href="/artists"], a[href="/artists"]');
  if (artistReturnLink && route().page === 'artist' && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
    captureArtistReturnOrigin();
  }
  const productLink = event.target.closest('[data-product-card] a[href^="/product/"], [data-product-card] a[href^="#product/"]');
  if (productLink && !event.target.closest('[data-action]') && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && route().page !== 'admin') {
    const pid = productLink.closest('[data-product-card]')?.dataset?.productId || '';
    if (pid) trackProductClick(pid);
    if (launchProductWashTransition(productLink.closest('[data-product-card]'), productLink.getAttribute('href'), { x: event.clientX, y: event.clientY })) { event.preventDefault(); return; }
  }
  const heroBanner = event.target.closest('[data-hero-banner]');
  if (heroBanner && !event.target.closest('a, button, [data-action]') && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && route().page !== 'admin' && !liveSiteEditor?.isActive?.()) {
    const activeSlide = heroBanner.querySelector('[data-hero-slide].is-active') || heroBanner.querySelector('[data-hero-slide]');
    const heroProductHref = activeSlide?.dataset?.href || '';
    if (/^[#/]product\/.+/.test(heroProductHref)) {
      trackProductClick(heroProductHref.replace(/^[#/]product\//, ''));
      event.preventDefault();
      if (!launchProductWashTransition(activeSlide, heroProductHref, { x: event.clientX, y: event.clientY })) {
        navigateTo(heroProductHref);
      }
      return;
    }
  }
  const artistLink = event.target.closest('#main a[href^="/artist/"]:not(.product-float-btn), #main a[href^="#artist/"]:not(.product-float-btn)');
  if (artistLink && !event.target.closest('[data-action]') && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && route().page !== 'admin') {
    if (launchArtistPassTransition(artistLink, artistLink.getAttribute('href'))) { event.preventDefault(); return; }
  }
  if (route().page === 'product' && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
    const exitLink = event.target.closest('a[href]');
    if (exitLink && !exitLink.closest('#underlay-nav') && !event.target.closest('[data-action]') && !event.target.closest('[data-product-card] a[href^="/product/"], [data-product-card] a[href^="#product/"]')) {
      const exitHref = exitLink.getAttribute('href') || '';
      const exitClean = canonicalRoutePath(exitHref);
      const exitTargetPage = exitClean ? (exitClean.split('?')[0].replace(/^\/+/, '').split('/')[0] || 'home') : '';
      if (exitClean && !['product', 'checkout', 'admin', 'about'].includes(exitTargetPage) && exitClean !== currentRouteUrl()) {
        if (launchProductWashExitTransition(exitClean, exitLink)) { event.preventDefault(); return; }
      }
    }
  }
  const spaLink = event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey ? event.target.closest('a[href]') : null;
  if (spaLink && !spaLink.hasAttribute('download') && spaLink.getAttribute('target') !== '_blank') {
    const spaHref = spaLink.getAttribute('href') || '';
    const spaClean = canonicalRoutePath(spaHref);
    const actionHost = event.target.closest('[data-action]');
    if (spaClean && (!actionHost || actionHost.dataset.action === 'close-dialog')) {
      event.preventDefault();
      if (actionHost?.dataset.action === 'close-dialog') {
        const dlg = actionHost.closest('dialog');
        if (dlg) void closeDialog(dlg);
      }
      navigateTo(spaClean);
      return;
    }
  }
  const target = event.target.closest('[data-action]'); if (!target || target.disabled) return; const action = target.dataset.action, id = target.dataset.id;
  try {
    if (action === 'checkout-next') { if (checkoutStepValid()) setCheckoutStep(checkoutStep + 1); }
    else if (action === 'checkout-previous') { captureCheckout(); setCheckoutStep(checkoutStep - 1); }
    else if (action === 'checkout-edit-step') { captureCheckout(); setCheckoutStep(Number(target.dataset.step) || 1); }
    else if (action === 'toggle-checkout-note') {
      const box = target.closest('.review-note-disclosure');
      if (box) {
        const nextOpen = box.classList.toggle('is-open');
        target.setAttribute('aria-expanded', String(nextOpen));
        const link = target.querySelector('.review-change-link');
        if (link) link.textContent = nextOpen ? 'Done' : ($('checkout-notes')?.value.trim() ? 'Edit' : 'Add');
        if (nextOpen) {
          requestAnimationFrame(() => $('checkout-notes')?.focus({ preventScroll: true }));
        }
      }
    }
    else if (action === 'cart') { reconcileCart(); renderCart(); openDialog('cart-dialog'); pilotTelemetry?.noteFunnel?.('bag_open'); }
    else if (action === 'dismiss-cart-notice') { cartCleanupNotes = []; document.querySelectorAll('.cart-cleanup-note').forEach(el => el.remove()); }
    else if (action === 'cart-checkout') {
      if (performance.now() < (target._handledPointerUntil || 0) || target.dataset.busy === '1') return;
      const thumb = target.querySelector('.cart-slide-thumb');
      const travel = Math.max(24, (target.clientWidth || 0) - (thumb?.offsetWidth || 78) - 10);
      target.classList.add('is-completed');
      target.style.setProperty('--slide-x', `${travel}px`);
      target.style.setProperty('--slide-p', '1');
      triggerHaptic('success');
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        await new Promise(r => setTimeout(r, 520));
      }
      await runCartCheckout(target);
    }
    else if (action === 'payment-preview-return') { const preview = target.dataset.preview === 'true'; cartCleanupNotes.length = 0; renderCheckout(); const notice = $('checkout-notice'); if (notice) { notice.textContent = preview ? 'Preview only: no payment, order or stock reservation was recorded.' : 'Payment failed and the order was cancelled. Your cart is saved so you can try again.'; notice.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' }); } }
    else if (action === 'cancel-payment-preview') { $('payment-preview-dialog')?.close(); $('payment-preview-dialog')?.removeAttribute('open'); }
    else if (action === 'preview-payment-outcome') { if (!(await store.paymentPreviewEnabled())) return; $('payment-preview-dialog')?.close(); $('payment-preview-dialog')?.removeAttribute('open'); deliveryMap?.destroy(); deliveryMap = null; paymentSceneActive = true; try { await playPaymentOutcome(target.dataset.outcome === 'success' ? 'success' : 'failure', { preview: true, items: paymentAnimationItems() }); } finally { paymentSceneActive = false; } }
    else if (action === 'toggle-summary') { const collapsed = target.closest('.checkout-summary').classList.toggle('summary-collapsed'); target.setAttribute('aria-expanded', String(!collapsed)); target.querySelector('.summary-toggle-label').innerHTML = `${collapsed ? 'Order summary' : 'Hide summary'} <svg viewBox="0 0 24 24" class="ui-chevron" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>`; }
    else if (action === 'pick-banner-cta-pos' && isAdmin) {
      const form = $('banner-form'), pos = target.dataset.pos || 'below-text';
      if (form?.elements.bannerButtonPosition) {
        form.elements.bannerButtonPosition.value = pos;
        form.querySelectorAll('[data-action="pick-banner-cta-pos"]').forEach(btn => {
          const active = btn.dataset.pos === pos;
          btn.classList.toggle('is-active', active);
          btn.setAttribute('aria-pressed', String(active));
        });
        settingsDirty = true;
        settingsPreviewController?.update();
        settingsPreviewController?.highlight?.('.hero-banner-cta || [data-hero-banner]', { page: 'home' });
      }
    }
    else if (action === 'pick-banner-cta-style' && isAdmin) {
      const form = $('banner-form'), style = target.dataset.style || 'light';
      if (form?.elements.bannerButtonStyle) {
        form.elements.bannerButtonStyle.value = style;
        form.querySelectorAll('[data-action="pick-banner-cta-style"]').forEach(btn => {
          const active = btn.dataset.style === style;
          btn.classList.toggle('is-active', active);
          btn.setAttribute('aria-pressed', String(active));
        });
        settingsDirty = true;
        settingsPreviewController?.update();
        settingsPreviewController?.highlight?.('.hero-banner-cta || [data-hero-banner]', { page: 'home' });
      }
    }
    else if (action === 'reset-banner-cta-pos' && isAdmin) {
      const form = $('banner-form');
      if (form) {
        if (form.elements.bannerButtonPosition) form.elements.bannerButtonPosition.value = 'below-text';
        form.querySelectorAll('[data-action="pick-banner-cta-pos"]').forEach(btn => {
          const active = btn.dataset.pos === 'below-text';
          btn.classList.toggle('is-active', active);
          btn.setAttribute('aria-pressed', String(active));
        });
        if (form.elements.bannerButtonOffsetX) form.elements.bannerButtonOffsetX.value = '0';
        if (form.elements.bannerButtonOffsetY) form.elements.bannerButtonOffsetY.value = '0';
        if ($('banner-cta-x-val')) $('banner-cta-x-val').textContent = '0px';
        if ($('banner-cta-y-val')) $('banner-cta-y-val').textContent = '0px';
        settingsDirty = true;
        settingsPreviewController?.update();
        settingsPreviewController?.highlight?.('.hero-banner-cta || [data-hero-banner]', { page: 'home' });
      }
    }
    else if (action === 'apply-promo') {
      const ctx = target.dataset.context || 'cart';
      const input = $(`${ctx}-promo-input`) || target.closest('.promo-code-box')?.querySelector('input');
      const raw = String(input?.value || '').trim().toUpperCase();
      if (!raw) {
        promoFeedback = 'Enter a promo code first.';
      } else {
        const test = calculateDiscounts({
          subtotalPaise: Math.round(subtotal(lines()) * 100),
          totalQty: lines().reduce((sum, item) => sum + item.quantity, 0),
          shippingPaise: shippingPaiseForQuantity(lines().reduce((sum, item) => sum + item.quantity, 0)),
          promoCode: raw,
          promos: storePromos
        });
        if (test.promoError) {
          appliedPromoCode = '';
          promoFeedback = test.promoError;
        } else {
          appliedPromoCode = test.appliedCode;
          promoFeedback = '';
          toast(`Promo code ${test.appliedCode} applied.`);
        }
      }
      if ($('cart-dialog')?.open) renderCart();
      if (route().page === 'checkout' && $('checkout-form')) { captureCheckout(); renderCheckout(); }
    }
    else if (action === 'remove-promo') {
      appliedPromoCode = '';
      promoFeedback = '';
      if ($('cart-dialog')?.open) renderCart();
      if (route().page === 'checkout' && $('checkout-form')) { captureCheckout(); renderCheckout(); }
    }
    else if (action === 'close-dialog') { await closeDialog(target.closest('dialog')); }
    else if (action === 'search') { openDialog('search-dialog'); $('search-input')?.focus(); renderSearch(); }
    else if (action === 'clear-search') { const inp = $('search-input'); if (inp) { inp.value = ''; inp.focus(); renderSearch(); } }
    else if (action === 'menu') { toggleUnderlayNav(); }
    else if (action === 'close-menu') { closeUnderlayNav(); }
    else if (action === 'collections') { const menu = $('collection-menu'); setPopoverOpen(menu, menu.hidden, target); }
    else if (action === 'toggle-policy-toc') {
      const toc = target.closest('.policy-toc');
      if (toc) {
        const open = toc.classList.toggle('is-open');
        target.setAttribute('aria-expanded', String(open));
      }
    }
    else if (action === 'scroll-policy-sec') {
      const targetId = target.dataset.target || '';
      const sec = document.getElementById(targetId);
      const toc = target.closest('.policy-toc');
      if (toc) {
        toc.querySelectorAll('.policy-toc-chip').forEach(c => c.classList.toggle('is-active', c === target));
        const cur = toc.querySelector('.policy-toc-current');
        const txt = target.querySelector('.policy-toc-title')?.textContent?.trim();
        if (cur && txt) cur.textContent = txt;
        toc.classList.remove('is-open');
        toc.querySelector('.policy-toc-toggle')?.setAttribute('aria-expanded', 'false');
      }
      policySpyLockUntil = performance.now() + 720;
      sec?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    }
    else if (action === 'add') { pilotTelemetry?.noteFunnel?.('add_to_bag'); if (cart.some(c => c.id === id)) { renderCart(); openDialog('cart-dialog'); return; } if (addToCart(id, 1, false)) { const prod = products.find(x => x.id === id); if (prod) trackPixelEvent('add_to_cart', { itemId: prod.id, itemName: prod.title, value: Number(prod.price) || 0 }); await animateCart(target); syncInBagButtons(); toast(prod ? `${prod.title} added to bag.` : 'Added to bag.'); if (target.isConnected) { setTimeout(() => { if (target.isConnected) { target.classList.remove('clicked'); target.removeAttribute('aria-label'); } }, 250); } } }
    else if (action === 'quick-buy') { if (!catalogSynced) return toast('Syncing live stock — please wait a moment.'); pilotTelemetry?.noteFunnel?.('add_to_bag'); if (cart.some(c => c.id === id) || addToCart(id, 1, false)) { const prod = products.find(x => x.id === id); if (prod) trackPixelEvent('add_to_cart', { itemId: prod.id, itemName: prod.title, value: Number(prod.price) || 0 }); $('main').dataset.smoothNav = 'checkout'; await closeDialogs({ immediate: true }); navigateTo('checkout'); } }
    else if (action === 'print-label') { if (isAdmin) { const request = requestList.find(o => o.id === id); if (request) { if (!canPrintOrderLabel(request)) return toast('Labels are only available for active paid orders.'); const { openLabel } = await loadLabelsMod(); await openLabel(request, { load: store.loadLabel, save: store.saveLabel, thermalPrinter, onPrinted: ids => markOrdersPrinted(ids) }); } } }
    else if (action === 'add-detail' || action === 'buy-now') { if (!catalogSynced) return toast('Syncing live stock — please wait a moment.'); pilotTelemetry?.noteFunnel?.('add_to_bag'); const prod = products.find(x => x.id === id); if (action === 'buy-now') { if (cart.some(c => c.id === id) || addToCart(id, 1, false)) { if (prod) trackPixelEvent('add_to_cart', { itemId: prod.id, itemName: prod.title, value: Number(prod.price) || 0 }); $('main').dataset.smoothNav = 'checkout'; navigateTo('checkout'); } } else { if (cart.some(c => c.id === id)) { renderCart(); openDialog('cart-dialog'); return; } if (addToCart(id, 1, false)) { if (prod) trackPixelEvent('add_to_cart', { itemId: prod.id, itemName: prod.title, value: Number(prod.price) || 0 }); await animateCart(target); syncInBagButtons(); toast(prod ? `${prod.title} added to bag.` : 'Added to bag.'); if (target.isConnected) { setTimeout(() => { if (target.isConnected) { target.classList.remove('clicked'); target.removeAttribute('aria-label'); } }, 250); } } } }
    else if (action === 'set-bag-attachment') {
      const item = cart.find(c => c.id === id);
      if (item) {
        item.attachmentId = target.dataset.attachmentId || '';
        pilotTelemetry?.noteFunnel?.('back_attachment');
        persistCart(); renderCart();
        if (route().page === 'checkout') { captureCheckout(); renderCheckout(); }
      }
    }
    else if (action === 'toggle-bag-attach-preview') {
      if (openAttachPreviewIds.has(id)) openAttachPreviewIds.delete(id);
      else openAttachPreviewIds.add(id);
      renderCart();
    }
    else if (action === 'remove') { openAttachPreviewIds.delete(id); clearCustomization(id); cart = cart.filter(c => c.id !== id); persistCart(); renderCart(); if (route().page === 'checkout') { captureCheckout(); renderCheckout(); } }
    else if (action === 'quantity') {
      const context = target.dataset.context, delta = Number(target.dataset.delta), control = target.closest('.quantity');
      if (![-1, 1].includes(delta) || !control) return;
      const product = products.find(item => item.id === id) || rememberedProducts.get(id);
      if (context === 'product') {
        const input = control.querySelector('[data-quantity]'); if (!input || !product) return;
        const stock = Math.max(1, Number(product.stock) || 1), value = Math.max(1, Math.min(MAX_ITEM_QUANTITY, stock, Number(input.value || 1) + delta));
        control.outerHTML = quantityControl(id, value, stock, 'product');
      } else {
        const line = cart.find(item => item.id === id); if (!line) return;
        const stock = Number(product?.stock), maximum = Math.min(MAX_ITEM_QUANTITY, Math.max(1, Number.isFinite(stock) && stock > 0 ? stock : MAX_ITEM_QUANTITY));
        const value = Math.max(1, Math.min(maximum, line.quantity + delta));
        if (value === line.quantity) { if (delta > 0) toast(`Limit ${MAX_ITEM_QUANTITY} per artwork.`); return; }
        line.quantity = value; persistCart(); renderCart();
        if (route().page === 'checkout') { captureCheckout(); renderCheckout(); }
      }
    }
    else if (action === 'zoom') {
      const mainImg = $('product-main-image'), zoomImg = $('zoom-image');
      if (mainImg && zoomImg) {
        const hd = mainImg.dataset.hdSrc || mainImg.src;
        delete zoomImg.dataset.hdLoaded;
        if (hd && hd !== mainImg.src) zoomImg.dataset.hdSrc = hd; else delete zoomImg.dataset.hdSrc;
        if (mainImg.dataset.fallbackSrc) zoomImg.dataset.fallbackSrc = mainImg.dataset.fallbackSrc; else delete zoomImg.dataset.fallbackSrc;
        zoomImg.src = mainImg.src;
        zoomImg.alt = mainImg.alt;
        openDialog('image-dialog', { fromRect: mainImg.getBoundingClientRect() });
      }
    }
    else if (action === 'remove-product-image') { const rmIdx = Number(target.dataset.index); editingImages.splice(rmIdx, 1); editingBackups.splice(rmIdx, 1); renderSavedProductImages(); renderEditorCardPreview(); }
    else if (action === 'product-tab') {
      const next = target.dataset.tab || 'desc';
      activeProductTab = next;
      const panelRoot = target.closest('.product-detail-panel');
      panelRoot?.querySelectorAll('[data-action="product-tab"]').forEach(btn => {
        const on = btn.dataset.tab === next;
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-selected', String(on));
      });
      panelRoot?.querySelectorAll('[data-tab-panel]').forEach(p => { p.hidden = p.dataset.tabPanel !== next; });
    }
    else if (action === 'thumbnail') {
      const p = products.find(p => p.id === route().id);
      const mainImg = $('product-main-image');
      if (mainImg && p) {
        const prog = progressiveImageSources(p, Number(target.dataset.index) || 0, categoryOf(p.category)?.image);
        delete mainImg.dataset.hdLoaded;
        if (prog.hdSrc) mainImg.dataset.hdSrc = prog.hdSrc; else delete mainImg.dataset.hdSrc;
        if (prog.fallbackSrc) mainImg.dataset.fallbackSrc = prog.fallbackSrc; else delete mainImg.dataset.fallbackSrc;
        mainImg.src = prog.src;
        sampleAndWashProductImage(mainImg);
      }
      document.querySelectorAll('.thumbs button').forEach(b => { const on = b === target; b.classList.toggle('active', on); b.classList.toggle('is-active', on); });
    }
    else if (action === 'signin' || action === 'signin-redirect') { target.disabled = true; const p = store.signIn({ redirect: action === 'signin-redirect' }); await p; if (target.isConnected) target.disabled = false; }
    else if (action === 'auth-mode') {
      authMode = target.dataset.authMode === 'signup' ? 'signup' : 'signin';
      forgotStep = 'email'; forgotBusy = false; clearForgotCooldown();
      authError = ''; authNotice = '';
      renderAuthSurface();
    }
    else if (action === 'toggle-password') {
      const wrap = target.closest('.password-input-wrap');
      const input = wrap?.querySelector('input');
      if (input) {
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        target.textContent = show ? 'Hide' : 'Show';
        target.setAttribute('aria-pressed', String(show));
        target.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
      }
    }
    else if (action === 'forgot-password') {
      const emailInput = document.querySelector('#email-auth-form input[name="email"]');
      const prefill = String(emailInput?.value || '').trim().toLowerCase();
      if (prefill) forgotEmail = prefill;
      authMode = 'forgot';
      forgotStep = 'email';
      forgotBusy = false;
      authError = ''; authNotice = '';
      restoreForgotCooldownFor(forgotEmail);
      renderAuthSurface();
      setTimeout(() => $('forgot-email-input')?.focus(), 20);
    }
    else if (action === 'forgot-resend') {
      await runForgotPasswordSend(forgotEmail);
    }
    else if (action === 'forgot-change-email') {
      forgotStep = 'email';
      forgotBusy = false;
      clearForgotCooldown();
      authError = ''; authNotice = '';
      renderAuthSurface();
      setTimeout(() => $('forgot-email-input')?.focus(), 20);
    }
    else if (action === 'skip-save-address') { $('save-address-prompt').remove(); }
    else if (action === 'save-checkout-address') { target.disabled = true; if (!user || user.isAnonymous) await store.signIn(); const profile = normalizeProfile(completedRequest.customer); await store.saveProfile(profile); accountState.profile = profile; if ($('save-address-prompt')) $('save-address-prompt').innerHTML = '<p role="status">Your address and confirmed pin are saved for next time.</p>'; }
    else if (action === 'cancel-request') { target.disabled = true; const form = target.closest('.cancel-form'); await store.cancelRequest(id, form.querySelector('textarea').value); await fetchCustomerAccount(); toast('Your cancellation has been saved.'); }
    else if (action === 'download-invoice') { target.disabled = true; try { const [invoice, { invoicePDF, downloadFile }] = await Promise.all([store.callBackend('getInvoice', { requestId: id }), loadDownloadsMod()]); const pdf = await invoicePDF(invoice); downloadFile(pdf, 'invoice-' + String(invoice.number || id).replace(/[^a-zA-Z0-9_-]/g, '') + '.pdf', 'application/pdf'); toast('PDF invoice downloaded.'); } finally { target.disabled = false; } }
    else if (action === 'pay-request') {
      target.disabled = true;
      const purpose = target.dataset.purpose || 'items';
      const loader = createLoaderController();
      loader.show('Opening secure checkout…');
      try {
        const { payRequest } = await loadPaymentsMod();
        await payRequest(id, purpose, { onOpen: () => loader.hide(), onVerifying: () => loader.show('Verifying payment…') });
        await fetchCustomerAccount();
        toast(purpose === 'shipping' ? 'Shipping payment successful. Thank you!' : 'Payment successful. Thank you!');
      } catch (err) {
        loader.show('Checking payment status…');
        const cancelResult = await store.callBackend('cancelFailedPayment', { requestId: id, purpose, reason: err?.message || 'Payment failed' }).catch(() => null);
        await fetchCustomerAccount();
        if (cancelResult?.paid === true) toast(purpose === 'shipping' ? 'Shipping payment successful. Thank you!' : 'Payment successful. Thank you!');
        else toast(purpose === 'shipping' ? 'Shipping payment failed.' : 'Payment failed. Order cancelled.');
      } finally {
        loader.hide();
        if (target.isConnected) target.disabled = false;
      }
    }
    else if (action === 'approve-quote') { const request = requestList.find(r => r.id === id); if (request) { const { openQuoteEditor } = await loadQuoteEditorMod(); openQuoteEditor(request, { approve: data => store.callBackend('approveQuote', data), onSaved: () => { requestsLoaded = false; renderAdminContent(); } }); } }
    else if (action === 'resolve-cancellation') {
      const order = requestList.find(o => o.id === id);
      const approve = target.dataset.approve === 'true';
      const refLabel = id.slice(0, 8).toUpperCase();
      const isRazorpayPaid = order?.paymentStatus === 'captured' && order?.paymentMethod !== 'manual';
      const remainingRupees = Math.max(0, ((Number(order?.quote?.amount) || 0) - (Number(order?.refundedAmount) || 0)) / 100);
      if (approve) {
        const confirmMsg = isRazorpayPaid && remainingRupees >= 1
          ? `Cancel order #${refLabel}, release stock, and automatically refund ${money(remainingRupees)} via Razorpay?`
          : `Cancel order #${refLabel}${order?.inventoryReserved ? ' and release reserved stock' : ''}?`;
        if (!window.confirm(confirmMsg)) return;
      }
      target.disabled = true;
      try {
        const res = await withSavingOverlay(approve && isRazorpayPaid ? 'Cancelling order & issuing Razorpay refund…' : 'Updating order…', () => store.callBackend('resolveCancellation', { requestId: id, approve }));
        requestsLoaded = false;
        renderAdminContent();
        if (res?.autoRefunded) toast(`Order #${refLabel} cancelled and ${money((res.refundedPaise || 0) / 100)} refunded via Razorpay.`);
        else if (res?.refundError) toast(`Order #${refLabel} cancelled, but automatic refund failed: ${res.refundError}. Use the Refund button to retry.`);
        else toast(approve ? `Order #${refLabel} cancelled.` : `Cancellation declined for #${refLabel}.`);
      } finally {
        if (target.isConnected) target.disabled = false;
      }
    }
    else if (action === 'uncancel-order' && isAdmin) {
      const refLabel = id.slice(0, 8).toUpperCase();
      if (!window.confirm(`Un-cancel order #${refLabel}? This will restore the order and re-reserve artwork stock.`)) return;
      target.disabled = true;
      try {
        await withSavingOverlay('Restoring order…', () => store.uncancelOrder(id));
        requestsLoaded = false;
        renderAdminContent();
        toast(`Order #${refLabel} restored from cancelled.`);
      } finally {
        if (target.isConnected) target.disabled = false;
      }
    }
    else if (action === 'manual-paid') { const box = target.closest('.manual-payment-controls'), method = box.querySelector('[name=manual-method]').value, reference = box.querySelector('[name=manual-reference]').value.trim(); if (!reference) return toast('Enter the offline payment reference.'); target.disabled = true; await withSavingOverlay('Recording offline payment…', () => store.callBackend('setManualPaymentStatus', { requestId: id, status: 'paid', method, reference })); requestsLoaded = false; renderAdminContent(); toast('Offline payment recorded.'); }
    else if (action === 'manual-unpaid') { if (!window.confirm('Mark this offline payment unpaid? Confirm that the money was never received or has been returned.')) return; target.disabled = true; await withSavingOverlay('Updating payment status…', () => store.callBackend('setManualPaymentStatus', { requestId: id, status: 'unpaid' })); requestsLoaded = false; renderAdminContent(); toast('Offline payment marked unpaid.'); }
    else if (action === 'manual-refund') { if (!window.confirm('Confirm that you have already returned the offline payment to the customer.')) return; target.disabled = true; await withSavingOverlay('Recording offline refund…', () => store.callBackend('setManualPaymentStatus', { requestId: id, status: 'refunded' })); requestsLoaded = false; renderAdminContent(); toast('Offline refund recorded.'); }
    else if (action === 'review-checkout-cart') { captureCheckout(); renderCheckout(); renderCart(); openDialog('cart-dialog'); }
    else if (action === 'account-refresh' || action === 'account-more') { await fetchCustomerAccount(action === 'account-more'); }
    else if (action === 'resend-verification') {
      if (verifyBusy || Date.now() < verifyCooldownUntil) return;
      verifyBusy = true; verifyNotice = 'Sending verification email…';
      syncVerifyCountdownDom();
      try {
        const res = await store.resendVerificationEmail();
        if (res?.alreadyVerified) {
          const refreshed = await store.refreshAuthUser();
          user = refreshed.user || user;
          clearVerifyCooldown();
          verifyNotice = 'Your email is already verified.';
          toast('Email verified!');
          if (route().page === 'account') renderAccount();
          else if (route().page === 'checkout') { captureCheckout(); renderCheckout(); }
          return;
        }
        verifyNotice = `Verification email sent${user?.email ? ` to ${user.email}` : ''}! Check your inbox or Spam folder.`;
        startVerifyCooldown(60);
        toast('Verification email sent.');
      } catch (error) {
        const friendly = store.friendlyError(error);
        verifyNotice = friendly;
        if (error?.retryAfterSec || error?.resetAt) {
          startVerifyCooldown(error.retryAfterSec || Math.ceil((error.resetAt - Date.now()) / 1000), { resetAtMs: error.resetAt || 0, resetAtIst: error.resetAtIst || '' });
        } else if (error?.code === 'auth/too-many-requests') {
          startVerifyCooldown(300);
        }
      } finally {
        verifyBusy = false;
        syncVerifyCountdownDom();
      }
    }
    else if (action === 'refresh-verification') {
      if (verifyBusy) return;
      verifyBusy = true; verifyNotice = 'Checking verification status…';
      syncVerifyCountdownDom();
      try {
        const refreshed = await store.refreshAuthUser();
        user = refreshed.user || user;
        if (refreshed.emailVerified) {
          try { const me = await store.callBackend('currentUser'); isAdmin = Boolean(me?.admin); isMasterAdmin = Boolean(me?.masterAdmin); applyAboutPageVisibility(); } catch { }
          verifyNotice = ''; clearVerifyCooldown();
          toast('Email verified! Thank you.');
          if (route().page === 'account') renderAccount();
          else if (route().page === 'checkout') { captureCheckout(); renderCheckout(); }
          return;
        } else {
          verifyNotice = 'Not verified yet — click the link in your email inbox first, then tap I’ve verified.';
          toast('Email not verified yet.');
        }
      } catch (error) {
        verifyNotice = store.friendlyError(error);
      } finally {
        verifyBusy = false;
        syncVerifyCountdownDom();
      }
    }
    else if (action === 'export-my-data') {
      if (privacyBusy) return;
      privacyBusy = true; privacyNotice = 'Preparing your data export…'; renderAccount();
      try {
        const [exported, { downloadFile }] = await Promise.all([store.exportMyData(), loadDownloadsMod()]);
        const stamp = new Date().toISOString().slice(0, 10);
        downloadFile(JSON.stringify(exported, null, 2), `hehe-cafe-my-data-${stamp}.json`, 'application/json');
        privacyNotice = 'Your data export (JSON) has been downloaded.';
        toast('Data export downloaded.');
      } catch (error) {
        privacyNotice = store.friendlyError(error);
      } finally {
        privacyBusy = false;
        if (route().page === 'account') renderAccount();
      }
    }
    else if (action === 'delete-saved-data') {
      if (privacyBusy) return;
      if (!window.confirm('Delete your saved profile details, delivery pin, and uploaded reference photos? Your account login and order history stay intact.')) return;
      privacyBusy = true; privacyNotice = 'Deleting saved profile and uploads…'; renderAccount();
      try {
        await store.deleteMySavedData();
        accountState.profile = {};
        accountState.profileError = '';
        profileDraftLocation = undefined;
        checkoutDraft = {};
        checkoutTouched.clear();
        clearPendingCheckout();
        privacyNotice = 'Your saved address, delivery pin, and uploaded reference photos have been deleted.';
        toast('Saved personal data deleted.');
      } catch (error) {
        privacyNotice = store.friendlyError(error);
      } finally {
        privacyBusy = false;
        if (route().page === 'account') renderAccount();
      }
    }
    else if (action === 'delete-my-account') {
      if (privacyBusy) return;
      const typed = String($('delete-account-confirm')?.value || '').trim();
      if (typed !== 'DELETE MY ACCOUNT') {
        privacyNotice = 'Type DELETE MY ACCOUNT in the box above before tapping delete.';
        if ($('privacy-notice')) $('privacy-notice').textContent = privacyNotice;
        $('delete-account-confirm')?.focus();
        return;
      }
      if (!window.confirm('Permanently delete your hehe.cafe account and personal data? This cannot be undone.')) return;
      privacyBusy = true; privacyNotice = 'Deleting your account…'; renderAccount();
      try {
        await store.deleteMyAccount('DELETE MY ACCOUNT');
        cart = []; persistCart(); clearPendingCheckout(); clearCustomizations();
        checkoutDraft = {}; checkoutTouched.clear(); completedRequest = null; orderNote = ''; profileDraftLocation = undefined;
        stopCustomerOrdersRealtime(); stopAdminOrdersLivePoll();
        clearVerifyCooldown(); verifyNotice = ''; privacyNotice = '';
        accountState = { requests: [], profile: {}, loaded: false, loading: false, orderFilter: 'all', orderQuery: '' };
        try { await store.signOut(); } catch { }
        user = null; isAdmin = false; isMasterAdmin = false;
        clearAboutAdminHint();
        applyAboutPageVisibility();
        privacyBusy = false;
        navigateTo('/');
        render();
        toast('Your account and personal data have been permanently deleted.');
      } catch (error) {
        privacyBusy = false;
        privacyNotice = store.friendlyError(error);
        if (route().page === 'account') renderAccount();
      }
    }
    else if (action === 'account-order-filter') { accountState.orderFilter = target.dataset.filter || 'all'; refreshAccountOrdersList(); }
    else if (action === 'order-card-tab') {
      const card = target.closest('.customer-request'), nextTab = target.dataset.orderTab || 'overview';
      card?.querySelectorAll('[data-action="order-card-tab"]').forEach(btn => {
        const on = btn.dataset.orderTab === nextTab;
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-selected', String(on));
      });
      card?.querySelectorAll('[data-order-panel]').forEach(panel => { panel.hidden = panel.dataset.orderPanel !== nextTab; });
    }
    else if (action === 'request-customizations') { await showProductCustomizations(id); }
    else if (action === 'remove-reference') { removeReference(id, target.dataset.fileId); refreshReferencePreviews(id); }
    else if (action === 'signout') { await animateLogout(target); await store.signOut(); navigateTo('account'); }
    else if (action === 'admin-tab') { if (!confirmLeaveAdminTab()) return; adminTab = target.dataset.tab; const nextPath = '/admin/' + adminTab; if (location.pathname === nextPath) renderAdmin(); else navigateTo(nextPath); }
    else if (action === 'admin-policy-tab') { if (!confirmLeaveAdminTab()) return; activePolicyTab = target.dataset.policy || 'contact'; adminTab = 'policies'; const nextPath = '/admin/' + activePolicyTab; if (location.pathname === nextPath) renderAdmin(); else navigateTo(nextPath); }
    else if (action === 'open-site-preview' && isAdmin) {
      const defaultPage = adminTab === 'artists' ? 'artists' : adminTab === 'policies' ? activePolicyTab : 'home';
      const { openSitePreviewModal } = await loadSitePreviewMod();
      modalPreviewController?.destroy();
      modalPreviewController = openSitePreviewModal($('site-preview-dialog'), {
        getContent: () => siteContent,
        getProducts: () => products,
        getSettings: () => adminTab === 'settings' ? draftSettingsFromForm() : storeSettings,
        getHeader: () => document.querySelector('.site-header').outerHTML,
        getArtists: () => artists,
        initialPage: defaultPage
      });
    }
    else if (action === 'toggle-products-preview' && isAdmin) { productsPreviewOpen = !productsPreviewOpen; syncProductsPreview(); }
    else if (action === 'set-order-filter' && isAdmin) { orderStatusFilter = target.dataset.status || 'all'; renderOrdersCards(); }
    else if (action === 'toggle-order-card' && isAdmin) {
      const card = target.closest('.order-card');
      if (expandedOrderIds.has(id)) expandedOrderIds.delete(id); else expandedOrderIds.add(id);
      const isOpen = expandedOrderIds.has(id);
      card?.classList.toggle('is-open', isOpen);
      const body = card?.querySelector('.order-card-body'); if (body) body.hidden = !isOpen;
      card?.querySelectorAll('[data-action="toggle-order-card"]').forEach(btn => btn.setAttribute('aria-expanded', String(isOpen)));
      const chev = card?.querySelector('.order-expand-chevron'); if (chev) chev.setAttribute('aria-label', isOpen ? 'Collapse order details' : 'Expand order details');
    }
    else if (action === 'new-product') openEditor();
    else if (action === 'edit-product') openEditor(id);
    else if (action === 'move-product') { await moveProductOrder(id, Number(target.dataset.dir) || 0); syncProductsPreview(); }
    else if (action === 'toggle-product-flag') { target.disabled = true; try { await toggleProductFlag(id, target.dataset.field); syncProductsPreview(); } finally { if (target.isConnected) target.disabled = false; } }
    else if (action === 'toggle-stock') { target.disabled = true; try { await quickToggleStock(id); syncProductsPreview(); } finally { if (target.isConnected) target.disabled = false; } }
    else if (action === 'edit-inline-price') { inlinePriceEditId = id; renderAdminTable(); const input = document.querySelector('.inline-price-form input'); input?.focus(); input?.select(); }
    else if (action === 'cancel-inline-price') { inlinePriceEditId = null; renderAdminTable(); }
    else if (action === 'archive-product') { await withSavingOverlay('Archiving artwork…', () => store.archiveProduct(id)); $('editor-dialog').close(); toast('Product archived. Edit it to publish it again.'); syncProductsPreview(); }
    else if (action === 'delete-product' && isAdmin) {
      const item = products.find(p => p.id === id);
      if (!item) return;
      if (!window.confirm(`Permanently remove "${item.title}"? This deletes the artwork from your catalogue.`)) return;
      await withSavingOverlay('Removing artwork…', () => store.deleteProduct(id));
      products = products.filter(p => p.id !== id);
      if ($('editor-dialog')?.open) $('editor-dialog').close();
      if ($('admin-product-table')) renderAdminTable();
      if ($('admin-total-count')) $('admin-total-count').textContent = products.length;
      if ($('admin-published-count')) $('admin-published-count').textContent = products.filter(p => p.visible).length;
      if ($('admin-sold-count')) $('admin-sold-count').textContent = products.filter(p => !p.stock).length;
      syncProductsPreview();
      toast(`Removed "${item.title}".`);
    }
    else if (action === 'delete-order' && isMasterAdmin) {
      const order = requestList.find(o => o.id === id);
      const refLabel = order ? `#${order.id.slice(0, 8).toUpperCase()}` : 'this order';
      if (!window.confirm(`Permanently delete ${refLabel} and its sales records? Any reserved stock will be restored.`)) return;
      await withSavingOverlay('Deleting order…', () => store.deleteOrder(id));
      requestList = requestList.filter(o => o.id !== id);
      selectedLabelOrders.delete(id);
      expandedOrderIds.delete(id);
      updateAdminOrdersBadge();
      if ($('requests-shell')) renderRequests();
      toast(`Deleted order ${refLabel}.`);
    }
    else if (action === 'delete-all-orders' && isMasterAdmin) {
      const typed = window.prompt('Type DELETE ALL ORDERS to permanently delete every order and its sales records. Reserved stock will be restored.');
      if (typed !== 'DELETE ALL ORDERS') return;
      let totalDeleted = 0;
      await withSavingOverlay('Deleting all orders…', async () => {
        while (true) {
          const res = await store.deleteAllOrders('DELETE ALL ORDERS');
          totalDeleted += Number(res?.deletedCount) || 0;
          if (!res?.hasMore) break;
        }
      });
      requestList = []; selectedLabelOrders.clear(); expandedOrderIds.clear();
      updateAdminOrdersBadge();
      if ($('requests-shell')) renderRequests();
      toast(`Deleted ${totalDeleted} ${totalDeleted === 1 ? 'order' : 'orders'}.`);
    }
    else if (action === 'reset-label-printed' && isAdmin) {
      await markOrdersPrinted([id], true);
      toast('Label marked as unprinted.');
    }
    else if (action === 'thermal-connect-usb' && isAdmin) {
      const state = await thermalPrinter.connectUSB();
      if (state) { syncAdminOrdersLivePoll(); toast(`Connected ${state.deviceName}.`); void runContinuousAutoPrint(); }
    }
    else if (action === 'thermal-connect-serial' && isAdmin) {
      const state = await thermalPrinter.connectSerial();
      if (state) { syncAdminOrdersLivePoll(); toast(`Connected ${state.deviceName}.`); void runContinuousAutoPrint(); }
    }
    else if (action === 'thermal-disconnect' && isAdmin) {
      await thermalPrinter.disconnect();
      syncThermalDockUI();
      toast('Thermal printer disconnected.');
    }
    else if (action === 'thermal-test-print' && isAdmin) {
      const template = await loadCachedLabelTemplate().catch(() => ({}));
      await thermalPrinter.printTestLabel(template);
      toast('Test label sent to thermal printer.');
    }
    else if (action === 'print-unprinted-labels' && isAdmin) {
      const state = thermalPrinter.getState();
      const printableOrders = requestList.filter(o => canPrintOrderLabel(o));
      const pool = getUnprintedOrders(printableOrders, { paidOnly: state.autoPrintPaidOnly !== false });
      const targets = pool.length ? pool : getUnprintedOrders(printableOrders, { paidOnly: false });
      if (!targets.length) return toast('No unprinted orders waiting.');
      if (thermalPrinter.isHardwareConnected()) {
        const template = await loadCachedLabelTemplate().catch(() => ({}));
        let count = 0;
        await withSavingOverlay(`Printing ${targets.length} labels…`, async () => {
          await thermalPrinter.printBatch(targets, template, {
            onEachPrinted: async req => { count += 1; await markOrdersPrinted([req.id]); }
          });
        });
        toast(`Printed ${count} thermal ${count === 1 ? 'label' : 'labels'}.`);
      } else {
        const fallbackMode = ['browser-2in', 'tspl-2in', 'escpos'].includes(state.protocol) ? 'thermal-2in' : 'thermal';
        const { openBatchLabels } = await loadLabelsMod();
        await openBatchLabels(targets, { load: store.loadLabel, defaultMode: fallbackMode, thermalPrinter, onPrinted: ids => markOrdersPrinted(ids) });
      }
    }
    else if (action === 'new-artist') openArtistEditor();
    else if (action === 'edit-artist') openArtistEditor(id);
    else if (action === 'delete-artist') { if (window.confirm('Remove this artist profile?')) { const next = normalizeArtists(artists.filter(a => a.id !== id)); await withSavingOverlay('Removing artist…', () => store.saveArtists(next)); artists = next; $('editor-dialog').close(); if (adminTab === 'artists') renderAdminArtists(); toast('Artist profile removed.'); } }
    else if (action === 'refresh-requests') { requestsCursor = null; requestsHasMore = false; requestsLoaded = false; renderAdminContent(); }
    else if (action === 'admin-load-more-orders' && isAdmin) { await fetchRequests({ more: true }); }
    else if (action === 'view-requests') { adminTab = 'requests'; requestsCursor = null; requestsHasMore = false; requestsLoaded = false; navigateTo('admin/requests'); }
    else if (action === 'select-labels-four' && isAdmin) {
      selectedLabelOrders.clear();
      const visibleOrders = filterOrders(requestList, { query: orderSearch, status: orderStatusFilter }).filter(o => canPrintOrderLabel(o));
      const paid = visibleOrders.filter(o => o.paymentStatus === 'captured');
      const pool = paid.length >= 4 ? paid : [...paid, ...visibleOrders.filter(o => o.paymentStatus !== 'captured')];
      pool.slice(0, 4).forEach(o => selectedLabelOrders.add(o.id));
      updateBatchLabelBar();
    }
    else if (action === 'select-labels-all' && isAdmin) {
      filterOrders(requestList, { query: orderSearch, status: orderStatusFilter }).filter(o => canPrintOrderLabel(o)).forEach(o => selectedLabelOrders.add(o.id));
      updateBatchLabelBar();
    }
    else if (action === 'select-labels-clear' && isAdmin) {
      selectedLabelOrders.clear();
      updateBatchLabelBar();
    }
    else if ((action === 'print-batch-a4' || action === 'print-batch-2in' || action === 'print-batch-thermal') && isAdmin) {
      const picked = requestList.filter(o => selectedLabelOrders.has(o.id) && canPrintOrderLabel(o));
      const mode = action === 'print-batch-2in' ? 'thermal-2in' : action === 'print-batch-thermal' ? 'thermal' : 'a4-4up';
      if (picked.length) {
        const { openBatchLabels } = await loadLabelsMod();
        await openBatchLabels(picked, { load: store.loadLabel, defaultMode: mode, thermalPrinter, onPrinted: ids => markOrdersPrinted(ids) });
      }
    }
    else if (action === 'toggle-thermal-dock' && isAdmin) { thermalDockExpanded = !thermalDockExpanded; syncThermalDockUI(); }
    else if (action === 'copy-tracking') {
      const code = target.dataset.tracking || '';
      if (code) { try { await navigator.clipboard.writeText(code); toast(`Tracking ID ${code} copied.`); } catch { toast(`Tracking ID: ${code}`); } }
    }
    else if (action === 'share-page') {
      openShareDialog({ kind: target.dataset.shareKind || 'product', title: target.dataset.shareTitle, subtitle: target.dataset.shareSubtitle || '', image: target.dataset.shareImage || '', text: target.dataset.shareText, url: target.dataset.shareUrl || location.href });
    }
    else if (action === 'copy-share-link') {
      const url = target.dataset.shareUrl || location.href;
      try { await navigator.clipboard.writeText(url); const prev = target.textContent; target.textContent = 'Copied ✓'; setTimeout(() => { if (target.isConnected) target.textContent = prev; }, 1800); toast('Share link copied!'); } catch { toast(url); }
    }
    else if (action === 'copy-share-caption') {
      const url = target.dataset.shareUrl || location.href;
      const caption = target.dataset.shareText ? `${target.dataset.shareText}\n${url}` : url;
      try { await navigator.clipboard.writeText(caption); const prev = target.textContent; target.textContent = 'Copied ✓'; setTimeout(() => { if (target.isConnected) target.textContent = prev; }, 1800); toast('Caption and link copied!'); } catch { toast(caption); }
    }
    else if (action === 'native-share' && typeof navigator.share === 'function') {
      try { await navigator.share({ title: target.dataset.shareTitle || 'hehe.cafe', text: target.dataset.shareText || '', url: target.dataset.shareUrl || location.href }); } catch { }
    }
    else if (action === 'open-razorpay-refund' && isAdmin) { openRefundDialog(id); }
    else if (action === 'set-review-filter' && isAdmin) { adminReviewFilter = target.dataset.filter || 'pending'; renderAdminReviewsTab(false); }
    else if (action === 'refresh-admin-reviews' && isAdmin) { adminReviewsLoaded = false; renderAdminReviewsTab(true); }
    else if (action === 'moderate-review' && isAdmin) {
      const decision = target.dataset.decision;
      if (decision === 'deleted' && !window.confirm('Delete this buyer review permanently?')) return;
      target.disabled = true;
      await withSavingOverlay('Updating review…', () => store.moderateCustomerReview(id, decision));
      adminReviewsLoaded = false;
      await renderAdminReviewsTab(true);
      toast(decision === 'approved' ? 'Review approved & published to homepage!' : decision === 'deleted' ? 'Review removed.' : 'Review hidden.');
    }
    else if (action === 'refresh-admin-audit' && isAdmin) { adminAuditLoaded = false; renderAdminAuditTab(true); }
    else if (action === 'toggle-filter-menu') { const panel = $('home-filter-panel'); if (panel) setPopoverOpen(panel, panel.hidden, target); }
    else if (action === 'set-filter-sort') { filter.sort = target.dataset.sort || ''; refreshFilterUI(true); }
    else if (action === 'toggle-filter-discounted') { filter.discounted = !filter.discounted; refreshFilterUI(true); }
    else if (action === 'toggle-filter-available') { filter.available = !filter.available; refreshFilterUI(Boolean(target.closest('.home-filter-panel'))); }
    else if (action === 'set-filter-type') { filter.productType = target.dataset.type || ''; refreshFilterUI(Boolean(target.closest('.home-filter-panel'))); }
    else if (action === 'reset-filters') { filter = { sort: '', available: false, discounted: false, productType: '', search: '' }; if ($('home-search-input')) $('home-search-input').value = ''; refreshFilterUI(false); }
    else if (action === 'open-consent') { openConsentPreferences(siteContent.consent); }
    else if (action === 'dashboard-consent-accept') {
      setConsent({ analytics: true, marketing: true, choice: 'accept_all' });
      toast('Cookie preferences updated: Accepted all.');
    }
    else if (action === 'dashboard-consent-essential') {
      setConsent({ analytics: false, marketing: false, choice: 'essential_only' });
      toast('Cookie preferences updated: Essential only.');
    }
    else if (action === 'dashboard-save-consent') {
      const analytics = Boolean($('dash-consent-analytics')?.checked);
      const marketing = Boolean($('dash-consent-marketing')?.checked);
      setConsent({ analytics, marketing });
      toast('Cookie preferences saved.');
    }
    else if (action === 'dashboard-withdraw-consent') {
      withdrawOptionalConsent();
      toast('All optional cookie consent withdrawn.');
    }
    else if (action === 'retry') { catalogError = ''; await startCatalog(); }
  } catch (error) { const notice = $('save-address-prompt')?.querySelector('.notice') || $('auth-notice') || $('product-notice') || $('artist-notice'); if (notice) notice.textContent = store.friendlyError(error); else toast(store.friendlyError(error)); target.disabled = false; }
});
document.addEventListener('click', event => {
  if (!event.target.closest('.nav-dropdown')) setPopoverOpen($('collection-menu'), false, document.querySelector('[data-action="collections"]'));
  if (!event.target.closest('.home-filter-wrap')) setPopoverOpen($('home-filter-panel'), false, document.querySelector('[data-action="toggle-filter-menu"]'));
  if (!event.target.closest('.policy-toc')) {
    document.querySelectorAll('.policy-toc.is-open').forEach(toc => {
      toc.classList.remove('is-open');
      toc.querySelector('.policy-toc-toggle')?.setAttribute('aria-expanded', 'false');
    });
  }
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  setPopoverOpen($('collection-menu'), false, document.querySelector('[data-action="collections"]'));
  setPopoverOpen($('home-filter-panel'), false, document.querySelector('[data-action="toggle-filter-menu"]'));
  document.querySelectorAll('.policy-toc.is-open').forEach(toc => {
    toc.classList.remove('is-open');
    toc.querySelector('.policy-toc-toggle')?.setAttribute('aria-expanded', 'false');
  });
});
document.querySelectorAll('dialog').forEach(dialog => dialog.addEventListener('click', event => { if (event.target === dialog) { const r = dialog.getBoundingClientRect(); if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) closeDialog(dialog); } }));
async function submitEmailAuth(event) {
  event.preventDefault();
  if (emailAuthBusy) return;
  const form = event.target;
  const mode = form.dataset.authMode === 'signup' ? 'signup' : 'signin';
  const data = new FormData(form);
  const name = String(data.get('name') || '').trim();
  const email = String(data.get('email') || '').trim().toLowerCase();
  const password = String(data.get('password') || '');
  const confirmPassword = String(data.get('confirmPassword') || '');
  const notice = $('auth-notice') || form.querySelector('.notice');
  const setErr = msg => { authError = msg; if (notice) notice.textContent = msg; };
  if (mode === 'signup' && name.length < 2) return setErr('Please enter your name (at least 2 characters).');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setErr('Please enter a valid email address.');
  if (password.length < 6) return setErr('Password must be at least 6 characters long.');
  if (mode === 'signup' && password !== confirmPassword) return setErr('Passwords do not match.');
  const submitBtn = form.querySelector('[type="submit"]');
  const prevText = submitBtn?.textContent || '';
  emailAuthBusy = true;
  if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = mode === 'signup' ? 'Creating account…' : 'Signing in…'; }
  if (notice) notice.textContent = '';
  try {
    if (mode === 'signup') {
      const res = await store.signUpWithEmail({ name, email, password });
      authError = ''; authNotice = '';
      verifyBannerUid = res?.user?.uid || '';
      const ve = res?.verificationEmail;
      if (ve?.sent) {
        verifyNotice = `Verification email sent to ${email}! Check your inbox or Spam folder.`;
        startVerifyCooldown(60);
        toast('Account created! Check your email to verify.');
      } else if (ve?.retryAfterSec || ve?.resetAt) {
        verifyNotice = ve.error || 'Verification email limit reached.';
        startVerifyCooldown(ve.retryAfterSec || Math.ceil((ve.resetAt - Date.now()) / 1000), { resetAtMs: ve.resetAt || 0, resetAtIst: ve.resetAtIst || '' });
        toast('Account created.');
      } else if (ve && !ve.alreadyVerified) {
        verifyNotice = ve.error || 'Could not send verification email automatically — tap Resend verification email below.';
        syncVerifyCountdownDom();
        toast('Account created — tap Resend verification email.');
      } else {
        toast('Account created.');
      }
    } else {
      await store.signInWithEmail(email, password);
      authError = ''; authNotice = '';
      toast('Signed in.');
    }
  } catch (error) {
    setErr(store.friendlyError(error));
    if (submitBtn && submitBtn.isConnected) { submitBtn.disabled = false; submitBtn.textContent = prevText; }
  } finally {
    emailAuthBusy = false;
  }
}
document.addEventListener('submit', async event => {
  if (event.target.id === 'email-auth-form') submitEmailAuth(event);
  if (event.target.id === 'forgot-password-form') { event.preventDefault(); const raw = String(event.target.elements.email?.value || '').trim().toLowerCase(); void runForgotPasswordSend(raw); } if (event.target.id === 'customer-profile-form') submitCustomerProfile(event); if (event.target.id === 'checkout-form') submitCheckout(event); if (event.target.id === 'banner-form') submitBanners(event); if (event.target.id === 'product-form') submitProduct(event); if (event.target.id === 'artist-form') submitArtist(event); if (event.target.matches('.inline-price-form')) { event.preventDefault(); saveInlinePrice(event.target.dataset.inlinePriceId, event.target.elements.price.value); } if (event.target.id === 'search-form') { event.preventDefault(); closeDialogs(); navigateTo(`search/${encodeURIComponent($('search-input').value.trim())}`); }
  if (event.target.matches('.order-tracking-editor') && isAdmin) {
    event.preventDefault();
    const form = event.target, orderId = form.dataset.trackingForm, btn = form.querySelector('button[type="submit"]');
    const courier = String(form.elements.courier?.value || 'India Post').trim() || 'India Post';
    const trackingNumber = String(form.elements.trackingNumber?.value || '').trim();
    if (btn) btn.disabled = true;
    try {
      const res = await withSavingOverlay('Saving tracking ID…', () => store.saveOrderTracking(orderId, { courier, trackingNumber }));
      requestList = requestList.map(o => o.id === orderId ? { ...o, tracking: res.tracking } : o);
      renderOrdersCards();
      toast(trackingNumber ? `Tracking ${trackingNumber} saved for customer.` : 'Tracking cleared.');
    } catch (error) { toast(store.friendlyError(error)); }
    finally { if (btn?.isConnected) btn.disabled = false; }
  }
  if (event.target.id === 'refund-form' && isAdmin) {
    event.preventDefault();
    const form = event.target, orderId = form.dataset.refundId, notice = $('refund-notice'), btn = form.querySelector('button[type="submit"]');
    const amountRupees = Number(form.elements.amountRupees?.value);
    const reason = String(form.elements.reason?.value || '').trim();
    if (!Number.isFinite(amountRupees) || amountRupees < 1) { if (notice) notice.textContent = 'Enter a refund amount of at least ₹1.'; return; }
    if (!window.confirm(`Confirm Razorpay refund of ₹${amountRupees.toFixed(2)} for order #${orderId.slice(0, 8).toUpperCase()}?`)) return;
    if (btn) btn.disabled = true; if (notice) notice.textContent = '';
    try {
      await withSavingOverlay('Processing Razorpay refund…', () => store.issueRazorpayRefund({ requestId: orderId, amountRupees, reason }));
      $('editor-dialog')?.close();
      await fetchRequests();
      toast(`Razorpay refund of ₹${amountRupees.toFixed(2)} issued.`);
    } catch (error) { if (notice) notice.textContent = store.friendlyError(error); else toast(store.friendlyError(error)); }
    finally { if (btn?.isConnected) btn.disabled = false; }
  }
  if (event.target.matches('.order-review-form')) {
    event.preventDefault();
    const form = event.target, orderId = form.dataset.reviewForm, btn = form.querySelector('button[type="submit"]');
    const rating = Number(form.querySelector('input[name="rating"]:checked')?.value || 5);
    const comment = String(form.elements.comment?.value || '').trim();
    const file = form.elements.photo?.files?.[0];
    if (comment.length < 5) { toast('Please write a short review note (at least 5 characters).'); return; }
    if (btn) btn.disabled = true;
    try {
      const photo = file?.size ? await store.uploadImage(file, 'review') : '';
      await store.submitCustomerReview({ requestId: orderId, rating, comment, photo });
      accountState.requests = (accountState.requests || []).map(r => r.id === orderId ? { ...r, reviewSubmitted: true, reviewStatus: 'pending' } : r);
      refreshAccountOrdersList();
      toast('Thank you! Your review has been submitted for approval.');
    } catch (error) { toast(store.friendlyError(error)); }
    finally { if (btn?.isConnected) btn.disabled = false; }
  }
});
document.addEventListener('keydown', event => { if (event.key === 'Enter' && (event.target.id === 'cart-promo-input' || event.target.id === 'checkout-promo-input')) { event.preventDefault(); event.target.closest('.promo-code-box')?.querySelector('[data-action="apply-promo"]')?.click(); } });
function parseHeheHex(raw) {
  let clean = String(raw || '').trim();
  if (!clean) return '';
  if (/^[0-9a-f]{3}$/i.test(clean) || /^[0-9a-f]{6}$/i.test(clean)) clean = '#' + clean;
  if (/^#[0-9a-f]{3}$/i.test(clean)) clean = '#' + clean[1] + clean[1] + clean[2] + clean[2] + clean[3] + clean[3];
  return /^#[0-9a-f]{6}$/i.test(clean) ? clean.toLowerCase() : null;
}
function syncHeheColorGroup(groupEl, rawColor, { forceInput = false } = {}) {
  if (!groupEl) return null;
  const cleaned = parseHeheHex(rawColor);
  if (cleaned === null) return null;
  const picker = groupEl.querySelector('[data-hehe-color-picker]');
  const hexInput = groupEl.querySelector('[data-hehe-color-input]');
  const preview = groupEl.querySelector('[data-hehe-color-preview]');
  const resetBtn = groupEl.querySelector('[data-hehe-color-reset]');
  if (picker) picker.value = cleaned || '#c85a32';
  if (hexInput && (forceInput || hexInput !== document.activeElement)) hexInput.value = cleaned;
  if (preview) {
    if (cleaned) preview.style.color = cleaned;
    else preview.style.removeProperty('color');
  }
  groupEl.querySelectorAll('[data-hehe-swatch]').forEach(btn => {
    btn.classList.toggle('is-active', btn.dataset.heheSwatch === cleaned);
  });
  if (resetBtn) resetBtn.disabled = !cleaned;
  return cleaned;
}
let heheColorSaveSeq = 0;
async function persistInstantHeheColor(groupEl, rawColor) {
  if (!isAdmin) return;
  const parsed = parseHeheHex(rawColor);
  const statusEl = groupEl?.querySelector('[data-hehe-color-status]');
  if (parsed === null) {
    syncHeheColorGroup(groupEl, storeSettings.heheColor || '', { forceInput: true });
    if (statusEl) {
      statusEl.className = 'hehe-color-status is-error';
      statusEl.textContent = 'Enter a 6-digit hex (e.g. #c85a32)';
    }
    return;
  }
  const nextHex = syncHeheColorGroup(groupEl, parsed, { forceInput: true });
  setHeheBrandColor(nextHex);
  const prevHex = storeSettings.heheColor || '';
  if (nextHex === prevHex) {
    if (statusEl) {
      statusEl.className = 'hehe-color-status';
      statusEl.textContent = '';
    }
    return;
  }
  storeSettings = normalizeSettings({ ...storeSettings, heheColor: nextHex });
  writeAboutCache({ content: siteContent, products: visible(), artists: mergeArtistsWithProducts(artists, products, { includeHidden: false }), settings: storeSettings, isAdmin });
  const seq = ++heheColorSaveSeq;
  if (statusEl) {
    statusEl.className = 'hehe-color-status';
    statusEl.textContent = 'Saving…';
  }
  try {
    await store.saveSettings(storeSettings);
    if (seq !== heheColorSaveSeq) return;
    if (statusEl) {
      statusEl.className = 'hehe-color-status is-saved';
      statusEl.textContent = nextHex ? `Saved ${nextHex}` : 'Reset to default';
    }
    toast(nextHex ? `Set navbar & footer "hehe" color to ${nextHex} (.cafe stays unchanged).` : 'Reset navbar & footer "hehe" color to default.');
  } catch (error) {
    if (seq !== heheColorSaveSeq) return;
    if (statusEl) {
      statusEl.className = 'hehe-color-status is-error';
      statusEl.textContent = store.friendlyError(error);
    }
    toast(store.friendlyError(error));
  }
}
document.addEventListener('click', event => {
  const swatch = event.target.closest('[data-hehe-swatch]');
  const resetBtn = !swatch && event.target.closest('[data-hehe-color-reset]');
  if (!swatch && !resetBtn) return;
  const groupEl = (swatch || resetBtn).closest('[data-hehe-color-group]');
  if (!groupEl) return;
  const nextVal = swatch ? swatch.dataset.heheSwatch : '';
  const cleaned = syncHeheColorGroup(groupEl, nextVal, { forceInput: true });
  if (cleaned === null) return;
  setHeheBrandColor(cleaned);
  if (groupEl.dataset.heheColorGroup === 'form') {
    settingsDirty = true;
    settingsPreviewController?.update();
  } else if (groupEl.dataset.heheColorGroup === 'instant') {
    void persistInstantHeheColor(groupEl, cleaned);
  }
});
document.addEventListener('wheel', event => {
  const nav = event.target.closest('.admin-nav');
  if (!nav || nav.scrollWidth <= nav.clientWidth + 2) return;
  if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
  nav.scrollLeft += event.deltaY;
  event.preventDefault();
}, { passive: false });
document.addEventListener('input', event => {
  if (event.target.id === 'admin-nav-filter') {
    const q = event.target.value.trim().toLowerCase();
    document.querySelectorAll('.admin-sidebar .admin-nav-group').forEach(grp => {
      let shown = 0;
      grp.querySelectorAll('.admin-tab[data-tab]').forEach(btn => {
        const hit = !q || btn.textContent.toLowerCase().includes(q);
        btn.hidden = !hit;
        if (hit) shown += 1;
      });
      grp.hidden = Boolean(q && shown === 0);
    });
    return;
  }
  const colorCtrl = event.target.closest('[data-hehe-color-group]');
  if (colorCtrl) {
    if (event.target.matches('[data-hehe-color-picker]')) {
      const nextHex = syncHeheColorGroup(colorCtrl, event.target.value, { forceInput: true });
      if (nextHex !== null) setHeheBrandColor(nextHex);
      if (colorCtrl.dataset.heheColorGroup === 'form') {
        settingsDirty = true;
        settingsPreviewController?.update();
      }
      return;
    }
    if (event.target.matches('[data-hehe-color-input]')) {
      const cleaned = syncHeheColorGroup(colorCtrl, event.target.value, { forceInput: false });
      const statusEl = colorCtrl.querySelector('[data-hehe-color-status]');
      if (cleaned !== null) {
        setHeheBrandColor(cleaned);
        if (statusEl) { statusEl.className = 'hehe-color-status'; statusEl.textContent = ''; }
        if (colorCtrl.dataset.heheColorGroup === 'form') {
          settingsDirty = true;
          settingsPreviewController?.update();
        }
      }
      return;
    }
  }
  if (event.target.dataset.productNote) setProductNote(event.target.dataset.productNote, event.target.value); if (event.target.id === 'checkout-notes') { if ($('checkout-notes-count')) $('checkout-notes-count').textContent = `${event.target.value.length} / 1000`; const notePrev = $('checkout-note-preview'); if (notePrev) { const trimmed = event.target.value.trim(); notePrev.textContent = trimmed ? `${trimmed.slice(0, 54)}${trimmed.length > 54 ? '…' : ''}` : 'Add a delivery or gift note'; notePrev.classList.toggle('is-filled', Boolean(trimmed)); } } if (event.target.id === 'search-input') renderSearch(); if (event.target.id === 'home-search-input') { filter.search = event.target.value; renderProductResults({ refreshReveal: true }); decorateCartButtons(); syncInBagButtons(); if (event.target.value.trim().length >= 2) { const matched = filterProducts(visible(), { ...filter, category: '', search: event.target.value }); noteSearchBeacon(event.target.value, matched.length); } } if (event.target.id === 'account-order-search') { accountState.orderQuery = event.target.value; refreshAccountOrdersList(); } if (event.target.id === 'order-note') orderNote = event.target.value; if (event.target.id === 'admin-search') { adminSearch = event.target.value; renderAdminTable(); } if (event.target.id === 'admin-orders-search') { orderSearch = event.target.value; renderOrdersCards(); } if (event.target.id === 'admin-audit-search') { adminAuditQuery = event.target.value; renderAdminAuditRows(); } if (event.target.closest('#product-form')) renderEditorCardPreview(); if (event.target.closest('#banner-form')) { if (event.target.name === 'bannerButtonOffsetX' && $('banner-cta-x-val')) $('banner-cta-x-val').textContent = `${event.target.value}px`; if (event.target.name === 'bannerButtonOffsetY' && $('banner-cta-y-val')) $('banner-cta-y-val').textContent = `${event.target.value}px`; settingsDirty = true; settingsPreviewController?.update(); } if (event.target.closest('#checkout-form,#customer-profile-form')) { const f = event.target.form; if (event.target.name === 'city' || event.target.name === 'state') event.target.dataset.autofilled = 'false'; if (event.target.name === 'postalCode') { const hintEl = f.id === 'checkout-form' ? $('checkout-pin-hint') : $('profile-pin-hint'); void handlePinAutofill(f, event.target.value, hintEl); } if (event.target.name === 'digipin') { const dHint = f.id === 'checkout-form' ? $('checkout-digipin-hint') : $('profile-digipin-hint'); handleDigiPinFieldInput(f, event.target, dHint); } } if (event.target.closest('#checkout-form')) { if (event.target.name) checkoutTouched.add(event.target.name); validateCheckoutControl(event.target, { showError: Boolean(event.target.closest('.field, .checkbox')?.classList.contains('is-field-invalid')) }); captureCheckout(); if (cart.length && ['email', 'firstName', 'lastName', 'phone', 'city', 'state'].includes(event.target.name)) scheduleBagSync('checkout'); } if (event.target.closest('#email-auth-form[data-auth-mode="signup"]') && (event.target.name === 'password' || event.target.name === 'confirmPassword')) { const f = event.target.form, pw = String(f.elements.password?.value || ''), cf = String(f.elements.confirmPassword?.value || ''), hint = $('signup-password-hint'); if (hint) { hint.className = 'auth-password-hint'; if (!pw && !cf) { hint.textContent = ''; } else if (pw.length < 6) { hint.classList.add('is-warn'); hint.textContent = 'At least 6 characters needed.'; } else if (!cf) { hint.textContent = 'Re-enter your password below to confirm.'; } else if (pw !== cf) { hint.classList.add('is-warn'); hint.textContent = 'Passwords do not match yet.'; } else { hint.classList.add('is-ok'); hint.textContent = '✓ Passwords match'; } } } });
document.addEventListener('focusout', event => {
  const t = event.target;
  if (!t?.closest?.('#checkout-form') || t.type === 'hidden') return;
  if (t.name === 'phone' && String(t.value || '').trim()) {
    const formatted = formatIndianPhoneDisplay(t.value);
    if (formatted !== t.value) { t.value = formatted; captureCheckout(); }
  }
  if (t.name && (checkoutTouched.has(t.name) || String(t.value || '').trim())) {
    validateCheckoutControl(t, { showError: true });
  }
});
document.addEventListener('change', async event => {
  const t = event.target;
  if (t?.closest?.('#checkout-form') && (t.name === 'state' || t.name === 'consent')) {
    if (t.name) checkoutTouched.add(t.name);
    validateCheckoutControl(t, { showError: true });
    captureCheckout();
  }
  const colorCtrl = t.closest('[data-hehe-color-group]');
  if (colorCtrl && (t.matches('[data-hehe-color-picker]') || t.matches('[data-hehe-color-input]'))) {
    if (colorCtrl.dataset.heheColorGroup === 'instant') {
      await persistInstantHeheColor(colorCtrl, t.value);
    } else if (colorCtrl.dataset.heheColorGroup === 'form') {
      const parsed = parseHeheHex(t.value);
      if (parsed === null) {
        syncHeheColorGroup(colorCtrl, storeSettings.heheColor || '', { forceInput: true });
        setHeheBrandColor(storeSettings.heheColor || '');
      } else {
        const clean = syncHeheColorGroup(colorCtrl, parsed, { forceInput: true });
        setHeheBrandColor(clean);
      }
      settingsDirty = true;
      settingsPreviewController?.update();
    }
    return;
  }
  const rollAreaCtrl = t.closest('[data-rolling-area-group]');
  if (rollAreaCtrl && t.matches('[data-rolling-area]')) {
    const areasObj = {};
    rollAreaCtrl.querySelectorAll('[data-rolling-area]').forEach(cb => {
      areasObj[cb.dataset.rollingArea] = Boolean(cb.checked);
    });
    const normalizedAreas = normalizeRollingBrandAreas(areasObj);
    setRollingHeheAreas(normalizedAreas);
    if (rollAreaCtrl.dataset.rollingAreaGroup === 'form') {
      settingsDirty = true;
      settingsPreviewController?.update();
    } else if (rollAreaCtrl.dataset.rollingAreaGroup === 'instant' && isAdmin) {
      storeSettings = normalizeSettings({ ...storeSettings, rollingBrandAreas: normalizedAreas });
      writeAboutCache({ content: siteContent, products: visible(), artists: mergeArtistsWithProducts(artists, products, { includeHidden: false }), settings: storeSettings, isAdmin });
      const statusEl = rollAreaCtrl.querySelector('[data-rolling-area-status]');
      if (statusEl) { statusEl.className = 'rolling-areas-status'; statusEl.textContent = 'Saving…'; }
      try {
        await store.saveSettings(storeSettings);
        if (statusEl) { statusEl.className = 'rolling-areas-status is-saved'; statusEl.textContent = 'Saved'; }
      } catch (error) {
        if (statusEl) { statusEl.className = 'rolling-areas-status is-error'; statusEl.textContent = store.friendlyError(error); }
        toast(store.friendlyError(error));
      }
    }
    return;
  }
  if (t.closest('#product-form')) renderEditorCardPreview(); if (t.closest('#banner-form')) { const f = t.closest('#banner-form'); if (t.name === 'aboutAdminOnly' && t.checked && f.elements.aboutVisible) f.elements.aboutVisible.checked = false; if (t.name === 'aboutVisible' && t.checked && f.elements.aboutAdminOnly) f.elements.aboutAdminOnly.checked = false; if (t.name === 'rollingBrandEnabled') { setRollingHeheEnabled(t.checked); const grp = f.querySelector('[data-rolling-area-group]'); if (grp) { grp.classList.toggle('is-disabled', !t.checked); grp.querySelectorAll('[data-rolling-area]').forEach(cb => { cb.disabled = !t.checked; }); } } settingsDirty = true; settingsPreviewController?.update(); } if (t.dataset.referenceFiles) { try { addReferences(t.dataset.referenceFiles, t.files); refreshReferencePreviews(t.dataset.referenceFiles); } catch (error) { toast(error.message); } t.value = ''; }
  if (t.id === 'sort-filter') { filter.sort = t.value; renderProductResults({ refreshReveal: true }); decorateCartButtons(); syncInBagButtons(); } if (t.id === 'available-filter') { filter.available = t.checked; renderProductResults({ refreshReveal: true }); decorateCartButtons(); syncInBagButtons(); } if (t.id === 'category-filter') navigateTo(t.value ? `collection/${t.value}` : 'shop'); if (t.id === 'admin-category') { adminCategory = t.value; renderAdminTable(); }
  if (t.id === 'admin-artwork-sort' && isAdmin) {
    const nextSort = t.value;
    storeSettings = normalizeSettings({ ...storeSettings, artworkSort: nextSort });
    renderAdminTable();
    syncProductsPreview();
    try {
      await withSavingOverlay('Updating storefront order…', () => store.saveSettings(storeSettings));
      const label = ARTWORK_SORT_MODES.find(([id]) => id === nextSort)?.[1] || nextSort;
      toast(`Storefront order set to: ${label}`);
    } catch (error) {
      toast(store.friendlyError(error));
    }
  }
  if (t.id === 'admin-image-storage' && isMasterAdmin) {
    const mode = t.value; t.disabled = true;
    try {
      await withSavingOverlay('Updating artwork image storage.', () => store.setProductImageStorage(mode));
      storeSettings = normalizeSettings({ ...storeSettings, productImageStorage: mode });
      toast(`${mode === 'freeimage' ? 'Freeimage.host' : 'Firebase'} is active for new artwork uploads.`);
    } catch (error) { t.value = storeSettings.productImageStorage; toast(store.friendlyError(error)); }
    finally { t.disabled = false; }
  }
  if (t.id === 'admin-cart-btn-mode' && isAdmin) {
    const nextMode = t.value === 'artwork' ? 'artwork' : 'black';
    storeSettings = normalizeSettings({ ...storeSettings, cartButtonMode: nextMode });
    document.body.dataset.cartBtnMode = nextMode;
    syncProductsPreview();
    try {
      await withSavingOverlay('Updating button style…', () => store.saveSettings(storeSettings));
      toast(nextMode === 'black' ? 'Add to cart buttons set to black.' : 'Add to cart buttons now match each artwork color.');
    } catch (error) {
      toast(store.friendlyError(error));
    }
  }
  if (t.id === 'admin-banner-limit' && isAdmin) {
    const rawLimit = Number(t.value);
    const nextLimit = Number.isInteger(rawLimit) && rawLimit >= 0 && rawLimit <= 50 ? rawLimit : 8;
    storeSettings = normalizeSettings({ ...storeSettings, bannerLimit: nextLimit });
    syncProductsPreview();
    try {
      await withSavingOverlay('Updating banner limit…', () => store.saveSettings(storeSettings));
      toast(nextLimit === 0 ? 'Banner set to show all banner-enabled artworks.' : `Banner limit set to ${nextLimit} artworks.`);
    } catch (error) {
      toast(store.friendlyError(error));
    }
  }
  if (t.id === 'admin-mobile-breakpoint' && isAdmin) {
    const rawBp = Math.round(Number(t.value));
    const nextBp = Number.isInteger(rawBp) && rawBp >= 320 && rawBp <= 840 ? rawBp : 580;
    storeSettings = normalizeSettings({ ...storeSettings, mobileBreakpoint: nextBp });
    applyStoreBanners();
    syncProductsPreview();
    try {
      await withSavingOverlay('Updating mobile layout size…', () => store.saveSettings(storeSettings));
      toast(`Mobile 1-per-row active up to ${nextBp}px (foldables & tablets show 2 per row above ${nextBp}px).`);
    } catch (error) {
      toast(store.friendlyError(error));
    }
  }
  if (t.id === 'admin-toggle-about-page' && isAdmin) {
    const nextVisible = Boolean(t.checked);
    storeSettings = normalizeSettings({ ...storeSettings, aboutVisible: nextVisible, ...(nextVisible ? { aboutAdminOnly: false } : {}) });
    if (nextVisible && $('admin-toggle-about-admin-only')) $('admin-toggle-about-admin-only').checked = false;
    applyAboutPageVisibility();
    try {
      await withSavingOverlay('Updating About page visibility…', () => store.saveSettings(storeSettings));
      writeAboutCache({ content: siteContent, products: visible(), artists: mergeArtistsWithProducts(artists, products, { includeHidden: false }), settings: storeSettings, isAdmin });
      toast(nextVisible ? '"About hehe.cafe" page is now visible on your storefront.' : 'Hidden "About hehe.cafe" page from your storefront.');
    } catch (error) {
      toast(store.friendlyError(error));
    }
  }
  if (t.id === 'admin-toggle-about-admin-only' && isAdmin) {
    const nextAdminOnly = Boolean(t.checked);
    storeSettings = normalizeSettings({ ...storeSettings, aboutAdminOnly: nextAdminOnly, ...(nextAdminOnly ? { aboutVisible: false } : {}) });
    if (nextAdminOnly && $('admin-toggle-about-page')) $('admin-toggle-about-page').checked = false;
    applyAboutPageVisibility();
    try {
      await withSavingOverlay('Updating About page visibility…', () => store.saveSettings(storeSettings));
      writeAboutCache({ content: siteContent, products: visible(), artists: mergeArtistsWithProducts(artists, products, { includeHidden: false }), settings: storeSettings, isAdmin });
      toast(nextAdminOnly ? '"About hehe.cafe" page is now visible only to signed-in admins.' : 'Turned off admin-only visibility for "About hehe.cafe".');
    } catch (error) {
      toast(store.friendlyError(error));
    }
  }
  if (t.id === 'admin-toggle-story-section' && isAdmin) {
    const nextVisible = Boolean(t.checked);
    storeSettings = normalizeSettings({ ...storeSettings, storyVisible: nextVisible });
    if (route().page === 'home') render();
    try {
      await withSavingOverlay('Updating homepage story section…', () => store.saveSettings(storeSettings));
      toast(nextVisible ? '"Welcome to hehe.cafe" story section is now visible on the homepage.' : 'Hidden "Welcome to hehe.cafe" story section from the homepage.');
    } catch (error) {
      toast(store.friendlyError(error));
    }
  }
  if (t.id === 'admin-toggle-rolling-brand' && isAdmin) {
    const nextEnabled = Boolean(t.checked);
    storeSettings = normalizeSettings({ ...storeSettings, rollingBrandEnabled: nextEnabled });
    const grp = document.querySelector('[data-rolling-area-group="instant"]');
    if (grp) {
      grp.classList.toggle('is-disabled', !nextEnabled);
      grp.querySelectorAll('[data-rolling-area]').forEach(cb => { cb.disabled = !nextEnabled; });
    }
    applyStoreBanners();
    try {
      await withSavingOverlay('Updating rolling wordmark…', () => store.saveSettings(storeSettings));
      toast(nextEnabled ? 'Multi-language rolling "hehe" wordmark is now enabled.' : 'Reverted wordmark to normal hehe.cafe only.');
    } catch (error) {
      toast(store.friendlyError(error));
    }
  }
  if (t.id === 'thermal-protocol' && isAdmin) { thermalPrinter.setOptions({ protocol: t.value }); }
  if (t.id === 'thermal-baud' && isAdmin) { thermalPrinter.setOptions({ baudRate: Number(t.value) }); }
  if (t.id === 'thermal-autoprint' && isAdmin) {
    thermalPrinter.setOptions({ autoPrint: t.checked });
    syncAdminOrdersLivePoll();
    if (t.checked) void runContinuousAutoPrint();
    toast(t.checked ? 'Continuous auto-printing enabled.' : 'Continuous auto-printing paused.');
  }
  if (t.id === 'thermal-autoprint-paid' && isAdmin) {
    thermalPrinter.setOptions({ autoPrintPaidOnly: t.checked });
    if (thermalPrinter.getState().autoPrint) void runContinuousAutoPrint();
  }
  if (t.id === 'artist-photo-file') {
    const file = t.files?.[0];
    if (file && file.type.startsWith('image/')) {
      const preview = $('artist-photo-preview');
      if (preview) {
        preview.replaceChildren();
        const img = document.createElement('img');
        const url = URL.createObjectURL(file);
        img.src = url; img.alt = 'Artist preview';
        img.onload = () => URL.revokeObjectURL(url);
        img.onerror = () => URL.revokeObjectURL(url);
        preview.append(img);
      }
    }
  }
  if (t.dataset.quantity) { const p = products.find(p => p.id === t.dataset.quantity) || rememberedProducts.get(t.dataset.quantity) || { id: t.dataset.quantity, stock: 0 }; const line = cart.find(c => c.id === p.id); let value = Number(t.value); if (!Number.isInteger(value) || value < 1) value = 1; value = Math.max(1, Math.min(value, MAX_ITEM_QUANTITY)); if (t.dataset.context === 'product') { t.parentElement.outerHTML = quantityControl(p.id, value, p.stock, 'product'); } else if (line) { line.quantity = value; persistCart(); renderCart(); if (route().page === 'checkout') { captureCheckout(); renderCheckout(); } } }
  if (t.dataset.selectLabelOrder && isAdmin) {
    if (t.checked) selectedLabelOrders.add(t.dataset.selectLabelOrder);
    else selectedLabelOrders.delete(t.dataset.selectLabelOrder);
    updateBatchLabelBar();
  }
  if (t.dataset.requestStatus) { t.disabled = true; try { await withSavingOverlay('Updating order status…', async () => { await store.updateRequest(t.dataset.requestStatus, t.value); await fetchRequests(); }); toast('Request status updated.'); } catch (error) { await fetchRequests(); toast(store.friendlyError(error)); } finally { if (t.isConnected) t.disabled = false; } }
  if (t.id === 'product-files') { $('editor-image-preview').replaceChildren(); for (const [idx, file] of [...t.files].slice(0, 8).entries()) { if (!file.type.startsWith('image/')) continue; const image = document.createElement('img'); const url = URL.createObjectURL(file); image.src = url; image.alt = file.name; image.onload = () => { if (idx === 0 && $('product-bg-color')) { const sampled = sampleArtworkBgFromImage(image); if (sampled) $('product-bg-color').value = sampled; } renderEditorCardPreview(); URL.revokeObjectURL(url); }; image.onerror = () => URL.revokeObjectURL(url); $('editor-image-preview').append(image); } renderEditorCardPreview(); }
});
function highlightSearchTerm(text = '', query = '') {
  const raw = String(text || '');
  const q = String(query || '').trim();
  if (!q) return e(raw);
  const idx = raw.toLowerCase().indexOf(q.toLowerCase());
  if (idx < 0) return e(raw);
  const before = raw.slice(0, idx);
  const match = raw.slice(idx, idx + q.length);
  const after = raw.slice(idx + q.length);
  return `${e(before)}<span class="apple-search-match">${e(match)}</span>${highlightSearchTerm(after, q)}`;
}
const APPLE_SEARCH_ARROW_SVG = '<svg class="apple-search-arrow-svg" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.2 6h7.2M6.4 2.8 9.6 6 6.4 9.2" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function renderSearch() {
  const inputEl = $('search-input');
  const resultsEl = $('search-results');
  if (!inputEl || !resultsEl) return;
  const query = inputEl.value;
  const cleanQuery = query.trim();
  const form = $('search-form');
  const clearBtn = $('search-clear-btn');
  const submitBtn = form?.querySelector('.search-submit-btn');
  if (form) form.classList.toggle('has-query', Boolean(cleanQuery));
  if (clearBtn) {
    clearBtn.setAttribute('tabindex', cleanQuery ? '0' : '-1');
    clearBtn.setAttribute('aria-hidden', String(!cleanQuery));
  }
  if (submitBtn) submitBtn.setAttribute('tabindex', cleanQuery ? '0' : '-1');
  if (query && !catalogReady) {
    resultsEl.classList.remove('is-results-view', 'is-typing-list');
    resultsEl.innerHTML = catalogError ? catalogErrorMarkup() : skeletonMarkup('rows', 'Loading search results…');
    return;
  }
  if (!cleanQuery) {
    resultsEl.classList.remove('is-results-view', 'is-typing-list');
    const inStock = visible().filter(p => p.stock > 0);
    const featured = (inStock.length ? inStock : visible()).slice(0, 4);
    const quickLinks = [
      ['#shop', 'All artworks'],
      ['#artists', 'Meet our artists'],
      ['#info/shipping', 'Shipping & Delivery'],
      ['#account', 'My account']
    ];
    const quickHtml = `<section class="apple-search-group" style="--search-group:0"><h3 class="apple-search-heading" style="--search-idx:0">Quick Links</h3><ul class="apple-search-list" role="list">${quickLinks.map(([href, label], i) => `<li class="apple-search-item" role="listitem" style="--search-idx:${i + 1}"><a class="apple-search-row" href="${href}" data-action="close-dialog">${APPLE_SEARCH_ARROW_SVG}<span class="apple-search-title">${e(label)}</span></a></li>`).join('')}</ul></section>`;
    const featuredHtml = featured.length
      ? `<section class="apple-search-group" style="--search-group:1"><h3 class="apple-search-heading" style="--search-idx:5">In-Stock Artworks</h3><ul class="apple-search-list" role="list">${featured.map((p, i) => `<li class="apple-search-item" role="listitem" style="--search-idx:${i + 6}"><a class="apple-search-row is-artwork" href="/product/${e(p.id)}" data-action="close-dialog"><img class="apple-search-thumb" src="${e(imageOf(p))}" alt="" loading="lazy" decoding="async"><span class="apple-search-title">${e(p.title)}</span><span class="apple-search-meta">by ${e(p.artist || 'Suprita Chatterjee')}</span><span class="apple-search-price">${money(p.price)}</span></a></li>`).join('')}</ul></section>`
      : '';
    resultsEl.innerHTML = `${quickHtml}${featuredHtml}`;
    return;
  }
  const allMatches = filterProducts(products, { search: query });
  if (cleanQuery.length >= 2) noteSearchBeacon(query, allMatches.length);
  const results = allMatches.slice(0, 6);
  const countLabel = `Suggested Artworks · ${allMatches.length}`;
  resultsEl.classList.add('is-results-view', 'is-typing-list');
  resultsEl.innerHTML = results.length
    ? `<section class="apple-search-group" style="--search-group:0"><h3 class="apple-search-heading" style="--search-idx:0">${e(countLabel)}</h3><ul class="apple-search-list" role="list">${results.map((p, i) => `<li class="apple-search-item" role="listitem" style="--search-idx:${i + 1}"><a class="apple-search-row is-artwork" href="/product/${e(p.id)}" data-action="close-dialog"><img class="apple-search-thumb" src="${e(imageOf(p))}" alt=""><span class="apple-search-title">${highlightSearchTerm(p.title, cleanQuery)}${p.stock < 1 ? '<em class="search-sold-tag">Sold out</em>' : ''}</span><span class="apple-search-meta">by ${e(p.artist || 'Suprita Chatterjee')}</span><span class="apple-search-price">${money(p.price)}</span></a></li>`).join('')}</ul></section>`
    : `<section class="apple-search-group" style="--search-group:0"><h3 class="apple-search-heading" style="--search-idx:0">Suggested Artworks</h3><p class="apple-search-empty">No results for “${e(cleanQuery)}” — try searching by title, artist, or medium.</p></section>`;
}
function handleRouteTransition() {
  if (underlayRouteTimer) { clearTimeout(underlayRouteTimer); underlayRouteTimer = 0; }
  paymentSceneActive = false;
  const nextKey = routeScrollKey();
  const drawerWasOpen = isUnderlayNavOpen();
  closeUnderlayNav({ immediateOriginClear: !drawerWasOpen });
  if (!smoothCheckoutNav) closeDialogs();
  const nextPage = route().page;
  if (lastRenderedPage === 'artist' && nextPage === 'artists' && !pendingArtistReturnFlight) {
    captureArtistReturnOrigin(lastRenderedRouteKey.replace(/^artist\//, ''));
  }
  if (
    lastRenderedPage === 'product'
    && !['product', 'checkout', 'admin', 'about'].includes(nextPage)
    && !pendingProductWashExit
    && !pendingArtistPassFlight
    && !drawerWasOpen
    && !$('main').dataset.smoothNav
    && !matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    const exitBg = document.body.style.getPropertyValue('--art-accent')?.trim() || lastProductWashContext.bg || '#f3cfa8';
    const exitProductId = lastRenderedRouteKey.replace(/^product\//, '') || lastProductWashContext.id || '';
    const wash = mountProductWashExitOverlay(exitBg);
    $('main').dataset.smoothNav = 'product-exit';
    pendingProductWashExit = {
      productId: exitProductId,
      bg: exitBg,
      wash,
      fallbackOrigin: { x: innerWidth / 2, y: innerHeight * 0.45 },
      navTimer: 0,
      timer: setTimeout(() => {
        delete $('main').dataset.smoothNav;
        clearPendingProductWashExit({ removeOverlay: true });
      }, 1500)
    };
  }
  const fromNavbar = navResetScrollPending || (lastRenderedPage === 'checkout' && ['home', 'shop'].includes(nextPage));
  navResetScrollPending = false;
  if (fromNavbar) {
    routeScrollMemory.set(nextKey, 0);
    persistScrollMemory();
  }
  const skipVt = suppressNextViewTransition || drawerWasOpen;
  suppressNextViewTransition = false;
  const routeChanged = nextKey !== activeScrollRouteKey || nextPage !== lastRenderedPage;
  const useViewTransition = !skipVt
    && typeof document.startViewTransition === 'function'
    && !matchMedia('(prefers-reduced-motion: reduce)').matches
    && !pendingArtistPassFlight
    && !pendingArtistReturnFlight
    && !$('main').dataset.smoothNav
    && !smoothCheckoutNav
    && nextPage !== 'admin'
    && lastRenderedPage !== 'admin';
  const doSmoothEnter = (smoothRouteEnterPending || (!useViewTransition && routeChanged && !pendingArtistPassFlight && !pendingArtistReturnFlight && !pendingProductWashExit && lastRenderedPage !== 'product' && !$('main').dataset.smoothNav && nextPage !== 'admin' && lastRenderedPage !== 'admin')) && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const commitRouteChange = () => {
    render();
    const { page } = route();
    if (fromNavbar || page === 'info' || (['product', 'checkout'].includes(page) && !routeScrollMemory.get(nextKey))) {
      window.scrollTo({ top: 0, behavior: 'instant' });
    } else {
      restoreRouteScroll(nextKey, { fallbackTop: 0 });
    }
    completeArtistPassFlight();
    completeArtistReturnFlight();
    completeProductWashExitTransition();
    if (doSmoothEnter || document.body.classList.contains('is-route-switching')) {
      smoothRouteEnterPending = false;
      document.body.classList.remove('is-route-switching');
      const mainEl = $('main');
      if (mainEl && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        if (routeEnterTimer) { clearTimeout(routeEnterTimer); routeEnterTimer = 0; }
        mainEl.classList.remove('is-route-entering');
        void mainEl.offsetWidth;
        mainEl.classList.add('is-route-entering');
        const clearEnter = () => {
          mainEl.classList.remove('is-route-entering');
          if (routeEnterTimer) { clearTimeout(routeEnterTimer); routeEnterTimer = 0; }
        };
        mainEl.addEventListener('animationend', clearEnter, { once: true });
        routeEnterTimer = window.setTimeout(clearEnter, 700);
      }
    } else {
      smoothRouteEnterPending = false;
    }
    if (!smoothCheckoutNav) $('main').focus({ preventScroll: true });
  };
  if (useViewTransition) {
    try {
      document.startViewTransition(() => {
        activeViewTransition = true;
        try {
          commitRouteChange();
        } finally {
          activeViewTransition = false;
        }
      });
    } catch {
      activeViewTransition = false;
      commitRouteChange();
    }
  } else {
    commitRouteChange();
  }
}
window.addEventListener('popstate', handleRouteTransition);
window.addEventListener('hashchange', () => {
  if (location.hash === '#main') return;
  if (location.hash === '#artworks') { document.getElementById('artworks')?.scrollIntoView({ behavior: 'smooth' }); return; }
  const clean = canonicalRoutePath(location.hash);
  if (clean) history.replaceState(null, '', clean);
  handleRouteTransition();
});
window.addEventListener('storage', event => { if (event.key === cartKey) { try { const value = JSON.parse(event.newValue); cart = Array.isArray(value) ? value : []; reconcileCart(); updateCartBadge(); if ($('cart-dialog').open) renderCart(); if (route().page === 'checkout') { captureCheckout(); renderCheckout(); } } catch { } } });
document.addEventListener('error', event => { if (event.target instanceof HTMLImageElement && !event.target.closest('.leaflet-container') && !event.target.dataset.fallback) { event.target.dataset.fallback = '1'; event.target.src = 'assets/paintings.svg'; } }, true);
let liveSiteEditor = null;
let heatmapOverlay = null;
let adminOverlayInitPromise = null;
async function ensureAdminOverlayTools() {
  if (!isAdmin) return;
  if (liveSiteEditor && heatmapOverlay) {
    liveSiteEditor.sync();
    heatmapOverlay.sync();
    return;
  }
  if (!adminOverlayInitPromise) {
    adminOverlayInitPromise = Promise.all([
      import('./live-site-editor.js'),
      import('./heatmap-overlay.js')
    ]).then(([{ mountLiveSiteEditor }, { mountHeatmapOverlay }]) => {
      liveSiteEditor = mountLiveSiteEditor({
        isAdmin: () => isAdmin,
        getRoute: route,
        getContent: () => siteContent,
        getSettings: () => storeSettings,
        getArtists: () => artists,
        getProducts: () => products,
        onSaveContent: async next => {
          const clean = normalizeContent(next);
          await withSavingOverlay('Saving page changes…', () => store.saveContent(clean));
          siteContent = clean;
          refreshStoreContent();
        },
        onSaveSettings: async next => {
          const clean = normalizeSettings(next);
          await withSavingOverlay('Saving homepage & banners…', () => store.saveSettings(clean));
          storeSettings = clean;
          applyStoreBanners();
        },
        onSaveArtists: async next => {
          const clean = normalizeArtists(next);
          await withSavingOverlay('Saving artist changes…', () => store.saveArtists(clean));
          artists = clean;
        },
        onRefresh: () => render(),
        isHeatmapActive: () => Boolean(heatmapOverlay?.isActive?.()),
        onToggleHeatmap: () => {
          if (!heatmapOverlay) return;
          if (heatmapOverlay.isActive()) heatmapOverlay.close();
          else void heatmapOverlay.open();
        }
      });
      heatmapOverlay = mountHeatmapOverlay({
        isAdmin: () => isAdmin,
        getRoute: route,
        fetchTraffic: opts => store.callBackend('managerSiteTraffic', opts),
        hideFloatingButton: true,
        onStateChange: () => liveSiteEditor?.sync?.()
      });
      liveSiteEditor.sync();
      heatmapOverlay.sync();
      if (isAdmin && route().page !== 'admin' && (location.search.includes('heatmap=1') || location.hash.includes('heatmap=1')) && !heatmapOverlay.isActive()) {
        void heatmapOverlay.open();
      }
    }).catch(() => { adminOverlayInitPromise = null; });
  }
  return adminOverlayInitPromise;
}
const pilotTelemetry = mountPilotTelemetry({
  getRoute: route,
  getVisitorId: () => ensureVisitorId(),
  sendEvent: (type, payload) => sendSiteBeacon(type, payload),
  isSuppressed: () => route().page === 'admin' || liveSiteEditor?.isActive?.() || heatmapOverlay?.isActive?.()
});
updateCartBadge(); updateBanner(); render();
startCatalog();
void store.backend().catch(() => { });
const authInitFallbackTimer = setTimeout(() => {
  if (!authLoading) return;
  authLoading = false;
  const page = route().page;
  if (page === 'account') renderAccount();
  else if (page === 'admin') render();
  else if (page === 'checkout') renderCheckout();
}, 8000);
store.observeAuth((nextUser, nextAdmin, nextMasterAdmin = false) => {
  clearTimeout(authInitFallbackTimer);
  const changed = isAdmin !== nextAdmin || isMasterAdmin !== Boolean(nextMasterAdmin), identityChanged = user?.uid !== nextUser?.uid;
  if (identityChanged) {
    contentDraft = null;
    if (!nextUser?.uid || nextUser.uid !== verifyBannerUid) {
      clearVerifyCooldown(); verifyNotice = ''; verifyBusy = false; verifyBannerUid = '';
    }
    privacyNotice = ''; privacyBusy = false;
    if (user && !user.isAnonymous) { checkoutDraft = {}; checkoutTouched.clear(); completedRequest = null; orderNote = ''; clearCustomizations(); closeDialogs(); }
    accountState = { requests: [], profile: {}, loaded: false, loading: false, orderFilter: 'all', orderQuery: '' };
  }
  user = nextUser; isAdmin = nextAdmin; isMasterAdmin = Boolean(nextMasterAdmin); authLoading = false; authError = ''; authNotice = ''; requestList = []; requestsLoaded = false; requestsCursor = null; requestsHasMore = false; adminReviewsList = []; adminReviewsLoaded = false; adminAuditList = []; adminAuditLoaded = false;
  if (!isAdmin) clearAboutAdminHint();
  applyAboutPageVisibility();
  if (changed) { startCatalog(); refreshStoreContent(); }
  if (route().page === 'about') render();
  if (['account', 'admin'].includes(route().page)) {
    if (nextAdmin && identityChanged) { navigateTo(requestedAdminPage, { replace: true, trigger: false }); requestedAdminPage = 'admin'; render(); }
    else if (!nextAdmin && route().page === 'admin') navigateTo('account', { replace: true }); else render();
  }
  if (route().page === 'checkout' && !submitting && !paymentSceneActive) { if (identityChanged) captureCheckout(); renderCheckout(); }
  if (nextUser && !nextUser.isAnonymous) {
    if (identityChanged) fetchCustomerAccount();
    if (cart.length && identityChanged) scheduleBagSync(route().page === 'checkout' ? 'checkout' : 'browsing');
    startCustomerOrdersRealtime(nextUser.uid);
  } else {
    stopCustomerOrdersRealtime();
  }
  if (!nextAdmin) stopAdminOrdersLivePoll(); else syncAdminOrdersLivePoll();
  if (nextAdmin) {
    void ensureAdminOverlayTools();
  } else {
    liveSiteEditor?.sync?.();
    heatmapOverlay?.sync?.();
  }
}).catch(error => { clearTimeout(authInitFallbackTimer); authLoading = false; authError = store.friendlyError(error); stopCustomerOrdersRealtime(); stopAdminOrdersLivePoll(); if (['account', 'admin'].includes(route().page)) renderAccount(); if (route().page === 'checkout') renderCheckout(); });
function settingsLoadFailed() {
  settingsError = 'Store settings could not load. Check your connection and reload to try again.';
  if (route().page === 'home') render();
  if (route().page === 'admin' && adminTab === 'settings') renderAdminContent();
}
let lastSettingsJson = '';
store.observeSettings(settings => {
  const localTex = readSavedSurfaceTextures();
  const isRemoteDefaultTex = settings.pageTextureMode === DEFAULT_SETTINGS.pageTextureMode && settings.navbarTextureMode === DEFAULT_SETTINGS.navbarTextureMode && settings.pageTextureImage === DEFAULT_SETTINGS.pageTextureImage && settings.navbarTextureImage === DEFAULT_SETTINGS.navbarTextureImage;
  const merged = localTex && isRemoteDefaultTex
    ? normalizeSettings({ ...settings, ...localTex })
    : settings;
  if (!isRemoteDefaultTex) writeSavedSurfaceTextures(merged);
  const nextJson = JSON.stringify(merged);
  if (nextJson === lastSettingsJson && settingsReady) return;
  lastSettingsJson = nextJson;
  storeSettings = merged; settingsReady = true; settingsError = ''; applyStoreBanners();
  initMarketingPixels(storeSettings);
  if (liveSiteEditor?.isActive?.()) return;
  const page = route().page;
  if ((page === 'home' || page === 'shop' || page === 'about') && !isAnimationPlaying() && !isUserInteractingInMain()) render();
  if (page === 'admin') {
    if (adminTab === 'policies' && $('admin-toggle-about-page')) $('admin-toggle-about-page').checked = Boolean(storeSettings.aboutVisible);
    if (adminTab === 'policies' && $('admin-toggle-about-admin-only')) $('admin-toggle-about-admin-only').checked = Boolean(storeSettings.aboutAdminOnly);
    if (adminTab === 'policies' && $('admin-toggle-story-section')) $('admin-toggle-story-section').checked = storeSettings.storyVisible !== false;
    if (adminTab === 'policies' && $('admin-toggle-rolling-brand')) $('admin-toggle-rolling-brand').checked = storeSettings.rollingBrandEnabled !== false;
    if (adminTab === 'policies' && $('admin-hehe-color-input')) {
      const grp = $('admin-hehe-color-input').closest('[data-hehe-color-group]');
      if (grp && !grp.contains(document.activeElement)) syncHeheColorGroup(grp, storeSettings.heheColor || '');
    }
    if (adminTab === 'settings' && !settingsDirty && !$('banner-form')?.contains(document.activeElement)) renderAdminContent();
    if (adminTab === 'products') {
      if ($('admin-artwork-sort')) $('admin-artwork-sort').value = storeSettings.artworkSort || 'manual';
      if ($('admin-cart-btn-mode')) $('admin-cart-btn-mode').value = storeSettings.cartButtonMode || 'black';
      if ($('admin-banner-limit')) $('admin-banner-limit').value = String(Number.isInteger(storeSettings.bannerLimit) ? storeSettings.bannerLimit : 8);
      if ($('admin-mobile-breakpoint')) $('admin-mobile-breakpoint').value = String(Number.isInteger(storeSettings.mobileBreakpoint) ? storeSettings.mobileBreakpoint : 580);
      if ($('admin-product-table')) renderAdminTable();
    }
  }
}, settingsLoadFailed).catch(settingsLoadFailed);
store.observeArtists(list => {
  artists = normalizeArtists(list);
  if (liveSiteEditor?.isActive?.()) return;
  if (['artists', 'artist', 'home'].includes(route().page) && !isUserInteractingInMain()) render();
  if (route().page === 'admin' && adminTab === 'artists' && !artistStudioController?.isDirty?.()) {
    if (artistStudioController) artistStudioController.refresh();
    else renderAdminContent();
  }
}, () => { }).catch(() => { });
store.observePromos(nextPromos => {
  storePromos = normalizePromos(nextPromos);
  if ($('cart-dialog')?.open) renderCart();
  if (route().page === 'checkout' && $('checkout-form') && !submitting) { captureCheckout(); renderCheckout(); }
  if (route().page === 'admin' && adminTab === 'promos' && !promosAdminController?.isDirty?.()) {
    promosAdminController?.refresh?.();
  }
}, () => { }).catch(() => { });
store.observePublicReviews(list => {
  publicReviews = Array.isArray(list) ? list : [];
  if (['home', ''].includes(route().page) && !isAnimationPlaying()) render();
}, () => { }).catch(() => { });
store.observeStockSchedule(nextSched => {
  stockSchedule = nextSched && typeof nextSched === 'object' ? nextSched : null;
  syncStockRefreshBar();
  startStockClockTicker();
}, () => { }).catch(() => { });
if (typeof window !== 'undefined') {
  mountConsentBanner(siteContent.consent);
  onConsentChange(c => {
    syncMarketingConsent(Boolean(c?.marketing));
    if (c?.analytics) {
      ensureVisitorId();
      captureAttribution();
      sendSiteBeacon('visit');
    }
    if (c?.source !== 'profile' && user && !user.isAnonymous) {
      accountState.profile = { ...(accountState.profile || {}), cookieConsent: c };
      void store.saveCookieConsent(c).catch(() => { });
    }
    if (route().page === 'account') renderAccount();
  });
  mountRumMonitor({
    isEnabled: () => hasAnalyticsConsent() && route().page !== 'admin',
    sendEvent: (t, p) => sendSiteBeacon(t, p),
    getPage: () => route().page || 'home'
  });
  if (hasAnalyticsConsent()) {
    captureAttribution();
  }
  sendSiteBeacon('visit');
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('./sw.js').catch(() => { });
  }
}
function refreshStoreContent() {
  contentCategories(siteContent).forEach((c, i) => Object.assign(CATEGORIES[i], c));
  categoryLinks = `<a href="/">Home</a><a href="/shop">All Artworks</a><a href="/artists">Artists</a><a href="/about/" data-about-link${canCurrentUserSeeAbout() ? '' : ' hidden'}>About hehe.cafe</a>`;
  $('collection-menu').innerHTML = categoryLinks;
  $('mobile-menu').innerHTML = `<a href="/">Home</a><a href="/shop">All artworks</a><a href="/artists">Artists</a><a href="/about/" data-about-link${canCurrentUserSeeAbout() ? '' : ' hidden'}>About hehe.cafe</a><a href="/account">My account</a><a href="/info/contact">Contact</a>`;
  $('footer').innerHTML = footerMarkup(siteContent, { showSystemStatus: isAdmin }); applyAboutPageVisibility(); applyStoreContent(siteContent, route().page); syncUnderlayActiveRoute(route().page); setConsentCopy(siteContent.consent); syncRollingHeheMarks();
  liveSiteEditor?.sync();
  heatmapOverlay?.sync();
}
store.observeContent(value => {
  const nextContent = normalizeContent(value);
  const firstReady = !contentReady;
  const changed = JSON.stringify(nextContent) !== JSON.stringify(siteContent);
  siteContent = nextContent; contentReady = true; contentError = '';
  if (liveSiteEditor?.isActive?.()) return;
  refreshStoreContent();
  if (contentEditor) { contentEditor.updatePublished(value); return; }
  if ((changed || firstReady) && !submitting && !isAnimationPlaying() && !isUserInteractingInMain() && !['checkout', 'account', 'admin'].includes(route().page)) render();
}, () => { contentError = 'Published page content could not load. Check your connection and deploy the updated Realtime Database rules, then reload. Publishing is disabled until the content loads.'; if (!submitting && !isAnimationPlaying() && !['checkout', 'account', 'admin'].includes(route().page)) render(); }).catch(() => { contentError = 'The page editor could not connect. Reload to try again.'; if (!submitting && !isAnimationPlaying() && !['checkout', 'account', 'admin'].includes(route().page)) render(); });

// Automatic Firebase Base64 fallback if an external hosted image (e.g. Freeimage.host) fails to load.
document.addEventListener('error', event => {
  const img = event.target;
  if (!img || img.tagName !== 'IMG' || img.dataset.fallbackApplied === '1') return;
  const failedSrc = img.getAttribute('src') || '';
  if (!failedSrc || failedSrc.startsWith('data:')) return;
  if (img.dataset.fallbackSrc) {
    img.dataset.fallbackApplied = '1';
    img.src = img.dataset.fallbackSrc;
    return;
  }
  for (const p of products) {
    if (!Array.isArray(p?.images) || !Array.isArray(p?.backupImages)) continue;
    const idx = p.images.indexOf(failedSrc);
    if (idx >= 0 && p.backupImages[idx] && p.backupImages[idx] !== failedSrc) {
      img.dataset.fallbackApplied = '1';
      img.src = p.backupImages[idx];
      return;
    }
  }
}, true);


