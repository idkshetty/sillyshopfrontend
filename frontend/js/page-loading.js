import { pageSkeleton } from './skeletons.js';
import { errorPageMarkup } from './error-view.js';
import { showFullPageScribbleLoader, dismissFullPageScribbleLoader } from './modules/scribble-loader.js';

// Render immediately when data is ready instead of showing inter-page loading screens.
export const MIN_PAGE_LOADING_MS = 0;
const main = document.getElementById('main');

function beginInitialPageLoading() {
  if (!main || !main.hasAttribute('data-loading')) return;
  const hashRaw = location.hash && !['#main', '#artworks'].includes(location.hash) ? location.hash.slice(1).split('?')[0] : '';
  const pathRaw = String(location.pathname || '/').replace(/^\/+|\/+$/g, '').replace(/\.html$/i, '');
  const rawRoute = hashRaw || (pathRaw === 'index' ? 'home' : pathRaw) || 'home';
  const nextSection = rawRoute.split('/')[0] || 'home';
  if (nextSection === 'about') {
    dismissFullPageScribbleLoader({ immediate: true });
    return;
  }
  showFullPageScribbleLoader();
  main.setAttribute('aria-busy', 'true');
  main.innerHTML = pageSkeleton(nextSection);
}

export function deferPageRender() {
  main?.removeAttribute('aria-busy');
  return false;
}

beginInitialPageLoading();
// Fail-safe: on slow phones / flaky networks never leave the full-screen
// loader covering the page. The skeleton underneath keeps showing progress.
setTimeout(() => dismissFullPageScribbleLoader(), 9000);
document.getElementById('shop-app')?.addEventListener('error', () => {
  dismissFullPageScribbleLoader({ immediate: true });
  if (!main || !main.hasAttribute('data-loading')) return;
  main.removeAttribute('data-loading');
  main.removeAttribute('aria-busy');
  main.innerHTML = `<div class="container">${errorPageMarkup({ code: 'ERR', heading: 'Oops!', message: "We couldn't load this page. Check your connection and reload to try again.", ctaLabel: 'Reload page', ctaHref: './' })}</div>`;
});
