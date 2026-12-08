/**
 * Multi-Page Shopify-Style Storefront Builder State Store
 * - Multiple Pages (Home, Products, Product Detail, About, Contact, Custom, Cloned URL)
 * - Section Entrance Animations (Fade, Slide Up/Left/Right, Zoom, Blur Reveal)
 * - Color Schemes (Scheme 1..4) & Theme Presets
 * - Undo/Redo + LocalStorage Persistence + JSON Import
 */

const STORAGE_KEY = 'siteframe_shopify_multipage_v4';

export function createDefaultBackground(overrides = {}) {
  return {
    enabled: true,
    mode: 'solid', // 'solid' | 'linear' | 'radial' | 'image'
    color: '#ffffff',
    gradientFrom: '#f8fafc',
    gradientTo: '#e6ecf5',
    gradientAngle: 135,
    imageUrl: '',
    imageSize: 'cover',
    scrimColor: '#000000',
    scrimOpacity: 0,
    texture: {
      enabled: false,
      id: 'grain',
      color: '#1f2937',
      opacity: 0.12,
      scale: 24,
      blendMode: 'normal',
      customUrl: '',
    },
    ...overrides,
  };
}

export function createDefaultAnimation(overrides = {}) {
  return {
    type: 'slide-up', // 'none' | 'fade' | 'slide-up' | 'slide-left' | 'slide-right' | 'zoom' | 'blur-reveal'
    duration: 650,
    delay: 0,
    easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
    ...overrides,
  };
}

export const ANIMATION_PRESETS = [
  { id: 'none', label: 'None' },
  { id: 'fade', label: 'Fade In' },
  { id: 'slide-up', label: 'Slide Up' },
  { id: 'slide-left', label: 'Slide from Left' },
  { id: 'slide-right', label: 'Slide from Right' },
  { id: 'zoom', label: 'Zoom In' },
  { id: 'blur-reveal', label: 'Blur Reveal' },
];

export const SECTION_CATALOG = [
  { type: 'hero', name: 'Hero Banner', desc: 'Full-width editorial banner with heading, copy, and CTAs.' },
  { type: 'products', name: 'Featured Collection', desc: 'Responsive storefront product grid with badges & pricing.' },
  { type: 'product-detail', name: 'Product Showcase', desc: 'Single product gallery, variant pills, price & Add to Cart.' },
  { type: 'split', name: 'Image with Text', desc: '50/50 brand story block with reversible media slot.' },
  { type: 'multicolumn', name: 'Multicolumn / Trust', desc: '3-column highlights for shipping, quality, or features.' },
  { type: 'faq', name: 'FAQ Accordion', desc: 'Interactive collapsible questions & answers.' },
  { type: 'contact', name: 'Contact Form & Info', desc: 'Two-column studio contact details and message form.' },
  { type: 'newsletter', name: 'Email Signup', desc: 'Clean newsletter capture band with accent button.' },
  { type: 'announcement', name: 'Announcement Bar', desc: 'Compact promo strip for offers or shipping notices.' },
];

