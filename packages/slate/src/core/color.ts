export type RGBA = readonly [number, number, number, number];

export const PALETTES = {
  /** Editorial print-calibrated ink palette (light paper) */
  slate: [
    '#1d5fa7', // Deep Cobalt Ink
    '#c83e32', // Vermilion
    '#1b7f5c', // Viridian
    '#c67d14', // Raw Ochre
    '#6d489c', // Editorial Plum
    '#157a8c', // Prussian Teal
    '#b54a24', // Burnt Sienna
    '#4a5568', // Graphite
    '#2f855a', // Forest
    '#9b2c5c', // Carmine
    '#3c5a99', // Steel Indigo
    '#8c6d1f', // Umber Gold
  ],
  /** Calibrated luminous inks for dark drafting surfaces */
  'slate-dark': [
    '#5c9ce6', // Drafting Cobalt
    '#e86558', // Luminous Vermilion
    '#3fb88b', // Viridian Tint
    '#e6a43b', // Ochre Gold
    '#a782ec', // Soft Plum
    '#43b8cc', // Cerulean
    '#e27d4b', // Terracotta
    '#9aa3b2', // Silver Lead
    '#5cc98f', // Mint Ink
    '#e06c9f', // Rose Ink
    '#7a9be6', // Periwinkle
    '#d6b85a', // Brass
  ],
  'okabe-ito': [
    '#0072B2',
    '#E69F00',
    '#009E73',
    '#D55E00',
    '#CC79A7',
    '#56B4E9',
    '#F0E442',
    '#111111',
  ],
  vibrant: [
    '#1d4ed8',
    '#dc2626',
    '#047857',
    '#6d28d9',
    '#b45309',
    '#0e7490',
    '#be185d',
    '#4338ca',
    '#4d7c0f',
    '#c2410c',
  ],
  monochrome: [
    '#111111',
    '#3f3f46',
    '#71717a',
    '#a1a1aa',
    '#d4d4d8',
    '#27272a',
  ],
  /** Financial terminal high-legibility palette */
  terminal: [
    '#22d3ee', // Cyan signal
    '#f59e0b', // Amber tick
    '#10b981', // Bid emerald
    '#f43f5e', // Ask crimson
    '#a78bfa', // Yield violet
    '#38bdf8', // Ice blue
    '#fb923c', // Commodity orange
    '#94a3b8', // Slate neutral
  ],
  /** Broadsheet / Financial Times warm editorial ink palette */
  broadsheet: [
    '#990f3d', // Claret
    '#0f5499', // Oxford
    '#0d7680', // Teal
    '#c86d1f', // Ochre
    '#593380', // Plum
    '#2c7a4b', // Pine
    '#5e544b', // Espresso
    '#b8422b', // Terracotta
  ],
  /** Architectural cyanotype blueprint inks */
  blueprint: [
    '#7dd3fc', // Technical cyan
    '#fde047', // Drafting yellow
    '#f8fafc', // Chalk white
    '#fda4af', // Coral redline
    '#86efac', // Mint callout
    '#c4b5fd', // Lavender line
  ],
} as const;

export type PaletteName = keyof typeof PALETTES;

const NAMED_COLORS: Record<string, string> = {
  black: '#000000',
  white: '#ffffff',
  red: '#ff0000',
  green: '#008000',
  blue: '#0000ff',
  yellow: '#ffff00',
  orange: '#ffa500',
  purple: '#800080',
  pink: '#ffc0cb',
  cyan: '#00ffff',
  aqua: '#00ffff',
  teal: '#008080',
  indigo: '#4b0082',
  gray: '#808080',
  grey: '#808080',
  silver: '#c0c0c0',
  maroon: '#800000',
  olive: '#808000',
  lime: '#00ff00',
  navy: '#000080',
  fuchsia: '#ff00ff',
  magenta: '#ff00ff',
  crimson: '#dc143c',
  coral: '#ff7f50',
  tomato: '#ff6347',
  salmon: '#fa8072',
  gold: '#ffd700',
  violet: '#ee82ee',
  steelblue: '#4682b4',
  slategray: '#708090',
  slategrey: '#708090',
  rebeccapurple: '#663399',
  transparent: '#00000000',
};

const parseCache = new Map<string, RGBA>();

