/**
 * 3-Layer Background & Procedural Texture Engine
 * Layer 1 (Base): Solid color, Linear gradient, Radial gradient, or Image (URL/upload)
 * Layer 2 (Scrim): Optional semi-transparent color overlay for text contrast
 * Layer 3 (Texture): Optional procedural SVG texture or custom tiled texture image
 */

function encodeSvg(svg) {
  return `url("data:image/svg+xml,${encodeURIComponent(svg.trim())}")`;
}

export const TEXTURE_PRESETS = [
  {
    id: 'none',
    name: 'None',
    build: () => ({ backgroundImage: 'none', backgroundSize: 'auto', backgroundRepeat: 'repeat' }),
  },
  {
    id: 'grain',
    name: 'Paper Grain',
    build: (color, scale) => {
      const s = Math.max(80, (Number(scale) || 24) * 5);
      const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${s}' height='${s}'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='3' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='100%' height='100%' filter='url(#n)' opacity='0.7'/></svg>`;
      return { backgroundImage: encodeSvg(svg), backgroundSize: `${s}px ${s}px`, backgroundRepeat: 'repeat' };
    },
  },
  {
    id: 'linen',
    name: 'Linen Weave',
    build: (color, scale) => {
      const s = Math.max(8, Math.round((Number(scale) || 18) * 0.7));
      const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${s}' height='${s}'><path d='M0 0h${s}v1H0zM0 0v${s}h1V0z' fill='${color}' opacity='0.45'/><path d='M${s / 2} 0v${s}h1V0z' fill='${color}' opacity='0.2'/></svg>`;
      return { backgroundImage: encodeSvg(svg), backgroundSize: `${s}px ${s}px`, backgroundRepeat: 'repeat' };
    },
  },
  {
    id: 'dots',
    name: 'Fine Dots',
    build: (color, scale) => {
      const s = Math.max(8, Number(scale) || 20);
      const r = Math.max(1, s * 0.075);
      const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${s}' height='${s}'><circle cx='${s / 2}' cy='${s / 2}' r='${r}' fill='${color}'/></svg>`;
      return { backgroundImage: encodeSvg(svg), backgroundSize: `${s}px ${s}px`, backgroundRepeat: 'repeat' };
    },
  },
  {
    id: 'grid',
    name: 'Studio Grid',
    build: (color, scale) => {
      const s = Math.max(12, Number(scale) || 28);
      const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${s}' height='${s}'><path d='M ${s} 0 L 0 0 0 ${s}' fill='none' stroke='${color}' stroke-width='1'/></svg>`;
      return { backgroundImage: encodeSvg(svg), backgroundSize: `${s}px ${s}px`, backgroundRepeat: 'repeat' };
    },
  },
  {
    id: 'stripes',
    name: 'Diagonal Hatch',
    build: (color, scale) => {
      const s = Math.max(8, Number(scale) || 16);
      const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${s}' height='${s}'><path d='M-2,2 l4,-4 M0,${s} l${s},-${s} M${s - 2},${s + 2} l4,-4' stroke='${color}' stroke-width='1.1'/></svg>`;
      return { backgroundImage: encodeSvg(svg), backgroundSize: `${s}px ${s}px`, backgroundRepeat: 'repeat' };
    },
  },
  {
    id: 'terrazzo',
    name: 'Speckle Stone',
    build: (color, scale) => {
      const s = Math.max(36, (Number(scale) || 24) * 2.2);
      const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${s}' height='${s}' viewBox='0 0 60 60'><polygon points='8,10 14,7 13,15' fill='${color}' opacity='0.65'/><circle cx='42' cy='16' r='2.1' fill='${color}' opacity='0.5'/><polygon points='26,38 33,35 30,44' fill='${color}' opacity='0.55'/><circle cx='12' cy='48' r='1.6' fill='${color}' opacity='0.45'/><polygon points='48,46 54,43 52,51' fill='${color}' opacity='0.6'/></svg>`;
      return { backgroundImage: encodeSvg(svg), backgroundSize: `${s}px ${s}px`, backgroundRepeat: 'repeat' };
    },
  },
  {
    id: 'waves',
    name: 'Silk Waves',
    build: (color, scale) => {
      const s = Math.max(20, (Number(scale) || 24) * 1.6);
      const h = Math.round(s / 2);
      const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${s}' height='${h}' viewBox='0 0 ${s} ${h}'><path d='M0 ${h / 2} Q ${s / 4} 0 ${s / 2} ${h / 2} T ${s} ${h / 2}' fill='none' stroke='${color}' stroke-width='1.05'/></svg>`;
      return { backgroundImage: encodeSvg(svg), backgroundSize: `${s}px ${h}px`, backgroundRepeat: 'repeat' };
    },
  },
];

export const BLEND_MODES = [
  'normal',
  'multiply',
  'overlay',
  'soft-light',
  'screen',
  'difference',
];

export const COLOR_SWATCHES = [
  '#ffffff',
  '#f7f6f2',
  '#f3f5f8',
  '#eef2ee',
  '#f9efe8',
  '#e8eef7',
  '#1c1f24',
  '#111317',
  '#1d2b24',
  '#231b2e',
];

export function buildBaseBackgroundStyle(bg) {
  if (!bg || bg.enabled === false) {
    return { backgroundColor: 'transparent', backgroundImage: 'none' };
  }

  if (bg.mode === 'linear') {
    const angle = Number.isFinite(bg.gradientAngle) ? bg.gradientAngle : 135;
    return {
      backgroundColor: bg.gradientFrom || '#f8fafc',
      backgroundImage: `linear-gradient(${angle}deg, ${bg.gradientFrom || '#f8fafc'}, ${bg.gradientTo || '#e2e8f0'})`,
      backgroundSize: 'cover',
      backgroundRepeat: 'no-repeat',
    };
  }

  if (bg.mode === 'radial') {
    return {
      backgroundColor: bg.gradientTo || '#e2e8f0',
      backgroundImage: `radial-gradient(circle at 50% 20%, ${bg.gradientFrom || '#ffffff'}, ${bg.gradientTo || '#e2e8f0'})`,
      backgroundSize: 'cover',
      backgroundRepeat: 'no-repeat',
    };
  }

  if (bg.mode === 'image' && bg.imageUrl) {
    const safeUrl = bg.imageUrl.replace(/"/g, '\\"');
    const repeat = bg.imageSize === 'repeat' ? 'repeat' : 'no-repeat';
    const size = bg.imageSize === 'repeat' ? 'auto' : bg.imageSize || 'cover';
    return {
      backgroundColor: bg.color || '#f7f6f2',
      backgroundImage: `url("${safeUrl}")`,
      backgroundSize: size,
      backgroundRepeat: repeat,
    };
  }

  return {
    backgroundColor: bg.color || '#ffffff',
    backgroundImage: 'none',
    backgroundSize: 'auto',
    backgroundRepeat: 'no-repeat',
  };
}

export function buildScrimStyle(bg) {
  if (!bg || bg.enabled === false || !bg.scrimOpacity || Number(bg.scrimOpacity) <= 0) {
    return { backgroundColor: 'transparent', opacity: '0' };
  }
  return {
    backgroundColor: bg.scrimColor || '#000000',
    opacity: String(bg.scrimOpacity),
  };
}

export function buildTextureLayerStyle(texture) {
  if (!texture || !texture.enabled) {
    return { backgroundImage: 'none', opacity: '0', mixBlendMode: 'normal' };
  }

  if (texture.customUrl) {
    const safeUrl = texture.customUrl.replace(/"/g, '\\"');
    const s = Math.max(16, (Number(texture.scale) || 24) * 4);
    return {
      backgroundImage: `url("${safeUrl}")`,
      backgroundSize: `${s}px auto`,
      backgroundRepeat: 'repeat',
      opacity: String(texture.opacity ?? 0.2),
      mixBlendMode: texture.blendMode || 'normal',
    };
  }

  if (texture.id === 'none') {
    return { backgroundImage: 'none', opacity: '0', mixBlendMode: 'normal' };
  }

  const preset = TEXTURE_PRESETS.find((t) => t.id === texture.id) || TEXTURE_PRESETS[0];
  const generated = preset.build(texture.color || '#1f2937', texture.scale || 22);
  return {
    ...generated,
    opacity: String(texture.opacity ?? 0.14),
    mixBlendMode: texture.blendMode || 'normal',
  };
}