export const THEME_PRESETS = {
  kinfolk: {
    name: 'Kinfolk Paper',
    tag: 'Editorial · Serif',
    theme: {
      fontHeading: '"Instrument Serif", Georgia, serif',
      fontBody: '"Inter", -apple-system, sans-serif',
      containerMax: 1160,
      radius: 4,
    },
    schemes: [
      { id: 'scheme-1', name: 'Paper', bg: '#f6f3ec', text: '#1c1917', muted: '#6b655e', accent: '#1c1917', accentContrast: '#f6f3ec', surface: 'rgba(255,253,249,0.72)' },
      { id: 'scheme-2', name: 'Warm Stone', bg: '#ebe5da', text: '#1c1917', muted: '#615a52', accent: '#7c4a2d', accentContrast: '#ffffff', surface: 'rgba(255,253,249,0.68)' },
      { id: 'scheme-3', name: 'Ink', bg: '#1c1917', text: '#f5f1ea', muted: '#aba39a', accent: '#e5d8c5', accentContrast: '#1c1917', surface: 'rgba(255,255,255,0.05)' },
      { id: 'scheme-4', name: 'Chalk', bg: '#ffffff', text: '#1c1917', muted: '#6b655e', accent: '#1c1917', accentContrast: '#ffffff', surface: 'rgba(246,243,236,0.6)' },
    ],
    pageBackground: createDefaultBackground({
      color: '#f6f3ec',
      texture: { enabled: true, id: 'grain', color: '#3d362e', opacity: 0.14, scale: 26, blendMode: 'multiply', customUrl: '' },
    }),
  },
  swiss: {
    name: 'Swiss Grid',
    tag: 'Modernist · Sharp',
    theme: {
      fontHeading: '"Inter", -apple-system, sans-serif',
      fontBody: '"IBM Plex Mono", ui-monospace, monospace',
      containerMax: 1240,
      radius: 0,
    },
    schemes: [
      { id: 'scheme-1', name: 'Gallery', bg: '#ffffff', text: '#0b0b0c', muted: '#5a5d64', accent: '#ff3d00', accentContrast: '#ffffff', surface: 'rgba(255,255,255,0.92)' },
      { id: 'scheme-2', name: 'Drafting', bg: '#f2f3f5', text: '#0b0b0c', muted: '#52565e', accent: '#0b0b0c', accentContrast: '#ffffff', surface: 'rgba(255,255,255,0.88)' },
      { id: 'scheme-3', name: 'Carbon', bg: '#0b0b0c', text: '#f4f5f7', muted: '#9ca1ab', accent: '#ff3d00', accentContrast: '#ffffff', surface: 'rgba(255,255,255,0.05)' },
      { id: 'scheme-4', name: 'Signal', bg: '#ff3d00', text: '#ffffff', muted: 'rgba(255,255,255,0.82)', accent: '#0b0b0c', accentContrast: '#ffffff', surface: 'rgba(0,0,0,0.12)' },
    ],
    pageBackground: createDefaultBackground({
      color: '#ffffff',
      texture: { enabled: true, id: 'grid', color: '#111827', opacity: 0.06, scale: 32, blendMode: 'normal', customUrl: '' },
    }),
  },
  aesop: {
    name: 'Aesop Apothecary',
    tag: 'Parchment · Calm',
    theme: {
      fontHeading: '"Cormorant Garamond", Georgia, serif',
      fontBody: '"DM Sans", -apple-system, sans-serif',
      containerMax: 1140,
      radius: 2,
    },
    schemes: [
      { id: 'scheme-1', name: 'Parchment', bg: '#f2eee5', text: '#262421', muted: '#666057', accent: '#262421', accentContrast: '#f2eee5', surface: 'rgba(255,253,248,0.62)' },
      { id: 'scheme-2', name: 'Oatmeal', bg: '#e6e0d4', text: '#262421', muted: '#5c564d', accent: '#3d3830', accentContrast: '#f2eee5', surface: 'rgba(255,253,248,0.58)' },
      { id: 'scheme-3', name: 'Umber', bg: '#252320', text: '#f2eee5', muted: '#b3aba0', accent: '#d6c9b4', accentContrast: '#252320', surface: 'rgba(255,255,255,0.05)' },
      { id: 'scheme-4', name: 'Olive', bg: '#d8dbcf', text: '#22261e', muted: '#52584b', accent: '#22261e', accentContrast: '#f2eee5', surface: 'rgba(255,255,255,0.55)' },
    ],
    pageBackground: createDefaultBackground({
      color: '#f2eee5',
      texture: { enabled: true, id: 'linen', color: '#403a32', opacity: 0.12, scale: 18, blendMode: 'multiply', customUrl: '' },
    }),
  },
  tokyo: {
    name: 'Tokyo Streetwear',
    tag: 'Brutalist · Bold',
    theme: {
      fontHeading: '"Syne", sans-serif',
      fontBody: '"Space Grotesk", sans-serif',
      containerMax: 1260,
      radius: 0,
    },
    schemes: [
      { id: 'scheme-1', name: 'Concrete', bg: '#e9eaec', text: '#0e0f11', muted: '#52565e', accent: '#0e0f11', accentContrast: '#c8ff00', surface: 'rgba(255,255,255,0.75)' },
      { id: 'scheme-2', name: 'Asphalt', bg: '#141518', text: '#f4f5f7', muted: '#9da3ae', accent: '#c8ff00', accentContrast: '#0e0f11', surface: 'rgba(255,255,255,0.06)' },
      { id: 'scheme-3', name: 'Volt', bg: '#c8ff00', text: '#0e0f11', muted: '#2a2e1a', accent: '#0e0f11', accentContrast: '#ffffff', surface: 'rgba(255,255,255,0.35)' },
      { id: 'scheme-4', name: 'Chalk', bg: '#ffffff', text: '#0e0f11', muted: '#5c6069', accent: '#0e0f11', accentContrast: '#ffffff', surface: 'rgba(233,234,236,0.7)' },
    ],
    pageBackground: createDefaultBackground({
      color: '#e9eaec',
      texture: { enabled: true, id: 'stripes', color: '#111216', opacity: 0.06, scale: 14, blendMode: 'multiply', customUrl: '' },
    }),
  },
  espresso: {
    name: 'Espresso Luxury',
    tag: 'Dark · Editorial',
    theme: {
      fontHeading: '"Playfair Display", Georgia, serif',
      fontBody: '"Inter", -apple-system, sans-serif',
      containerMax: 1180,
      radius: 4,
    },
    schemes: [
      { id: 'scheme-1', name: 'Espresso', bg: '#14110f', text: '#f3ede4', muted: '#a99e90', accent: '#d4b078', accentContrast: '#14110f', surface: 'rgba(255,248,238,0.05)' },
      { id: 'scheme-2', name: 'Roast', bg: '#1e1916', text: '#f3ede4', muted: '#b3a799', accent: '#f3ede4', accentContrast: '#14110f', surface: 'rgba(255,248,238,0.06)' },
      { id: 'scheme-3', name: 'Ivory', bg: '#f4efe7', text: '#181412', muted: '#665d53', accent: '#181412', accentContrast: '#f4efe7', surface: 'rgba(255,255,255,0.75)' },
      { id: 'scheme-4', name: 'Bronze', bg: '#282019', text: '#f6efe6', muted: '#bfa992', accent: '#d4b078', accentContrast: '#14110f', surface: 'rgba(255,248,238,0.06)' },
    ],
    pageBackground: createDefaultBackground({
      mode: 'radial',
      color: '#14110f',
      gradientFrom: '#221c18',
      gradientTo: '#100d0b',
      texture: { enabled: true, id: 'grain', color: '#ffffff', opacity: 0.12, scale: 24, blendMode: 'overlay', customUrl: '' },
    }),
  },
  nordic: {
    name: 'Nordic Mist',
    tag: 'Clean · Coastal',
    theme: {
      fontHeading: '"Plus Jakarta Sans", sans-serif',
      fontBody: '"Plus Jakarta Sans", sans-serif',
      containerMax: 1200,
      radius: 10,
    },
    schemes: [
      { id: 'scheme-1', name: 'Mist', bg: '#f4f6f8', text: '#162433', muted: '#5a6b7d', accent: '#18293a', accentContrast: '#ffffff', surface: 'rgba(255,255,255,0.88)' },
      { id: 'scheme-2', name: 'Glacier', bg: '#e7edf2', text: '#162433', muted: '#4f6275', accent: '#274b6e', accentContrast: '#ffffff', surface: 'rgba(255,255,255,0.84)' },
      { id: 'scheme-3', name: 'Fjord', bg: '#162433', text: '#f1f5f9', muted: '#9db0c4', accent: '#93c5fd', accentContrast: '#162433', surface: 'rgba(255,255,255,0.07)' },
      { id: 'scheme-4', name: 'Snow', bg: '#ffffff', text: '#162433', muted: '#5a6b7d', accent: '#18293a', accentContrast: '#ffffff', surface: 'rgba(244,246,248,0.8)' },
    ],
    pageBackground: createDefaultBackground({
      color: '#f4f6f8',
      texture: { enabled: true, id: 'dots', color: '#334e68', opacity: 0.09, scale: 22, blendMode: 'normal', customUrl: '' },
    }),
  },
  terracotta: {
    name: 'Terracotta Ceramics',
    tag: 'Warm · Tactile',
    theme: {
      fontHeading: '"Fraunces", Georgia, serif',
      fontBody: '"DM Sans", sans-serif',
      containerMax: 1140,
      radius: 12,
    },
    schemes: [
      { id: 'scheme-1', name: 'Sand', bg: '#f7efe8', text: '#2b1d17', muted: '#755c50', accent: '#b84a27', accentContrast: '#ffffff', surface: 'rgba(255,252,249,0.78)' },
      { id: 'scheme-2', name: 'Blush Clay', bg: '#eedfd3', text: '#2b1d17', muted: '#6e5447', accent: '#8f371b', accentContrast: '#ffffff', surface: 'rgba(255,252,249,0.72)' },
      { id: 'scheme-3', name: 'Kiln', bg: '#2b1d17', text: '#f7efe8', muted: '#c7b2a6', accent: '#e37b56', accentContrast: '#2b1d17', surface: 'rgba(255,255,255,0.06)' },
      { id: 'scheme-4', name: 'Terracotta', bg: '#b84a27', text: '#fff8f3', muted: 'rgba(255,248,243,0.82)', accent: '#2b1d17', accentContrast: '#ffffff', surface: 'rgba(0,0,0,0.12)' },
    ],
    pageBackground: createDefaultBackground({
      color: '#f7efe8',
      texture: { enabled: true, id: 'terrazzo', color: '#8f371b', opacity: 0.14, scale: 26, blendMode: 'multiply', customUrl: '' },
    }),
  },
  botanical: {
    name: 'Botanical Studio',
    tag: 'Organic · Linen',
    theme: {
      fontHeading: '"Cormorant Garamond", Georgia, serif',
      fontBody: '"Inter", sans-serif',
      containerMax: 1160,
      radius: 8,
    },
    schemes: [
      { id: 'scheme-1', name: 'Sage', bg: '#eff3ed', text: '#1a281f', muted: '#516357', accent: '#1c3829', accentContrast: '#ffffff', surface: 'rgba(255,255,255,0.78)' },
      { id: 'scheme-2', name: 'Eucalyptus', bg: '#e1e9de', text: '#1a281f', muted: '#485a4e', accent: '#1c3829', accentContrast: '#ffffff', surface: 'rgba(255,255,255,0.74)' },
      { id: 'scheme-3', name: 'Forest', bg: '#182b20', text: '#edf3eb', muted: '#a4b9ab', accent: '#b7d6be', accentContrast: '#182b20', surface: 'rgba(255,255,255,0.06)' },
      { id: 'scheme-4', name: 'Cream', bg: '#f8f5ed', text: '#1f261e', muted: '#5c6358', accent: '#1c3829', accentContrast: '#ffffff', surface: 'rgba(255,255,255,0.76)' },
    ],
    pageBackground: createDefaultBackground({
      color: '#eff3ed',
      texture: { enabled: true, id: 'linen', color: '#1c3829', opacity: 0.12, scale: 20, blendMode: 'multiply', customUrl: '' },
    }),
  },
  midnight: {
    name: 'Midnight Tech',
    tag: 'Hardware · Dark',
    theme: {
      fontHeading: '"Space Grotesk", sans-serif',
      fontBody: '"Inter", sans-serif',
      containerMax: 1220,
      radius: 8,
    },
    schemes: [
      { id: 'scheme-1', name: 'Obsidian', bg: '#090a0d', text: '#f3f5f8', muted: '#8e96a6', accent: '#3b82f6', accentContrast: '#ffffff', surface: 'rgba(255,255,255,0.045)' },
      { id: 'scheme-2', name: 'Graphite', bg: '#13161d', text: '#f3f5f8', muted: '#9aa3b2', accent: '#60a5fa', accentContrast: '#090a0d', surface: 'rgba(255,255,255,0.06)' },
      { id: 'scheme-3', name: 'Silver', bg: '#f1f4f9', text: '#0b0d12', muted: '#555d6e', accent: '#2563eb', accentContrast: '#ffffff', surface: 'rgba(255,255,255,0.9)' },
      { id: 'scheme-4', name: 'Cobalt', bg: '#111b33', text: '#eef4ff', muted: '#9db4e0', accent: '#60a5fa', accentContrast: '#090a0d', surface: 'rgba(255,255,255,0.06)' },
    ],
    pageBackground: createDefaultBackground({
      color: '#090a0d',
      texture: { enabled: true, id: 'grid', color: '#60a5fa', opacity: 0.08, scale: 34, blendMode: 'screen', customUrl: '' },
    }),
  },
  matcha: {
    name: 'Matcha Cream',
    tag: 'Playful · Modern',
    theme: {
      fontHeading: '"Bricolage Grotesque", sans-serif',
      fontBody: '"Inter", sans-serif',
      containerMax: 1160,
      radius: 16,
    },
    schemes: [
      { id: 'scheme-1', name: 'Cream', bg: '#faf8f2', text: '#1d2419', muted: '#60695a', accent: '#4d6b3c', accentContrast: '#ffffff', surface: 'rgba(255,255,255,0.85)' },
      { id: 'scheme-2', name: 'Pistachio', bg: '#ebf0e3', text: '#1d2419', muted: '#55614e', accent: '#3b542d', accentContrast: '#ffffff', surface: 'rgba(255,255,255,0.8)' },
      { id: 'scheme-3', name: 'Matcha', bg: '#263620', text: '#f6f8f1', muted: '#b2c2a8', accent: '#c9e2a8', accentContrast: '#1d2419', surface: 'rgba(255,255,255,0.07)' },
      { id: 'scheme-4', name: 'Butter', bg: '#f6f0d9', text: '#242117', muted: '#69624c', accent: '#4d6b3c', accentContrast: '#ffffff', surface: 'rgba(255,255,255,0.75)' },
    ],
    pageBackground: createDefaultBackground({
      color: '#faf8f2',
      texture: { enabled: true, id: 'grain', color: '#4d6b3c', opacity: 0.1, scale: 24, blendMode: 'multiply', customUrl: '' },
    }),
  },
};