function clamp01(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function hueToRgb(p: number, q: number, t: number): number {
  let tt = t;
  if (tt < 0) tt += 1;
  if (tt > 1) tt -= 1;
  if (tt < 1 / 6) return p + (q - p) * 6 * tt;
  if (tt < 1 / 2) return q;
  if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
  return p;
}

export function hslToRgba(h: number, s: number, l: number, a = 1): RGBA {
  const hh = (((h % 360) + 360) % 360) / 360;
  const ss = clamp01(s);
  const ll = clamp01(l);
  if (ss === 0) {
    return [ll, ll, ll, clamp01(a)];
  }
  const q = ll < 0.5 ? ll * (1 + ss) : ll + ss - ll * ss;
  const p = 2 * ll - q;
  return [
    hueToRgb(p, q, hh + 1 / 3),
    hueToRgb(p, q, hh),
    hueToRgb(p, q, hh - 1 / 3),
    clamp01(a),
  ];
}

export function rgbaToCss(rgba: RGBA, alphaMultiplier = 1): string {
  const r = Math.round(clamp01(rgba[0]) * 255);
  const g = Math.round(clamp01(rgba[1]) * 255);
  const b = Math.round(clamp01(rgba[2]) * 255);
  const a = clamp01(rgba[3] * alphaMultiplier);
  if (a >= 0.999) {
    return `rgb(${r},${g},${b})`;
  }
  return `rgba(${r},${g},${b},${Number(a.toFixed(4))})`;
}

export function rgbaToHex(rgba: RGBA): string {
  const r = Math.round(clamp01(rgba[0]) * 255).toString(16).padStart(2, '0');
  const g = Math.round(clamp01(rgba[1]) * 255).toString(16).padStart(2, '0');
  const b = Math.round(clamp01(rgba[2]) * 255).toString(16).padStart(2, '0');
  return `#${r}${g}${b}`;
}

/**
 * Fast, zero-dependency CSS color parser returning normalized [r, g, b, a] in 0..1.
 * Cached so parsing 10,000 series colors does near-zero work.
 */
export function parseColor(input: string): RGBA {
  const cached = parseCache.get(input);
  if (cached) return cached;

  const trimmed = input.trim().toLowerCase();
  const named = NAMED_COLORS[trimmed];
  const str = named ?? trimmed;

  let result: RGBA = [0.114, 0.373, 0.655, 1]; // fallback #1d5fa7

  if (str.startsWith('#')) {
    const hex = str.slice(1);
    if (hex.length === 3 || hex.length === 4) {
      const r = parseInt(hex[0] + hex[0], 16) / 255;
      const g = parseInt(hex[1] + hex[1], 16) / 255;
      const b = parseInt(hex[2] + hex[2], 16) / 255;
      const a = hex.length === 4 ? parseInt(hex[3] + hex[3], 16) / 255 : 1;
      if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
        result = [r, g, b, Number.isNaN(a) ? 1 : a];
      }
    } else if (hex.length === 6 || hex.length === 8) {
      const r = parseInt(hex.slice(0, 2), 16) / 255;
      const g = parseInt(hex.slice(2, 4), 16) / 255;
      const b = parseInt(hex.slice(4, 6), 16) / 255;
      const a = hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1;
      if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
        result = [r, g, b, Number.isNaN(a) ? 1 : a];
      }
    }
  } else if (str.startsWith('rgb')) {
    const m = str.match(
      /rgba?\(\s*([+-]?(?:\d+\.?\d*|\.\d+)%?)\s*[,\s]\s*([+-]?(?:\d+\.?\d*|\.\d+)%?)\s*[,\s]\s*([+-]?(?:\d+\.?\d*|\.\d+)%?)(?:\s*[,/]\s*([+-]?(?:\d+\.?\d*|\.\d+)%?))?\s*\)/
    );
    if (m) {
      const parseChannel = (token: string) =>
        token.endsWith('%') ? parseFloat(token) / 100 : parseFloat(token) / 255;
      const r = parseChannel(m[1]);
      const g = parseChannel(m[2]);
      const b = parseChannel(m[3]);
      let a = 1;
      if (m[4] !== undefined) {
        a = m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
      }
      if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
        result = [clamp01(r), clamp01(g), clamp01(b), Number.isFinite(a) ? clamp01(a) : 1];
      }
    }
  } else if (str.startsWith('hsl')) {
    const m = str.match(
      /hsla?\(\s*([+-]?(?:\d+\.?\d*|\.\d+))(?:deg)?\s*[,\s]\s*([+-]?(?:\d+\.?\d*|\.\d+))%\s*[,\s]\s*([+-]?(?:\d+\.?\d*|\.\d+))%(?:\s*[,/]\s*([+-]?(?:\d+\.?\d*|\.\d+)%?))?\s*\)/
    );
    if (m) {
      const h = parseFloat(m[1]);
      const s = parseFloat(m[2]) / 100;
      const l = parseFloat(m[3]) / 100;
      let a = 1;
      if (m[4] !== undefined) {
        a = m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
      }
      if (Number.isFinite(h) && Number.isFinite(s) && Number.isFinite(l)) {
        result = hslToRgba(h, s, l, Number.isFinite(a) ? a : 1);
      }
    }
  }

  if (parseCache.size > 4096) {
    parseCache.clear();
  }
  parseCache.set(input, result);
  return result;
}

/**
 * Returns a deterministic color for series index i.
 * Uses the theme palette for the first N series, then golden-angle HSL dispersion
 * tuned for editorial ink restraint across 10,000+ series.
 */
export function getSeriesColor(index: number, palette: readonly string[] = PALETTES.slate): string {
  const safeIndex = Math.max(0, Math.floor(Number.isFinite(index) ? index : 0));
  if (safeIndex < palette.length) {
    return palette[safeIndex];
  }
  const hue = (safeIndex * 137.50776405003785) % 360;
  const band = (safeIndex >> 3) % 3;
  const saturation = band === 0 ? 0.56 : band === 1 ? 0.46 : 0.64;
  const lightness = band === 0 ? 0.48 : band === 1 ? 0.42 : 0.56;
  return rgbaToHex(hslToRgba(hue, saturation, lightness, 1));
}

export function withAlpha(color: string, alpha: number): string {
  const rgba = parseColor(color);
  return rgbaToCss(rgba, alpha);
}
