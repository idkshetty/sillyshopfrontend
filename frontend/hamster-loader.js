import { scribbleInlineMarkup } from './modules/scribble-loader.js';

/** Animated Truus cobalt scribble loader markup (preserves hamsterLoaderMarkup export). */
export function hamsterLoaderMarkup({ label = 'Loading…', size = 'md', caption = '' } = {}) {
  return scribbleInlineMarkup({ label, size, caption });
}