export function createSectionTemplate(type, index = 1, overrides = {}) {
  const id = `sec_${type}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const inheritBg = createDefaultBackground({
    enabled: false,
    color: '#ffffff',
    texture: { enabled: false, id: 'grain', color: '#1f2937', opacity: 0.12, scale: 22, blendMode: 'normal', customUrl: '' },
  });

  const templates = {
    announcement: {
      id,
      type: 'announcement',
      group: 'header',
      label: 'Announcement Bar',
      visible: true,
      schemeId: 'scheme-3',
      paddingY: 9,
      align: 'center',
      mediaPosition: 'right',
      background: createDefaultBackground({ enabled: false }),
      animation: createDefaultAnimation({ type: 'none' }),
      content: { text: 'Free express shipping over $120 · Autumn Ceramic Release now online' },
    },
    header: {
      id,
      type: 'header',
      group: 'header',
      label: 'Header',
      visible: true,
      schemeId: 'inherit',
      paddingY: 20,
      align: 'left',
      mediaPosition: 'right',
      background: inheritBg,
      animation: createDefaultAnimation({ type: 'none' }),
      content: {
        brand: 'NORA STUDIO',
        links: [
          { label: 'Home', pageId: 'home' },
          { label: 'Shop', pageId: 'collection' },
          { label: 'Pour-Over Set', pageId: 'product' },
          { label: 'Journal', pageId: 'about' },
          { label: 'Contact', pageId: 'contact' },
        ],
        cartLabel: 'Bag (2)',
      },
    },
    hero: {
      id,
      type: 'hero',
      group: 'template',
      label: 'Hero Banner',
      visible: true,
      schemeId: 'inherit',
      paddingY: 88,
      align: 'left',
      mediaPosition: 'right',
      background: inheritBg,
      animation: createDefaultAnimation({ type: 'blur-reveal', duration: 750 }),
      content: {
        eyebrow: 'Issue 04 · Objects for the Table',
        heading: 'Stoneware, raw linen & quiet light.',
        body: 'Wheel-thrown in Kyoto and woven in northern Portugal. Small seasonal editions made to stay on your table for decades.',
        primaryCta: 'Shop Autumn Edit',
        secondaryCta: 'Read Studio Notes',
        imageUrl: 'https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=1200&q=80',
      },
    },
    products: {
      id,
      type: 'products',
      group: 'template',
      label: 'Featured Collection',
      visible: true,
      schemeId: 'inherit',
      paddingY: 64,
      align: 'left',
      mediaPosition: 'right',
      background: inheritBg,
      animation: createDefaultAnimation({ type: 'slide-up', duration: 650, delay: 80 }),
      content: {
        heading: 'New on the shelf',
        subheading: 'Numbered studio pieces ready to ship this week.',
        cta: 'View catalog',
        items: [
          { vendor: 'Kyoto Kiln', title: 'Ash-Glaze Pour-Over Carafe', price: '$74', compareAt: '$90', badge: 'Edition', media: 'Stoneware Carafe', imageUrl: 'https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?auto=format&fit=crop&w=800&q=80' },
          { vendor: 'Porto Loom', title: 'Washed Belgian Linen Throw', price: '$148', compareAt: '', badge: '', media: 'Linen Throw', imageUrl: 'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=800&q=80' },
          { vendor: 'Copenhagen', title: 'Spun Brass Table Lamp', price: '$210', compareAt: '', badge: 'Restocked', media: 'Brass Lamp', imageUrl: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=800&q=80' },
          { vendor: 'Nora Goods', title: 'Waxed Canvas Market Tote', price: '$58', compareAt: '$68', badge: 'Save', media: 'Canvas Tote', imageUrl: 'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=800&q=80' },
        ],
      },
    },
    'product-detail': {
      id,
      type: 'product-detail',
      group: 'template',
      label: 'Product Showcase',
      visible: true,
      schemeId: 'inherit',
      paddingY: 68,
      align: 'left',
      mediaPosition: 'left',
      background: inheritBg,
      animation: createDefaultAnimation({ type: 'fade', duration: 600 }),
      content: {
        vendor: 'Kyoto Kiln · Batch 14',
        title: 'Ash-Glaze Pour-Over Carafe',
        price: '$74',
        compareAt: '$90',
        badge: 'In stock — ships within 24 hours',
        description: 'Wheel-thrown stoneware dripper and 600ml server finished in matte wood-ash glaze. Subtle iron flecks appear uniquely on every firing.',
        variants: ['Matte Oatmeal', 'Iron Charcoal', 'Raw Clay'],
        cta: 'Add to Bag — $74',
        secondaryCta: 'Express Checkout',
        mediaLabel: 'Ash-Glaze Carafe',
        imageUrl: 'https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?auto=format&fit=crop&w=1000&q=80',
      },
    },
    split: {
      id,
      type: 'split',
      group: 'template',
      label: 'Image with Text',
      visible: true,
      schemeId: 'scheme-2',
      paddingY: 72,
      align: 'left',
      mediaPosition: 'right',
      background: inheritBg,
      animation: createDefaultAnimation({ type: 'slide-up', duration: 700 }),
      content: {
        eyebrow: 'Material Archive',
        heading: 'Unbleached flax, stoneware clay & solid brass',
        body: 'We skip synthetic coatings so every object softens with handling. Switch themes or adjust the paper and linen texture overlays to match your brand mood.',
        cta: 'Explore materials',
        mediaLabel: 'Studio Craft',
        imageUrl: 'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?auto=format&fit=crop&w=1000&q=80',
      },
    },
    multicolumn: {
      id,
      type: 'multicolumn',
      group: 'template',
      label: 'Multicolumn',
      visible: true,
      schemeId: 'inherit',
      paddingY: 64,
      align: 'left',
      mediaPosition: 'right',
      background: inheritBg,
      animation: createDefaultAnimation({ type: 'fade', duration: 600 }),
      content: {
        heading: 'How we work',
        items: [
          { badge: 'I', title: 'Direct from the maker', text: 'Every edition is commissioned directly with family-run kilns and mills.' },
          { badge: 'II', title: 'Plastic-free dispatch', text: 'Packed in recycled corrugated pulp and shipped within one business day.' },
          { badge: 'III', title: 'Repair & care', text: 'Complimentary care guides and 30-day home trial on every order.' },
        ],
      },
    },
    faq: {
      id,
      type: 'faq',
      group: 'template',
      label: 'FAQ Accordion',
      visible: true,
      schemeId: 'inherit',
      paddingY: 60,
      align: 'left',
      mediaPosition: 'right',
      background: inheritBg,
      animation: createDefaultAnimation({ type: 'slide-up', duration: 600 }),
      content: {
        heading: 'Frequently asked questions',
        items: [
          { q: 'How long does shipping take?', a: 'Orders ship within 1 business day and arrive in 3–5 business days domestically.' },
          { q: 'What is your return policy?', a: 'We offer free 30-day returns and exchanges on all unused items in original packaging.' },
          { q: 'Do you ship internationally?', a: 'Yes, we ship to over 40 countries with duties calculated transparently at checkout.' },
        ],
      },
    },
    contact: {
      id,
      type: 'contact',
      group: 'template',
      label: 'Contact Form',
      visible: true,
      schemeId: 'scheme-2',
      paddingY: 64,
      align: 'left',
      mediaPosition: 'right',
      background: inheritBg,
      animation: createDefaultAnimation({ type: 'slide-up', duration: 650 }),
      content: {
        eyebrow: 'Get in touch',
        heading: 'Visit our studio or send a note',
        body: 'Questions about wholesale, custom orders, or product care? Our team responds within one business day.',
        email: 'hello@atelier-studio.example',
        hours: 'Mon–Fri, 9:00 AM – 6:00 PM EST',
        address: '214 Mercer Street, Suite 4B, New York',
        cta: 'Send Message',
      },
    },
    newsletter: {
      id,
      type: 'newsletter',
      group: 'template',
      label: 'Email Signup',
      visible: true,
      schemeId: 'scheme-3',
      paddingY: 64,
      align: 'center',
      mediaPosition: 'right',
      background: createDefaultBackground({
        enabled: true,
        mode: 'linear',
        gradientFrom: '#161920',
        gradientTo: '#242936',
        gradientAngle: 125,
        texture: { enabled: true, id: 'stripes', color: '#ffffff', opacity: 0.08, scale: 16, blendMode: 'overlay', customUrl: '' },
      }),
      animation: createDefaultAnimation({ type: 'fade', duration: 700 }),
      content: {
        heading: 'Join the studio list',
        body: 'Early access to seasonal drops, restocks, and private sales.',
        placeholder: 'Enter your email address',
        cta: 'Subscribe',
      },
    },
    footer: {
      id,
      type: 'footer',
      group: 'footer',
      label: 'Footer',
      visible: true,
      schemeId: 'inherit',
      paddingY: 48,
      align: 'left',
      mediaPosition: 'right',
      background: inheritBg,
      animation: createDefaultAnimation({ type: 'none' }),
      content: {
        brand: 'ATELIER',
        bio: 'Thoughtfully designed goods for calm, tactile living.',
        col1Title: 'Shop',
        col1Links: ['All Products', 'Best Sellers', 'New Releases', 'Gift Cards'],
        col2Title: 'Support',
        col2Links: ['Shipping & Returns', 'Care Guide', 'FAQ', 'Contact'],
        col3Title: 'Company',
        col3Links: ['About Us', 'Journal', 'Stockists', 'Sustainability'],
        copyright: '© 2026 ATELIER Storefront. Powered by SiteFrame.',
        legal: 'Privacy · Terms · Accessibility',
      },
    },
    'cloned-site': {
      id,
      type: 'cloned-site',
      group: 'template',
      label: 'Cloned Website',
      visible: true,
      schemeId: 'inherit',
      paddingY: 0,
      align: 'left',
      mediaPosition: 'right',
      background: inheritBg,
      animation: createDefaultAnimation({ type: 'fade', duration: 600 }),
      content: {
        sourceUrl: '',
        title: 'Cloned Page',
        bodyHtml: '',
        css: '',
        fontLinks: [],
        stats: {},
        overrideBgOnClone: false,
        heightPx: 1400,
      },
    },
  };

  const base = deepClone(templates[type] || templates.hero);
  if (index > 1 && base.group === 'template') {
    base.label = `${base.label} ${index}`;
  }
  return Object.assign(base, overrides);
}

function createDefaultPages() {
  return [
    {
      id: 'home',
      name: 'Home',
      slug: '/',
      kind: 'native',
      sections: [
        createSectionTemplate('announcement'),
        createSectionTemplate('header'),
        createSectionTemplate('hero'),
        createSectionTemplate('products'),
        createSectionTemplate('split'),
        createSectionTemplate('multicolumn'),
        createSectionTemplate('newsletter'),
        createSectionTemplate('footer'),
      ],
    },
    {
      id: 'collection',
      name: 'Products',
      slug: '/collections/all',
      kind: 'native',
      sections: [
        createSectionTemplate('announcement'),
        createSectionTemplate('header'),
        createSectionTemplate('hero', 1, {
          label: 'Collection Banner',
          paddingY: 64,
          content: {
            eyebrow: 'All Collections',
            heading: 'Objects for thoughtful living',
            body: 'Browse ceramics, textiles, lighting, and everyday carry crafted in small batches.',
            primaryCta: 'Best Sellers',
            secondaryCta: 'New Arrivals',
          },
        }),
        createSectionTemplate('products', 1, {
          label: 'Catalog Grid',
          content: {
            heading: 'All products (8)',
            subheading: 'Filter by category or click any card to edit copy inline.',
            cta: 'Sort: Featured',
            items: [
              { vendor: 'Atelier', title: 'Stoneware Pour-Over Set', price: '$68.00', compareAt: '$84.00', badge: 'Sale', media: 'Product 1' },
              { vendor: 'Atelier', title: 'Heavyweight Linen Throw', price: '$124.00', compareAt: '', badge: 'New', media: 'Product 2' },
              { vendor: 'Atelier', title: 'Brushed Brass Desk Lamp', price: '$185.00', compareAt: '', badge: '', media: 'Product 3' },
              { vendor: 'Atelier', title: 'Organic Canvas Tote', price: '$46.00', compareAt: '$55.00', badge: 'Save', media: 'Product 4' },
              { vendor: 'Atelier', title: 'Hand-Poured Cedar Candle', price: '$38.00', compareAt: '', badge: '', media: 'Product 5' },
              { vendor: 'Atelier', title: 'Walnut Serving Tray', price: '$92.00', compareAt: '', badge: 'Limited', media: 'Product 6' },
              { vendor: 'Atelier', title: 'Ribbed Glass Carafe', price: '$54.00', compareAt: '', badge: '', media: 'Product 7' },
              { vendor: 'Atelier', title: 'Merino Knit Cushion', price: '$78.00', compareAt: '$95.00', badge: 'Sale', media: 'Product 8' },
            ],
          },
        }),
        createSectionTemplate('multicolumn'),
        createSectionTemplate('footer'),
      ],
    },
    {
      id: 'product',
      name: 'Product Detail',
      slug: '/products/pour-over-set',
      kind: 'native',
      sections: [
        createSectionTemplate('announcement'),
        createSectionTemplate('header'),
        createSectionTemplate('product-detail'),
        createSectionTemplate('faq'),
        createSectionTemplate('products', 1, {
          label: 'You May Also Like',
          content: {
            heading: 'Pair it with',
            subheading: 'Complementary pieces from the same studio collection.',
            cta: 'Shop All',
            items: [
              { vendor: 'Atelier', title: 'Ribbed Glass Carafe', price: '$54.00', compareAt: '', badge: '', media: 'Related 1' },
              { vendor: 'Atelier', title: 'Walnut Serving Tray', price: '$92.00', compareAt: '', badge: 'New', media: 'Related 2' },
              { vendor: 'Atelier', title: 'Hand-Poured Cedar Candle', price: '$38.00', compareAt: '', badge: '', media: 'Related 3' },
            ],
          },
        }),
        createSectionTemplate('footer'),
      ],
    },
    {
      id: 'about',
      name: 'About Us',
      slug: '/pages/about',
      kind: 'native',
      sections: [
        createSectionTemplate('header'),
        createSectionTemplate('hero', 1, {
          label: 'Story Hero',
          paddingY: 80,
          content: {
            eyebrow: 'Our Studio',
            heading: 'Quiet design rooted in natural textures',
            body: 'Founded in 2021, Atelier partners with independent ceramicists, weavers, and woodworkers to create enduring household pieces.',
            primaryCta: 'Explore Collection',
            secondaryCta: 'Contact Us',
          },
        }),
        createSectionTemplate('split', 1, {
          label: 'Craft Philosophy',
          mediaPosition: 'left',
          content: {
            eyebrow: '01 · Craftsmanship',
            heading: 'Small batches over mass production',
            body: 'Every piece is finished by hand so no two items share the exact same grain, glaze, or weave.',
            cta: 'Meet Our Makers',
            mediaLabel: 'Workshop Photo Slot',
          },
        }),
        createSectionTemplate('multicolumn'),
        createSectionTemplate('newsletter'),
        createSectionTemplate('footer'),
      ],
    },
    {
      id: 'contact',
      name: 'Contact',
      slug: '/pages/contact',
      kind: 'native',
      sections: [
        createSectionTemplate('header'),
        createSectionTemplate('contact'),
        createSectionTemplate('faq'),
        createSectionTemplate('footer'),
      ],
    },
  ];
}

export function createDefaultState(presetKey = 'kinfolk') {
  const preset = THEME_PRESETS[presetKey] || THEME_PRESETS.kinfolk;
  return {
    presetKey,
    theme: deepClone(preset.theme),
    schemes: deepClone(preset.schemes),
    pageBackground: deepClone(preset.pageBackground),
    pages: createDefaultPages(),
    activePageId: 'home',
    selectedTarget: 'page', // 'page' or section.id
    activeRailTab: 'sections', // 'sections' | 'pages' | 'theme'
    viewport: 'desktop',
    previewMode: false,
    animationNonce: 1,
  };
}

function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

class BuilderStore {
  constructor() {
    this.listeners = new Set();
    this.history = [];
    this.future = [];
    this.state = this.load() || createDefaultState('kinfolk');
  }

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.pages) || !parsed.pages.length) return null;
      return parsed;
    } catch {
      return null;
    }
  }

  persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // Ignore quota errors (e.g. very large cloned pages)
    }
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  notify() {
    this.persist();
    for (const fn of this.listeners) fn(this.state);
  }

  getState() {
    return this.state;
  }

  getActivePage(state = this.state) {
    return state.pages.find((p) => p.id === state.activePageId) || state.pages[0];
  }

  update(mutator, { recordHistory = true } = {}) {
    if (recordHistory) {
      this.history.push(deepClone(this.state));
      if (this.history.length > 35) this.history.shift();
      this.future = [];
    }
    mutator(this.state);
    this.notify();
  }

  switchPage(pageId) {
    this.update(
      (s) => {
        if (!s.pages.some((p) => p.id === pageId)) return;
        s.activePageId = pageId;
        s.selectedTarget = 'page';
      },
      { recordHistory: false }
    );
  }

  createPage(name) {
    const clean = (name || 'New Page').trim();
    const slug = '/' + clean.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const id = `page_${Date.now().toString(36)}`;
    this.update((s) => {
      s.pages.push({
        id,
        name: clean,
        slug: slug || `/${id}`,
        kind: 'native',
        sections: [
          createSectionTemplate('header'),
          createSectionTemplate('hero', 1, {
            content: {
              eyebrow: clean,
              heading: `${clean} headline`,
              body: 'Start customizing this page with sections, animations, and background textures.',
              primaryCta: 'Primary Action',
              secondaryCta: 'Learn More',
            },
          }),
          createSectionTemplate('footer'),
        ],
      });
      s.activePageId = id;
      s.selectedTarget = 'page';
    });
  }

  createClonedPage(clonePayload) {
    const id = `clone_${Date.now().toString(36)}`;
    const host = clonePayload.hostname || 'cloned-site';
    const clonedSection = createSectionTemplate('cloned-site', 1, {
      label: `Cloned: ${host}`,
      content: {
        cloneId: clonePayload.cloneId || '',
        previewUrl: clonePayload.previewUrl || '',
        sourceUrl: clonePayload.sourceUrl,
        title: clonePayload.title || host,
        fullDocumentHtml: clonePayload.fullDocumentHtml || '',
        stats: clonePayload.stats || {},
        heightPx: 1800,
      },
    });

    this.update((s) => {
      s.pages.push({
        id,
        name: `Cloned: ${host}`,
        slug: `/cloned/${host}`,
        kind: 'cloned',
        sourceUrl: clonePayload.sourceUrl,
        sections: [clonedSection],
      });
      s.activePageId = id;
      s.selectedTarget = clonedSection.id;
    });
  }

  deletePage(pageId) {
    if (this.state.pages.length <= 1) return;
    this.update((s) => {
      s.pages = s.pages.filter((p) => p.id !== pageId);
      if (s.activePageId === pageId) {
        s.activePageId = s.pages[0].id;
        s.selectedTarget = 'page';
      }
    });
  }

  replayAnimations() {
    this.update((s) => { s.animationNonce = (s.animationNonce || 1) + 1; }, { recordHistory: false });
  }

  applyPreset(presetKey) {
    const preset = THEME_PRESETS[presetKey];
    if (!preset) return;
    this.update((s) => {
      s.presetKey = presetKey;
      s.theme = deepClone(preset.theme);
      s.schemes = deepClone(preset.schemes);
      s.pageBackground = deepClone(preset.pageBackground);
    });
  }

  importState(nextState) {
    if (!nextState || !Array.isArray(nextState.pages) || !nextState.pageBackground) {
      throw new Error('Invalid multi-page theme JSON schema.');
    }
    this.history.push(deepClone(this.state));
    this.future = [];
    this.state = nextState;
    this.notify();
  }

  canUndo() { return this.history.length > 0; }
  canRedo() { return this.future.length > 0; }

  undo() {
    if (!this.canUndo()) return;
    this.future.push(deepClone(this.state));
    this.state = this.history.pop();
    this.notify();
  }

  redo() {
    if (!this.canRedo()) return;
    this.history.push(deepClone(this.state));
    this.state = this.future.pop();
    this.notify();
  }

  reset() {
    this.history.push(deepClone(this.state));
    this.future = [];
    this.state = createDefaultState('kinfolk');
    this.notify();
  }
}

export const store = new BuilderStore();
