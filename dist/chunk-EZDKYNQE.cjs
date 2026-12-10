'use strict';

// src/core/color.ts
var PALETTES = {
  /** Editorial print-calibrated ink palette (light paper) */
  slate: [
    "#1d5fa7",
    // Deep Cobalt Ink
    "#c83e32",
    // Vermilion
    "#1b7f5c",
    // Viridian
    "#c67d14",
    // Raw Ochre
    "#6d489c",
    // Editorial Plum
    "#157a8c",
    // Prussian Teal
    "#b54a24",
    // Burnt Sienna
    "#4a5568",
    // Graphite
    "#2f855a",
    // Forest
    "#9b2c5c",
    // Carmine
    "#3c5a99",
    // Steel Indigo
    "#8c6d1f"
    // Umber Gold
  ],
  /** Calibrated luminous inks for dark drafting surfaces */
  "slate-dark": [
    "#5c9ce6",
    // Drafting Cobalt
    "#e86558",
    // Luminous Vermilion
    "#3fb88b",
    // Viridian Tint
    "#e6a43b",
    // Ochre Gold
    "#a782ec",
    // Soft Plum
    "#43b8cc",
    // Cerulean
    "#e27d4b",
    // Terracotta
    "#9aa3b2",
    // Silver Lead
    "#5cc98f",
    // Mint Ink
    "#e06c9f",
    // Rose Ink
    "#7a9be6",
    // Periwinkle
    "#d6b85a"
    // Brass
  ],
  "okabe-ito": [
    "#0072B2",
    "#E69F00",
    "#009E73",
    "#D55E00",
    "#CC79A7",
    "#56B4E9",
    "#F0E442",
    "#111111"
  ],
  vibrant: [
    "#1d4ed8",
    "#dc2626",
    "#047857",
    "#6d28d9",
    "#b45309",
    "#0e7490",
    "#be185d",
    "#4338ca",
    "#4d7c0f",
    "#c2410c"
  ],
  monochrome: [
    "#111111",
    "#3f3f46",
    "#71717a",
    "#a1a1aa",
    "#d4d4d8",
    "#27272a"
  ],
  /** Financial terminal high-legibility palette */
  terminal: [
    "#22d3ee",
    // Cyan signal
    "#f59e0b",
    // Amber tick
    "#10b981",
    // Bid emerald
    "#f43f5e",
    // Ask crimson
    "#a78bfa",
    // Yield violet
    "#38bdf8",
    // Ice blue
    "#fb923c",
    // Commodity orange
    "#94a3b8"
    // Slate neutral
  ],
  /** Broadsheet / Financial Times warm editorial ink palette */
  broadsheet: [
    "#990f3d",
    // Claret
    "#0f5499",
    // Oxford
    "#0d7680",
    // Teal
    "#c86d1f",
    // Ochre
    "#593380",
    // Plum
    "#2c7a4b",
    // Pine
    "#5e544b",
    // Espresso
    "#b8422b"
    // Terracotta
  ],
  /** Architectural cyanotype blueprint inks */
  blueprint: [
    "#7dd3fc",
    // Technical cyan
    "#fde047",
    // Drafting yellow
    "#f8fafc",
    // Chalk white
    "#fda4af",
    // Coral redline
    "#86efac",
    // Mint callout
    "#c4b5fd"
    // Lavender line
  ]
};
var NAMED_COLORS = {
  black: "#000000",
  white: "#ffffff",
  red: "#ff0000",
  green: "#008000",
  blue: "#0000ff",
  yellow: "#ffff00",
  orange: "#ffa500",
  purple: "#800080",
  pink: "#ffc0cb",
  cyan: "#00ffff",
  aqua: "#00ffff",
  teal: "#008080",
  indigo: "#4b0082",
  gray: "#808080",
  grey: "#808080",
  silver: "#c0c0c0",
  maroon: "#800000",
  olive: "#808000",
  lime: "#00ff00",
  navy: "#000080",
  fuchsia: "#ff00ff",
  magenta: "#ff00ff",
  crimson: "#dc143c",
  coral: "#ff7f50",
  tomato: "#ff6347",
  salmon: "#fa8072",
  gold: "#ffd700",
  violet: "#ee82ee",
  steelblue: "#4682b4",
  slategray: "#708090",
  slategrey: "#708090",
  rebeccapurple: "#663399",
  transparent: "#00000000"
};
var parseCache = /* @__PURE__ */ new Map();
function clamp01(v) {
  if (!Number.isFinite(v)) return 0;
  return v < 0 ? 0 : v > 1 ? 1 : v;
}
function hueToRgb(p, q, t) {
  let tt = t;
  if (tt < 0) tt += 1;
  if (tt > 1) tt -= 1;
  if (tt < 1 / 6) return p + (q - p) * 6 * tt;
  if (tt < 1 / 2) return q;
  if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
  return p;
}
function hslToRgba(h, s, l, a = 1) {
  const hh = (h % 360 + 360) % 360 / 360;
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
    clamp01(a)
  ];
}
function rgbaToCss(rgba, alphaMultiplier = 1) {
  const r = Math.round(clamp01(rgba[0]) * 255);
  const g = Math.round(clamp01(rgba[1]) * 255);
  const b = Math.round(clamp01(rgba[2]) * 255);
  const a = clamp01(rgba[3] * alphaMultiplier);
  if (a >= 0.999) {
    return `rgb(${r},${g},${b})`;
  }
  return `rgba(${r},${g},${b},${Number(a.toFixed(4))})`;
}
function rgbaToHex(rgba) {
  const r = Math.round(clamp01(rgba[0]) * 255).toString(16).padStart(2, "0");
  const g = Math.round(clamp01(rgba[1]) * 255).toString(16).padStart(2, "0");
  const b = Math.round(clamp01(rgba[2]) * 255).toString(16).padStart(2, "0");
  return `#${r}${g}${b}`;
}
function parseColor(input) {
  const cached = parseCache.get(input);
  if (cached) return cached;
  const trimmed = input.trim().toLowerCase();
  const named = NAMED_COLORS[trimmed];
  const str = named ?? trimmed;
  let result = [0.114, 0.373, 0.655, 1];
  if (str.startsWith("#")) {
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
  } else if (str.startsWith("rgb")) {
    const m = str.match(
      /rgba?\(\s*([+-]?(?:\d+\.?\d*|\.\d+)%?)\s*[,\s]\s*([+-]?(?:\d+\.?\d*|\.\d+)%?)\s*[,\s]\s*([+-]?(?:\d+\.?\d*|\.\d+)%?)(?:\s*[,/]\s*([+-]?(?:\d+\.?\d*|\.\d+)%?))?\s*\)/
    );
    if (m) {
      const parseChannel = (token) => token.endsWith("%") ? parseFloat(token) / 100 : parseFloat(token) / 255;
      const r = parseChannel(m[1]);
      const g = parseChannel(m[2]);
      const b = parseChannel(m[3]);
      let a = 1;
      if (m[4] !== void 0) {
        a = m[4].endsWith("%") ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
      }
      if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
        result = [clamp01(r), clamp01(g), clamp01(b), Number.isFinite(a) ? clamp01(a) : 1];
      }
    }
  } else if (str.startsWith("hsl")) {
    const m = str.match(
      /hsla?\(\s*([+-]?(?:\d+\.?\d*|\.\d+))(?:deg)?\s*[,\s]\s*([+-]?(?:\d+\.?\d*|\.\d+))%\s*[,\s]\s*([+-]?(?:\d+\.?\d*|\.\d+))%(?:\s*[,/]\s*([+-]?(?:\d+\.?\d*|\.\d+)%?))?\s*\)/
    );
    if (m) {
      const h = parseFloat(m[1]);
      const s = parseFloat(m[2]) / 100;
      const l = parseFloat(m[3]) / 100;
      let a = 1;
      if (m[4] !== void 0) {
        a = m[4].endsWith("%") ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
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
function getSeriesColor(index, palette = PALETTES.slate) {
  const safeIndex = Math.max(0, Math.floor(Number.isFinite(index) ? index : 0));
  if (safeIndex < palette.length) {
    return palette[safeIndex];
  }
  const hue = safeIndex * 137.50776405003785 % 360;
  const band = (safeIndex >> 3) % 3;
  const saturation = band === 0 ? 0.56 : band === 1 ? 0.46 : 0.64;
  const lightness = band === 0 ? 0.48 : band === 1 ? 0.42 : 0.56;
  return rgbaToHex(hslToRgba(hue, saturation, lightness, 1));
}
function withAlpha(color, alpha) {
  const rgba = parseColor(color);
  return rgbaToCss(rgba, alpha);
}

// src/core/theme.ts
var SANS_STACK = '"IBM Plex Sans", "Helvetica Neue", "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
var MONO_STACK = '"IBM Plex Mono", "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
var LIGHT_THEME = {
  name: "light",
  background: "#fbfbfa",
  plotBackground: "#fbfbfa",
  text: "#111214",
  textMuted: "#595d66",
  axisLine: "#23262b",
  gridLine: "rgba(17, 18, 20, 0.09)",
  crosshair: "rgba(17, 18, 20, 0.42)",
  selectionFill: "rgba(29, 95, 167, 0.12)",
  selectionStroke: "#1d5fa7",
  tooltipBackground: "#ffffff",
  tooltipBorder: "#111214",
  tooltipText: "#111214",
  tooltipShadow: "0 4px 14px rgba(17, 18, 20, 0.10)",
  fontFamily: SANS_STACK,
  monoFontFamily: MONO_STACK,
  fontSize: 11,
  palette: PALETTES.slate,
  axisLabelUppercase: true,
  tooltipRadius: 0
};
var DARK_THEME = {
  name: "dark",
  background: "#111317",
  plotBackground: "#111317",
  text: "#f0f1f4",
  textMuted: "#8d94a0",
  axisLine: "#505764",
  gridLine: "rgba(240, 241, 244, 0.08)",
  crosshair: "rgba(240, 241, 244, 0.42)",
  selectionFill: "rgba(92, 156, 230, 0.16)",
  selectionStroke: "#5c9ce6",
  tooltipBackground: "#16191f",
  tooltipBorder: "#434955",
  tooltipText: "#f0f1f4",
  tooltipShadow: "0 6px 20px rgba(0, 0, 0, 0.42)",
  fontFamily: SANS_STACK,
  monoFontFamily: MONO_STACK,
  fontSize: 11,
  palette: PALETTES["slate-dark"],
  axisLabelUppercase: true,
  tooltipRadius: 0
};
var FINANCIAL_THEME = {
  name: "financial",
  background: "#0a0e14",
  plotBackground: "#0e141d",
  text: "#e6edf3",
  textMuted: "#7d8a99",
  axisLine: "#334155",
  gridLine: "rgba(148, 163, 184, 0.11)",
  crosshair: "rgba(34, 211, 238, 0.55)",
  selectionFill: "rgba(34, 211, 238, 0.14)",
  selectionStroke: "#22d3ee",
  tooltipBackground: "#0d131c",
  tooltipBorder: "#22d3ee",
  tooltipText: "#e6edf3",
  tooltipShadow: "0 8px 24px rgba(0, 0, 0, 0.55)",
  fontFamily: SANS_STACK,
  monoFontFamily: MONO_STACK,
  fontSize: 11,
  palette: PALETTES.terminal,
  plotBorder: "rgba(148, 163, 184, 0.22)",
  axisLabelUppercase: true,
  tooltipRadius: 0
};
var BLUEPRINT_THEME = {
  name: "blueprint",
  background: "#0b2545",
  plotBackground: "#0e2d52",
  text: "#f1f7fe",
  textMuted: "#9cc2e6",
  axisLine: "rgba(186, 230, 253, 0.65)",
  gridLine: "rgba(125, 211, 252, 0.16)",
  crosshair: "rgba(253, 224, 71, 0.72)",
  selectionFill: "rgba(125, 211, 252, 0.18)",
  selectionStroke: "#fde047",
  tooltipBackground: "#091f3a",
  tooltipBorder: "#7dd3fc",
  tooltipText: "#f1f7fe",
  tooltipShadow: "0 6px 20px rgba(4, 15, 30, 0.5)",
  fontFamily: SANS_STACK,
  monoFontFamily: MONO_STACK,
  fontSize: 11,
  palette: PALETTES.blueprint,
  plotBorder: "rgba(125, 211, 252, 0.35)",
  axisLabelUppercase: true,
  tooltipRadius: 0
};
var WARM_THEME = {
  name: "warm",
  background: "#fbf5ec",
  plotBackground: "#fbf5ec",
  text: "#241e1a",
  textMuted: "#6d6259",
  axisLine: "#4a4038",
  gridLine: "rgba(36, 30, 26, 0.11)",
  crosshair: "rgba(153, 15, 61, 0.45)",
  selectionFill: "rgba(15, 84, 153, 0.12)",
  selectionStroke: "#0f5499",
  tooltipBackground: "#fffdf9",
  tooltipBorder: "#241e1a",
  tooltipText: "#241e1a",
  tooltipShadow: "0 4px 14px rgba(36, 30, 26, 0.12)",
  fontFamily: SANS_STACK,
  monoFontFamily: MONO_STACK,
  fontSize: 11,
  palette: PALETTES.broadsheet,
  axisLabelUppercase: true,
  tooltipRadius: 0
};
var HIGH_CONTRAST_THEME = {
  name: "high-contrast",
  background: "#ffffff",
  plotBackground: "#ffffff",
  text: "#000000",
  textMuted: "#1f2328",
  axisLine: "#000000",
  gridLine: "rgba(0, 0, 0, 0.18)",
  crosshair: "rgba(0, 0, 0, 0.78)",
  selectionFill: "rgba(0, 114, 178, 0.18)",
  selectionStroke: "#000000",
  tooltipBackground: "#ffffff",
  tooltipBorder: "#000000",
  tooltipText: "#000000",
  tooltipShadow: "0 2px 8px rgba(0, 0, 0, 0.24)",
  fontFamily: SANS_STACK,
  monoFontFamily: MONO_STACK,
  fontSize: 12,
  palette: PALETTES["okabe-ito"],
  plotBorder: "#000000",
  axisLabelUppercase: true,
  tooltipRadius: 0
};
var THEMES = {
  light: LIGHT_THEME,
  dark: DARK_THEME,
  financial: FINANCIAL_THEME,
  blueprint: BLUEPRINT_THEME,
  warm: WARM_THEME,
  "high-contrast": HIGH_CONTRAST_THEME
};
function createTheme(base, overrides) {
  const baseTheme = typeof base === "string" ? THEMES[base] ?? LIGHT_THEME : base;
  return {
    ...baseTheme,
    ...overrides,
    palette: overrides.palette ?? baseTheme.palette
  };
}
function resolveTheme(input) {
  if (!input) return LIGHT_THEME;
  if (typeof input === "string") {
    return THEMES[input] ?? LIGHT_THEME;
  }
  const base = input.name && input.name in THEMES ? THEMES[input.name] : LIGHT_THEME;
  return {
    ...base,
    ...input,
    palette: input.palette ?? base.palette
  };
}

// src/core/math/scales.ts
function niceStep(span, targetCount) {
  if (!Number.isFinite(span) || span <= 0 || targetCount <= 0) return 1;
  const rawStep = span / Math.max(1, targetCount);
  const mag = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const norm = rawStep / mag;
  let step;
  if (norm < 1.5) step = 1;
  else if (norm < 3) step = 2;
  else if (norm < 7) step = 5;
  else step = 10;
  return step * mag;
}
function generateIntervalTicks(scale, step, maxTicks = 150) {
  const [d0, d1] = scale.domain;
  const lo = Math.min(d0, d1);
  const hi = Math.max(d0, d1);
  const span = hi - lo;
  if (!Number.isFinite(span) || !Number.isFinite(step) || step <= 0) {
    return scale.ticks();
  }
  if (span <= 0) {
    return [{ value: lo, label: scale.format(lo), position: scale.forward(lo), major: true }];
  }
  const cap = Math.max(2, Math.min(500, Math.floor(maxTicks)));
  let effStep = step;
  if (span / effStep > cap) {
    const ratio = span / (effStep * cap);
    const mag = Math.pow(10, Math.floor(Math.log10(ratio)));
    const norm = ratio / mag;
    const mult = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10;
    effStep = step * mult * mag;
  }
  const startIdx = Math.ceil((lo - effStep * 1e-9) / effStep);
  const endIdx = Math.floor((hi + effStep * 1e-9) / effStep);
  const result = [];
  const limit = Math.min(endIdx, startIdx + cap + 2);
  for (let idx = startIdx; idx <= limit; idx++) {
    const rawV = idx * effStep;
    const cleanV = Math.abs(rawV) < effStep * 1e-9 ? 0 : Number(rawV.toPrecision(12));
    if (cleanV < lo - effStep * 1e-7 || cleanV > hi + effStep * 1e-7) continue;
    result.push({
      value: cleanV,
      label: scale.type === "time" ? scale.format(cleanV) : formatNumericValue(cleanV, effStep),
      position: scale.forward(cleanV),
      major: true
    });
  }
  return result;
}
function niceDomain(d0, d1, count = 5) {
  if (!Number.isFinite(d0) || !Number.isFinite(d1)) return [0, 1];
  if (d0 === d1) {
    const pad = d0 === 0 ? 1 : Math.abs(d0) * 0.1;
    return [d0 - pad, d1 + pad];
  }
  const reversed = d0 > d1;
  const lo = reversed ? d1 : d0;
  const hi = reversed ? d0 : d1;
  const step = niceStep(hi - lo, count);
  const nLo = Math.floor(lo / step) * step;
  const nHi = Math.ceil(hi / step) * step;
  return reversed ? [nHi, nLo] : [nLo, nHi];
}
function roundForAxisDomain(value, domain) {
  if (!Number.isFinite(value)) return value;
  const span = Math.abs(domain[1] - domain[0]);
  if (!Number.isFinite(span) || span <= 0) return Number(value.toPrecision(4));
  const step = Math.pow(10, Math.floor(Math.log10(span)) - 2);
  if (!Number.isFinite(step) || step <= 0) return value;
  const rounded = Math.round(value / step) * step;
  const decimals = Math.max(0, Math.min(8, Math.ceil(-Math.log10(step))));
  return Math.abs(rounded) < step * 1e-6 ? 0 : Number(rounded.toFixed(decimals));
}
function formatNumericValue(value, step) {
  if (!Number.isFinite(value)) return "";
  if (Math.abs(value) < 1e-12) return "0";
  const abs = Math.abs(value);
  if (abs >= 1e15) return value.toExponential(1);
  if (abs >= 1e12) return `${trimZeros((value / 1e12).toFixed(2))}T`;
  if (abs >= 1e9) return `${trimZeros((value / 1e9).toFixed(2))}B`;
  if (abs >= 1e6) return `${trimZeros((value / 1e6).toFixed(2))}M`;
  if (abs >= 1e4 && (!step || step >= 100)) return `${trimZeros((value / 1e3).toFixed(1))}k`;
  if (abs < 1e-4 && abs > 0) return value.toExponential(1);
  if (step !== void 0 && step > 0) {
    const decimals = Math.max(0, Math.min(8, Math.ceil(-Math.log10(step)) + 1));
    return trimZeros(value.toFixed(decimals));
  }
  if (Number.isInteger(value)) return value.toLocaleString("en-US");
  return trimZeros(value.toFixed(abs >= 100 ? 1 : abs >= 1 ? 2 : 4));
}
function trimZeros(s) {
  if (!s.includes(".")) return s;
  return s.replace(/\.?0+$/, "");
}
var LinearScale = class _LinearScale {
  type = "linear";
  domain;
  range;
  dSpan;
  rSpan;
  constructor(domain, range) {
    this.domain = domain;
    this.range = range;
    this.dSpan = domain[1] - domain[0] || 1;
    this.rSpan = range[1] - range[0];
  }
  forward(value) {
    return this.range[0] + (value - this.domain[0]) / this.dSpan * this.rSpan;
  }
  invert(pixel) {
    if (this.rSpan === 0) return this.domain[0];
    return this.domain[0] + (pixel - this.range[0]) / this.rSpan * this.dSpan;
  }
  ticks(count = 6) {
    const [d0, d1] = this.domain;
    const lo = Math.min(d0, d1);
    const hi = Math.max(d0, d1);
    const span = hi - lo;
    if (!Number.isFinite(span) || span <= 0) {
      return [{ value: lo, label: formatNumericValue(lo), position: this.forward(lo), major: true }];
    }
    const step = niceStep(span, count);
    const start = Math.ceil((lo - step * 1e-9) / step) * step;
    const end = hi + step * 1e-9;
    const result = [];
    const maxIter = Math.min(100, Math.ceil(span / step) + 3);
    for (let i = 0; i < maxIter; i++) {
      const v = start + i * step;
      if (v > end) break;
      const cleanV = Math.abs(v) < step * 1e-9 ? 0 : Number(v.toPrecision(12));
      result.push({
        value: cleanV,
        label: formatNumericValue(cleanV, step),
        position: this.forward(cleanV),
        major: true
      });
    }
    return result;
  }
  format(value) {
    return formatNumericValue(value);
  }
  withDomain(domain) {
    return new _LinearScale(domain, this.range);
  }
  withRange(range) {
    return new _LinearScale(this.domain, range);
  }
};
var LogScale = class _LogScale {
  type = "log";
  domain;
  range;
  base;
  logBase;
  l0;
  lSpan;
  rSpan;
  constructor(domain, range, base = 10) {
    const d0 = Number.isFinite(domain[0]) && domain[0] > 0 ? domain[0] : 1e-6;
    const d1 = Number.isFinite(domain[1]) && domain[1] > 0 ? domain[1] : Math.max(d0 * 10, 1);
    const safeBase = Number.isFinite(base) && base > 0 && base !== 1 ? base : 10;
    this.domain = [d0, d1];
    this.range = range;
    this.base = safeBase;
    this.logBase = Math.log(safeBase);
    this.l0 = Math.log(d0) / this.logBase;
    const l1 = Math.log(d1) / this.logBase;
    this.lSpan = l1 - this.l0 || 1;
    this.rSpan = range[1] - range[0];
  }
  forward(value) {
    const minDom = Math.min(this.domain[0], this.domain[1]);
    const clamped = value > 0 ? value : minDom * 0.5;
    const lv = Math.log(clamped) / this.logBase;
    return this.range[0] + (lv - this.l0) / this.lSpan * this.rSpan;
  }
  invert(pixel) {
    if (this.rSpan === 0) return this.domain[0];
    const lv = this.l0 + (pixel - this.range[0]) / this.rSpan * this.lSpan;
    return Math.pow(this.base, lv);
  }
  ticks(count = 6) {
    const [d0, d1] = this.domain;
    const lo = Math.min(d0, d1);
    const hi = Math.max(d0, d1);
    const eMin = Math.floor(Math.log(lo) / this.logBase);
    const eMax = Math.ceil(Math.log(hi) / this.logBase);
    const decades = Math.max(1, eMax - eMin);
    const expStep = Math.max(1, Math.ceil(decades / Math.max(1, count)));
    const result = [];
    for (let e = eMin; e <= eMax; e += expStep) {
      const v = Math.pow(this.base, e);
      if (v >= lo * 0.999999 && v <= hi * 1.000001) {
        result.push({
          value: v,
          label: formatNumericValue(v),
          position: this.forward(v),
          major: true
        });
      }
    }
    if (result.length < 2 && decades <= 2 && this.base === 10) {
      const mults = [1, 2, 5];
      result.length = 0;
      for (let e = eMin; e <= eMax; e++) {
        for (const m of mults) {
          const v = m * Math.pow(10, e);
          if (v >= lo * 0.999999 && v <= hi * 1.000001) {
            result.push({
              value: v,
              label: formatNumericValue(v),
              position: this.forward(v),
              major: m === 1
            });
          }
        }
      }
    }
    return result;
  }
  format(value) {
    return formatNumericValue(value);
  }
  withDomain(domain) {
    return new _LogScale(domain, this.range, this.base);
  }
  withRange(range) {
    return new _LogScale(this.domain, range, this.base);
  }
};
var SymLogScale = class _SymLogScale {
  type = "symlog";
  domain;
  range;
  constant;
  t0;
  tSpan;
  rSpan;
  constructor(domain, range, constant = 1) {
    this.domain = domain;
    this.range = range;
    this.constant = Math.max(1e-9, constant);
    this.t0 = this.transform(domain[0]);
    const t1 = this.transform(domain[1]);
    this.tSpan = t1 - this.t0 || 1;
    this.rSpan = range[1] - range[0];
  }
  transform(v) {
    return Math.asinh(v / this.constant);
  }
  untransform(t) {
    return Math.sinh(t) * this.constant;
  }
  forward(value) {
    return this.range[0] + (this.transform(value) - this.t0) / this.tSpan * this.rSpan;
  }
  invert(pixel) {
    if (this.rSpan === 0) return this.domain[0];
    const t = this.t0 + (pixel - this.range[0]) / this.rSpan * this.tSpan;
    return this.untransform(t);
  }
  ticks(count = 6) {
    const [d0, d1] = this.domain;
    const lo = Math.min(d0, d1);
    const hi = Math.max(d0, d1);
    const values = /* @__PURE__ */ new Set();
    if (lo <= 0 && hi >= 0) values.add(0);
    const twoSided = lo < 0 && hi > 0;
    const sideBudget = twoSided ? Math.max(2, Math.floor(count / 2)) : Math.max(2, count);
    const addSide = (maxAbs, sign) => {
      if (maxAbs <= 0) return;
      const eMax = Math.floor(Math.log10(maxAbs));
      const eMin = Math.floor(Math.log10(this.constant));
      const step = Math.max(1, Math.ceil((eMax - eMin + 1) / sideBudget));
      for (let e = eMin; e <= eMax; e += step) {
        const v = sign * Math.pow(10, e);
        if (v >= lo && v <= hi) values.add(v);
      }
    };
    addSide(hi, 1);
    addSide(-lo, -1);
    const sorted = Array.from(values).sort((a, b) => a - b);
    if (sorted.length < 2) {
      return new LinearScale(this.domain, this.range).ticks(count).map((t) => ({
        ...t,
        position: this.forward(t.value)
      }));
    }
    return sorted.map((v) => ({
      value: v,
      label: formatNumericValue(v),
      position: this.forward(v),
      major: true
    }));
  }
  format(value) {
    return formatNumericValue(value);
  }
  withDomain(domain) {
    return new _SymLogScale(domain, this.range, this.constant);
  }
  withRange(range) {
    return new _SymLogScale(this.domain, range, this.constant);
  }
};
var MS = 1;
var SEC = 1e3 * MS;
var MIN = 60 * SEC;
var HOUR = 60 * MIN;
var DAY = 24 * HOUR;
var WEEK = 7 * DAY;
var MONTH = 30 * DAY;
var YEAR = 365.25 * DAY;
var TIME_INTERVALS = [
  { unit: "ms", step: 1, approxMs: 1 },
  { unit: "ms", step: 5, approxMs: 5 },
  { unit: "ms", step: 10, approxMs: 10 },
  { unit: "ms", step: 50, approxMs: 50 },
  { unit: "ms", step: 100, approxMs: 100 },
  { unit: "ms", step: 250, approxMs: 250 },
  { unit: "ms", step: 500, approxMs: 500 },
  { unit: "sec", step: 1, approxMs: 1 * SEC },
  { unit: "sec", step: 5, approxMs: 5 * SEC },
  { unit: "sec", step: 15, approxMs: 15 * SEC },
  { unit: "sec", step: 30, approxMs: 30 * SEC },
  { unit: "min", step: 1, approxMs: 1 * MIN },
  { unit: "min", step: 5, approxMs: 5 * MIN },
  { unit: "min", step: 15, approxMs: 15 * MIN },
  { unit: "min", step: 30, approxMs: 30 * MIN },
  { unit: "hour", step: 1, approxMs: 1 * HOUR },
  { unit: "hour", step: 3, approxMs: 3 * HOUR },
  { unit: "hour", step: 6, approxMs: 6 * HOUR },
  { unit: "hour", step: 12, approxMs: 12 * HOUR },
  { unit: "day", step: 1, approxMs: 1 * DAY },
  { unit: "day", step: 2, approxMs: 2 * DAY },
  { unit: "week", step: 1, approxMs: 1 * WEEK },
  { unit: "month", step: 1, approxMs: 1 * MONTH },
  { unit: "month", step: 3, approxMs: 3 * MONTH },
  { unit: "month", step: 6, approxMs: 6 * MONTH },
  { unit: "year", step: 1, approxMs: 1 * YEAR },
  { unit: "year", step: 2, approxMs: 2 * YEAR },
  { unit: "year", step: 5, approxMs: 5 * YEAR },
  { unit: "year", step: 10, approxMs: 10 * YEAR },
  { unit: "year", step: 25, approxMs: 25 * YEAR },
  { unit: "year", step: 50, approxMs: 50 * YEAR },
  { unit: "year", step: 100, approxMs: 100 * YEAR }
];
var SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function pad2(n) {
  return n < 10 ? `0${n}` : `${n}`;
}
function pad3(n) {
  return n < 10 ? `00${n}` : n < 100 ? `0${n}` : `${n}`;
}
function getDateParts(ts, utc) {
  const d = new Date(ts);
  if (utc) {
    return {
      year: d.getUTCFullYear(),
      month: d.getUTCMonth(),
      day: d.getUTCDate(),
      dow: d.getUTCDay(),
      hour: d.getUTCHours(),
      min: d.getUTCMinutes(),
      sec: d.getUTCSeconds(),
      ms: d.getUTCMilliseconds()
    };
  }
  return {
    year: d.getFullYear(),
    month: d.getMonth(),
    day: d.getDate(),
    dow: d.getDay(),
    hour: d.getHours(),
    min: d.getMinutes(),
    sec: d.getSeconds(),
    ms: d.getMilliseconds()
  };
}
function makeTimestamp(utc, year, month, day, hour = 0, min = 0, sec = 0, ms = 0) {
  if (utc) {
    const d2 = new Date(Date.UTC(year, month, day, hour, min, sec, ms));
    if (year >= 0 && year < 100) d2.setUTCFullYear(year);
    return d2.getTime();
  }
  const d = new Date(year, month, day, hour, min, sec, ms);
  if (year >= 0 && year < 100) d.setFullYear(year);
  return d.getTime();
}
function formatTimeAdaptive(ts, unit, utc) {
  const p = getDateParts(ts, utc);
  switch (unit) {
    case "ms":
      return `${pad2(p.hour)}:${pad2(p.min)}:${pad2(p.sec)}.${pad3(p.ms)}`;
    case "sec":
      return `${pad2(p.hour)}:${pad2(p.min)}:${pad2(p.sec)}`;
    case "min":
    case "hour":
      if (p.hour === 0 && p.min === 0) {
        return `${SHORT_MONTHS[p.month]} ${p.day}`;
      }
      return `${pad2(p.hour)}:${pad2(p.min)}`;
    case "day":
    case "week":
      if (p.month === 0 && p.day === 1) {
        return `${p.year}`;
      }
      return `${SHORT_MONTHS[p.month]} ${p.day}`;
    case "month":
      if (p.month === 0) return `${p.year}`;
      return `${SHORT_MONTHS[p.month]} ${p.year}`;
    case "year":
      return `${p.year}`;
  }
}
function formatTimestampFull(ts, utc = false) {
  const p = getDateParts(ts, utc);
  const base = `${p.year}-${pad2(p.month + 1)}-${pad2(p.day)} ${pad2(p.hour)}:${pad2(p.min)}:${pad2(p.sec)}`;
  const suffix = utc ? " UTC" : "";
  return p.ms ? `${base}.${pad3(p.ms)}${suffix}` : `${base}${suffix}`;
}
var TimeScale = class _TimeScale {
  type = "time";
  domain;
  range;
  timezone;
  dSpan;
  rSpan;
  constructor(domain, range, timezone = "local") {
    this.domain = domain;
    this.range = range;
    this.timezone = timezone;
    this.dSpan = domain[1] - domain[0] || 1;
    this.rSpan = range[1] - range[0];
  }
  forward(value) {
    return this.range[0] + (value - this.domain[0]) / this.dSpan * this.rSpan;
  }
  invert(pixel) {
    if (this.rSpan === 0) return this.domain[0];
    return this.domain[0] + (pixel - this.range[0]) / this.rSpan * this.dSpan;
  }
  ticks(count = 6) {
    const [d0, d1] = this.domain;
    const lo = Math.min(d0, d1);
    const hi = Math.max(d0, d1);
    const span = hi - lo;
    if (!Number.isFinite(span) || span <= 0) {
      return [{ value: lo, label: formatTimestampFull(lo, this.timezone === "utc"), position: this.forward(lo), major: true }];
    }
    const targetStep = span / Math.max(1, count);
    let chosen = TIME_INTERVALS[TIME_INTERVALS.length - 1];
    for (const spec of TIME_INTERVALS) {
      if (spec.approxMs >= targetStep * 0.85) {
        chosen = spec;
        break;
      }
    }
    const utc = this.timezone === "utc";
    const values = [];
    const maxTicks = 80;
    if (chosen.unit === "ms" || chosen.unit === "sec" || chosen.unit === "min" || chosen.unit === "hour" && utc) {
      const stepMs = chosen.approxMs;
      const tzOffsetMs = utc ? 0 : new Date(lo).getTimezoneOffset() * MIN;
      const first = Math.ceil((lo - tzOffsetMs) / stepMs) * stepMs + tzOffsetMs;
      for (let t = first; t <= hi && values.length < maxTicks; t += stepMs) {
        values.push(t);
      }
    } else if (chosen.unit === "hour") {
      const p = getDateParts(lo, false);
      let hour = Math.floor(p.hour / chosen.step) * chosen.step;
      let cur = makeTimestamp(false, p.year, p.month, p.day, hour);
      let iter = 0;
      while (cur < lo && iter < 400) {
        hour += chosen.step;
        cur = makeTimestamp(false, p.year, p.month, p.day, hour);
        iter++;
      }
      while (cur <= hi && values.length < maxTicks) {
        values.push(cur);
        hour += chosen.step;
        cur = makeTimestamp(false, p.year, p.month, p.day, hour);
      }
    } else if (chosen.unit === "day" || chosen.unit === "week") {
      const p = getDateParts(lo, utc);
      let cur = makeTimestamp(utc, p.year, p.month, p.day);
      if (chosen.unit === "week") {
        const dow = getDateParts(cur, utc).dow;
        const daysToMonday = dow === 1 ? 0 : (8 - dow) % 7;
        cur = makeTimestamp(utc, p.year, p.month, p.day + daysToMonday);
      }
      const stepDays = chosen.unit === "week" ? 7 : chosen.step;
      let iter = 0;
      while (cur < lo && iter < 400) {
        const cp = getDateParts(cur, utc);
        cur = makeTimestamp(utc, cp.year, cp.month, cp.day + stepDays);
        iter++;
      }
      while (cur <= hi && values.length < maxTicks) {
        values.push(cur);
        const cp = getDateParts(cur, utc);
        cur = makeTimestamp(utc, cp.year, cp.month, cp.day + stepDays);
      }
    } else if (chosen.unit === "month") {
      const p = getDateParts(lo, utc);
      const year = p.year;
      let month = Math.floor(p.month / chosen.step) * chosen.step;
      let cur = makeTimestamp(utc, year, month, 1);
      let iter = 0;
      while (cur < lo && iter < 400) {
        month += chosen.step;
        cur = makeTimestamp(utc, year, month, 1);
        iter++;
      }
      while (cur <= hi && values.length < maxTicks) {
        values.push(cur);
        month += chosen.step;
        cur = makeTimestamp(utc, year, month, 1);
      }
    } else {
      const p = getDateParts(lo, utc);
      const yearSpan = span / YEAR;
      const yearStep = yearSpan / Math.max(1, count) > chosen.step ? Math.max(chosen.step, niceStep(yearSpan, count)) : chosen.step;
      let year = Math.ceil(p.year / yearStep) * yearStep;
      let cur = makeTimestamp(utc, year, 0, 1);
      let iter = 0;
      while (cur < lo && iter < 400) {
        year += yearStep;
        cur = makeTimestamp(utc, year, 0, 1);
        iter++;
      }
      while (cur <= hi && values.length < maxTicks) {
        values.push(cur);
        year += yearStep;
        cur = makeTimestamp(utc, year, 0, 1);
      }
    }
    return values.map((v) => ({
      value: v,
      label: formatTimeAdaptive(v, chosen.unit, utc),
      position: this.forward(v),
      major: true
    }));
  }
  format(value) {
    return formatTimestampFull(value, this.timezone === "utc");
  }
  withDomain(domain) {
    return new _TimeScale(domain, this.range, this.timezone);
  }
  withRange(range) {
    return new _TimeScale(this.domain, range, this.timezone);
  }
};
var BandScale = class _BandScale {
  type = "band";
  domain;
  range;
  categories;
  paddingInner;
  dSpan;
  rSpan;
  constructor(categories, range, options) {
    this.categories = categories;
    this.paddingInner = options?.paddingInner ?? 0.22;
    const padOuter = options?.paddingOuter ?? 0.5;
    const defaultDomain = categories.length > 0 ? [-padOuter, categories.length - 1 + padOuter] : [-0.5, 0.5];
    this.domain = options?.domain ?? defaultDomain;
    this.range = range;
    this.dSpan = this.domain[1] - this.domain[0] || 1;
    this.rSpan = range[1] - range[0];
  }
  forward(value) {
    return this.range[0] + (value - this.domain[0]) / this.dSpan * this.rSpan;
  }
  invert(pixel) {
    if (this.rSpan === 0) return this.domain[0];
    return this.domain[0] + (pixel - this.range[0]) / this.rSpan * this.dSpan;
  }
  bandwidth() {
    const unitPx = Math.abs(this.rSpan / this.dSpan);
    return Math.max(2, unitPx * (1 - this.paddingInner));
  }
  ticks(count = 12) {
    const lo = Math.max(0, Math.ceil(Math.min(this.domain[0], this.domain[1])));
    const hi = Math.min(this.categories.length - 1, Math.floor(Math.max(this.domain[0], this.domain[1])));
    const visibleCount = hi - lo + 1;
    if (visibleCount <= 0) return [];
    const stride = Math.max(1, Math.ceil(visibleCount / Math.max(1, count)));
    const result = [];
    for (let i = lo; i <= hi; i += stride) {
      result.push({
        value: i,
        label: this.categories[i] ?? String(i),
        position: this.forward(i),
        major: true
      });
    }
    return result;
  }
  format(value) {
    const idx = Math.round(value);
    if (idx >= 0 && idx < this.categories.length) {
      return this.categories[idx];
    }
    return String(idx);
  }
  withDomain(domain) {
    return new _BandScale(this.categories, this.range, {
      domain,
      paddingInner: this.paddingInner
    });
  }
  withRange(range) {
    return new _BandScale(this.categories, range, {
      domain: this.domain,
      paddingInner: this.paddingInner
    });
  }
};
function createScale(type, domain, range, options) {
  switch (type) {
    case "log":
      return new LogScale(domain, range, options?.logBase ?? 10);
    case "symlog":
      return new SymLogScale(domain, range, options?.symlogConstant ?? 1);
    case "time":
      return new TimeScale(domain, range, options?.timezone ?? "local");
    case "band":
      return new BandScale(options?.categories ?? [], range, {
        domain,
        paddingInner: options?.paddingInner,
        paddingOuter: options?.paddingOuter
      });
    case "linear":
    default:
      return new LinearScale(domain, range);
  }
}

// src/core/math/stats.ts
function lowerBound(arr, target, len = arr.length) {
  let lo = 0;
  let hi = len;
  while (lo < hi) {
    const mid = lo + hi >>> 1;
    if (arr[mid] < target) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}
function upperBound(arr, target, len = arr.length) {
  let lo = 0;
  let hi = len;
  while (lo < hi) {
    const mid = lo + hi >>> 1;
    if (arr[mid] <= target) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}
function sliceVisibleRange(xs, minX, maxX, len = xs.length) {
  if (len === 0) return [0, -1];
  const lo = Math.min(minX, maxX);
  const hi = Math.max(minX, maxX);
  let start = lowerBound(xs, lo, len);
  if (start > 0) start--;
  let end = upperBound(xs, hi, len);
  if (end >= len) end = len - 1;
  if (start > end) return [0, -1];
  return [start, end];
}
function decimateM4(xs, ys, startIdx, endIdx, pixelWidth, domainMinX, domainMaxX, xTransform) {
  const count = endIdx - startIdx + 1;
  if (count <= 0) return new Int32Array(0);
  const buckets = Math.max(1, Math.floor(pixelWidth));
  if (count <= buckets * 4) {
    const all = new Int32Array(count);
    for (let i = 0; i < count; i++) all[i] = startIdx + i;
    return all;
  }
  const tMin = xTransform ? xTransform(domainMinX) : domainMinX;
  const tMax = xTransform ? xTransform(domainMaxX) : domainMaxX;
  const spanX = tMax - tMin || 1;
  const invBucketSize = buckets / spanX;
  let out = new Int32Array(Math.min(count, (buckets + 2) * 4));
  let outLen = 0;
  const pushOut = (idx) => {
    if (outLen >= out.length) {
      const grown = new Int32Array(Math.min(count, Math.max(out.length * 2, outLen + 64)));
      grown.set(out);
      out = grown;
    }
    out[outLen++] = idx;
  };
  let curBucket = -2147483648;
  let firstIdx = -1;
  let lastIdx = -1;
  let minIdx = -1;
  let maxIdx = -1;
  let minVal = Infinity;
  let maxVal = -Infinity;
  let lastWasGap = false;
  const flushBucket = () => {
    if (firstIdx === -1) return;
    const a = firstIdx;
    const b = minIdx <= maxIdx ? minIdx : maxIdx;
    const c = minIdx <= maxIdx ? maxIdx : minIdx;
    const d = lastIdx;
    pushOut(a);
    if (b !== a && b !== -1) pushOut(b);
    if (c !== b && c !== a && c !== -1) pushOut(c);
    if (d !== c && d !== b && d !== a && d !== -1) pushOut(d);
    firstIdx = -1;
  };
  for (let i = startIdx; i <= endIdx; i++) {
    const x = xs[i];
    const y = ys[i];
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      flushBucket();
      curBucket = -2147483648;
      if (!lastWasGap) {
        pushOut(i);
        lastWasGap = true;
      }
      continue;
    }
    lastWasGap = false;
    const tx = xTransform ? xTransform(x) : x;
    const rawBucket = Math.floor((tx - tMin) * invBucketSize);
    const bucket = Number.isFinite(rawBucket) ? rawBucket : curBucket;
    if (bucket !== curBucket) {
      flushBucket();
      curBucket = bucket;
      firstIdx = i;
      lastIdx = i;
      minIdx = i;
      maxIdx = i;
      minVal = y;
      maxVal = y;
    } else {
      lastIdx = i;
      if (y < minVal) {
        minVal = y;
        minIdx = i;
      }
      if (y > maxVal) {
        maxVal = y;
        maxIdx = i;
      }
    }
  }
  flushBucket();
  return out.subarray(0, outLen);
}
function decimateLTTBSegment(xs, ys, startIdx, endIdx, threshold, target) {
  const count = endIdx - startIdx + 1;
  if (count <= 0) return;
  if (threshold >= count || threshold <= 2) {
    for (let i = startIdx; i <= endIdx; i++) target.push(i);
    return;
  }
  const every = (count - 2) / (threshold - 2);
  let a = startIdx;
  target.push(a);
  for (let i = 0; i < threshold - 2; i++) {
    const avgRangeStart = startIdx + Math.floor((i + 1) * every) + 1;
    const avgRangeEnd = Math.min(endIdx + 1, startIdx + Math.floor((i + 2) * every) + 1);
    let avgX = 0;
    let avgY = 0;
    let avgCount = 0;
    for (let j = avgRangeStart; j < avgRangeEnd; j++) {
      avgX += xs[j];
      avgY += ys[j];
      avgCount++;
    }
    if (avgCount > 0) {
      avgX /= avgCount;
      avgY /= avgCount;
    } else {
      avgX = xs[Math.min(endIdx, avgRangeStart)];
      avgY = ys[Math.min(endIdx, avgRangeStart)];
    }
    const rangeOffs = startIdx + Math.floor(i * every) + 1;
    const rangeTo = Math.min(endIdx, startIdx + Math.floor((i + 1) * every) + 1);
    const pointAX = xs[a];
    const pointAY = ys[a];
    let maxArea = -1;
    let nextA = rangeOffs;
    for (let j = rangeOffs; j < rangeTo; j++) {
      const area = Math.abs(
        (pointAX - avgX) * (ys[j] - pointAY) - (pointAX - xs[j]) * (avgY - pointAY)
      );
      if (area > maxArea) {
        maxArea = area;
        nextA = j;
      }
    }
    target.push(nextA);
    a = nextA;
  }
  target.push(endIdx);
}
function decimateLTTB(xs, ys, startIdx, endIdx, threshold) {
  const count = endIdx - startIdx + 1;
  const targetBudget = Math.floor(threshold);
  if (count <= 0) return new Int32Array(0);
  if (targetBudget >= count || targetBudget <= 2) {
    const all = new Int32Array(count);
    for (let i = 0; i < count; i++) all[i] = startIdx + i;
    return all;
  }
  const segments = [];
  let runStart = -1;
  let totalFinite = 0;
  for (let i = startIdx; i <= endIdx; i++) {
    const valid = Number.isFinite(xs[i]) && Number.isFinite(ys[i]);
    if (valid) {
      if (runStart === -1) runStart = i;
      totalFinite++;
    } else if (runStart !== -1) {
      segments.push({ start: runStart, end: i - 1, gapAfter: i });
      runStart = -1;
    }
  }
  if (runStart !== -1) {
    segments.push({ start: runStart, end: endIdx, gapAfter: -1 });
  }
  if (segments.length === 0) {
    return new Int32Array([startIdx]);
  }
  if (segments.length === 1 && segments[0].start === startIdx && segments[0].end === endIdx) {
    const out2 = [];
    decimateLTTBSegment(xs, ys, startIdx, endIdx, targetBudget, out2);
    return Int32Array.from(out2);
  }
  const out = [];
  const gapSlots = segments.reduce((acc, s) => acc + (s.gapAfter >= 0 ? 1 : 0), 0);
  const finiteBudget = Math.max(segments.length * 2, targetBudget - gapSlots);
  for (let s = 0; s < segments.length; s++) {
    const seg = segments[s];
    const segLen = seg.end - seg.start + 1;
    const segBudget = Math.max(2, Math.round(segLen / Math.max(1, totalFinite) * finiteBudget));
    decimateLTTBSegment(xs, ys, seg.start, seg.end, segBudget, out);
    if (seg.gapAfter >= 0) out.push(seg.gapAfter);
  }
  return Int32Array.from(out);
}
function quantileSorted(sorted, p) {
  const n = sorted.length;
  if (n === 0) return NaN;
  if (n === 1 || p <= 0) return sorted[0];
  if (p >= 1) return sorted[n - 1];
  const h = (n - 1) * p;
  const lo = Math.floor(h);
  const hi = Math.ceil(h);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (h - lo);
}
function deterministicJitter(seed) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return (x - Math.floor(x)) * 2 - 1;
}
function computeBoxPlotStats(values, meta, index, x, options, category, label) {
  const pairs = [];
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    const v = values[i];
    if (Number.isFinite(v)) {
      pairs.push({ v, origIdx: i });
      sum += v;
    }
  }
  pairs.sort((a, b) => a.v - b.v);
  const n = pairs.length;
  if (n === 0) {
    return {
      index,
      x,
      category,
      label,
      min: 0,
      q1: 0,
      median: 0,
      q3: 0,
      max: 0,
      mean: 0,
      iqr: 0,
      whiskerLow: 0,
      whiskerHigh: 0,
      notchLow: 0,
      notchHigh: 0,
      count: 0,
      outliers: []
    };
  }
  const sorted = new Float64Array(n);
  for (let i = 0; i < n; i++) sorted[i] = pairs[i].v;
  const min = sorted[0];
  const max = sorted[n - 1];
  const q1 = quantileSorted(sorted, 0.25);
  const median = quantileSorted(sorted, 0.5);
  const q3 = quantileSorted(sorted, 0.75);
  const iqr = q3 - q1;
  const mean = sum / n;
  const mode = options?.whiskerMode ?? "tukey";
  const k = Math.max(0, options?.whiskerMultiplier ?? 1.5);
  const rawPct = options?.whiskerPercentiles ?? [5, 95];
  const pLo = Math.min(rawPct[0], rawPct[1]);
  const pHi = Math.max(rawPct[0], rawPct[1]);
  let lowFence;
  let highFence;
  let whiskerLow = min;
  let whiskerHigh = max;
  if (mode === "minmax") {
    lowFence = min;
    highFence = max;
  } else if (mode === "percentile") {
    lowFence = quantileSorted(sorted, Math.max(0, Math.min(1, pLo / 100)));
    highFence = quantileSorted(sorted, Math.max(0, Math.min(1, pHi / 100)));
    whiskerLow = lowFence;
    whiskerHigh = highFence;
  } else {
    lowFence = q1 - k * iqr;
    highFence = q3 + k * iqr;
    for (let i = 0; i < n; i++) {
      if (sorted[i] >= lowFence) {
        whiskerLow = sorted[i];
        break;
      }
    }
    for (let i = n - 1; i >= 0; i--) {
      if (sorted[i] <= highFence) {
        whiskerHigh = sorted[i];
        break;
      }
    }
  }
  const outliers = [];
  const doJitter = options?.jitterOutliers ?? true;
  if (mode !== "minmax") {
    for (let i = 0; i < n; i++) {
      const { v, origIdx } = pairs[i];
      if (v < whiskerLow || v > whiskerHigh) {
        outliers.push({
          value: v,
          index: origIdx,
          jitterOffset: doJitter ? deterministicJitter((index + 1) * 997 + origIdx * 31) : 0,
          meta: meta ? meta[origIdx] : void 0
        });
      }
    }
  }
  const notchHalf = 1.58 * iqr / Math.sqrt(n);
  return {
    index,
    x,
    category,
    label,
    min,
    q1,
    median,
    q3,
    max,
    mean,
    iqr,
    whiskerLow,
    whiskerHigh,
    notchLow: Math.max(q1, median - notchHalf),
    notchHigh: Math.min(q3, median + notchHalf),
    count: n,
    outliers
  };
}
function computeHistogramEdges(samples, options) {
  if (options?.binEdges && options.binEdges.length >= 2) {
    const sorted = Array.from(options.binEdges).filter((v) => Number.isFinite(v)).sort((a, b) => a - b);
    const unique = [];
    for (let i = 0; i < sorted.length; i++) {
      if (unique.length === 0 || sorted[i] > unique[unique.length - 1]) {
        unique.push(sorted[i]);
      }
    }
    if (unique.length >= 2) return unique;
  }
  const finite = [];
  let min = Infinity;
  let max = -Infinity;
  let sum = 0;
  for (let i = 0; i < samples.length; i++) {
    const v = samples[i];
    if (Number.isFinite(v)) {
      finite.push(v);
      if (v < min) min = v;
      if (v > max) max = v;
      sum += v;
    }
  }
  const n = finite.length;
  if (n === 0) return [0, 1];
  const lo = options?.valueRange ? Math.min(options.valueRange[0], options.valueRange[1]) : min;
  const hi = options?.valueRange ? Math.max(options.valueRange[0], options.valueRange[1]) : max;
  if (lo === hi) {
    const pad = lo === 0 ? 0.5 : Math.abs(lo) * 0.1;
    return [lo - pad, hi + pad];
  }
  const span = hi - lo;
  const method = options?.binMethod ?? "auto";
  const useExplicitWidth = (method === "width" || method === "auto") && options?.binWidth !== void 0 && Number.isFinite(options.binWidth) && options.binWidth > 0;
  let binCount;
  let cappedWidth = false;
  if (method === "count" || options?.binCount !== void 0 && method === "auto" && !useExplicitWidth) {
    binCount = Math.max(1, Math.min(500, Math.round(options?.binCount ?? 15)));
  } else if (useExplicitWidth && options?.binWidth) {
    const rawCount = Math.ceil(span / options.binWidth);
    if (rawCount > 500) {
      binCount = 500;
      cappedWidth = true;
    } else {
      binCount = Math.max(1, rawCount);
    }
  } else if (method === "sturges") {
    binCount = Math.max(1, Math.ceil(Math.log2(n) + 1));
  } else if (method === "scott") {
    const mean = sum / n;
    let sq = 0;
    for (let i = 0; i < n; i++) {
      const d = finite[i] - mean;
      sq += d * d;
    }
    const std = Math.sqrt(sq / Math.max(1, n - 1));
    const w = std > 0 ? 3.49 * std / Math.cbrt(n) : span / Math.ceil(Math.log2(n) + 1);
    binCount = Math.max(1, Math.min(200, Math.ceil(span / w)));
  } else {
    const sorted = Float64Array.from(finite).sort();
    const q1 = quantileSorted(sorted, 0.25);
    const q3 = quantileSorted(sorted, 0.75);
    const iqr = q3 - q1;
    const fdWidth = iqr > 0 ? 2 * iqr / Math.cbrt(n) : 0;
    const sturgesCount = Math.ceil(Math.log2(n) + 1);
    if (fdWidth > 0) {
      const fdCount = Math.ceil(span / fdWidth);
      binCount = method === "auto" ? Math.max(Math.min(sturgesCount, 60), Math.min(fdCount, 80)) : Math.max(1, Math.min(250, fdCount));
    } else {
      binCount = Math.max(1, Math.min(100, sturgesCount));
    }
  }
  const width = useExplicitWidth && !cappedWidth && options?.binWidth ? options.binWidth : span / binCount;
  const edges = [];
  for (let i = 0; i <= binCount; i++) {
    const edge = i === binCount && (!useExplicitWidth || cappedWidth) ? hi : lo + i * width;
    edges.push(edge);
  }
  return edges;
}
function computeHistogramBinsFromEdges(values, edges, normalization = "count") {
  const numBins = Math.max(0, edges.length - 1);
  const counts = new Int32Array(numBins);
  let totalFinite = 0;
  for (let i = 0; i < values.length; i++) {
    const v = values[i];
    if (!Number.isFinite(v)) continue;
    if (v < edges[0] || v > edges[numBins]) continue;
    totalFinite++;
    let lo = 0;
    let hi = numBins - 1;
    while (lo < hi) {
      const mid = lo + hi >>> 1;
      if (v >= edges[mid + 1]) lo = mid + 1;
      else hi = mid;
    }
    counts[lo]++;
  }
  const bins = new Array(numBins);
  const denom = Math.max(1, totalFinite);
  for (let i = 0; i < numBins; i++) {
    const x0 = edges[i];
    const x1 = edges[i + 1];
    const width = Math.max(1e-12, x1 - x0);
    const count = counts[i];
    const probability = count / denom;
    const density = probability / width;
    const value = normalization === "density" ? density : normalization === "probability" ? probability : count;
    bins[i] = {
      index: i,
      x0,
      x1,
      count,
      density,
      probability,
      value,
      y0: 0,
      y1: value
    };
  }
  return bins;
}
function applyStackedHistogramBins(groupBins, stackNormalize = "none") {
  if (groupBins.length === 0) return;
  const numBins = groupBins[0].length;
  const totals = new Float64Array(numBins);
  for (let s = 0; s < groupBins.length; s++) {
    const bins = groupBins[s];
    for (let b = 0; b < numBins; b++) {
      totals[b] += bins[b].value;
    }
  }
  const running = new Float64Array(numBins);
  for (let s = 0; s < groupBins.length; s++) {
    const bins = groupBins[s];
    for (let b = 0; b < numBins; b++) {
      const bin = bins[b];
      const v = stackNormalize === "percent" ? totals[b] > 0 ? bin.value / totals[b] * 100 : 0 : bin.value;
      bin.y0 = running[b];
      bin.y1 = running[b] + v;
      running[b] = bin.y1;
    }
  }
}

// src/core/math/curves.ts
function reverseCurveType(curve) {
  if (curve === "step-after") return "step-before";
  if (curve === "step-before") return "step-after";
  return curve;
}
function solveNaturalSplineM(h, ys, count) {
  const m = new Float64Array(count);
  if (count <= 2) return m;
  const interior = count - 2;
  const cPrime = new Float64Array(interior);
  const dPrime = new Float64Array(interior);
  for (let k = 0; k < interior; k++) {
    const i = k + 1;
    const hPrev = h[i - 1];
    const hCurr = h[i];
    const a = k === 0 ? 0 : hPrev;
    const b = 2 * (hPrev + hCurr);
    const c = k === interior - 1 ? 0 : hCurr;
    const rhs = 6 * ((ys[i + 1] - ys[i]) / hCurr - (ys[i] - ys[i - 1]) / hPrev);
    if (k === 0) {
      const invB = b !== 0 ? 1 / b : 0;
      cPrime[0] = c * invB;
      dPrime[0] = rhs * invB;
    } else {
      const denom = b - a * cPrime[k - 1];
      const invD = Math.abs(denom) > 1e-12 ? 1 / denom : 0;
      cPrime[k] = c * invD;
      dPrime[k] = (rhs - a * dPrime[k - 1]) * invD;
    }
  }
  m[count - 2] = dPrime[interior - 1];
  for (let k = interior - 2; k >= 0; k--) {
    m[k + 1] = dPrime[k] - cPrime[k] * m[k + 2];
  }
  return m;
}
function solveUniformNaturalTangents(vals, count) {
  const d = new Float64Array(count);
  if (count <= 1) return d;
  if (count === 2) {
    d[0] = vals[1] - vals[0];
    d[1] = vals[1] - vals[0];
    return d;
  }
  const cPrime = new Float64Array(count);
  const dPrime = new Float64Array(count);
  cPrime[0] = 0.5;
  dPrime[0] = 1.5 * (vals[1] - vals[0]);
  for (let i = 1; i < count - 1; i++) {
    const denom = 4 - cPrime[i - 1];
    cPrime[i] = 1 / denom;
    dPrime[i] = (3 * (vals[i + 1] - vals[i - 1]) - dPrime[i - 1]) / denom;
  }
  const lastDenom = 2 - cPrime[count - 2];
  d[count - 1] = (3 * (vals[count - 1] - vals[count - 2]) - dPrime[count - 2]) / lastDenom;
  for (let i = count - 2; i >= 0; i--) {
    d[i] = dPrime[i] - cPrime[i] * d[i + 1];
  }
  return d;
}
function traceCurvePath(sink, pxs, pys, count, curve, moveToFirst = true, tension = 0.5) {
  if (count <= 0) return;
  if (moveToFirst) {
    sink.moveTo(pxs[0], pys[0]);
  } else {
    sink.lineTo(pxs[0], pys[0]);
  }
  if (count === 1) return;
  if (curve === "linear" || count === 2) {
    for (let i = 1; i < count; i++) {
      sink.lineTo(pxs[i], pys[i]);
    }
    return;
  }
  if (curve === "step-after") {
    for (let i = 1; i < count; i++) {
      sink.lineTo(pxs[i], pys[i - 1]);
      sink.lineTo(pxs[i], pys[i]);
    }
    return;
  }
  if (curve === "step-before") {
    for (let i = 1; i < count; i++) {
      sink.lineTo(pxs[i - 1], pys[i]);
      sink.lineTo(pxs[i], pys[i]);
    }
    return;
  }
  if (curve === "step-mid") {
    for (let i = 1; i < count; i++) {
      const mx = (pxs[i - 1] + pxs[i]) * 0.5;
      sink.lineTo(mx, pys[i - 1]);
      sink.lineTo(mx, pys[i]);
      sink.lineTo(pxs[i], pys[i]);
    }
    return;
  }
  if (curve === "monotone") {
    const dx = new Float64Array(count - 1);
    const slopes = new Float64Array(count - 1);
    for (let i = 0; i < count - 1; i++) {
      dx[i] = pxs[i + 1] - pxs[i];
      slopes[i] = Math.abs(dx[i]) > 1e-9 ? (pys[i + 1] - pys[i]) / dx[i] : 0;
    }
    const tangents = new Float64Array(count);
    tangents[0] = slopes[0];
    tangents[count - 1] = slopes[count - 2];
    for (let i = 1; i < count - 1; i++) {
      const s0 = slopes[i - 1];
      const s1 = slopes[i];
      if (s0 * s1 <= 0) {
        tangents[i] = 0;
      } else {
        const w0 = Math.abs(dx[i - 1]) + 2 * Math.abs(dx[i]);
        const w1 = 2 * Math.abs(dx[i - 1]) + Math.abs(dx[i]);
        tangents[i] = (w0 + w1) / (w0 / s0 + w1 / s1);
      }
    }
    for (let i = 0; i < count - 1; i++) {
      const h = dx[i] / 3;
      sink.bezierCurveTo(
        pxs[i] + h,
        pys[i] + tangents[i] * h,
        pxs[i + 1] - h,
        pys[i + 1] - tangents[i + 1] * h,
        pxs[i + 1],
        pys[i + 1]
      );
    }
    return;
  }
  if (curve === "natural") {
    const dir = pxs[count - 1] >= pxs[0] ? 1 : -1;
    let strictlyMonoX = true;
    const h = new Float64Array(count - 1);
    for (let i = 0; i < count - 1; i++) {
      const step = (pxs[i + 1] - pxs[i]) * dir;
      if (step <= 1e-6) {
        strictlyMonoX = false;
        break;
      }
      h[i] = step;
    }
    if (strictlyMonoX) {
      const m = solveNaturalSplineM(h, pys, count);
      for (let i = 0; i < count - 1; i++) {
        const hi = h[i];
        const dx = pxs[i + 1] - pxs[i];
        const dy = pys[i + 1] - pys[i];
        const s0 = dy / hi - hi / 6 * (2 * m[i] + m[i + 1]);
        const s1 = dy / hi + hi / 6 * (m[i] + 2 * m[i + 1]);
        sink.bezierCurveTo(
          pxs[i] + dx / 3,
          pys[i] + s0 * hi / 3,
          pxs[i + 1] - dx / 3,
          pys[i + 1] - s1 * hi / 3,
          pxs[i + 1],
          pys[i + 1]
        );
      }
    } else {
      const tx = solveUniformNaturalTangents(pxs, count);
      const ty = solveUniformNaturalTangents(pys, count);
      for (let i = 0; i < count - 1; i++) {
        sink.bezierCurveTo(
          pxs[i] + tx[i] / 3,
          pys[i] + ty[i] / 3,
          pxs[i + 1] - tx[i + 1] / 3,
          pys[i + 1] - ty[i + 1] / 3,
          pxs[i + 1],
          pys[i + 1]
        );
      }
    }
    return;
  }
  if (curve === "cardinal") {
    const t = Math.max(0, Math.min(1, Number.isFinite(tension) ? tension : 0.5));
    const scale = (1 - t) / 6;
    for (let i = 0; i < count - 1; i++) {
      const i0 = Math.max(0, i - 1);
      const i1 = i;
      const i2 = i + 1;
      const i3 = Math.min(count - 1, i + 2);
      const c1x = pxs[i1] + (pxs[i2] - pxs[i0]) * scale;
      const c1y = pys[i1] + (pys[i2] - pys[i0]) * scale;
      const c2x = pxs[i2] - (pxs[i3] - pxs[i1]) * scale;
      const c2y = pys[i2] - (pys[i3] - pys[i1]) * scale;
      sink.bezierCurveTo(c1x, c1y, c2x, c2y, pxs[i2], pys[i2]);
    }
    return;
  }
  if (curve === "catmull-rom") {
    const alpha = Math.max(0, Math.min(1, Number.isFinite(tension) ? tension : 0.5));
    const distPow = (ax, ay, bx, by) => {
      const dx = bx - ax;
      const dy = by - ay;
      const d2 = dx * dx + dy * dy;
      if (d2 <= 1e-12) return 0;
      if (alpha === 0) return 1;
      if (alpha === 0.5) return Math.pow(d2, 0.25);
      return Math.pow(d2, alpha * 0.5);
    };
    for (let i = 0; i < count - 1; i++) {
      const p1x = pxs[i];
      const p1y = pys[i];
      const p2x = pxs[i + 1];
      const p2y = pys[i + 1];
      const p0x = i === 0 ? 2 * p1x - p2x : pxs[i - 1];
      const p0y = i === 0 ? 2 * p1y - p2y : pys[i - 1];
      const p3x = i + 2 >= count ? 2 * p2x - p1x : pxs[i + 2];
      const p3y = i + 2 >= count ? 2 * p2y - p1y : pys[i + 2];
      const d1 = distPow(p0x, p0y, p1x, p1y);
      const d2 = distPow(p1x, p1y, p2x, p2y);
      const d3 = distPow(p2x, p2y, p3x, p3y);
      let c1x = p1x;
      let c1y = p1y;
      if (d1 > 1e-9 && d2 > 1e-9) {
        const d1sq = d1 * d1;
        const d2sq = d2 * d2;
        const denom = 3 * d1 * (d1 + d2);
        c1x = (d1sq * p2x - d2sq * p0x + (2 * d1sq + 3 * d1 * d2 + d2sq) * p1x) / denom;
        c1y = (d1sq * p2y - d2sq * p0y + (2 * d1sq + 3 * d1 * d2 + d2sq) * p1y) / denom;
      }
      let c2x = p2x;
      let c2y = p2y;
      if (d2 > 1e-9 && d3 > 1e-9) {
        const d2sq = d2 * d2;
        const d3sq = d3 * d3;
        const denom = 3 * d3 * (d3 + d2);
        c2x = (d3sq * p1x - d2sq * p3x + (2 * d3sq + 3 * d3 * d2 + d2sq) * p2x) / denom;
        c2y = (d3sq * p1y - d2sq * p3y + (2 * d3sq + 3 * d3 * d2 + d2sq) * p2y) / denom;
      }
      sink.bezierCurveTo(c1x, c1y, c2x, c2y, p2x, p2y);
    }
    return;
  }
  const emitBasis = (x0, y0, x1, y1, x2, y2) => {
    sink.bezierCurveTo(
      (2 * x0 + x1) / 3,
      (2 * y0 + y1) / 3,
      (x0 + 2 * x1) / 3,
      (y0 + 2 * y1) / 3,
      (x0 + 4 * x1 + x2) / 6,
      (y0 + 4 * y1 + y2) / 6
    );
  };
  sink.lineTo((5 * pxs[0] + pxs[1]) / 6, (5 * pys[0] + pys[1]) / 6);
  for (let i = 1; i < count - 1; i++) {
    emitBasis(pxs[i - 1], pys[i - 1], pxs[i], pys[i], pxs[i + 1], pys[i + 1]);
  }
  emitBasis(
    pxs[count - 2],
    pys[count - 2],
    pxs[count - 1],
    pys[count - 1],
    pxs[count - 1],
    pys[count - 1]
  );
  sink.lineTo(pxs[count - 1], pys[count - 1]);
}

// src/core/render/labelPlacer.ts
function boxesIntersect(a, b, padX, padY) {
  return !(a.x + a.width + padX <= b.x || b.x + b.width + padX <= a.x || a.y + a.height + padY <= b.y || b.y + b.height + padY <= a.y);
}
var LabelPlacer = class {
  placed = [];
  clear() {
    this.placed.length = 0;
  }
  get boxes() {
    return this.placed;
  }
  overlaps(box, padX = 3, padY = 2) {
    for (let i = 0; i < this.placed.length; i++) {
      if (boxesIntersect(box, this.placed[i], padX, padY)) return true;
    }
    return false;
  }
  /** Unconditionally reserve a bounding box (e.g. an axis title or pinned callout). */
  reserve(box) {
    this.placed.push(box);
  }
  /**
   * Attempt to place a label box without overlapping any previously placed labels.
   * Supports 'dodge' (vertical relaxation within bounds), 'hide' (graceful omission), and 'none'.
   */
  place(box, options = {}) {
    const mode = options.mode ?? "dodge";
    const padX = options.padX ?? 3;
    const padY = options.padY ?? 2;
    const bounds = options.bounds;
    const clampToBounds = (x, y) => {
      if (!bounds) return { x, y };
      const maxX = bounds.x + Math.max(0, bounds.width - box.width);
      const maxY = bounds.y + Math.max(0, bounds.height - box.height);
      return {
        x: Math.max(bounds.x, Math.min(maxX, x)),
        y: Math.max(bounds.y, Math.min(maxY, y))
      };
    };
    const base = clampToBounds(box.x, box.y);
    const baseBox = { x: base.x, y: base.y, width: box.width, height: box.height };
    if (mode === "none") {
      this.placed.push(baseBox);
      return { x: baseBox.x, y: baseBox.y, placed: true, shifted: base.x !== box.x || base.y !== box.y };
    }
    if (!this.overlaps(baseBox, padX, padY)) {
      this.placed.push(baseBox);
      return { x: baseBox.x, y: baseBox.y, placed: true, shifted: base.x !== box.x || base.y !== box.y };
    }
    if (mode === "hide") {
      return { x: baseBox.x, y: baseBox.y, placed: false, shifted: false };
    }
    const step = Math.max(4, options.stepY ?? Math.ceil(box.height + padY + 1));
    const maxSteps = options.maxSteps ?? 10;
    for (let k = 1; k <= maxSteps; k++) {
      const offsets = [-k * step, k * step];
      for (let d = 0; d < offsets.length; d++) {
        const candY = baseBox.y + offsets[d];
        if (bounds && (candY < bounds.y || candY + box.height > bounds.y + bounds.height)) {
          continue;
        }
        const cand = { x: baseBox.x, y: candY, width: box.width, height: box.height };
        if (!this.overlaps(cand, padX, padY)) {
          this.placed.push(cand);
          return { x: cand.x, y: cand.y, placed: true, shifted: true };
        }
      }
    }
    const shiftLeftX = baseBox.x - box.width - 8;
    if (!bounds || shiftLeftX >= bounds.x) {
      const cand = { x: shiftLeftX, y: baseBox.y, width: box.width, height: box.height };
      if (!this.overlaps(cand, padX, padY)) {
        this.placed.push(cand);
        return { x: cand.x, y: cand.y, placed: true, shifted: true };
      }
    }
    return { x: baseBox.x, y: baseBox.y, placed: false, shifted: false };
  }
};
function drawHaloText(ctx, text, x, y, fillColor, haloColor, haloWidth = 3.2) {
  if (haloWidth > 0) {
    ctx.save();
    ctx.lineJoin = "round";
    ctx.miterLimit = 2;
    ctx.lineWidth = haloWidth;
    ctx.strokeStyle = haloColor;
    ctx.strokeText(text, x, y);
    ctx.restore();
  }
  ctx.fillStyle = fillColor;
  ctx.fillText(text, x, y);
}
function drawEditorialBadge(ctx, text, bx, by, bw, bh, accentColor, theme, dpr, textColor) {
  const snapP = (p) => Math.round(p * dpr) / dpr;
  const dev1 = Math.max(1, Math.round(dpr));
  const snapS = (p) => (dev1 & 1) === 1 ? (Math.floor(p * dpr) + 0.5) / dpr : Math.round(p * dpr) / dpr;
  const hairline = dev1 / dpr;
  const rx = snapP(bx);
  const ry = snapP(by);
  const rw = snapP(bw);
  const rh = snapP(bh);
  ctx.save();
  ctx.setLineDash([]);
  ctx.fillStyle = theme.tooltipBackground;
  ctx.fillRect(rx, ry, rw, rh);
  ctx.strokeStyle = theme.gridLine;
  ctx.lineWidth = hairline;
  ctx.strokeRect(snapS(rx), snapS(ry), rw, rh);
  ctx.fillStyle = accentColor;
  ctx.fillRect(rx, ry, 2.5, rh);
  ctx.fillStyle = textColor ?? theme.text;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(text, snapP(rx + 6.5), snapP(ry + rh * 0.5));
  ctx.restore();
}

// src/core/render/canvasRenderer.ts
function snapPixel(pos, dpr) {
  return Math.round(pos * dpr) / dpr;
}
function crispLineWidth(cssWidth, dpr) {
  return Math.max(1, Math.round(cssWidth * dpr)) / dpr;
}
function snapStroke(pos, dpr, cssLineWidth = 1) {
  const devLW = Math.max(1, Math.round(cssLineWidth * dpr));
  if ((devLW & 1) === 1) {
    return (Math.floor(pos * dpr) + 0.5) / dpr;
  }
  return Math.round(pos * dpr) / dpr;
}
function buildTicksForAxis(scale, axis, defaultCount) {
  if (axis?.tickValues && axis.tickValues.length > 0) {
    return axis.tickValues.map((v) => ({
      value: v,
      label: scale.format(v),
      position: scale.forward(v),
      major: true
    }));
  }
  if (axis?.tickStep !== void 0 && axis.tickStep > 0 && scale.type !== "band") {
    return generateIntervalTicks(scale, axis.tickStep, axis.maxTicks ?? 150);
  }
  return scale.ticks(axis?.tickCount ?? defaultCount);
}
function createPluginDrawContext(params) {
  const { xScale, yScale, yRightScale, categories, isHorizontal } = params;
  const placer = params.labelPlacer ?? new LabelPlacer();
  const endQueue = params.endLabels;
  return {
    ctx: params.ctx,
    width: params.width,
    height: params.height,
    dpr: params.dpr,
    plot: params.plot,
    theme: params.theme,
    series: params.series,
    xScale,
    yScale,
    yRightScale,
    isHorizontal,
    categories,
    dataToPixel: (x, y, yAxisId = "left") => {
      const ys = yAxisId === "right" && yRightScale ? yRightScale : yScale;
      if (isHorizontal) {
        const numCat = resolveScaleValue(x, ys, categories);
        return { x: xScale.forward(y), y: ys.forward(numCat) };
      }
      const numX = resolveScaleValue(x, xScale, categories);
      return { x: xScale.forward(numX), y: ys.forward(y) };
    },
    pixelToData: (px, py) => ({
      x: xScale.invert(px),
      y: yScale.invert(py),
      yRight: yRightScale ? yRightScale.invert(py) : void 0
    }),
    placeLabel: (box, options) => placer.place(box, options),
    queueEndLabel: (item) => {
      if (endQueue) endQueue.push(item);
    }
  };
}
function resolveScaleValue(value, scale, categories) {
  if (typeof value === "number") return value;
  if (value instanceof Date) return value.getTime();
  if (scale.type === "time") {
    const parsed = Date.parse(value);
    if (!Number.isNaN(parsed)) return parsed;
  }
  const idx = categories.indexOf(value);
  return idx >= 0 ? idx : Number(value);
}
function drawRoundedRect(ctx, x, y, w, h, r, roundMode = "all") {
  const rad = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
  ctx.beginPath();
  if (rad < 0.5) {
    ctx.rect(x, y, w, h);
    return;
  }
  const tl = roundMode === "all" || roundMode === "top" || roundMode === "left" ? rad : 0;
  const tr = roundMode === "all" || roundMode === "top" || roundMode === "right" ? rad : 0;
  const br = roundMode === "all" || roundMode === "bottom" || roundMode === "right" ? rad : 0;
  const bl = roundMode === "all" || roundMode === "bottom" || roundMode === "left" ? rad : 0;
  ctx.moveTo(x + tl, y);
  ctx.lineTo(x + w - tr, y);
  if (tr > 0) ctx.quadraticCurveTo(x + w, y, x + w, y + tr);
  ctx.lineTo(x + w, y + h - br);
  if (br > 0) ctx.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
  ctx.lineTo(x + bl, y + h);
  if (bl > 0) ctx.quadraticCurveTo(x, y + h, x, y + h - bl);
  ctx.lineTo(x, y + tl);
  if (tl > 0) ctx.quadraticCurveTo(x, y, x + tl, y);
  ctx.closePath();
}
function drawMarkerShape(ctx, x, y, r, shape = "circle") {
  switch (shape) {
    case "square":
      ctx.beginPath();
      ctx.rect(x - r, y - r, r * 2, r * 2);
      break;
    case "diamond":
      ctx.beginPath();
      ctx.moveTo(x, y - r * 1.2);
      ctx.lineTo(x + r * 1.2, y);
      ctx.lineTo(x, y + r * 1.2);
      ctx.lineTo(x - r * 1.2, y);
      ctx.closePath();
      break;
    case "triangle":
      ctx.beginPath();
      ctx.moveTo(x, y - r * 1.25);
      ctx.lineTo(x + r * 1.15, y + r * 0.9);
      ctx.lineTo(x - r * 1.15, y + r * 0.9);
      ctx.closePath();
      break;
    case "cross":
      ctx.beginPath();
      ctx.moveTo(x - r, y);
      ctx.lineTo(x + r, y);
      ctx.moveTo(x, y - r);
      ctx.lineTo(x, y + r);
      break;
    case "circle":
    default:
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      break;
  }
}
function resolveClampOutliersConfig(raw) {
  if (!raw) return null;
  if (raw === true) return { shape: "diamond", inset: 6 };
  if (raw.enabled === false) return null;
  return {
    shape: raw.shape ?? "diamond",
    color: raw.color,
    strokeColor: raw.strokeColor,
    strokeWidth: raw.strokeWidth,
    pointRadius: raw.pointRadius,
    inset: Math.max(0, raw.inset ?? 6)
  };
}
function projectScatterPoint(rawPx, rawPy, plot, clampCfg) {
  if (!clampCfg) {
    return { px: rawPx, py: rawPy, clamped: false, clampedX: false, clampedY: false };
  }
  const left = plot.x;
  const right = plot.x + plot.width;
  const top = plot.y;
  const bottom = plot.y + plot.height;
  const clampedX = rawPx < left || rawPx > right;
  const clampedY = rawPy < top || rawPy > bottom;
  if (!clampedX && !clampedY) {
    return { px: rawPx, py: rawPy, clamped: false, clampedX: false, clampedY: false };
  }
  const insetX = Math.min(clampCfg.inset, plot.width * 0.25);
  const insetY = Math.min(clampCfg.inset, plot.height * 0.25);
  const minX = left + insetX;
  const maxX = right - insetX;
  const minY = top + insetY;
  const maxY = bottom - insetY;
  const px = rawPx < left ? minX : rawPx > right ? maxX : Math.max(minX, Math.min(maxX, rawPx));
  const py = rawPy < top ? minY : rawPy > bottom ? maxY : Math.max(minY, Math.min(maxY, rawPy));
  return { px, py, clamped: true, clampedX, clampedY };
}
function traceCurveSegment(ctx, pxs, pys, count, curve, moveToFirst = true, tension = 0.5) {
  traceCurvePath(ctx, pxs, pys, count, curve, moveToFirst, tension);
}
function resolveDataLabelConfig(raw) {
  if (!raw) return null;
  if (raw === true) return { enabled: true };
  return raw.enabled === false ? null : raw;
}
function formatDataLabelText(s, cfg, labelCtx) {
  if (cfg.formatter) return cfg.formatter(labelCtx);
  if (s.config.valueFormatter) return s.config.valueFormatter(labelCtx.value);
  if (labelCtx.percent !== void 0) return `${labelCtx.percent.toFixed(0)}%`;
  return formatNumericValue(labelCtx.value);
}
function renderBackgroundLayer(params) {
  const {
    ctx,
    width,
    height,
    dpr,
    plot,
    theme,
    xScale,
    yScale,
    yRightScale,
    xAxis,
    yAxis,
    yAxisRight,
    grid,
    annotations,
    categories,
    series,
    isHorizontal = false,
    plugins,
    title,
    subtitle,
    titleAlign = "left"
  } = params;
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = theme.background;
  ctx.fillRect(0, 0, width, height);
  if (title || subtitle) {
    ctx.save();
    const tx = titleAlign === "center" ? plot.x + plot.width * 0.5 : titleAlign === "right" ? plot.x + plot.width : plot.x;
    ctx.textAlign = titleAlign;
    ctx.textBaseline = "top";
    if (title) {
      ctx.fillStyle = theme.text;
      ctx.font = `700 13.5px ${theme.fontFamily}`;
      ctx.fillText(title, snapPixel(tx, dpr), snapPixel(8, dpr));
    }
    if (subtitle) {
      ctx.fillStyle = theme.textMuted;
      ctx.font = `400 11px ${theme.fontFamily}`;
      ctx.fillText(subtitle, snapPixel(tx, dpr), snapPixel(title ? 26 : 8, dpr));
    }
    ctx.restore();
  }
  if (theme.plotBackground !== theme.background) {
    ctx.fillStyle = theme.plotBackground;
    ctx.fillRect(plot.x, plot.y, plot.width, plot.height);
  }
  const defaultGridX = yScale.type === "band";
  const defaultGridY = yScale.type !== "band";
  const showGridX = xAxis?.grid !== void 0 ? xAxis.grid : grid === true ? true : grid === false ? false : typeof grid === "object" ? grid.x ?? defaultGridX : defaultGridX;
  const showGridY = yAxis?.grid !== void 0 ? yAxis.grid : grid === true ? true : grid === false ? false : typeof grid === "object" ? grid.y ?? defaultGridY : defaultGridY;
  const dashedGrid = typeof grid === "object" && grid.dashed === true;
  ctx.save();
  ctx.beginPath();
  ctx.rect(plot.x, plot.y, plot.width, plot.height);
  ctx.clip();
  for (let i = 0; i < annotations.length; i++) {
    const ann = annotations[i];
    if (ann.type === "band") {
      ctx.save();
      ctx.fillStyle = withAlpha(ann.color ?? theme.palette[0], ann.opacity ?? 0.14);
      if (ann.axis === "x") {
        const a = xScale.forward(resolveScaleValue(ann.from, xScale, categories));
        const b = xScale.forward(resolveScaleValue(ann.to, xScale, categories));
        if (!Number.isFinite(a) || !Number.isFinite(b)) {
          ctx.restore();
          continue;
        }
        const x0 = snapPixel(Math.min(a, b), dpr);
        const x1 = snapPixel(Math.max(a, b), dpr);
        const w = Math.max(1 / dpr, x1 - x0);
        ctx.fillRect(x0, plot.y, w, plot.height);
        if (ann.borderColor) {
          ctx.strokeStyle = ann.borderColor;
          ctx.lineWidth = crispLineWidth(ann.borderWidth ?? 1, dpr);
          ctx.strokeRect(x0, plot.y, w, plot.height);
        }
      } else {
        const ys = ann.yAxisId === "right" && yRightScale ? yRightScale : yScale;
        const a = ys.forward(resolveScaleValue(ann.from, ys, categories));
        const b = ys.forward(resolveScaleValue(ann.to, ys, categories));
        if (!Number.isFinite(a) || !Number.isFinite(b)) {
          ctx.restore();
          continue;
        }
        const y0 = snapPixel(Math.min(a, b), dpr);
        const y1 = snapPixel(Math.max(a, b), dpr);
        const h = Math.max(1 / dpr, y1 - y0);
        ctx.fillRect(plot.x, y0, plot.width, h);
        if (ann.borderColor) {
          ctx.strokeStyle = ann.borderColor;
          ctx.lineWidth = crispLineWidth(ann.borderWidth ?? 1, dpr);
          ctx.strokeRect(plot.x, y0, plot.width, h);
        }
      }
      ctx.restore();
    } else if (ann.type === "box") {
      const ys = ann.yAxisId === "right" && yRightScale ? yRightScale : yScale;
      const yAxisCfg = ann.yAxisId === "right" ? yAxisRight : yAxis;
      const xLowEdge = xAxis?.invert ? plot.x + plot.width : plot.x;
      const xHighEdge = xAxis?.invert ? plot.x : plot.x + plot.width;
      const yLowEdge = yAxisCfg?.invert ? plot.y : plot.y + plot.height;
      const yHighEdge = yAxisCfg?.invert ? plot.y + plot.height : plot.y;
      const xa = ann.xMin !== void 0 ? xScale.forward(resolveScaleValue(ann.xMin, xScale, categories)) : xLowEdge;
      const xb = ann.xMax !== void 0 ? xScale.forward(resolveScaleValue(ann.xMax, xScale, categories)) : xHighEdge;
      const ya = ann.yMin !== void 0 ? ys.forward(ann.yMin) : yLowEdge;
      const yb = ann.yMax !== void 0 ? ys.forward(ann.yMax) : yHighEdge;
      if (!Number.isFinite(xa) || !Number.isFinite(xb) || !Number.isFinite(ya) || !Number.isFinite(yb)) {
        continue;
      }
      const x0 = snapPixel(Math.max(plot.x, Math.min(xa, xb)), dpr);
      const x1 = snapPixel(Math.min(plot.x + plot.width, Math.max(xa, xb)), dpr);
      const y0 = snapPixel(Math.max(plot.y, Math.min(ya, yb)), dpr);
      const y1 = snapPixel(Math.min(plot.y + plot.height, Math.max(ya, yb)), dpr);
      if (x1 <= x0 || y1 <= y0) continue;
      const w = Math.max(1 / dpr, x1 - x0);
      const h = Math.max(1 / dpr, y1 - y0);
      ctx.save();
      ctx.fillStyle = withAlpha(ann.color ?? theme.palette[0], ann.opacity ?? 0.14);
      ctx.fillRect(x0, y0, w, h);
      if (ann.borderColor) {
        ctx.strokeStyle = ann.borderColor;
        ctx.lineWidth = crispLineWidth(ann.borderWidth ?? 1, dpr);
        if (ann.borderDash && ann.borderDash.length > 0) {
          ctx.setLineDash([...ann.borderDash]);
        }
        ctx.strokeRect(x0, y0, w, h);
      }
      ctx.restore();
    }
  }
  const bgPluginCtx = plugins && plugins.length > 0 && series ? createPluginDrawContext({
    ctx,
    width,
    height,
    dpr,
    plot,
    theme,
    series,
    xScale,
    yScale,
    yRightScale,
    isHorizontal,
    categories
  }) : null;
  if (plugins && bgPluginCtx) {
    for (let p = 0; p < plugins.length; p++) {
      if (plugins[p].beforeGrid) {
        ctx.save();
        plugins[p].beforeGrid(bgPluginCtx);
        ctx.restore();
      }
    }
  }
  const gridObj = typeof grid === "object" ? grid : null;
  const gridLW = gridObj?.lineWidth ?? 1;
  const hairlineW = crispLineWidth(gridLW, dpr);
  const gridBaseColor = gridObj?.color ?? theme.gridLine;
  ctx.strokeStyle = gridObj?.opacity !== void 0 ? withAlpha(gridBaseColor, gridObj.opacity) : gridBaseColor;
  ctx.lineWidth = hairlineW;
  if (gridObj?.lineDash && gridObj.lineDash.length > 0) {
    ctx.setLineDash([...gridObj.lineDash]);
  } else if (dashedGrid) {
    ctx.setLineDash([4, 4]);
  }
  if (showGridX) {
    const xTicks = buildTicksForAxis(xScale, xAxis, Math.max(3, Math.floor(plot.width / 100)));
    ctx.beginPath();
    for (let i = 0; i < xTicks.length; i++) {
      const x = snapStroke(xTicks[i].position, dpr, gridLW);
      if (x >= plot.x && x <= plot.x + plot.width) {
        ctx.moveTo(x, plot.y);
        ctx.lineTo(x, plot.y + plot.height);
      }
    }
    ctx.stroke();
  }
  if (showGridY) {
    const yTicks = buildTicksForAxis(yScale, yAxis, Math.max(3, Math.floor(plot.height / 55)));
    ctx.beginPath();
    for (let i = 0; i < yTicks.length; i++) {
      const y = snapStroke(yTicks[i].position, dpr, gridLW);
      if (y >= plot.y && y <= plot.y + plot.height) {
        ctx.moveTo(plot.x, y);
        ctx.lineTo(plot.x + plot.width, y);
      }
    }
    ctx.stroke();
  }
  ctx.setLineDash([]);
  if (plugins && bgPluginCtx) {
    for (let p = 0; p < plugins.length; p++) {
      if (plugins[p].beforeData) {
        ctx.save();
        plugins[p].beforeData(bgPluginCtx);
        ctx.restore();
      }
    }
  }
  ctx.restore();
}
function renderCanvasDataAndAxesLayer(params) {
  const {
    ctx,
    width,
    height,
    dpr,
    plot,
    theme,
    series,
    gpuSeriesMask,
    xScale,
    yScale,
    yRightScale,
    xAxis,
    yAxis,
    yAxisRight,
    plotBorder,
    isHorizontal,
    highlightedSeriesId,
    dimOpacity,
    annotations,
    categories,
    plugins
  } = params;
  ctx.clearRect(0, 0, width, height);
  let drawnPoints = 0;
  const ordered = series.slice().sort((a, b) => a.zIndex - b.zIndex);
  const labelPlacer = new LabelPlacer();
  const endLabels = [];
  const topGutterLabels = [];
  const deferredDataLabels = [];
  const bandLabelsToDraw = [];
  for (let i = 0; i < annotations.length; i++) {
    const ann = annotations[i];
    if (ann.type === "band") {
      if (!ann.label || ann.showLabel === false) continue;
      ctx.font = `600 ${theme.fontSize}px ${theme.fontFamily}`;
      const tw = ctx.measureText(ann.label).width;
      const th = theme.fontSize + 4;
      if (ann.axis === "x") {
        const a = xScale.forward(resolveScaleValue(ann.from, xScale, categories));
        const b = xScale.forward(resolveScaleValue(ann.to, xScale, categories));
        if (Number.isFinite(a) && Number.isFinite(b)) {
          const x0 = Math.min(a, b);
          const x1 = Math.max(a, b);
          if (x1 > plot.x + 12 && x0 < plot.x + plot.width - 12) {
            const lx = Math.max(plot.x + 6, x0 + 6);
            const ly = plot.y + 6;
            labelPlacer.reserve({ x: lx - 2, y: ly - 2, width: tw + 4, height: th });
            bandLabelsToDraw.push({ text: ann.label, x: lx, y: ly, align: "left", baseline: "top" });
          }
        }
      } else {
        const ys = ann.yAxisId === "right" && yRightScale ? yRightScale : yScale;
        const a = ys.forward(resolveScaleValue(ann.from, ys, categories));
        const b = ys.forward(resolveScaleValue(ann.to, ys, categories));
        if (Number.isFinite(a) && Number.isFinite(b)) {
          const y0 = Math.min(a, b);
          const y1 = Math.max(a, b);
          if (y1 > plot.y + 12 && y0 < plot.y + plot.height - 12) {
            const lx = plot.x + plot.width - 6;
            const ly = Math.max(plot.y + 5, y0 + 5);
            labelPlacer.reserve({ x: lx - tw - 2, y: ly - 2, width: tw + 4, height: th });
            bandLabelsToDraw.push({ text: ann.label, x: lx, y: ly, align: "right", baseline: "top" });
          }
        }
      }
    } else if (ann.type === "box") {
      if (!ann.label && !ann.sublabel || ann.showLabel === false) continue;
      const ys = ann.yAxisId === "right" && yRightScale ? yRightScale : yScale;
      const yAxisCfg = ann.yAxisId === "right" ? yAxisRight : yAxis;
      const xLowEdge = xAxis?.invert ? plot.x + plot.width : plot.x;
      const xHighEdge = xAxis?.invert ? plot.x : plot.x + plot.width;
      const yLowEdge = yAxisCfg?.invert ? plot.y : plot.y + plot.height;
      const yHighEdge = yAxisCfg?.invert ? plot.y + plot.height : plot.y;
      const xa = ann.xMin !== void 0 ? xScale.forward(resolveScaleValue(ann.xMin, xScale, categories)) : xLowEdge;
      const xb = ann.xMax !== void 0 ? xScale.forward(resolveScaleValue(ann.xMax, xScale, categories)) : xHighEdge;
      const ya = ann.yMin !== void 0 ? ys.forward(ann.yMin) : yLowEdge;
      const yb = ann.yMax !== void 0 ? ys.forward(ann.yMax) : yHighEdge;
      if (!Number.isFinite(xa) || !Number.isFinite(xb) || !Number.isFinite(ya) || !Number.isFinite(yb)) {
        continue;
      }
      const x0 = Math.max(plot.x, Math.min(xa, xb));
      const x1 = Math.min(plot.x + plot.width, Math.max(xa, xb));
      const y0 = Math.max(plot.y, Math.min(ya, yb));
      const y1 = Math.min(plot.y + plot.height, Math.max(ya, yb));
      if (x1 - x0 < 28 || y1 - y0 < 18) continue;
      const mainText = ann.label ?? "";
      const subText = ann.sublabel;
      ctx.font = `600 ${theme.fontSize}px ${theme.fontFamily}`;
      const mainW = mainText ? ctx.measureText(mainText).width : 0;
      ctx.font = `400 ${Math.max(9.5, theme.fontSize - 1)}px ${theme.fontFamily}`;
      const subW = subText ? ctx.measureText(subText).width : 0;
      const tw = Math.max(mainW, subW);
      const th = (mainText ? theme.fontSize + 2 : 0) + (subText ? Math.max(9.5, theme.fontSize - 1) + 4 : 0);
      const pos = ann.labelAlign ?? "top-left";
      const pad = 8;
      let lx;
      let ly;
      let align;
      let baseline;
      if (pos === "top-right") {
        lx = x1 - pad;
        ly = y0 + pad;
        align = "right";
        baseline = "top";
      } else if (pos === "bottom-left") {
        lx = x0 + pad;
        ly = y1 - pad;
        align = "left";
        baseline = "bottom";
      } else if (pos === "bottom-right") {
        lx = x1 - pad;
        ly = y1 - pad;
        align = "right";
        baseline = "bottom";
      } else if (pos === "center") {
        lx = (x0 + x1) * 0.5;
        ly = (y0 + y1) * 0.5;
        align = "center";
        baseline = "middle";
      } else {
        lx = x0 + pad;
        ly = y0 + pad;
        align = "left";
        baseline = "top";
      }
      const rx = align === "right" ? lx - tw - 2 : align === "center" ? lx - tw * 0.5 - 2 : lx - 2;
      const ry = baseline === "bottom" ? ly - th - 2 : baseline === "middle" ? ly - th * 0.5 - 2 : ly - 2;
      labelPlacer.reserve({ x: rx, y: ry, width: tw + 4, height: th + 4 });
      bandLabelsToDraw.push({
        text: mainText,
        sublabel: subText,
        x: lx,
        y: ly,
        align,
        baseline,
        color: ann.labelColor,
        haloColor: ann.color ? withAlpha(ann.color, Math.min(0.92, (ann.opacity ?? 0.14) + 0.55)) : void 0
      });
    }
  }
  const pluginCtx = plugins && plugins.length > 0 ? createPluginDrawContext({
    ctx,
    width,
    height,
    dpr,
    plot,
    theme,
    series,
    xScale,
    yScale,
    yRightScale,
    isHorizontal,
    categories,
    labelPlacer,
    endLabels
  }) : null;
  ctx.save();
  ctx.beginPath();
  ctx.rect(plot.x, plot.y, plot.width, plot.height);
  ctx.clip();
  const hasHighlight = highlightedSeriesId !== null;
  for (let idx = 0; idx < ordered.length; idx++) {
    const s = ordered[idx];
    if (!s.visible) continue;
    if (gpuSeriesMask && gpuSeriesMask[s.seriesIndex] === 1) continue;
    const alphaScale = hasHighlight && s.id !== highlightedSeriesId ? dimOpacity : 1;
    const effectiveOpacity = s.opacity * alphaScale;
    if (effectiveOpacity <= 5e-3) continue;
    const ysScale = s.yAxisId === "right" && yRightScale ? yRightScale : yScale;
    if (s.type === "area") {
      drawnPoints += drawAreaSeries(
        ctx,
        s,
        xScale,
        ysScale,
        plot,
        theme,
        effectiveOpacity,
        dpr,
        labelPlacer,
        endLabels,
        deferredDataLabels
      );
    } else if (s.type === "line") {
      drawnPoints += drawLineSeries(
        ctx,
        s,
        xScale,
        ysScale,
        plot,
        theme,
        effectiveOpacity,
        dpr,
        labelPlacer,
        endLabels,
        deferredDataLabels
      );
    } else if (s.type === "scatter") {
      drawnPoints += drawScatterSeries(
        ctx,
        s,
        xScale,
        ysScale,
        plot,
        theme,
        effectiveOpacity,
        dpr,
        labelPlacer,
        deferredDataLabels
      );
    } else if (s.type === "bar") {
      drawnPoints += drawBarSeries(
        ctx,
        s,
        xScale,
        ysScale,
        plot,
        isHorizontal,
        theme,
        effectiveOpacity,
        dpr,
        labelPlacer,
        deferredDataLabels
      );
    } else if (s.type === "histogram") {
      drawnPoints += drawHistogramSeries(
        ctx,
        s,
        xScale,
        ysScale,
        plot,
        theme,
        effectiveOpacity,
        dpr,
        labelPlacer,
        deferredDataLabels
      );
    } else if (s.type === "boxplot") {
      drawnPoints += drawBoxPlotSeries(ctx, s, xScale, ysScale, plot, isHorizontal, theme, effectiveOpacity, dpr);
    }
  }
  if (plugins && pluginCtx) {
    for (let p = 0; p < plugins.length; p++) {
      if (plugins[p].afterData) {
        ctx.save();
        plugins[p].afterData(pluginCtx);
        ctx.restore();
      }
    }
  }
  renderForegroundAnnotations(
    ctx,
    annotations,
    xScale,
    yScale,
    yRightScale,
    plot,
    theme,
    categories,
    isHorizontal,
    dpr,
    labelPlacer,
    bandLabelsToDraw,
    endLabels,
    topGutterLabels
  );
  for (let i = 0; i < deferredDataLabels.length; i++) {
    ctx.save();
    deferredDataLabels[i]();
    ctx.restore();
  }
  ctx.restore();
  const resolvedPlotBorderColor = typeof plotBorder === "object" ? plotBorder.color ?? theme.plotBorder ?? theme.axisLine : plotBorder === true ? theme.plotBorder ?? theme.axisLine : plotBorder === false ? null : theme.plotBorder ?? null;
  if (resolvedPlotBorderColor) {
    const bw = typeof plotBorder === "object" && plotBorder.width ? plotBorder.width : 1;
    ctx.save();
    ctx.strokeStyle = resolvedPlotBorderColor;
    ctx.lineWidth = crispLineWidth(bw, dpr);
    ctx.strokeRect(
      snapStroke(plot.x, dpr, bw),
      snapStroke(plot.y, dpr, bw),
      snapPixel(plot.width, dpr),
      snapPixel(plot.height, dpr)
    );
    ctx.restore();
  }
  renderAxes(ctx, width, height, dpr, plot, theme, xScale, yScale, yRightScale, xAxis, yAxis, yAxisRight);
  if (endLabels.length > 0) {
    renderEndLabels(ctx, endLabels, width, plot, yRightScale !== null, theme, dpr, labelPlacer);
  }
  if (topGutterLabels.length > 0) {
    renderTopGutterLabels(ctx, topGutterLabels, width, plot, theme, dpr);
  }
  return drawnPoints;
}
function renderTopGutterLabels(ctx, items, canvasWidth, plot, theme, dpr) {
  const gapX = 4;
  const measured = items.map((item) => {
    const fs = item.fontSize ?? Math.max(9.5, theme.fontSize - 0.5);
    const fw = item.fontWeight ?? 600;
    const font = `${fw} ${fs}px ${theme.monoFontFamily}`;
    ctx.font = font;
    const tw = ctx.measureText(item.text).width;
    const bw = snapPixel(tw + 13, dpr);
    const bh = snapPixel(Math.max(17, fs + 7), dpr);
    const clampedX = Math.max(4, Math.min(canvasWidth - bw - 4, item.anchorX - bw * 0.5));
    return { item, font, bw, bh, x: clampedX };
  });
  measured.sort((a, b) => a.item.anchorX - b.item.anchorX);
  const minX = 4;
  const maxRight = canvasWidth - 4;
  for (let i = 1; i < measured.length; i++) {
    const prev = measured[i - 1];
    const cur = measured[i];
    const minLeft = prev.x + prev.bw + gapX;
    if (cur.x < minLeft) {
      const overlap = minLeft - cur.x;
      const prevRoom = i === 1 ? prev.x - minX : prev.x - (measured[i - 2].x + measured[i - 2].bw + gapX);
      const shiftLeft = Math.min(overlap * 0.5, Math.max(0, prevRoom));
      prev.x -= shiftLeft;
      cur.x = prev.x + prev.bw + gapX;
    }
  }
  for (let i = measured.length - 1; i >= 0; i--) {
    const cur = measured[i];
    const limitX = i === measured.length - 1 ? maxRight - cur.bw : measured[i + 1].x - cur.bw - gapX;
    if (cur.x > limitX) cur.x = Math.max(minX, limitX);
  }
  const hairline = crispLineWidth(1, dpr);
  for (let i = 0; i < measured.length; i++) {
    const m = measured[i];
    const { item, font, bw, bh } = m;
    const bx = snapPixel(m.x, dpr);
    const by = snapPixel(Math.max(2, plot.y - bh - 5), dpr);
    const badgeMidX = bx + bw * 0.5;
    ctx.save();
    ctx.font = font;
    if (item.opacity !== void 0 && item.opacity < 1) {
      ctx.globalAlpha = Math.max(0.05, item.opacity);
    }
    if (plot.y - (by + bh) >= 1) {
      ctx.strokeStyle = withAlpha(item.accentColor, 0.65);
      ctx.lineWidth = hairline;
      ctx.beginPath();
      ctx.moveTo(snapStroke(item.anchorX, dpr, 1), snapPixel(plot.y, dpr));
      ctx.lineTo(snapStroke(badgeMidX, dpr, 1), snapPixel(by + bh + 0.5, dpr));
      ctx.stroke();
    }
    drawEditorialBadge(ctx, item.text, bx, by, bw, bh, item.accentColor, theme, dpr, item.textColor);
    ctx.restore();
  }
}
function renderEndLabels(ctx, items, canvasWidth, plot, hasRightAxis, theme, dpr, labelPlacer) {
  const rightGutter = canvasWidth - (plot.x + plot.width);
  const useGutter = !hasRightAxis && rightGutter >= 46;
  const gapY = 3;
  const measured = items.map((item) => {
    const fs = item.fontSize ?? Math.max(9.5, theme.fontSize - 0.5);
    const fw = item.fontWeight ?? 600;
    const font = `${fw} ${fs}px ${theme.monoFontFamily}`;
    ctx.font = font;
    const tw = ctx.measureText(item.text).width;
    const bw = snapPixel(tw + 13, dpr);
    const bh = snapPixel(Math.max(17, fs + 7), dpr);
    const clampedY = Math.max(plot.y + 1, Math.min(plot.y + plot.height - bh - 1, item.anchorY - bh * 0.5));
    return { item, font, bw, bh, y: clampedY };
  });
  measured.sort((a, b) => a.item.anchorY - b.item.anchorY);
  const minY = plot.y + 1;
  const maxBottom = plot.y + plot.height - 1;
  for (let i = 1; i < measured.length; i++) {
    const prev = measured[i - 1];
    const cur = measured[i];
    const minTop = prev.y + prev.bh + gapY;
    if (cur.y < minTop) {
      const overlap = minTop - cur.y;
      const prevRoom = i === 1 ? prev.y - minY : prev.y - (measured[i - 2].y + measured[i - 2].bh + gapY);
      const lift = Math.min(overlap * 0.5, Math.max(0, prevRoom));
      prev.y -= lift;
      cur.y = prev.y + prev.bh + gapY;
    }
  }
  for (let i = measured.length - 1; i >= 0; i--) {
    const cur = measured[i];
    const limitY = i === measured.length - 1 ? maxBottom - cur.bh : measured[i + 1].y - cur.bh - gapY;
    if (cur.y > limitY) cur.y = Math.max(minY, limitY);
  }
  const hairline = crispLineWidth(1, dpr);
  for (let i = 0; i < measured.length; i++) {
    const m = measured[i];
    const { item, font, bw, bh } = m;
    ctx.save();
    ctx.font = font;
    if (item.opacity !== void 0 && item.opacity < 1) {
      ctx.globalAlpha = Math.max(0.05, item.opacity);
    }
    let bx;
    let by = m.y;
    if (useGutter) {
      bx = snapPixel(Math.min(canvasWidth - bw - 2, plot.x + plot.width + 7), dpr);
      labelPlacer.reserve({ x: bx, y: by, width: bw, height: bh });
    } else {
      const prefX = snapPixel(Math.max(plot.x + 4, plot.x + plot.width - bw - 6), dpr);
      const placed = labelPlacer.place(
        { x: prefX, y: by, width: bw, height: bh },
        {
          mode: "dodge",
          bounds: { x: plot.x + 4, y: plot.y + 2, width: plot.width - 8, height: plot.height - 4 },
          stepY: bh + gapY
        }
      );
      if (!placed.placed) {
        ctx.restore();
        continue;
      }
      bx = placed.x;
      by = placed.y;
    }
    const badgeMidY = by + bh * 0.5;
    if (useGutter) {
      const startX = snapPixel(Math.min(plot.x + plot.width, item.anchorX + 1.5), dpr);
      const endX = snapPixel(bx - 1, dpr);
      if (endX > startX + 1) {
        ctx.strokeStyle = withAlpha(item.accentColor, 0.55);
        ctx.lineWidth = hairline;
        ctx.beginPath();
        ctx.moveTo(startX, snapStroke(item.anchorY, dpr, 1));
        ctx.lineTo(endX, snapStroke(badgeMidY, dpr, 1));
        ctx.stroke();
      }
    } else if (Math.abs(badgeMidY - item.anchorY) > 6) {
      ctx.strokeStyle = withAlpha(item.accentColor, 0.5);
      ctx.lineWidth = hairline;
      ctx.beginPath();
      ctx.moveTo(snapPixel(item.anchorX, dpr), snapPixel(item.anchorY, dpr));
      ctx.lineTo(snapPixel(bx + bw, dpr), snapPixel(badgeMidY, dpr));
      ctx.stroke();
    }
    drawEditorialBadge(ctx, item.text, bx, by, bw, bh, item.accentColor, theme, dpr, item.textColor);
    ctx.restore();
  }
}
function selectLineIndices(s, xScale, plot, decimation) {
  const n = s.pointCount;
  if (n === 0) return new Int32Array(0);
  if (!s.isMonotonicX) {
    const all = new Int32Array(n);
    for (let i = 0; i < n; i++) all[i] = i;
    return all;
  }
  const dMin = Math.min(xScale.domain[0], xScale.domain[1]);
  const dMax = Math.max(xScale.domain[0], xScale.domain[1]);
  const [start, end] = sliceVisibleRange(s.xs, dMin, dMax, n);
  if (start > end) return new Int32Array(0);
  if (decimation === "none") {
    const len = end - start + 1;
    const arr = new Int32Array(len);
    for (let i = 0; i < len; i++) arr[i] = start + i;
    return arr;
  }
  if (decimation === "lttb") {
    return decimateLTTB(s.xs, s.ys, start, end, Math.max(64, Math.floor(plot.width * 1.5)));
  }
  const xTransform = xScale.type === "log" ? (x) => Math.log(x > 0 ? x : Math.max(1e-6, dMin * 0.5)) : xScale.type === "symlog" ? (x) => Math.asinh(x / (xScale.constant || 1)) : void 0;
  return decimateM4(s.xs, s.ys, start, end, plot.width, dMin, dMax, xTransform);
}
function resolveCollisionMode(cfg, fallback = "hide") {
  if (!cfg.collision || cfg.collision === "auto") return fallback;
  return cfg.collision;
}
function drawStyledDataLabel(ctx, text, centerX, centerY, tw, th, dlCfg, fillColor, theme, dpr, allowHalo = true) {
  if (dlCfg.background) {
    const bgColor = typeof dlCfg.background === "string" ? dlCfg.background : theme.tooltipBackground;
    const bw = snapPixel(tw + 8, dpr);
    const bh = snapPixel(th + 4, dpr);
    const bx = snapPixel(centerX - bw * 0.5, dpr);
    const by = snapPixel(centerY - bh * 0.5, dpr);
    ctx.fillStyle = bgColor;
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = theme.gridLine;
    ctx.lineWidth = crispLineWidth(1, dpr);
    ctx.strokeRect(snapStroke(bx, dpr, 1), snapStroke(by, dpr, 1), bw, bh);
    ctx.fillStyle = fillColor;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, snapPixel(centerX, dpr), snapPixel(centerY, dpr));
    return;
  }
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (allowHalo && dlCfg.halo !== false) {
    const haloColor = typeof dlCfg.halo === "string" ? dlCfg.halo : theme.plotBackground;
    drawHaloText(ctx, text, snapPixel(centerX, dpr), snapPixel(centerY, dpr), fillColor, haloColor, 3.2);
  } else {
    ctx.fillStyle = fillColor;
    ctx.fillText(text, snapPixel(centerX, dpr), snapPixel(centerY, dpr));
  }
}
function drawLineSeries(ctx, s, xScale, yScale, plot, theme, opacity, dpr, labelPlacer, endLabels, deferredDataLabels) {
  const cfg = s.config;
  const indices = selectLineIndices(s, xScale, plot, cfg.decimation ?? "m4");
  if (indices.length === 0) return 0;
  const curve = cfg.curve ?? "linear";
  const tension = cfg.curveTension ?? 0.5;
  const connectNulls = cfg.connectNulls ?? false;
  const lineWidth = s.lineWidthOverride ?? cfg.lineWidth ?? 2;
  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  if (s.rawYs && typeof cfg.smooth === "object" && cfg.smooth.showRaw) {
    const rawOp = (cfg.smooth.rawOpacity ?? 0.24) * opacity;
    ctx.strokeStyle = withAlpha(s.color, rawOp);
    ctx.lineWidth = Math.max(1, lineWidth * 0.72);
    ctx.beginPath();
    let rStarted = false;
    for (let k = 0; k < indices.length; k++) {
      const i = indices[k];
      const rx = s.xs[i];
      const ry = s.rawYs[i];
      if (!Number.isFinite(rx) || !Number.isFinite(ry)) {
        if (!connectNulls) rStarted = false;
        continue;
      }
      const px = xScale.forward(rx);
      const py = yScale.forward(ry);
      if (!rStarted) {
        ctx.moveTo(px, py);
        rStarted = true;
      } else {
        ctx.lineTo(px, py);
      }
    }
    ctx.stroke();
  }
  ctx.strokeStyle = withAlpha(s.color, opacity);
  ctx.lineWidth = lineWidth;
  if (cfg.lineDash && cfg.lineDash.length > 0) {
    ctx.setLineDash([...cfg.lineDash]);
  }
  const segX = new Float64Array(indices.length);
  const segY = new Float64Array(indices.length);
  let segLen = 0;
  let drawn = 0;
  ctx.beginPath();
  const flushSegment = () => {
    if (segLen >= 2) {
      traceCurveSegment(ctx, segX, segY, segLen, curve, true, tension);
    } else if (segLen === 1) {
      ctx.moveTo(segX[0] - 0.5, segY[0]);
      ctx.lineTo(segX[0] + 0.5, segY[0]);
    }
    segLen = 0;
  };
  for (let k = 0; k < indices.length; k++) {
    const i = indices[k];
    const x = s.xs[i];
    const y = s.ys[i];
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      if (!connectNulls) flushSegment();
      continue;
    }
    segX[segLen] = xScale.forward(x);
    segY[segLen] = yScale.forward(y);
    segLen++;
    drawn++;
  }
  flushSegment();
  ctx.stroke();
  if (cfg.showPoints && indices.length <= 4e3) {
    const baseR = cfg.pointRadius ?? 3;
    const shape = cfg.pointShape ?? "circle";
    ctx.setLineDash([]);
    for (let k = 0; k < indices.length; k++) {
      const i = indices[k];
      const x = s.xs[i];
      const y = s.ys[i];
      if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
      const styled = cfg.itemStyler ? cfg.itemStyler({
        x,
        y,
        value: y,
        index: i,
        seriesId: s.id,
        seriesName: s.name,
        defaultColor: s.pointColors?.[i] ?? s.color,
        meta: s.metas?.[i]
      }) : void 0;
      const ptColor = styled?.color ?? s.pointColors?.[i] ?? s.color;
      const ptOp = (styled?.opacity ?? 1) * opacity;
      const ptShape = styled?.shape ?? s.pointShapes?.[i] ?? shape;
      const r = styled?.pointRadius ?? baseR;
      const fill = cfg.pointFillColor ?? ptColor;
      const stroke = styled?.strokeColor ?? cfg.pointStrokeColor;
      const sw = styled?.strokeWidth ?? cfg.pointStrokeWidth ?? 1.5;
      drawMarkerShape(ctx, xScale.forward(x), yScale.forward(y), r, ptShape);
      if (ptShape === "cross") {
        ctx.strokeStyle = withAlpha(stroke ?? ptColor, ptOp);
        ctx.lineWidth = crispLineWidth(sw, dpr);
        ctx.stroke();
      } else {
        ctx.fillStyle = withAlpha(fill, ptOp);
        ctx.fill();
        if (stroke) {
          ctx.strokeStyle = withAlpha(stroke, ptOp);
          ctx.lineWidth = crispLineWidth(sw, dpr);
          ctx.stroke();
        }
      }
    }
  }
  const dlCfg = resolveDataLabelConfig(cfg.dataLabels);
  if (dlCfg) {
    const pos = dlCfg.position ?? (indices.length > 24 ? "end" : "top");
    const fontSize = dlCfg.fontSize ?? Math.max(9.5, theme.fontSize - 1);
    const fontWeight = dlCfg.fontWeight ?? 600;
    const offset = dlCfg.offset ?? 7;
    if (pos === "end") {
      for (let k = indices.length - 1; k >= 0; k--) {
        const i = indices[k];
        const x = s.xs[i];
        const y = s.ys[i];
        if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
        const px = xScale.forward(x);
        const py = yScale.forward(y);
        if (px < plot.x - 1 || px > plot.x + plot.width + 1) continue;
        if (py < plot.y - 4 || py > plot.y + plot.height + 4) continue;
        const text = formatDataLabelText(s, dlCfg, {
          x,
          y,
          value: y,
          index: i,
          seriesId: s.id,
          seriesName: s.name,
          meta: s.metas?.[i]
        });
        endLabels.push({
          anchorX: px,
          anchorY: py,
          text,
          accentColor: s.color,
          textColor: dlCfg.color,
          fontSize,
          fontWeight,
          opacity
        });
        break;
      }
    } else if (indices.length <= 120) {
      const items = [];
      for (let k = 0; k < indices.length; k++) {
        const i = indices[k];
        const x = s.xs[i];
        const y = s.ys[i];
        if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
        const px = xScale.forward(x);
        const py = yScale.forward(y);
        if (px < plot.x || px > plot.x + plot.width || py < plot.y || py > plot.y + plot.height) continue;
        items.push({
          px,
          py,
          text: formatDataLabelText(s, dlCfg, {
            x,
            y,
            value: y,
            index: i,
            seriesId: s.id,
            seriesName: s.name,
            meta: s.metas?.[i]
          })
        });
      }
      if (items.length > 0) {
        const mode = resolveCollisionMode(dlCfg, "hide");
        const plotBounds = { x: plot.x + 2, y: plot.y + 2, width: plot.width - 4, height: plot.height - 4 };
        deferredDataLabels.push(() => {
          ctx.setLineDash([]);
          ctx.font = `${fontWeight} ${fontSize}px ${theme.monoFontFamily}`;
          const fill = withAlpha(dlCfg.color ?? theme.text, opacity);
          const th = fontSize + 2;
          for (let k = 0; k < items.length; k++) {
            const it = items[k];
            const tw = ctx.measureText(it.text).width;
            const prefY = pos === "bottom" ? it.py + offset : it.py - offset - th;
            const placed = labelPlacer.place(
              { x: it.px - tw * 0.5, y: prefY, width: tw, height: th },
              { mode, bounds: plotBounds, padX: 5, padY: 3 }
            );
            if (!placed.placed) continue;
            drawStyledDataLabel(
              ctx,
              it.text,
              placed.x + tw * 0.5,
              placed.y + th * 0.5,
              tw,
              th,
              dlCfg,
              fill,
              theme,
              dpr,
              true
            );
          }
        });
      }
    }
  }
  ctx.restore();
  return drawn;
}
function drawAreaSeries(ctx, s, xScale, yScale, plot, theme, opacity, dpr, labelPlacer, endLabels, deferredDataLabels) {
  const cfg = s.config;
  const indices = selectLineIndices(s, xScale, plot, cfg.decimation ?? "m4");
  if (indices.length === 0) return 0;
  const curve = cfg.curve ?? "linear";
  const tension = cfg.curveTension ?? 0.5;
  const reverseCurve = reverseCurveType(curve);
  const connectNulls = cfg.connectNulls ?? false;
  const fillOpacity = (cfg.fillOpacity ?? 0.25) * opacity;
  const isRangeBand = s.isRangeArea === true;
  const defaultLW = isRangeBand ? 0 : 2;
  const lineWidth = s.lineWidthOverride ?? cfg.lineWidth ?? defaultLW;
  const strokeEdge = cfg.strokeEdge ?? (isRangeBand ? lineWidth > 0 ? "both" : "none" : "top");
  const useGradient = cfg.gradient !== void 0 ? cfg.gradient !== false : !isRangeBand;
  let basePixelY;
  if (typeof cfg.baseline === "number") {
    basePixelY = yScale.forward(cfg.baseline);
  } else if (cfg.baseline === "min") {
    basePixelY = plot.y + plot.height;
  } else {
    basePixelY = Math.max(plot.y, Math.min(plot.y + plot.height, yScale.forward(0)));
  }
  ctx.save();
  let fillStyle = withAlpha(s.color, fillOpacity);
  if (useGradient) {
    const gradObj = typeof cfg.gradient === "object" ? cfg.gradient : null;
    const fromColor = gradObj?.fromColor ?? s.color;
    const toColor = gradObj?.toColor ?? s.color;
    const fromOp = gradObj?.fromOpacity !== void 0 ? gradObj.fromOpacity * opacity : Math.min(1, fillOpacity * 1.45);
    const toOp = gradObj?.toOpacity !== void 0 ? gradObj.toOpacity * opacity : Math.max(0.02, fillOpacity * 0.12);
    const grad = ctx.createLinearGradient(0, plot.y, 0, plot.y + plot.height);
    grad.addColorStop(0, withAlpha(fromColor, fromOp));
    grad.addColorStop(1, withAlpha(toColor, toOp));
    fillStyle = grad;
  }
  const segX = new Float64Array(indices.length);
  const segY = new Float64Array(indices.length);
  const segY0 = new Float64Array(indices.length);
  let segLen = 0;
  let drawn = 0;
  const flushSegment = () => {
    if (segLen < 2) {
      segLen = 0;
      return;
    }
    ctx.beginPath();
    traceCurveSegment(ctx, segX, segY, segLen, curve, true, tension);
    if (s.y0s) {
      const revX = new Float64Array(segLen);
      const revY = new Float64Array(segLen);
      for (let j = 0; j < segLen; j++) {
        revX[j] = segX[segLen - 1 - j];
        revY[j] = segY0[segLen - 1 - j];
      }
      traceCurveSegment(ctx, revX, revY, segLen, reverseCurve, false, tension);
    } else {
      ctx.lineTo(segX[segLen - 1], basePixelY);
      ctx.lineTo(segX[0], basePixelY);
    }
    ctx.closePath();
    ctx.fillStyle = fillStyle;
    ctx.fill();
    if (lineWidth > 0 && strokeEdge !== "none") {
      ctx.strokeStyle = withAlpha(s.color, opacity);
      ctx.lineWidth = lineWidth;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      if (cfg.lineDash && cfg.lineDash.length > 0) ctx.setLineDash([...cfg.lineDash]);
      ctx.beginPath();
      traceCurveSegment(ctx, segX, segY, segLen, curve, true, tension);
      if (strokeEdge === "both" && s.y0s) {
        traceCurveSegment(ctx, segX, segY0, segLen, curve, true, tension);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }
    segLen = 0;
  };
  for (let k = 0; k < indices.length; k++) {
    const i = indices[k];
    const x = s.xs[i];
    const y = s.ys[i];
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      if (!connectNulls) flushSegment();
      continue;
    }
    segX[segLen] = xScale.forward(x);
    segY[segLen] = yScale.forward(y);
    const y0v = s.y0s && i < s.y0s.length ? s.y0s[i] : NaN;
    segY0[segLen] = Number.isFinite(y0v) ? yScale.forward(y0v) : basePixelY;
    segLen++;
    drawn++;
  }
  flushSegment();
  if (cfg.showPoints && indices.length <= 4e3) {
    const baseR = cfg.pointRadius ?? 3;
    const shape = cfg.pointShape ?? "circle";
    for (let k = 0; k < indices.length; k++) {
      const i = indices[k];
      const x = s.xs[i];
      const y = s.ys[i];
      if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
      const styled = cfg.itemStyler ? cfg.itemStyler({
        x,
        y,
        value: y,
        index: i,
        seriesId: s.id,
        seriesName: s.name,
        defaultColor: s.pointColors?.[i] ?? s.color,
        meta: s.metas?.[i]
      }) : void 0;
      const ptColor = styled?.color ?? s.pointColors?.[i] ?? s.color;
      const ptOp = (styled?.opacity ?? 1) * opacity;
      const ptShape = styled?.shape ?? s.pointShapes?.[i] ?? shape;
      const r = styled?.pointRadius ?? baseR;
      const fill = cfg.pointFillColor ?? ptColor;
      const stroke = styled?.strokeColor ?? cfg.pointStrokeColor;
      const sw = styled?.strokeWidth ?? cfg.pointStrokeWidth ?? 1.5;
      drawMarkerShape(ctx, xScale.forward(x), yScale.forward(y), r, ptShape);
      if (ptShape === "cross") {
        ctx.strokeStyle = withAlpha(stroke ?? ptColor, ptOp);
        ctx.lineWidth = crispLineWidth(sw, dpr);
        ctx.stroke();
      } else {
        ctx.fillStyle = withAlpha(fill, ptOp);
        ctx.fill();
        if (stroke) {
          ctx.strokeStyle = withAlpha(stroke, ptOp);
          ctx.lineWidth = crispLineWidth(sw, dpr);
          ctx.stroke();
        }
      }
    }
  }
  const dlCfg = resolveDataLabelConfig(cfg.dataLabels);
  if (dlCfg) {
    const pos = dlCfg.position ?? (indices.length > 24 ? "end" : "top");
    const fontSize = dlCfg.fontSize ?? Math.max(9.5, theme.fontSize - 1);
    const fontWeight = dlCfg.fontWeight ?? 600;
    const offset = dlCfg.offset ?? 6;
    if (pos === "end") {
      for (let k = indices.length - 1; k >= 0; k--) {
        const i = indices[k];
        const x = s.xs[i];
        const y = s.ys[i];
        if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
        const px = xScale.forward(x);
        const py = yScale.forward(y);
        if (px < plot.x - 1 || px > plot.x + plot.width + 1) continue;
        if (py < plot.y - 4 || py > plot.y + plot.height + 4) continue;
        const rawVal = s.y0s && i < s.y0s.length && Number.isFinite(s.y0s[i]) ? y - s.y0s[i] : y;
        const text = formatDataLabelText(s, dlCfg, {
          x,
          y,
          value: rawVal,
          index: i,
          seriesId: s.id,
          seriesName: s.name,
          percent: s.isPercentStacked ? rawVal : void 0,
          meta: s.metas?.[i]
        });
        endLabels.push({
          anchorX: px,
          anchorY: py,
          text,
          accentColor: s.color,
          textColor: dlCfg.color,
          fontSize,
          fontWeight,
          opacity
        });
        break;
      }
    } else if (indices.length <= 120) {
      const items = [];
      for (let k = 0; k < indices.length; k++) {
        const i = indices[k];
        const x = s.xs[i];
        const y = s.ys[i];
        if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
        const px = xScale.forward(x);
        const py = yScale.forward(y);
        if (px < plot.x || px > plot.x + plot.width || py < plot.y || py > plot.y + plot.height) continue;
        const rawVal = s.y0s && i < s.y0s.length && Number.isFinite(s.y0s[i]) ? y - s.y0s[i] : y;
        items.push({
          px,
          py,
          text: formatDataLabelText(s, dlCfg, {
            x,
            y,
            value: rawVal,
            index: i,
            seriesId: s.id,
            seriesName: s.name,
            percent: s.isPercentStacked ? rawVal : void 0,
            meta: s.metas?.[i]
          })
        });
      }
      if (items.length > 0) {
        const mode = resolveCollisionMode(dlCfg, "hide");
        const plotBounds = { x: plot.x + 2, y: plot.y + 2, width: plot.width - 4, height: plot.height - 4 };
        deferredDataLabels.push(() => {
          ctx.setLineDash([]);
          ctx.font = `${fontWeight} ${fontSize}px ${theme.monoFontFamily}`;
          const fill = withAlpha(dlCfg.color ?? theme.text, opacity);
          const th = fontSize + 2;
          for (let k = 0; k < items.length; k++) {
            const it = items[k];
            const tw = ctx.measureText(it.text).width;
            const prefY = pos === "bottom" ? it.py + offset : it.py - offset - th;
            const placed = labelPlacer.place(
              { x: it.px - tw * 0.5, y: prefY, width: tw, height: th },
              { mode, bounds: plotBounds, padX: 5, padY: 3 }
            );
            if (!placed.placed) continue;
            drawStyledDataLabel(
              ctx,
              it.text,
              placed.x + tw * 0.5,
              placed.y + th * 0.5,
              tw,
              th,
              dlCfg,
              fill,
              theme,
              dpr,
              true
            );
          }
        });
      }
    }
  }
  ctx.restore();
  return drawn;
}
function drawScatterSeries(ctx, s, xScale, yScale, plot, theme, opacity, dpr, labelPlacer, deferredDataLabels) {
  const cfg = s.config;
  const defaultR = cfg.pointRadius ?? 4;
  const shape = cfg.shape ?? "circle";
  const clampCfg = resolveClampOutliersConfig(cfg.clampOutliers);
  const xs = s.xs;
  const ys = s.ys;
  const sizes = s.sizes;
  const colors = s.pointColors;
  const pointShapes = s.pointShapes;
  const n = s.pointCount;
  const dlCfg = resolveDataLabelConfig(cfg.dataLabels);
  let minSz = Infinity;
  let maxSz = -Infinity;
  if (sizes && cfg.sizeRange) {
    for (let i = 0; i < n; i++) {
      const sv = sizes[i];
      if (Number.isFinite(sv)) {
        if (sv < minSz) minSz = sv;
        if (sv > maxSz) maxSz = sv;
      }
    }
  }
  const szSpan = maxSz - minSz || 1;
  ctx.save();
  const baseFill = withAlpha(s.color, opacity);
  ctx.fillStyle = baseFill;
  if (cfg.strokeColor) {
    ctx.strokeStyle = withAlpha(cfg.strokeColor, opacity);
    ctx.lineWidth = cfg.strokeWidth ?? 1;
  } else if (shape === "cross") {
    ctx.strokeStyle = baseFill;
    ctx.lineWidth = 1.6;
  }
  let drawn = 0;
  const minPx = plot.x - 16;
  const maxPx = plot.x + plot.width + 16;
  const minPy = plot.y - 16;
  const maxPy = plot.y + plot.height + 16;
  if (shape === "circle" && !sizes && !colors && !pointShapes && !cfg.strokeColor && !cfg.itemStyler && !dlCfg && !clampCfg) {
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const x = xs[i];
      const y = ys[i];
      if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
      const px = xScale.forward(x);
      const py = yScale.forward(y);
      if (px < minPx || px > maxPx || py < minPy || py > maxPy) continue;
      ctx.moveTo(px + defaultR, py);
      ctx.arc(px, py, defaultR, 0, Math.PI * 2);
      drawn++;
    }
    ctx.fill();
    ctx.restore();
    return drawn;
  }
  const labelCoords = [];
  for (let i = 0; i < n; i++) {
    const x = xs[i];
    const y = ys[i];
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    const rawPx = xScale.forward(x);
    const rawPy = yScale.forward(y);
    let px = rawPx;
    let py = rawPy;
    let isClamped = false;
    if (clampCfg) {
      const proj = projectScatterPoint(rawPx, rawPy, plot, clampCfg);
      px = proj.px;
      py = proj.py;
      isClamped = proj.clamped;
    } else if (rawPx < minPx || rawPx > maxPx || rawPy < minPy || rawPy > maxPy) {
      continue;
    }
    let r = defaultR;
    if (sizes && i < sizes.length && Number.isFinite(sizes[i])) {
      if (cfg.sizeRange) {
        const t = (sizes[i] - minSz) / szSpan;
        r = cfg.sizeRange[0] + t * (cfg.sizeRange[1] - cfg.sizeRange[0]);
      } else {
        r = Math.max(1.5, sizes[i]);
      }
    }
    const baseColor = colors?.[i] ?? s.color;
    const styled = cfg.itemStyler ? cfg.itemStyler({
      x,
      y,
      value: y,
      index: i,
      seriesId: s.id,
      seriesName: s.name,
      defaultColor: baseColor,
      meta: s.metas?.[i]
    }) : void 0;
    const ptShape = isClamped ? styled?.shape ?? clampCfg.shape : styled?.shape ?? pointShapes?.[i] ?? shape;
    if (styled?.pointRadius !== void 0) {
      r = styled.pointRadius;
    } else if (isClamped && clampCfg.pointRadius !== void 0) {
      r = clampCfg.pointRadius;
    }
    const ptOp = (styled?.opacity ?? 1) * opacity;
    const fillBase = styled?.color ?? (isClamped && clampCfg.color ? clampCfg.color : baseColor);
    const ptColor = withAlpha(fillBase, ptOp);
    const strokeC = styled?.strokeColor ?? (isClamped && clampCfg.strokeColor ? clampCfg.strokeColor : cfg.strokeColor);
    const strokeW = styled?.strokeWidth ?? (isClamped && clampCfg.strokeWidth !== void 0 ? clampCfg.strokeWidth : cfg.strokeWidth ?? 1);
    ctx.fillStyle = ptColor;
    if (ptShape === "cross") {
      ctx.strokeStyle = strokeC ? withAlpha(strokeC, ptOp) : ptColor;
      ctx.lineWidth = strokeW || 1.6;
    } else if (strokeC) {
      ctx.strokeStyle = withAlpha(strokeC, ptOp);
      ctx.lineWidth = strokeW;
    }
    drawMarkerShape(ctx, px, py, r, ptShape);
    if (ptShape === "cross") {
      ctx.stroke();
    } else {
      ctx.fill();
      if (strokeC) ctx.stroke();
    }
    if (dlCfg && labelCoords.length < 100) {
      labelCoords.push({ px, py, r, idx: i, x, y });
    }
    drawn++;
  }
  if (dlCfg && labelCoords.length > 0) {
    const fontSize = dlCfg.fontSize ?? Math.max(9.5, theme.fontSize - 1);
    const fontWeight = dlCfg.fontWeight ?? 500;
    const offset = dlCfg.offset ?? 4;
    const mode = resolveCollisionMode(dlCfg, "hide");
    const plotBounds = { x: plot.x + 2, y: plot.y + 2, width: plot.width - 4, height: plot.height - 4 };
    deferredDataLabels.push(() => {
      ctx.setLineDash([]);
      ctx.font = `${fontWeight} ${fontSize}px ${theme.monoFontFamily}`;
      const fill = withAlpha(dlCfg.color ?? theme.text, opacity);
      const th = fontSize + 2;
      for (let i = 0; i < labelCoords.length; i++) {
        const lc = labelCoords[i];
        const text = formatDataLabelText(s, dlCfg, {
          x: lc.x,
          y: lc.y,
          value: lc.y,
          index: lc.idx,
          seriesId: s.id,
          seriesName: s.name,
          meta: s.metas?.[lc.idx]
        });
        const tw = ctx.measureText(text).width;
        const placed = labelPlacer.place(
          { x: lc.px - tw * 0.5, y: lc.py - lc.r - offset - th, width: tw, height: th },
          { mode, bounds: plotBounds, padX: 4, padY: 2 }
        );
        if (!placed.placed) continue;
        drawStyledDataLabel(
          ctx,
          text,
          placed.x + tw * 0.5,
          placed.y + th * 0.5,
          tw,
          th,
          dlCfg,
          fill,
          theme,
          dpr,
          true
        );
      }
    });
  }
  ctx.restore();
  return drawn;
}
function drawBarSeries(ctx, s, xScale, yScale, plot, isHorizontal, theme, opacity, dpr, labelPlacer, deferredDataLabels) {
  if (!s.bars || s.bars.length === 0) return 0;
  const cfg = s.config;
  const pad = cfg.barPadding ?? 0.16;
  const radius = cfg.borderRadius ?? 0;
  const catScale = isHorizontal ? yScale : xScale;
  const valScale = isHorizontal ? xScale : yScale;
  const bandPx = catScale.bandwidth ? catScale.bandwidth() : Math.max(12, (isHorizontal ? plot.height : plot.width) / Math.max(1, s.bars.length) * 0.72);
  const dlCfg = resolveDataLabelConfig(cfg.dataLabels);
  const baseFill = withAlpha(s.color, opacity);
  ctx.save();
  let drawn = 0;
  const labelQueue = [];
  for (let i = 0; i < s.bars.length; i++) {
    const bar = s.bars[i];
    if (bar.y0 === bar.y1) continue;
    const slotW = cfg.barWidth ? Math.min(cfg.barWidth, bandPx / Math.max(1, bar.groupCount)) : Math.max(2, bandPx / Math.max(1, bar.groupCount) * (1 - pad));
    const groupOffset = (bar.groupIndex - (bar.groupCount - 1) / 2) * (bandPx / Math.max(1, bar.groupCount));
    const centerCat = catScale.forward(bar.x) + groupOffset;
    const p0 = valScale.forward(bar.y0);
    const p1 = valScale.forward(bar.y1);
    let rx;
    let ry;
    let rw;
    let rh;
    let mode;
    if (isHorizontal) {
      const xLeft = snapPixel(Math.min(p0, p1), dpr);
      const xRight = snapPixel(Math.max(p0, p1), dpr);
      const yTop = snapPixel(centerCat - slotW * 0.5, dpr);
      const yBot = snapPixel(centerCat + slotW * 0.5, dpr);
      rx = xLeft;
      rw = Math.max(1 / dpr, xRight - xLeft);
      ry = yTop;
      rh = Math.max(1 / dpr, yBot - yTop);
      mode = cfg.stackGroup ? "all" : bar.rawValue >= 0 ? "right" : "left";
    } else {
      const xLeft = snapPixel(centerCat - slotW * 0.5, dpr);
      const xRight = snapPixel(centerCat + slotW * 0.5, dpr);
      const yTop = snapPixel(Math.min(p0, p1), dpr);
      const yBot = snapPixel(Math.max(p0, p1), dpr);
      rx = xLeft;
      rw = Math.max(1 / dpr, xRight - xLeft);
      ry = yTop;
      rh = Math.max(1 / dpr, yBot - yTop);
      mode = cfg.stackGroup ? "all" : bar.rawValue >= 0 ? "top" : "bottom";
    }
    const ptColor = s.pointColors?.[bar.index] ?? s.color;
    const styled = cfg.itemStyler ? cfg.itemStyler({
      x: bar.x,
      y: bar.y1,
      value: bar.rawValue,
      index: bar.index,
      seriesId: s.id,
      seriesName: s.name,
      category: bar.category,
      defaultColor: ptColor,
      meta: bar.meta
    }) : void 0;
    const barOp = (styled?.opacity ?? 1) * opacity;
    ctx.fillStyle = styled?.color || s.pointColors?.[bar.index] ? withAlpha(styled?.color ?? ptColor, barOp) : baseFill;
    const strokeC = styled?.strokeColor ?? cfg.strokeColor;
    const strokeW = styled?.strokeWidth ?? cfg.strokeWidth ?? 1;
    drawRoundedRect(ctx, rx, ry, rw, rh, cfg.stackGroup ? Math.min(radius, 0) : radius, mode);
    ctx.fill();
    if (strokeC) {
      ctx.strokeStyle = withAlpha(strokeC, barOp);
      ctx.lineWidth = crispLineWidth(strokeW, dpr);
      ctx.stroke();
    }
    if (dlCfg) {
      labelQueue.push({ bar, rx, ry, rw, rh });
    }
    drawn++;
  }
  if (dlCfg && labelQueue.length > 0) {
    const pos = dlCfg.position ?? (cfg.stackGroup ? "inside" : "auto");
    const fontSize = dlCfg.fontSize ?? Math.max(9.5, theme.fontSize - 1);
    const fontWeight = dlCfg.fontWeight ?? 600;
    const offset = dlCfg.offset ?? 5;
    const minSize = dlCfg.minSize ?? 18;
    const mode = resolveCollisionMode(dlCfg, "hide");
    const plotBounds = { x: plot.x + 2, y: plot.y + 2, width: plot.width - 4, height: plot.height - 4 };
    deferredDataLabels.push(() => {
      ctx.setLineDash([]);
      ctx.font = `${fontWeight} ${fontSize}px ${theme.monoFontFamily}`;
      const th = fontSize + 2;
      for (let i = 0; i < labelQueue.length; i++) {
        const { bar, rx, ry, rw, rh } = labelQueue[i];
        const pct = s.isPercentStacked ? Math.abs(bar.y1 - bar.y0) : void 0;
        const text = formatDataLabelText(s, dlCfg, {
          x: bar.x,
          y: bar.y1,
          value: bar.rawValue,
          index: bar.index,
          seriesId: s.id,
          seriesName: s.name,
          category: bar.category,
          percent: pct,
          meta: bar.meta
        });
        const tw = ctx.measureText(text).width;
        const isInside = pos === "inside" || pos === "center";
        if (isInside) {
          if ((isHorizontal ? rw : rh) < minSize) continue;
          if (tw > rw - 4 && !isHorizontal) continue;
          const cx = rx + rw * 0.5;
          const cy = ry + rh * 0.5;
          const placed = labelPlacer.place(
            { x: cx - tw * 0.5, y: cy - th * 0.5, width: tw, height: th },
            { mode, padX: 2, padY: 1 }
          );
          if (!placed.placed) continue;
          drawStyledDataLabel(
            ctx,
            text,
            placed.x + tw * 0.5,
            placed.y + th * 0.5,
            tw,
            th,
            dlCfg,
            withAlpha(dlCfg.color ?? "#ffffff", opacity),
            theme,
            dpr,
            false
          );
        } else if (isHorizontal) {
          const isPos = bar.rawValue >= 0;
          const tx = isPos ? rx + rw + offset : rx - offset;
          const fitsOutside = isPos ? tx + tw <= plot.x + plot.width - 2 : tx - tw >= plot.x + 2;
          const cy = ry + rh * 0.5;
          if (fitsOutside) {
            const bx = isPos ? tx : tx - tw;
            const placed = labelPlacer.place(
              { x: bx, y: cy - th * 0.5, width: tw, height: th },
              { mode, bounds: plotBounds, padX: 3, padY: 2 }
            );
            if (!placed.placed) continue;
            drawStyledDataLabel(
              ctx,
              text,
              placed.x + tw * 0.5,
              placed.y + th * 0.5,
              tw,
              th,
              dlCfg,
              withAlpha(dlCfg.color ?? theme.text, opacity),
              theme,
              dpr,
              true
            );
          } else if (rw > tw + 8) {
            const bx = isPos ? rx + rw - offset - tw : rx + offset;
            const placed = labelPlacer.place(
              { x: bx, y: cy - th * 0.5, width: tw, height: th },
              { mode, padX: 2, padY: 1 }
            );
            if (!placed.placed) continue;
            drawStyledDataLabel(
              ctx,
              text,
              placed.x + tw * 0.5,
              placed.y + th * 0.5,
              tw,
              th,
              dlCfg,
              withAlpha(dlCfg.color ?? "#ffffff", opacity),
              theme,
              dpr,
              false
            );
          }
        } else {
          const cx = rx + rw * 0.5;
          const prefY = bar.rawValue >= 0 ? Math.max(plot.y + 2, ry - offset - th) : Math.min(plot.y + plot.height - th - 2, ry + rh + offset);
          const placed = labelPlacer.place(
            { x: cx - tw * 0.5, y: prefY, width: tw, height: th },
            { mode, bounds: plotBounds, padX: 3, padY: 2 }
          );
          if (!placed.placed) continue;
          drawStyledDataLabel(
            ctx,
            text,
            placed.x + tw * 0.5,
            placed.y + th * 0.5,
            tw,
            th,
            dlCfg,
            withAlpha(dlCfg.color ?? theme.text, opacity),
            theme,
            dpr,
            true
          );
        }
      }
    });
  }
  ctx.restore();
  return drawn;
}
function drawHistogramSeries(ctx, s, xScale, yScale, plot, theme, opacity, dpr, labelPlacer, deferredDataLabels) {
  if (!s.bins || s.bins.length === 0) return 0;
  const cfg = s.config;
  const gapPx = cfg.barPadding ?? 1;
  const radius = cfg.borderRadius ?? 0;
  const dlCfg = resolveDataLabelConfig(cfg.dataLabels);
  const baseFill = withAlpha(s.color, opacity);
  ctx.save();
  let drawn = 0;
  const labelQueue = [];
  for (let i = 0; i < s.bins.length; i++) {
    const bin = s.bins[i];
    if (bin.y1 <= bin.y0) continue;
    const x0 = xScale.forward(bin.x0);
    const x1 = xScale.forward(bin.x1);
    const y0 = yScale.forward(bin.y0);
    const y1 = yScale.forward(bin.y1);
    const left = snapPixel(Math.min(x0, x1) + gapPx * 0.5, dpr);
    const right = snapPixel(Math.max(x0, x1) - gapPx * 0.5, dpr);
    const top = snapPixel(Math.min(y0, y1), dpr);
    const bottom = snapPixel(Math.max(y0, y1), dpr);
    const w = Math.max(1 / dpr, right - left);
    const h = Math.max(1 / dpr, bottom - top);
    const styled = cfg.itemStyler ? cfg.itemStyler({
      x: (bin.x0 + bin.x1) * 0.5,
      y: bin.y1,
      value: bin.value,
      index: bin.index,
      seriesId: s.id,
      seriesName: s.name,
      defaultColor: s.color,
      bin
    }) : void 0;
    const binOp = (styled?.opacity ?? 1) * opacity;
    ctx.fillStyle = styled?.color ? withAlpha(styled.color, binOp) : baseFill;
    const strokeC = styled?.strokeColor ?? cfg.strokeColor;
    const strokeW = styled?.strokeWidth ?? cfg.strokeWidth ?? 1;
    drawRoundedRect(ctx, left, top, w, h, radius, "top");
    ctx.fill();
    if (strokeC) {
      ctx.strokeStyle = withAlpha(strokeC, binOp);
      ctx.lineWidth = crispLineWidth(strokeW, dpr);
      ctx.stroke();
    }
    if (dlCfg) labelQueue.push({ bin, left, top, w, h });
    drawn++;
  }
  if (dlCfg && labelQueue.length > 0) {
    const fontSize = dlCfg.fontSize ?? Math.max(9, theme.fontSize - 1.5);
    const fontWeight = dlCfg.fontWeight ?? 600;
    const offset = dlCfg.offset ?? 4;
    const mode = resolveCollisionMode(dlCfg, "hide");
    const plotBounds = { x: plot.x + 2, y: plot.y + 2, width: plot.width - 4, height: plot.height - 4 };
    deferredDataLabels.push(() => {
      ctx.setLineDash([]);
      ctx.font = `${fontWeight} ${fontSize}px ${theme.monoFontFamily}`;
      const fill = withAlpha(dlCfg.color ?? theme.text, opacity);
      const th = fontSize + 2;
      for (let i = 0; i < labelQueue.length; i++) {
        const { bin, left, top, w } = labelQueue[i];
        if (w < 14) continue;
        const text = formatDataLabelText(s, dlCfg, {
          x: (bin.x0 + bin.x1) * 0.5,
          y: bin.y1,
          value: bin.count,
          index: bin.index,
          seriesId: s.id,
          seriesName: s.name,
          bin
        });
        const tw = ctx.measureText(text).width;
        if (tw > w + 8) continue;
        const cx = left + w * 0.5;
        const placed = labelPlacer.place(
          { x: cx - tw * 0.5, y: Math.max(plot.y + 2, top - offset - th), width: tw, height: th },
          { mode, bounds: plotBounds, padX: 3, padY: 2 }
        );
        if (!placed.placed) continue;
        drawStyledDataLabel(
          ctx,
          text,
          placed.x + tw * 0.5,
          placed.y + th * 0.5,
          tw,
          th,
          dlCfg,
          fill,
          theme,
          dpr,
          true
        );
      }
    });
  }
  ctx.restore();
  return drawn;
}
function drawBoxPlotSeries(ctx, s, xScale, yScale, plot, isHorizontal, theme, opacity, dpr) {
  if (!s.boxes || s.boxes.length === 0) return 0;
  const cfg = s.config;
  const catScale = isHorizontal ? yScale : xScale;
  const valScale = isHorizontal ? xScale : yScale;
  const bandPx = catScale.bandwidth ? catScale.bandwidth() : Math.max(20, (isHorizontal ? plot.height : plot.width) / Math.max(1, s.boxes.length) * 0.6);
  const boxW = Math.min(cfg.boxWidth ?? bandPx * 0.54, bandPx * 0.82);
  const halfW = boxW * 0.5;
  const capHalfW = boxW * 0.28;
  const fillOpacity = (cfg.fillOpacity ?? 0.22) * opacity;
  const strokeW = crispLineWidth(cfg.strokeWidth ?? 1.5, dpr);
  const showOutliers = cfg.showOutliers ?? true;
  const showMean = cfg.showMean ?? false;
  const showNotch = cfg.showNotch ?? false;
  const outlierR = cfg.outlierRadius ?? 3.5;
  ctx.save();
  let drawn = 0;
  for (let i = 0; i < s.boxes.length; i++) {
    const box = s.boxes[i];
    if (box.count === 0) continue;
    const c = snapStroke(catScale.forward(box.x), dpr, strokeW);
    const pWLo = snapStroke(valScale.forward(box.whiskerLow), dpr, strokeW);
    const pQ1 = snapStroke(valScale.forward(box.q1), dpr, strokeW);
    const pMed = snapStroke(valScale.forward(box.median), dpr, strokeW + 0.75);
    const pQ3 = snapStroke(valScale.forward(box.q3), dpr, strokeW);
    const pWHi = snapStroke(valScale.forward(box.whiskerHigh), dpr, strokeW);
    const pMean = valScale.forward(box.mean);
    ctx.strokeStyle = withAlpha(s.color, opacity);
    ctx.fillStyle = withAlpha(s.color, fillOpacity);
    ctx.lineWidth = strokeW;
    if (isHorizontal) {
      ctx.beginPath();
      ctx.moveTo(pWLo, c);
      ctx.lineTo(pQ1, c);
      ctx.moveTo(pQ3, c);
      ctx.lineTo(pWHi, c);
      ctx.moveTo(pWLo, c - capHalfW);
      ctx.lineTo(pWLo, c + capHalfW);
      ctx.moveTo(pWHi, c - capHalfW);
      ctx.lineTo(pWHi, c + capHalfW);
      ctx.stroke();
      ctx.beginPath();
      if (showNotch) {
        const pNLo = valScale.forward(box.notchLow);
        const pNHi = valScale.forward(box.notchHigh);
        const nw = halfW * 0.62;
        ctx.moveTo(pQ1, c - halfW);
        ctx.lineTo(pNLo, c - halfW);
        ctx.lineTo(pMed, c - nw);
        ctx.lineTo(pNHi, c - halfW);
        ctx.lineTo(pQ3, c - halfW);
        ctx.lineTo(pQ3, c + halfW);
        ctx.lineTo(pNHi, c + halfW);
        ctx.lineTo(pMed, c + nw);
        ctx.lineTo(pNLo, c + halfW);
        ctx.lineTo(pQ1, c + halfW);
        ctx.closePath();
      } else {
        ctx.rect(Math.min(pQ1, pQ3), c - halfW, Math.abs(pQ3 - pQ1), boxW);
      }
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.strokeStyle = withAlpha(cfg.medianColor ?? theme.text, opacity);
      ctx.lineWidth = strokeW + 0.75;
      const medHalf = showNotch ? halfW * 0.62 : halfW;
      ctx.moveTo(pMed, c - medHalf);
      ctx.lineTo(pMed, c + medHalf);
      ctx.stroke();
      if (showMean) {
        ctx.fillStyle = withAlpha(cfg.meanColor ?? theme.text, opacity);
        drawMarkerShape(ctx, pMean, c, 4, "diamond");
        ctx.fill();
      }
      if (showOutliers && box.outliers.length > 0) {
        ctx.fillStyle = withAlpha(cfg.outlierColor ?? s.color, opacity * 0.85);
        ctx.strokeStyle = withAlpha(theme.background, opacity);
        ctx.lineWidth = 1;
        for (let oi = 0; oi < box.outliers.length; oi++) {
          const out = box.outliers[oi];
          const ox = valScale.forward(out.value);
          const oy = c + out.jitterOffset * (boxW * 0.28);
          ctx.beginPath();
          ctx.arc(ox, oy, outlierR, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          drawn++;
        }
      }
    } else {
      ctx.beginPath();
      ctx.moveTo(c, pWLo);
      ctx.lineTo(c, pQ1);
      ctx.moveTo(c, pQ3);
      ctx.lineTo(c, pWHi);
      ctx.moveTo(c - capHalfW, pWLo);
      ctx.lineTo(c + capHalfW, pWLo);
      ctx.moveTo(c - capHalfW, pWHi);
      ctx.lineTo(c + capHalfW, pWHi);
      ctx.stroke();
      ctx.beginPath();
      if (showNotch) {
        const pNLo = valScale.forward(box.notchLow);
        const pNHi = valScale.forward(box.notchHigh);
        const nw = halfW * 0.62;
        ctx.moveTo(c - halfW, pQ1);
        ctx.lineTo(c - halfW, pNLo);
        ctx.lineTo(c - nw, pMed);
        ctx.lineTo(c - halfW, pNHi);
        ctx.lineTo(c - halfW, pQ3);
        ctx.lineTo(c + halfW, pQ3);
        ctx.lineTo(c + halfW, pNHi);
        ctx.lineTo(c + nw, pMed);
        ctx.lineTo(c + halfW, pNLo);
        ctx.lineTo(c + halfW, pQ1);
        ctx.closePath();
      } else {
        ctx.rect(c - halfW, Math.min(pQ1, pQ3), boxW, Math.abs(pQ1 - pQ3));
      }
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.strokeStyle = withAlpha(cfg.medianColor ?? theme.text, opacity);
      ctx.lineWidth = strokeW + 0.75;
      const medHalf = showNotch ? halfW * 0.62 : halfW;
      ctx.moveTo(c - medHalf, pMed);
      ctx.lineTo(c + medHalf, pMed);
      ctx.stroke();
      if (showMean) {
        ctx.fillStyle = withAlpha(cfg.meanColor ?? theme.text, opacity);
        drawMarkerShape(ctx, c, pMean, 4, "diamond");
        ctx.fill();
      }
      if (showOutliers && box.outliers.length > 0) {
        ctx.fillStyle = withAlpha(cfg.outlierColor ?? s.color, opacity * 0.85);
        ctx.strokeStyle = withAlpha(theme.background, opacity);
        ctx.lineWidth = 1;
        for (let oi = 0; oi < box.outliers.length; oi++) {
          const out = box.outliers[oi];
          const ox = c + out.jitterOffset * (boxW * 0.28);
          const oy = valScale.forward(out.value);
          ctx.beginPath();
          ctx.arc(ox, oy, outlierR, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          drawn++;
        }
      }
    }
    drawn++;
  }
  ctx.restore();
  return drawn;
}
function renderForegroundAnnotations(ctx, annotations, xScale, yScale, yRightScale, plot, theme, categories, isHorizontal, dpr, labelPlacer, bandLabels, endLabels, topGutterLabels) {
  const hairline = crispLineWidth(1, dpr);
  const plotBounds = { x: plot.x + 3, y: plot.y + 3, width: Math.max(10, plot.width - 6), height: Math.max(10, plot.height - 6) };
  const lineLabels = [];
  const pointCallouts = [];
  const textNotes = [];
  for (let i = 0; i < annotations.length; i++) {
    const ann = annotations[i];
    if (ann.type === "band" || ann.type === "box") continue;
    ctx.save();
    if (ann.type === "line") {
      const color = ann.color ?? "#c67d14";
      const lw = ann.lineWidth ?? 1.5;
      ctx.strokeStyle = withAlpha(color, ann.opacity ?? 0.9);
      ctx.lineWidth = crispLineWidth(lw, dpr);
      ctx.setLineDash(ann.lineDash ? [...ann.lineDash] : [5, 3]);
      if (ann.axis === "x") {
        const px = snapStroke(xScale.forward(resolveScaleValue(ann.value, xScale, categories)), dpr, lw);
        if (!Number.isFinite(px)) {
          ctx.restore();
          continue;
        }
        ctx.beginPath();
        ctx.moveTo(px, plot.y);
        ctx.lineTo(px, plot.y + plot.height);
        ctx.stroke();
        if (ann.label && ann.showLabel !== false) {
          if (ann.labelPlacement === "outside") {
            if (px >= plot.x - 2 && px <= plot.x + plot.width + 2) {
              topGutterLabels.push({
                anchorX: px,
                text: ann.label,
                accentColor: color,
                opacity: ann.opacity
              });
            }
          } else {
            ctx.font = `600 10.5px ${theme.fontFamily}`;
            const tw = ctx.measureText(ann.label).width;
            const bw = snapPixel(tw + 13, dpr);
            const ly = ann.labelPosition === "end" ? plot.y + plot.height - 23 : ann.labelPosition === "center" ? plot.y + plot.height * 0.5 - 9 : plot.y + 6;
            const lx = Math.min(plot.x + plot.width - bw - 4, Math.max(plot.x + 4, px + 4));
            lineLabels.push({ text: ann.label, prefX: lx, prefY: ly, color });
          }
        }
      } else {
        const ys = ann.yAxisId === "right" && yRightScale ? yRightScale : yScale;
        const py = snapStroke(ys.forward(resolveScaleValue(ann.value, ys, categories)), dpr, lw);
        if (!Number.isFinite(py)) {
          ctx.restore();
          continue;
        }
        ctx.beginPath();
        ctx.moveTo(plot.x, py);
        ctx.lineTo(plot.x + plot.width, py);
        ctx.stroke();
        if (ann.label && ann.showLabel !== false) {
          if (ann.labelPlacement === "outside") {
            if (py >= plot.y - 2 && py <= plot.y + plot.height + 2) {
              endLabels.push({
                anchorX: plot.x + plot.width,
                anchorY: py,
                text: ann.label,
                accentColor: color,
                opacity: ann.opacity
              });
            }
          } else {
            ctx.font = `600 10.5px ${theme.fontFamily}`;
            const tw = ctx.measureText(ann.label).width;
            const bw = snapPixel(tw + 13, dpr);
            const lx = ann.labelPosition === "start" ? plot.x + 6 : ann.labelPosition === "center" ? plot.x + (plot.width - bw) * 0.5 : plot.x + plot.width - bw - 6;
            const ly = py - 21 < plot.y + 3 ? py + 4 : py - 21;
            lineLabels.push({ text: ann.label, prefX: lx, prefY: ly, color });
          }
        }
      }
    } else if (ann.type === "point") {
      const ys = ann.yAxisId === "right" && yRightScale ? yRightScale : yScale;
      const px = isHorizontal ? xScale.forward(ann.y) : xScale.forward(resolveScaleValue(ann.x, xScale, categories));
      const py = isHorizontal ? ys.forward(resolveScaleValue(ann.x, ys, categories)) : ys.forward(ann.y);
      if (!Number.isFinite(px) || !Number.isFinite(py)) {
        ctx.restore();
        continue;
      }
      const color = ann.color ?? "#c83e32";
      const r = ann.radius ?? 4;
      const shape = ann.shape ?? "circle";
      drawMarkerShape(ctx, px, py, r + 3.5, shape);
      ctx.strokeStyle = withAlpha(color, 0.55);
      ctx.lineWidth = hairline;
      ctx.stroke();
      drawMarkerShape(ctx, px, py, r, shape);
      if (shape === "cross") {
        ctx.strokeStyle = color;
        ctx.lineWidth = crispLineWidth(2, dpr);
        ctx.stroke();
      } else {
        ctx.fillStyle = color;
        ctx.fill();
        ctx.strokeStyle = theme.background;
        ctx.lineWidth = crispLineWidth(1.5, dpr);
        ctx.stroke();
      }
      if (ann.label && ann.showLabel !== false) {
        pointCallouts.push({ px, py, r, label: ann.label, sublabel: ann.sublabel, color });
      }
    } else if (ann.type === "text") {
      const ys = ann.yAxisId === "right" && yRightScale ? yRightScale : yScale;
      const basePx = isHorizontal ? xScale.forward(ann.y) : xScale.forward(resolveScaleValue(ann.x, xScale, categories));
      const basePy = isHorizontal ? ys.forward(resolveScaleValue(ann.x, ys, categories)) : ys.forward(ann.y);
      if (!Number.isFinite(basePx) || !Number.isFinite(basePy)) {
        ctx.restore();
        continue;
      }
      textNotes.push({
        px: basePx + (ann.offsetX ?? 0),
        py: basePy + (ann.offsetY ?? 0),
        text: ann.text,
        color: ann.color,
        backgroundColor: ann.backgroundColor,
        borderColor: ann.borderColor,
        fontSize: ann.fontSize ?? theme.fontSize,
        align: ann.align ?? "center"
      });
    }
    ctx.restore();
  }
  if (bandLabels.length > 0) {
    ctx.save();
    const defaultHalo = withAlpha(theme.plotBackground, 0.78);
    const subFs = Math.max(9.5, theme.fontSize - 1);
    for (let i = 0; i < bandLabels.length; i++) {
      const bl = bandLabels[i];
      ctx.textAlign = bl.align;
      ctx.textBaseline = bl.baseline;
      const ink = bl.color ?? theme.text;
      const halo = bl.haloColor ?? defaultHalo;
      const x = snapPixel(bl.x, dpr);
      const y = snapPixel(bl.y, dpr);
      if (bl.text && bl.sublabel) {
        if (bl.baseline === "bottom") {
          ctx.font = `400 ${subFs}px ${theme.fontFamily}`;
          drawHaloText(ctx, bl.sublabel, x, y, withAlpha(ink, 0.8), halo, 2.5);
          ctx.font = `600 ${theme.fontSize}px ${theme.fontFamily}`;
          drawHaloText(ctx, bl.text, x, snapPixel(y - subFs - 3, dpr), ink, halo, 2.8);
        } else if (bl.baseline === "middle") {
          ctx.font = `600 ${theme.fontSize}px ${theme.fontFamily}`;
          drawHaloText(ctx, bl.text, x, snapPixel(y - subFs * 0.6, dpr), ink, halo, 2.8);
          ctx.font = `400 ${subFs}px ${theme.fontFamily}`;
          drawHaloText(ctx, bl.sublabel, x, snapPixel(y + theme.fontSize * 0.65, dpr), withAlpha(ink, 0.8), halo, 2.5);
        } else {
          ctx.font = `600 ${theme.fontSize}px ${theme.fontFamily}`;
          drawHaloText(ctx, bl.text, x, y, ink, halo, 2.8);
          ctx.font = `400 ${subFs}px ${theme.fontFamily}`;
          drawHaloText(ctx, bl.sublabel, x, snapPixel(y + theme.fontSize + 3, dpr), withAlpha(ink, 0.8), halo, 2.5);
        }
      } else if (bl.text) {
        ctx.font = `600 ${theme.fontSize}px ${theme.fontFamily}`;
        drawHaloText(ctx, bl.text, x, y, ink, halo, 2.8);
      } else if (bl.sublabel) {
        ctx.font = `400 ${subFs}px ${theme.fontFamily}`;
        drawHaloText(ctx, bl.sublabel, x, y, withAlpha(ink, 0.85), halo, 2.5);
      }
    }
    ctx.restore();
  }
  for (let i = 0; i < lineLabels.length; i++) {
    const ll = lineLabels[i];
    ctx.save();
    ctx.font = `600 10.5px ${theme.fontFamily}`;
    const tw = ctx.measureText(ll.text).width;
    const bw = snapPixel(tw + 13, dpr);
    const bh = snapPixel(18, dpr);
    const placed = labelPlacer.place(
      { x: ll.prefX, y: ll.prefY, width: bw, height: bh },
      { mode: "dodge", bounds: plotBounds, stepY: bh + 3 }
    );
    if (placed.placed) {
      drawEditorialBadge(ctx, ll.text, placed.x, placed.y, bw, bh, ll.color, theme, dpr);
    }
    ctx.restore();
  }
  for (let i = 0; i < pointCallouts.length; i++) {
    const pc = pointCallouts[i];
    ctx.save();
    ctx.font = `600 10.5px ${theme.fontFamily}`;
    const labelW = ctx.measureText(pc.label).width;
    ctx.font = `400 10px ${theme.monoFontFamily}`;
    const subW = pc.sublabel ? ctx.measureText(pc.sublabel).width : 0;
    const boxW = snapPixel(Math.max(labelW, subW) + 16, dpr);
    const boxH = snapPixel(pc.sublabel ? 32 : 20, dpr);
    const prefX = Math.min(plot.x + plot.width - boxW - 4, Math.max(plot.x + 4, pc.px - boxW * 0.5));
    const prefY = pc.py - pc.r - boxH - 8 < plot.y ? pc.py + pc.r + 8 : pc.py - pc.r - boxH - 8;
    const placed = labelPlacer.place(
      { x: prefX, y: prefY, width: boxW, height: boxH },
      { mode: "dodge", bounds: plotBounds, stepY: boxH + 4 }
    );
    if (placed.placed) {
      const bx = snapPixel(placed.x, dpr);
      const by = snapPixel(placed.y, dpr);
      if (placed.shifted) {
        const anchorX = Math.max(bx, Math.min(bx + boxW, pc.px));
        const anchorY = pc.py < by ? by : pc.py > by + boxH ? by + boxH : by + boxH * 0.5;
        ctx.strokeStyle = withAlpha(pc.color, 0.55);
        ctx.lineWidth = hairline;
        ctx.beginPath();
        ctx.moveTo(snapPixel(pc.px, dpr), snapPixel(pc.py, dpr));
        ctx.lineTo(snapPixel(anchorX, dpr), snapPixel(anchorY, dpr));
        ctx.stroke();
      }
      ctx.fillStyle = theme.tooltipBackground;
      ctx.fillRect(bx, by, boxW, boxH);
      ctx.strokeStyle = theme.tooltipBorder;
      ctx.lineWidth = hairline;
      ctx.strokeRect(snapStroke(bx, dpr, 1), snapStroke(by, dpr, 1), boxW, boxH);
      ctx.fillStyle = pc.color;
      ctx.fillRect(bx, by, 2.5, boxH);
      ctx.font = `600 10.5px ${theme.fontFamily}`;
      ctx.fillStyle = theme.text;
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText(pc.label, snapPixel(bx + 8, dpr), snapPixel(by + 4, dpr));
      if (pc.sublabel) {
        ctx.fillStyle = theme.textMuted;
        ctx.font = `400 10px ${theme.monoFontFamily}`;
        ctx.fillText(pc.sublabel, snapPixel(bx + 8, dpr), snapPixel(by + 17, dpr));
      }
    }
    ctx.restore();
  }
  for (let i = 0; i < textNotes.length; i++) {
    const tn = textNotes[i];
    ctx.save();
    ctx.font = `600 ${tn.fontSize}px ${theme.fontFamily}`;
    const tw = ctx.measureText(tn.text).width;
    const boxW = snapPixel(tw + 12, dpr);
    const boxH = snapPixel(tn.fontSize + 10, dpr);
    const prefX = tn.align === "left" ? tn.px : tn.align === "right" ? tn.px - boxW : tn.px - boxW * 0.5;
    const prefY = tn.py - boxH * 0.5;
    const placed = labelPlacer.place(
      { x: prefX, y: prefY, width: boxW, height: boxH },
      { mode: "dodge", bounds: plotBounds, stepY: boxH + 3 }
    );
    if (placed.placed) {
      const bx = snapPixel(placed.x, dpr);
      const by = snapPixel(placed.y, dpr);
      const fill = tn.color ?? theme.text;
      if (tn.backgroundColor || tn.borderColor) {
        ctx.fillStyle = tn.backgroundColor ?? theme.tooltipBackground;
        ctx.fillRect(bx, by, boxW, boxH);
        if (tn.borderColor) {
          ctx.strokeStyle = tn.borderColor;
          ctx.lineWidth = hairline;
          ctx.strokeRect(snapStroke(bx, dpr, 1), snapStroke(by, dpr, 1), boxW, boxH);
        }
        ctx.fillStyle = fill;
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText(tn.text, snapPixel(bx + 6, dpr), snapPixel(by + boxH * 0.5, dpr));
      } else {
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        drawHaloText(ctx, tn.text, snapPixel(bx + 6, dpr), snapPixel(by + boxH * 0.5, dpr), fill, theme.plotBackground, 3.2);
      }
    }
    ctx.restore();
  }
}
function renderAxes(ctx, width, height, dpr, plot, theme, xScale, yScale, yRightScale, xAxis, yAxis, yAxisRight) {
  const hairline = crispLineWidth(1, dpr);
  const formatAxisTitle = (label, axis) => {
    const mode = axis?.labelTransform ?? (theme.axisLabelUppercase === false ? "none" : "uppercase");
    return mode === "uppercase" ? label.toUpperCase() : label;
  };
  ctx.save();
  ctx.font = `${theme.fontSize}px ${theme.fontFamily}`;
  ctx.strokeStyle = theme.axisLine;
  ctx.fillStyle = theme.textMuted;
  ctx.lineWidth = hairline;
  if (xAxis?.visible !== false) {
    const xFontSize = xAxis?.fontSize ?? theme.fontSize;
    const xFontFamily = xScale.type === "band" ? theme.fontFamily : theme.monoFontFamily;
    const xLineColor = xAxis?.color ?? theme.axisLine;
    const xTickTextColor = xAxis?.tickColor ?? theme.textMuted;
    const xTickSize = xAxis?.tickSize ?? 4;
    ctx.font = `${xFontSize}px ${xFontFamily}`;
    ctx.strokeStyle = xLineColor;
    ctx.fillStyle = xTickTextColor;
    const axisY = snapStroke(plot.y + plot.height, dpr, 1);
    if (xAxis?.axisLine !== false) {
      ctx.beginPath();
      ctx.moveTo(snapPixel(plot.x, dpr), axisY);
      ctx.lineTo(snapPixel(plot.x + plot.width, dpr), axisY);
      ctx.stroke();
    }
    const ticks = buildTicksForAxis(xScale, xAxis, Math.max(3, Math.floor(plot.width / 100)));
    const rot = (xAxis?.tickRotation ?? 0) * Math.PI / 180;
    ctx.textBaseline = "top";
    let lastRightEdge = -Infinity;
    for (let i = 0; i < ticks.length; i++) {
      const tick = ticks[i];
      if (tick.position < plot.x - 1 || tick.position > plot.x + plot.width + 1) continue;
      const x = snapStroke(tick.position, dpr, 1);
      const label = xAxis?.tickFormat ? xAxis.tickFormat(xScale.type === "band" ? tick.label : tick.value, i) : tick.label;
      const w = ctx.measureText(label).width;
      if (rot === 0 && x - w * 0.5 < lastRightEdge + 8) continue;
      if (xAxis?.tickLine !== false) {
        ctx.beginPath();
        ctx.moveTo(x, axisY);
        ctx.lineTo(x, axisY + xTickSize);
        ctx.stroke();
      }
      if (rot !== 0) {
        ctx.save();
        ctx.translate(snapPixel(x, dpr), snapPixel(axisY + xTickSize + 3, dpr));
        ctx.rotate(rot);
        ctx.textAlign = rot > 0 ? "left" : "right";
        ctx.fillText(label, 0, 0);
        ctx.restore();
      } else {
        ctx.textAlign = "center";
        ctx.fillText(label, snapPixel(x, dpr), snapPixel(axisY + xTickSize + 3, dpr));
        lastRightEdge = x + w * 0.5;
      }
    }
    if (xAxis?.label) {
      ctx.fillStyle = xAxis.labelColor ?? theme.textMuted;
      ctx.font = `600 10px ${theme.fontFamily}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      ctx.fillText(
        formatAxisTitle(xAxis.label, xAxis),
        snapPixel(plot.x + plot.width * 0.5, dpr),
        snapPixel(height - 5, dpr)
      );
    }
  }
  if (yAxis?.visible !== false) {
    const axisX = snapStroke(plot.x, dpr, 1);
    const yFontSize = yAxis?.fontSize ?? theme.fontSize;
    const yFontFamily = yScale.type === "band" ? theme.fontFamily : theme.monoFontFamily;
    const yTickSize = yAxis?.tickSize ?? 4;
    ctx.fillStyle = yAxis?.tickColor ?? theme.textMuted;
    ctx.font = `${yFontSize}px ${yFontFamily}`;
    if (yAxis?.axisLine !== false) {
      ctx.strokeStyle = yAxis?.color ?? (yScale.type === "band" ? theme.axisLine : theme.gridLine);
      ctx.beginPath();
      ctx.moveTo(axisX, snapPixel(plot.y, dpr));
      ctx.lineTo(axisX, snapPixel(plot.y + plot.height, dpr));
      ctx.stroke();
    }
    const ticks = buildTicksForAxis(
      yScale,
      yAxis,
      Math.max(3, Math.floor(plot.height / (yScale.type === "band" ? 22 : 52)))
    );
    ctx.strokeStyle = yAxis?.color ?? theme.axisLine;
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    for (let i = 0; i < ticks.length; i++) {
      const tick = ticks[i];
      if (tick.position < plot.y - 1 || tick.position > plot.y + plot.height + 1) continue;
      const y = snapStroke(tick.position, dpr, 1);
      const label = yAxis?.tickFormat ? yAxis.tickFormat(yScale.type === "band" ? tick.label : tick.value, i) : tick.label;
      if (yAxis?.tickLine !== false) {
        ctx.beginPath();
        ctx.moveTo(axisX - yTickSize, y);
        ctx.lineTo(axisX, y);
        ctx.stroke();
      }
      ctx.fillText(label, snapPixel(axisX - yTickSize - 4, dpr), snapPixel(y, dpr));
    }
    if (yAxis?.label) {
      ctx.save();
      ctx.translate(snapPixel(12, dpr), snapPixel(plot.y + plot.height * 0.5, dpr));
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = yAxis.labelColor ?? theme.textMuted;
      ctx.font = `600 10px ${theme.fontFamily}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText(formatAxisTitle(yAxis.label, yAxis), 0, 0);
      ctx.restore();
    }
  }
  if (yRightScale && yAxisRight?.visible !== false) {
    const axisX = snapStroke(plot.x + plot.width, dpr, 1);
    const yrFontSize = yAxisRight?.fontSize ?? theme.fontSize;
    const yrTickSize = yAxisRight?.tickSize ?? 4;
    ctx.fillStyle = yAxisRight?.tickColor ?? theme.textMuted;
    ctx.font = `${yrFontSize}px ${theme.monoFontFamily}`;
    if (yAxisRight?.axisLine !== false) {
      ctx.strokeStyle = yAxisRight?.color ?? theme.gridLine;
      ctx.beginPath();
      ctx.moveTo(axisX, snapPixel(plot.y, dpr));
      ctx.lineTo(axisX, snapPixel(plot.y + plot.height, dpr));
      ctx.stroke();
    }
    const ticks = buildTicksForAxis(yRightScale, yAxisRight, Math.max(3, Math.floor(plot.height / 52)));
    ctx.strokeStyle = yAxisRight?.color ?? theme.axisLine;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    for (let i = 0; i < ticks.length; i++) {
      const tick = ticks[i];
      if (tick.position < plot.y - 1 || tick.position > plot.y + plot.height + 1) continue;
      const y = snapStroke(tick.position, dpr, 1);
      const label = yAxisRight?.tickFormat ? yAxisRight.tickFormat(tick.value, i) : tick.label;
      if (yAxisRight?.tickLine !== false) {
        ctx.beginPath();
        ctx.moveTo(axisX, y);
        ctx.lineTo(axisX + yrTickSize, y);
        ctx.stroke();
      }
      ctx.fillText(label, snapPixel(axisX + yrTickSize + 4, dpr), snapPixel(y, dpr));
    }
    if (yAxisRight?.label) {
      ctx.save();
      ctx.translate(snapPixel(Math.max(plot.x + plot.width + 26, width - 12), dpr), snapPixel(plot.y + plot.height * 0.5, dpr));
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = yAxisRight.labelColor ?? theme.textMuted;
      ctx.font = `600 10px ${theme.fontFamily}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText(formatAxisTitle(yAxisRight.label, yAxisRight), 0, 0);
      ctx.restore();
    }
  }
  ctx.restore();
}
function renderInteractionOverlay(params) {
  const {
    ctx,
    width,
    height,
    dpr,
    plot,
    theme,
    series,
    xScale,
    yScale,
    yRightScale,
    xAxis,
    yAxis,
    yAxisRight,
    isHorizontal,
    categories,
    hover,
    selection,
    highlightedSeriesId,
    crosshair,
    brushRect,
    plugins
  } = params;
  ctx.clearRect(0, 0, width, height);
  const crossObj = typeof crosshair === "object" ? crosshair : null;
  const crossLW = crossObj?.lineWidth ?? 1;
  const hairline = crispLineWidth(crossLW, dpr);
  const showCrossX = crosshair === true || crossObj !== null && crossObj.x !== false;
  const showCrossY = crosshair === true || crossObj !== null && crossObj.y === true;
  const showCrossLabels = crossObj?.labels === true;
  let crossXPos = null;
  let crossYPos = null;
  ctx.save();
  ctx.beginPath();
  ctx.rect(plot.x, plot.y, plot.width, plot.height);
  ctx.clip();
  const focusId = highlightedSeriesId ?? (series.length > 30 ? hover.nearest?.seriesId ?? null : null);
  if (focusId) {
    const focusSeries = series.find((s) => s.id === focusId);
    if (focusSeries && focusSeries.visible && focusSeries.type === "line") {
      const cfg = focusSeries.config;
      const ysScale = focusSeries.yAxisId === "right" && yRightScale ? yRightScale : yScale;
      const indices = selectLineIndices(focusSeries, xScale, plot, cfg.decimation ?? "m4");
      if (indices.length >= 2) {
        const curve = cfg.curve ?? "linear";
        const tension = cfg.curveTension ?? 0.5;
        const connectNulls = cfg.connectNulls ?? false;
        const baseLW = focusSeries.lineWidthOverride ?? cfg.lineWidth ?? 2;
        const segX = new Float64Array(indices.length);
        const segY = new Float64Array(indices.length);
        let segLen = 0;
        ctx.save();
        ctx.lineJoin = "round";
        ctx.lineCap = "round";
        ctx.beginPath();
        const flushSeg = () => {
          if (segLen >= 2) traceCurveSegment(ctx, segX, segY, segLen, curve, true, tension);
          segLen = 0;
        };
        for (let k = 0; k < indices.length; k++) {
          const i = indices[k];
          const x = focusSeries.xs[i];
          const y = focusSeries.ys[i];
          if (!Number.isFinite(x) || !Number.isFinite(y)) {
            if (!connectNulls) flushSeg();
            continue;
          }
          segX[segLen] = xScale.forward(x);
          segY[segLen] = ysScale.forward(y);
          segLen++;
        }
        flushSeg();
        ctx.strokeStyle = withAlpha(focusSeries.color, 0.3);
        ctx.lineWidth = baseLW + 3.5;
        ctx.stroke();
        if (cfg.lineDash && cfg.lineDash.length > 0) {
          ctx.setLineDash([...cfg.lineDash]);
        }
        ctx.strokeStyle = focusSeries.color;
        ctx.lineWidth = Math.max(2.2, baseLW + 0.8);
        ctx.stroke();
        ctx.restore();
      }
    }
  }
  if (hover.active && hover.pointer) {
    const cx = !isHorizontal && hover.nearest && hover.nearest.seriesType !== "scatter" ? hover.nearest.pixelX : hover.pointer.x;
    const cy = isHorizontal && hover.nearest && hover.nearest.seriesType !== "scatter" ? hover.nearest.pixelY : hover.pointer.y;
    ctx.save();
    ctx.strokeStyle = crossObj?.color ?? theme.crosshair;
    ctx.lineWidth = hairline;
    ctx.setLineDash(crossObj?.lineDash ? [...crossObj.lineDash] : [2, 2]);
    if (showCrossX && cx >= plot.x && cx <= plot.x + plot.width) {
      const x = snapStroke(cx, dpr, crossLW);
      crossXPos = x;
      ctx.beginPath();
      ctx.moveTo(x, plot.y);
      ctx.lineTo(x, plot.y + plot.height);
      ctx.stroke();
    }
    if (showCrossY && cy >= plot.y && cy <= plot.y + plot.height) {
      const y = snapStroke(cy, dpr, crossLW);
      crossYPos = y;
      ctx.beginPath();
      ctx.moveTo(plot.x, y);
      ctx.lineTo(plot.x + plot.width, y);
      ctx.stroke();
    }
    ctx.restore();
  }
  if (hover.active && hover.items.length > 0) {
    const limit = Math.min(hover.items.length, 16);
    for (let i = limit - 1; i >= 0; i--) {
      const item = hover.items[i];
      const isPrimary = hover.nearest && item.seriesId === hover.nearest.seriesId && item.index === hover.nearest.index;
      const r = isPrimary ? 5.5 : 4;
      const shape = item.shape ?? "circle";
      ctx.save();
      drawMarkerShape(ctx, item.pixelX, item.pixelY, r + 3.5, shape);
      if (shape === "cross") {
        ctx.strokeStyle = withAlpha(item.color, isPrimary ? 0.32 : 0.18);
        ctx.lineWidth = crispLineWidth(5, dpr);
        ctx.stroke();
      } else {
        ctx.fillStyle = withAlpha(item.color, isPrimary ? 0.24 : 0.14);
        ctx.fill();
      }
      drawMarkerShape(ctx, item.pixelX, item.pixelY, r, shape);
      if (shape === "cross") {
        ctx.strokeStyle = item.color;
        ctx.lineWidth = crispLineWidth(isPrimary ? 2.2 : 1.7, dpr);
        ctx.stroke();
      } else {
        ctx.fillStyle = item.color;
        ctx.fill();
        ctx.strokeStyle = theme.background;
        ctx.lineWidth = crispLineWidth(isPrimary ? 1.8 : 1.3, dpr);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
  if (selection.points.length > 0) {
    ctx.save();
    for (let i = 0; i < selection.points.length; i++) {
      const pt = selection.points[i];
      const s = series.find((ser) => ser.id === pt.seriesId);
      const ysScale = s?.yAxisId === "right" && yRightScale ? yRightScale : yScale;
      const rawPx = isHorizontal ? xScale.forward(pt.y) : xScale.forward(pt.x);
      const rawPy = isHorizontal ? ysScale.forward(pt.x) : ysScale.forward(pt.y);
      let px = rawPx;
      let py = rawPy;
      let selShape = "circle";
      if (s && s.type === "scatter") {
        const scCfg = s.config;
        const clampCfg = resolveClampOutliersConfig(scCfg.clampOutliers);
        const proj = projectScatterPoint(rawPx, rawPy, plot, clampCfg);
        px = proj.px;
        py = proj.py;
        const styled = scCfg.itemStyler ? scCfg.itemStyler({
          x: pt.x,
          y: pt.y,
          value: pt.y,
          index: pt.index,
          seriesId: s.id,
          seriesName: s.name,
          defaultColor: s.pointColors?.[pt.index] ?? s.color,
          meta: s.metas?.[pt.index]
        }) : void 0;
        selShape = proj.clamped ? styled?.shape ?? clampCfg.shape : styled?.shape ?? s.pointShapes?.[pt.index] ?? scCfg.shape ?? "circle";
      } else if (s && (s.type === "line" || s.type === "area")) {
        const lCfg = s.config;
        selShape = s.pointShapes?.[pt.index] ?? lCfg.pointShape ?? "circle";
      }
      drawMarkerShape(ctx, px, py, 7, selShape);
      ctx.strokeStyle = theme.selectionStroke;
      ctx.lineWidth = crispLineWidth(2, dpr);
      ctx.stroke();
    }
    ctx.restore();
  }
  if (selection.brushRange?.x || selection.brushRange?.y) {
    const xRange = selection.brushRange.x;
    const yRange = selection.brushRange.y;
    const left = xRange ? snapPixel(Math.min(xScale.forward(xRange[0]), xScale.forward(xRange[1])), dpr) : plot.x;
    const right = xRange ? snapPixel(Math.max(xScale.forward(xRange[0]), xScale.forward(xRange[1])), dpr) : plot.x + plot.width;
    const top = yRange ? snapPixel(Math.min(yScale.forward(yRange[0]), yScale.forward(yRange[1])), dpr) : plot.y;
    const bottom = yRange ? snapPixel(Math.max(yScale.forward(yRange[0]), yScale.forward(yRange[1])), dpr) : plot.y + plot.height;
    const w = Math.max(1 / dpr, right - left);
    const h = Math.max(1 / dpr, bottom - top);
    ctx.save();
    ctx.fillStyle = theme.selectionFill;
    ctx.fillRect(left, top, w, h);
    ctx.strokeStyle = theme.selectionStroke;
    ctx.lineWidth = crispLineWidth(1.25, dpr);
    ctx.strokeRect(snapStroke(left, dpr, 1), snapStroke(top, dpr, 1), w, h);
    ctx.restore();
  }
  if (brushRect) {
    const left = snapPixel(Math.min(brushRect.x0, brushRect.x1), dpr);
    const top = snapPixel(Math.min(brushRect.y0, brushRect.y1), dpr);
    const w = snapPixel(Math.abs(brushRect.x1 - brushRect.x0), dpr);
    const h = snapPixel(Math.abs(brushRect.y1 - brushRect.y0), dpr);
    ctx.save();
    ctx.fillStyle = theme.selectionFill;
    ctx.fillRect(left, top, w, h);
    ctx.strokeStyle = theme.selectionStroke;
    ctx.lineWidth = crispLineWidth(1.25, dpr);
    ctx.setLineDash([4, 3]);
    ctx.strokeRect(snapStroke(left, dpr, 1), snapStroke(top, dpr, 1), w, h);
    ctx.restore();
  }
  if (plugins && plugins.length > 0) {
    const pCtx = {
      ...createPluginDrawContext({
        ctx,
        width,
        height,
        dpr,
        plot,
        theme,
        series,
        xScale,
        yScale,
        yRightScale,
        isHorizontal,
        categories
      }),
      hover,
      selection
    };
    for (let p = 0; p < plugins.length; p++) {
      if (plugins[p].afterOverlay) {
        ctx.save();
        plugins[p].afterOverlay(pCtx);
        ctx.restore();
      }
    }
  }
  ctx.restore();
  if (showCrossLabels && hover.active && (crossXPos !== null || crossYPos !== null)) {
    const badgeBg = crossObj?.labelBackground ?? theme.text;
    const badgeFg = crossObj?.labelColor ?? theme.background;
    ctx.save();
    ctx.font = `600 10px ${theme.monoFontFamily}`;
    if (crossXPos !== null && xAxis?.visible !== false) {
      const rawValX = !isHorizontal && hover.nearest && hover.nearest.seriesType !== "scatter" ? hover.nearest.x : xScale.invert(crossXPos);
      const valX = xScale.type === "time" || xScale.type === "band" ? rawValX : roundForAxisDomain(rawValX, xScale.domain);
      const rawLabel = !isHorizontal && hover.nearest?.xLabel || (xAxis?.tooltipFormat ? xAxis.tooltipFormat(valX) : xAxis?.tickFormat ? xAxis.tickFormat(valX, 0) : xScale.format(valX));
      const tw = ctx.measureText(rawLabel).width;
      const bw = snapPixel(tw + 12, dpr);
      const bh = snapPixel(17, dpr);
      const bx = snapPixel(Math.max(2, Math.min(width - bw - 2, crossXPos - bw * 0.5)), dpr);
      const by = snapPixel(plot.y + plot.height + 2, dpr);
      ctx.fillStyle = badgeBg;
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = badgeFg;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(rawLabel, snapPixel(bx + bw * 0.5, dpr), snapPixel(by + bh * 0.5, dpr));
    }
    if (crossYPos !== null && yAxis?.visible !== false) {
      const rawValY = yScale.invert(crossYPos);
      const valY = yScale.type === "time" || yScale.type === "band" ? rawValY : roundForAxisDomain(rawValY, yScale.domain);
      const rawLabel = yAxis?.tooltipFormat ? yAxis.tooltipFormat(valY) : yAxis?.tickFormat ? yAxis.tickFormat(valY, 0) : yScale.format(valY);
      const tw = ctx.measureText(rawLabel).width;
      const bw = snapPixel(tw + 10, dpr);
      const bh = snapPixel(17, dpr);
      const bx = snapPixel(Math.max(2, plot.x - bw - 4), dpr);
      const by = snapPixel(Math.max(2, Math.min(height - bh - 2, crossYPos - bh * 0.5)), dpr);
      ctx.fillStyle = badgeBg;
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = badgeFg;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(rawLabel, snapPixel(bx + bw * 0.5, dpr), snapPixel(by + bh * 0.5, dpr));
    }
    if (crossYPos !== null && yRightScale && yAxisRight?.visible !== false) {
      const rawValYR = yRightScale.invert(crossYPos);
      const valYR = yRightScale.type === "time" || yRightScale.type === "band" ? rawValYR : roundForAxisDomain(rawValYR, yRightScale.domain);
      const rawLabel = yAxisRight?.tooltipFormat ? yAxisRight.tooltipFormat(valYR) : yAxisRight?.tickFormat ? yAxisRight.tickFormat(valYR, 0) : yRightScale.format(valYR);
      const tw = ctx.measureText(rawLabel).width;
      const bw = snapPixel(tw + 10, dpr);
      const bh = snapPixel(17, dpr);
      const bx = snapPixel(Math.min(width - bw - 2, plot.x + plot.width + 4), dpr);
      const by = snapPixel(Math.max(2, Math.min(height - bh - 2, crossYPos - bh * 0.5)), dpr);
      ctx.fillStyle = badgeBg;
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = badgeFg;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(rawLabel, snapPixel(bx + bw * 0.5, dpr), snapPixel(by + bh * 0.5, dpr));
    }
    ctx.restore();
  }
}

// src/core/plugins.ts
function computeLinearRegression(xs, ys) {
  const len = Math.min(xs.length, ys.length);
  let n = 0;
  let sumX = 0;
  let sumY = 0;
  for (let i = 0; i < len; i++) {
    const x = xs[i];
    const y = ys[i];
    if (Number.isFinite(x) && Number.isFinite(y)) {
      sumX += x;
      sumY += y;
      n++;
    }
  }
  if (n < 2) {
    return {
      slope: 0,
      intercept: n === 1 ? sumY : 0,
      r: 0,
      rSquared: 0,
      stdError: 0,
      n,
      predict: () => n === 1 ? sumY : 0
    };
  }
  const meanX = sumX / n;
  const meanY = sumY / n;
  let sxx = 0;
  let syy = 0;
  let sxy = 0;
  for (let i = 0; i < len; i++) {
    const x = xs[i];
    const y = ys[i];
    if (Number.isFinite(x) && Number.isFinite(y)) {
      const dx = x - meanX;
      const dy = y - meanY;
      sxx += dx * dx;
      syy += dy * dy;
      sxy += dx * dy;
    }
  }
  const slope = sxx > 1e-12 ? sxy / sxx : 0;
  const intercept = meanY - slope * meanX;
  const r = sxx > 1e-12 && syy > 1e-12 ? sxy / Math.sqrt(sxx * syy) : 0;
  const rSquared = r * r;
  let sse = 0;
  for (let i = 0; i < len; i++) {
    const x = xs[i];
    const y = ys[i];
    if (Number.isFinite(x) && Number.isFinite(y)) {
      const err = y - (slope * x + intercept);
      sse += err * err;
    }
  }
  const stdError = n > 2 ? Math.sqrt(sse / (n - 2)) : 0;
  return {
    slope,
    intercept,
    r,
    rSquared,
    stdError,
    n,
    predict: (x) => slope * x + intercept
  };
}
function computeMovingAverage(xs, ys, windowSize, mode = "trailing") {
  const n = Math.min(xs.length, ys.length);
  const w = Math.max(1, Math.round(windowSize));
  const outX = new Float64Array(n);
  const outY = new Float64Array(n);
  if (n === 0) return { x: outX, y: outY };
  const half = Math.floor(w / 2);
  let curStart = 0;
  let curEnd = -1;
  let sum = 0;
  let count = 0;
  for (let i = 0; i < n; i++) {
    outX[i] = xs[i];
    const start = mode === "centered" ? Math.max(0, i - half) : Math.max(0, i - w + 1);
    const end = mode === "centered" ? Math.min(n - 1, i + (w - 1 - half)) : i;
    if (i > 0 && (i & 4095) === 0) {
      sum = 0;
      count = 0;
      for (let j = start; j <= end; j++) {
        const v = ys[j];
        if (Number.isFinite(v)) {
          sum += v;
          count++;
        }
      }
      curStart = start;
      curEnd = end;
    } else {
      while (curEnd < end) {
        curEnd++;
        const v = ys[curEnd];
        if (Number.isFinite(v)) {
          sum += v;
          count++;
        }
      }
      while (curStart < start) {
        const v = ys[curStart];
        if (Number.isFinite(v)) {
          sum -= v;
          count--;
        }
        curStart++;
      }
    }
    outY[i] = count > 0 ? sum / count : NaN;
  }
  return { x: outX, y: outY };
}
function createLinearRegressionPlugin(options) {
  let cachedXs = null;
  let cachedYs = null;
  let cachedCount = -1;
  let cachedReg = null;
  return {
    id: options.id ?? `slate-ols-${options.seriesId}`,
    afterData({ ctx, series, xScale, yScale, yRightScale, plot, theme, dpr, isHorizontal, placeLabel }) {
      if (isHorizontal) return;
      const target = series.find((s) => s.id === options.seriesId);
      if (!target || !target.visible || target.pointCount < 2) return;
      if (cachedReg === null || cachedXs !== target.xs || cachedYs !== target.ys || cachedCount !== target.pointCount) {
        cachedReg = computeLinearRegression(target.xs, target.ys);
        cachedXs = target.xs;
        cachedYs = target.ys;
        cachedCount = target.pointCount;
      }
      const reg = cachedReg;
      if (reg.n < 2) return;
      const ys = target.yAxisId === "right" && yRightScale ? yRightScale : yScale;
      const color = options.color ?? theme.text;
      const x0 = Math.max(target.minX, Math.min(xScale.domain[0], xScale.domain[1]));
      const x1 = Math.min(target.maxX, Math.max(xScale.domain[0], xScale.domain[1]));
      if (x1 <= x0) return;
      const nonlinear = xScale.type === "log" || xScale.type === "symlog" || ys.type === "log" || ys.type === "symlog";
      const steps = nonlinear ? 48 : 1;
      const sampleXs = [];
      const samplePx = [];
      const samplePy = [];
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const xv = x0 + (x1 - x0) * t;
        const yv = reg.predict(xv);
        if (ys.type === "log" && yv <= 0) continue;
        sampleXs.push(xv);
        samplePx.push(xScale.forward(xv));
        samplePy.push(ys.forward(yv));
      }
      if (samplePx.length < 2) return;
      if (options.showErrorBand && reg.stdError > 0) {
        ctx.fillStyle = withAlpha(color, 0.09);
        ctx.beginPath();
        for (let i = 0; i < sampleXs.length; i++) {
          const pyHi = ys.forward(reg.predict(sampleXs[i]) + reg.stdError);
          if (i === 0) ctx.moveTo(samplePx[i], pyHi);
          else ctx.lineTo(samplePx[i], pyHi);
        }
        for (let i = sampleXs.length - 1; i >= 0; i--) {
          const pyLo = ys.forward(reg.predict(sampleXs[i]) - reg.stdError);
          ctx.lineTo(samplePx[i], pyLo);
        }
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = crispLineWidth(options.lineWidth ?? 1.5, dpr);
      ctx.setLineDash(options.lineDash ? [...options.lineDash] : [5, 3]);
      ctx.beginPath();
      ctx.moveTo(samplePx[0], samplePy[0]);
      for (let i = 1; i < samplePx.length; i++) {
        ctx.lineTo(samplePx[i], samplePy[i]);
      }
      ctx.stroke();
      ctx.setLineDash([]);
      if (options.showLabel !== false) {
        const sign = reg.intercept >= 0 ? "+" : "\u2212";
        const text = `y = ${reg.slope.toFixed(2)}x ${sign} ${Math.abs(reg.intercept).toFixed(2)}  \xB7  R\xB2 = ${reg.rSquared.toFixed(3)}`;
        ctx.font = `500 10.5px ${theme.monoFontFamily}`;
        const tw = ctx.measureText(text).width;
        const bw = snapPixel(tw + 14, dpr);
        const bh = snapPixel(20, dpr);
        const placed = placeLabel(
          {
            x: snapPixel(plot.x + plot.width - bw - 6, dpr),
            y: snapPixel(plot.y + 8, dpr),
            width: bw,
            height: bh
          },
          { mode: "dodge", bounds: { x: plot.x + 4, y: plot.y + 4, width: plot.width - 8, height: plot.height - 8 } }
        );
        if (placed.placed) {
          drawEditorialBadge(ctx, text, placed.x, placed.y, bw, bh, color, theme, dpr);
        }
      }
    }
  };
}
function createErrorBarsPlugin(options) {
  return {
    id: options.id ?? "slate-error-bars",
    afterData({ ctx, xScale, yScale, yRightScale, plot, theme, dpr, isHorizontal }) {
      const ys = options.yAxisId === "right" && yRightScale ? yRightScale : yScale;
      const lw = options.lineWidth ?? 1.25;
      const capHalf = (options.capWidth ?? 7) * 0.5;
      ctx.strokeStyle = withAlpha(options.color ?? theme.text, options.opacity ?? 0.72);
      ctx.lineWidth = crispLineWidth(lw, dpr);
      ctx.beginPath();
      for (let i = 0; i < options.bars.length; i++) {
        const b = options.bars[i];
        if (!Number.isFinite(b.x) || !Number.isFinite(b.yLow) || !Number.isFinite(b.yHigh)) continue;
        if (isHorizontal) {
          const py = snapStroke(ys.forward(b.x), dpr, lw);
          if (py < plot.y - capHalf || py > plot.y + plot.height + capHalf) continue;
          const x0 = snapStroke(xScale.forward(b.yLow), dpr, lw);
          const x1 = snapStroke(xScale.forward(b.yHigh), dpr, lw);
          ctx.moveTo(x0, py);
          ctx.lineTo(x1, py);
          ctx.moveTo(x0, py - capHalf);
          ctx.lineTo(x0, py + capHalf);
          ctx.moveTo(x1, py - capHalf);
          ctx.lineTo(x1, py + capHalf);
        } else {
          const px = snapStroke(xScale.forward(b.x), dpr, lw);
          if (px < plot.x - capHalf || px > plot.x + plot.width + capHalf) continue;
          const y0 = snapStroke(ys.forward(b.yLow), dpr, lw);
          const y1 = snapStroke(ys.forward(b.yHigh), dpr, lw);
          ctx.moveTo(px, y0);
          ctx.lineTo(px, y1);
          ctx.moveTo(px - capHalf, y0);
          ctx.lineTo(px + capHalf, y0);
          ctx.moveTo(px - capHalf, y1);
          ctx.lineTo(px + capHalf, y1);
        }
      }
      ctx.stroke();
    }
  };
}
function createConfidenceBandPlugin(options) {
  return {
    id: options.id ?? "slate-confidence-band",
    beforeData({ ctx, xScale, yScale, yRightScale, theme, dpr }) {
      const n = Math.min(options.x.length, options.lower.length, options.upper.length);
      if (n < 2) return;
      const ys = options.yAxisId === "right" && yRightScale ? yRightScale : yScale;
      const color = options.color ?? theme.palette[0];
      const fillStyle = withAlpha(color, options.opacity ?? 0.14);
      const drawRun = (runStart2, runEnd) => {
        if (runEnd - runStart2 + 1 < 2) return;
        ctx.beginPath();
        for (let i = runStart2; i <= runEnd; i++) {
          const px = xScale.forward(options.x[i]);
          const py = ys.forward(options.upper[i]);
          if (i === runStart2) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        for (let i = runEnd; i >= runStart2; i--) {
          ctx.lineTo(xScale.forward(options.x[i]), ys.forward(options.lower[i]));
        }
        ctx.closePath();
        ctx.fillStyle = fillStyle;
        ctx.fill();
        if (options.strokeColor) {
          ctx.strokeStyle = options.strokeColor;
          ctx.lineWidth = crispLineWidth(1, dpr);
          ctx.stroke();
        }
      };
      let runStart = -1;
      for (let i = 0; i < n; i++) {
        const ok = Number.isFinite(options.x[i]) && Number.isFinite(options.lower[i]) && Number.isFinite(options.upper[i]);
        if (ok) {
          if (runStart === -1) runStart = i;
        } else if (runStart !== -1) {
          drawRun(runStart, i - 1);
          runStart = -1;
        }
      }
      if (runStart !== -1) drawRun(runStart, n - 1);
    }
  };
}
function computeEMA(xs, ys, spanOrAlpha) {
  const n = Math.min(xs.length, ys.length);
  const outX = new Float64Array(n);
  const outY = new Float64Array(n);
  if (n === 0) return { x: outX, y: outY };
  const alpha = spanOrAlpha > 0 && spanOrAlpha < 1 ? spanOrAlpha : 2 / (Math.max(1, spanOrAlpha) + 1);
  let ema = NaN;
  for (let i = 0; i < n; i++) {
    outX[i] = xs[i];
    const v = ys[i];
    if (!Number.isFinite(v)) {
      outY[i] = NaN;
      continue;
    }
    ema = Number.isFinite(ema) ? alpha * v + (1 - alpha) * ema : v;
    outY[i] = ema;
  }
  return { x: outX, y: outY };
}
function computeRollingStats(xs, ys, windowSize, sigmaMultiplier = 1.96) {
  const n = Math.min(xs.length, ys.length);
  const w = Math.max(2, Math.round(windowSize));
  const outX = new Float64Array(n);
  const mean = new Float64Array(n);
  const std = new Float64Array(n);
  const lower = new Float64Array(n);
  const upper = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    outX[i] = xs[i];
    const start = Math.max(0, i - w + 1);
    let sum = 0;
    let count = 0;
    for (let j = start; j <= i; j++) {
      const v = ys[j];
      if (Number.isFinite(v)) {
        sum += v;
        count++;
      }
    }
    if (count === 0) {
      mean[i] = NaN;
      std[i] = NaN;
      lower[i] = NaN;
      upper[i] = NaN;
      continue;
    }
    const m = sum / count;
    let sq = 0;
    for (let j = start; j <= i; j++) {
      const v = ys[j];
      if (Number.isFinite(v)) {
        const d = v - m;
        sq += d * d;
      }
    }
    const s = count > 1 ? Math.sqrt(sq / (count - 1)) : 0;
    mean[i] = m;
    std[i] = s;
    lower[i] = m - sigmaMultiplier * s;
    upper[i] = m + sigmaMultiplier * s;
  }
  return { x: outX, mean, std, lower, upper };
}
function createMovingAveragePlugin(options) {
  let cachedXs = null;
  let cachedYs = null;
  let cachedCount = -1;
  let cachedData = null;
  return {
    id: options.id ?? `slate-ma-${options.seriesId}-${options.method ?? "sma"}-${options.window}`,
    hasEndLabel: Boolean(options.label),
    afterData({ ctx, series, xScale, yScale, yRightScale, plot, dpr, isHorizontal, queueEndLabel }) {
      if (isHorizontal) return;
      const target = series.find((s) => s.id === options.seriesId);
      if (!target || !target.visible || target.pointCount < 2) return;
      if (!cachedData || cachedXs !== target.xs || cachedYs !== target.ys || cachedCount !== target.pointCount) {
        cachedData = options.method === "ema" ? computeEMA(target.xs, target.ys, options.window) : computeMovingAverage(target.xs, target.ys, options.window, options.mode ?? "trailing");
        cachedXs = target.xs;
        cachedYs = target.ys;
        cachedCount = target.pointCount;
      }
      const ys = target.yAxisId === "right" && yRightScale ? yRightScale : yScale;
      const color = options.color ?? target.color;
      const cx = cachedData.x;
      const cy = cachedData.y;
      const n = cx.length;
      ctx.strokeStyle = color;
      ctx.lineWidth = crispLineWidth(options.lineWidth ?? 1.8, dpr);
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      if (options.lineDash && options.lineDash.length > 0) {
        ctx.setLineDash([...options.lineDash]);
      }
      ctx.beginPath();
      let started = false;
      let lastPx = NaN;
      let lastPy = NaN;
      for (let i = 0; i < n; i++) {
        const xv = cx[i];
        const yv = cy[i];
        if (!Number.isFinite(xv) || !Number.isFinite(yv)) {
          started = false;
          continue;
        }
        const px = xScale.forward(xv);
        const py = ys.forward(yv);
        if (!started) {
          ctx.moveTo(px, py);
          started = true;
        } else {
          ctx.lineTo(px, py);
        }
        if (px >= plot.x && px <= plot.x + plot.width + 1) {
          lastPx = px;
          lastPy = py;
        }
      }
      ctx.stroke();
      ctx.setLineDash([]);
      if (options.label && Number.isFinite(lastPx) && Number.isFinite(lastPy) && lastPy >= plot.y - 4 && lastPy <= plot.y + plot.height + 4) {
        queueEndLabel({
          anchorX: lastPx,
          anchorY: lastPy,
          text: options.label,
          accentColor: color,
          fontSize: 10,
          fontWeight: 600
        });
      }
    }
  };
}
function createThresholdHighlightPlugin(options) {
  return {
    id: options.id ?? `slate-threshold-${options.seriesId}-${options.threshold}`,
    afterData({ ctx, series, xScale, yScale, yRightScale, plot, theme, dpr, isHorizontal, placeLabel }) {
      if (isHorizontal) return;
      const target = series.find((s) => s.id === options.seriesId);
      if (!target || !target.visible || target.pointCount < 2) return;
      const ys = target.yAxisId === "right" && yRightScale ? yRightScale : yScale;
      const dir = options.direction ?? "above";
      const color = options.color ?? "#c83e32";
      const fillOpacity = options.opacity ?? 0.22;
      const threshPy = ys.forward(options.threshold);
      if (!Number.isFinite(threshPy)) return;
      ctx.save();
      ctx.beginPath();
      if (dir === "above") {
        ctx.rect(plot.x, plot.y, plot.width, Math.max(0, threshPy - plot.y));
      } else {
        ctx.rect(plot.x, threshPy, plot.width, Math.max(0, plot.y + plot.height - threshPy));
      }
      ctx.clip();
      const xs = target.xs;
      const yArr = target.ys;
      const n = target.pointCount;
      ctx.fillStyle = withAlpha(color, fillOpacity);
      let runStart = -1;
      const flush = (start, end) => {
        if (end - start < 1) return;
        ctx.beginPath();
        const firstPx = xScale.forward(xs[start]);
        const lastPx = xScale.forward(xs[end]);
        ctx.moveTo(firstPx, threshPy);
        for (let i = start; i <= end; i++) {
          ctx.lineTo(xScale.forward(xs[i]), ys.forward(yArr[i]));
        }
        ctx.lineTo(lastPx, threshPy);
        ctx.closePath();
        ctx.fill();
      };
      for (let i = 0; i < n; i++) {
        if (Number.isFinite(xs[i]) && Number.isFinite(yArr[i])) {
          if (runStart === -1) runStart = i;
        } else if (runStart !== -1) {
          flush(runStart, i - 1);
          runStart = -1;
        }
      }
      if (runStart !== -1) flush(runStart, n - 1);
      ctx.restore();
      if (options.showThresholdLine !== false) {
        const sy = snapStroke(threshPy, dpr, 1.25);
        ctx.strokeStyle = withAlpha(color, 0.85);
        ctx.lineWidth = crispLineWidth(1.25, dpr);
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(plot.x, sy);
        ctx.lineTo(plot.x + plot.width, sy);
        ctx.stroke();
        ctx.setLineDash([]);
        if (options.label) {
          ctx.font = `600 10px ${theme.monoFontFamily}`;
          const tw = ctx.measureText(options.label).width;
          const bw = snapPixel(tw + 13, dpr);
          const bh = snapPixel(18, dpr);
          const prefY = dir === "above" ? sy - bh - 4 : sy + 4;
          const placed = placeLabel(
            {
              x: snapPixel(plot.x + plot.width - bw - 6, dpr),
              y: snapPixel(prefY, dpr),
              width: bw,
              height: bh
            },
            { mode: "dodge", bounds: { x: plot.x + 4, y: plot.y + 4, width: plot.width - 8, height: plot.height - 8 } }
          );
          if (placed.placed) {
            drawEditorialBadge(ctx, options.label, placed.x, placed.y, bw, bh, color, theme, dpr);
          }
        }
      }
    }
  };
}

// src/core/math/smoothing.ts
function solveSmallLinearSystem(A, b, m) {
  const mat = new Float64Array(A);
  const rhs = new Float64Array(b);
  for (let col = 0; col < m; col++) {
    let pivotRow = col;
    let maxAbs = Math.abs(mat[col * m + col]);
    for (let r = col + 1; r < m; r++) {
      const v = Math.abs(mat[r * m + col]);
      if (v > maxAbs) {
        maxAbs = v;
        pivotRow = r;
      }
    }
    if (maxAbs < 1e-12) continue;
    if (pivotRow !== col) {
      for (let c = col; c < m; c++) {
        const tmp = mat[col * m + c];
        mat[col * m + c] = mat[pivotRow * m + c];
        mat[pivotRow * m + c] = tmp;
      }
      const tmpB = rhs[col];
      rhs[col] = rhs[pivotRow];
      rhs[pivotRow] = tmpB;
    }
    const pivot = mat[col * m + col];
    for (let r = col + 1; r < m; r++) {
      const factor = mat[r * m + col] / pivot;
      if (factor === 0) continue;
      for (let c = col; c < m; c++) {
        mat[r * m + c] -= factor * mat[col * m + c];
      }
      rhs[r] -= factor * rhs[col];
    }
  }
  const x = new Float64Array(m);
  for (let r = m - 1; r >= 0; r--) {
    let sum = rhs[r];
    for (let c = r + 1; c < m; c++) {
      sum -= mat[r * m + c] * x[c];
    }
    const diag = mat[r * m + r];
    x[r] = Math.abs(diag) > 1e-12 ? sum / diag : 0;
  }
  return x;
}
function savitzkyGolayWeights(windowSize, polyOrder, evalOffset = 0) {
  const half = windowSize - 1 >> 1;
  const m = Math.min(polyOrder, windowSize - 1) + 1;
  const ata = new Float64Array(m * m);
  for (let k = 0; k < windowSize; k++) {
    const t = k - half;
    let pRow = 1;
    for (let r = 0; r < m; r++) {
      let pCol = pRow * pRow;
      for (let c = r; c < m; c++) {
        ata[r * m + c] += pCol;
        if (c !== r) ata[c * m + r] += pCol;
        pCol *= t;
      }
      pRow *= t;
    }
  }
  const e = new Float64Array(m);
  let p = 1;
  for (let r = 0; r < m; r++) {
    e[r] = p;
    p *= evalOffset;
  }
  const coeff = solveSmallLinearSystem(ata, e, m);
  const weights = new Float64Array(windowSize);
  for (let k = 0; k < windowSize; k++) {
    const t = k - half;
    let acc = 0;
    let tp = 1;
    for (let j = 0; j < m; j++) {
      acc += coeff[j] * tp;
      tp *= t;
    }
    weights[k] = acc;
  }
  return weights;
}
function computeSavitzkyGolay(xs, ys, window2 = 7, polyOrder = 2) {
  const n = Math.min(xs.length, ys.length);
  const outX = new Float64Array(n);
  const outY = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    outX[i] = xs[i];
    outY[i] = ys[i];
  }
  if (n < 3) return { x: outX, y: outY };
  const order = polyOrder === 3 ? 3 : 2;
  let win = Math.max(order + 1, Math.floor(window2));
  if ((win & 1) === 0) win += 1;
  let runStart = 0;
  while (runStart < n) {
    while (runStart < n && (!Number.isFinite(outX[runStart]) || !Number.isFinite(outY[runStart]))) {
      outY[runStart] = NaN;
      runStart++;
    }
    let runEnd = runStart;
    while (runEnd < n && Number.isFinite(outX[runEnd]) && Number.isFinite(outY[runEnd])) {
      runEnd++;
    }
    const len = runEnd - runStart;
    if (len >= 3) {
      let localWin = Math.min(win, len);
      if ((localWin & 1) === 0) localWin -= 1;
      if (localWin >= 3) {
        const localOrder = Math.min(order, localWin - 1);
        const half = localWin - 1 >> 1;
        const centerW = savitzkyGolayWeights(localWin, localOrder, 0);
        for (let i = half; i < len - half; i++) {
          let sum = 0;
          const base = runStart + i - half;
          for (let k = 0; k < localWin; k++) {
            sum += centerW[k] * ys[base + k];
          }
          outY[runStart + i] = sum;
        }
        for (let i = 0; i < half; i++) {
          const leftW = savitzkyGolayWeights(localWin, localOrder, i - half);
          let sumL = 0;
          for (let k = 0; k < localWin; k++) sumL += leftW[k] * ys[runStart + k];
          outY[runStart + i] = sumL;
          const rightIdx = len - 1 - i;
          const rightW = savitzkyGolayWeights(localWin, localOrder, half - i);
          let sumR = 0;
          const baseR = runStart + len - localWin;
          for (let k = 0; k < localWin; k++) sumR += rightW[k] * ys[baseR + k];
          outY[runStart + rightIdx] = sumR;
        }
      }
    }
    runStart = runEnd;
  }
  return { x: outX, y: outY };
}
function computeGaussianSmooth(xs, ys, bandwidth) {
  const n = Math.min(xs.length, ys.length);
  const outX = new Float64Array(n);
  const outY = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    outX[i] = xs[i];
    outY[i] = ys[i];
  }
  if (n < 2) return { x: outX, y: outY };
  let sigma = bandwidth && bandwidth > 0 ? bandwidth : 0;
  if (sigma <= 0) {
    const diffs = [];
    for (let i = 1; i < n; i++) {
      const dx = Math.abs(outX[i] - outX[i - 1]);
      if (Number.isFinite(dx) && dx > 0) diffs.push(dx);
    }
    if (diffs.length === 0) return { x: outX, y: outY };
    diffs.sort((a, b) => a - b);
    const medianDx = diffs[diffs.length >> 1];
    sigma = medianDx * 1.8;
  }
  const inv2Sig2 = 1 / (2 * sigma * sigma);
  const cutoff = sigma * 3.5;
  let monoAsc = true;
  for (let i = 1; i < n; i++) {
    if (Number.isFinite(outX[i]) && Number.isFinite(outX[i - 1]) && outX[i] < outX[i - 1]) {
      monoAsc = false;
      break;
    }
  }
  for (let i = 0; i < n; i++) {
    const xi = outX[i];
    if (!Number.isFinite(xi) || !Number.isFinite(ys[i])) {
      outY[i] = NaN;
      continue;
    }
    let wSum = 0;
    let ySum = 0;
    if (monoAsc) {
      for (let j = i; j >= 0; j--) {
        if (!Number.isFinite(ys[j]) || !Number.isFinite(outX[j])) break;
        const dx = xi - outX[j];
        if (dx > cutoff) break;
        const w = Math.exp(-(dx * dx) * inv2Sig2);
        wSum += w;
        ySum += w * ys[j];
      }
      for (let j = i + 1; j < n; j++) {
        if (!Number.isFinite(ys[j]) || !Number.isFinite(outX[j])) break;
        const dx = outX[j] - xi;
        if (dx > cutoff) break;
        const w = Math.exp(-(dx * dx) * inv2Sig2);
        wSum += w;
        ySum += w * ys[j];
      }
    } else {
      for (let j = 0; j < n; j++) {
        if (!Number.isFinite(ys[j]) || !Number.isFinite(outX[j])) continue;
        const dx = outX[j] - xi;
        if (Math.abs(dx) > cutoff) continue;
        const w = Math.exp(-(dx * dx) * inv2Sig2);
        wSum += w;
        ySum += w * ys[j];
      }
    }
    outY[i] = wSum > 0 ? ySum / wSum : ys[i];
  }
  return { x: outX, y: outY };
}
function computeLoess(xs, ys, bandwidth = 0.25) {
  const n = Math.min(xs.length, ys.length);
  const outX = new Float64Array(n);
  const outY = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    outX[i] = xs[i];
    outY[i] = ys[i];
  }
  if (n < 3) return { x: outX, y: outY };
  const frac = Math.max(0.05, Math.min(1, Number.isFinite(bandwidth) ? bandwidth : 0.25));
  let runStart = 0;
  while (runStart < n) {
    while (runStart < n && (!Number.isFinite(outX[runStart]) || !Number.isFinite(outY[runStart]))) {
      outY[runStart] = NaN;
      runStart++;
    }
    let runEnd = runStart;
    while (runEnd < n && Number.isFinite(outX[runEnd]) && Number.isFinite(outY[runEnd])) {
      runEnd++;
    }
    const len = runEnd - runStart;
    if (len >= 3) {
      const q = Math.max(3, Math.min(len, Math.min(250, Math.round(len * frac))));
      let left = 0;
      let right = q - 1;
      let ascending = true;
      for (let i = 1; i < len; i++) {
        if (outX[runStart + i] < outX[runStart + i - 1]) {
          ascending = false;
          break;
        }
      }
      for (let i = 0; i < len; i++) {
        const xi = outX[runStart + i];
        let winL = 0;
        let winR = len - 1;
        if (ascending) {
          while (right < len - 1 && outX[runStart + right + 1] - xi < xi - outX[runStart + left]) {
            left++;
            right++;
          }
          winL = left;
          winR = right;
        }
        const maxDist = Math.max(
          Math.abs(xi - outX[runStart + winL]),
          Math.abs(outX[runStart + winR] - xi),
          1e-12
        );
        let sumW = 0;
        let sumWX = 0;
        let sumWXX = 0;
        let sumWY = 0;
        let sumWXY = 0;
        for (let j = winL; j <= winR; j++) {
          const dx = outX[runStart + j] - xi;
          const u = Math.abs(dx) / maxDist;
          if (u >= 1) continue;
          const t = 1 - u * u * u;
          const w = t * t * t;
          const yj = ys[runStart + j];
          sumW += w;
          sumWX += w * dx;
          sumWXX += w * dx * dx;
          sumWY += w * yj;
          sumWXY += w * dx * yj;
        }
        if (sumW <= 1e-12) {
          outY[runStart + i] = ys[runStart + i];
        } else {
          const denom = sumW * sumWXX - sumWX * sumWX;
          if (Math.abs(denom) > 1e-12) {
            outY[runStart + i] = (sumWXX * sumWY - sumWX * sumWXY) / denom;
          } else {
            outY[runStart + i] = sumWY / sumW;
          }
        }
      }
    }
    runStart = runEnd;
  }
  return { x: outX, y: outY };
}
function resolveSmoothConfig(raw) {
  if (!raw) return null;
  if (raw === true) return { enabled: true, method: "savitzky-golay", window: 7, order: 2 };
  return raw.enabled === false ? null : raw;
}
function applySeriesSmoothing(xs, ys, rawConfig) {
  const cfg = resolveSmoothConfig(rawConfig);
  if (!cfg || xs.length < 3) return null;
  const method = cfg.method ?? "savitzky-golay";
  switch (method) {
    case "savitzky-golay":
      return computeSavitzkyGolay(xs, ys, cfg.window ?? 7, cfg.order ?? 2).y;
    case "gaussian":
      return computeGaussianSmooth(xs, ys, cfg.bandwidth).y;
    case "loess":
      return computeLoess(xs, ys, cfg.bandwidth ?? 0.25).y;
    case "ema": {
      const res = computeEMA(xs, ys, cfg.window ?? 7).y;
      return res instanceof Float64Array ? res : Float64Array.from(res);
    }
    case "sma": {
      const res = computeMovingAverage(xs, ys, cfg.window ?? 7, "centered").y;
      return res instanceof Float64Array ? res : Float64Array.from(res);
    }
    default:
      return null;
  }
}

// src/core/data/compile.ts
function isColumnarData(input) {
  return typeof input === "object" && input !== null && !Array.isArray(input) && "x" in input && "y" in input;
}
function isBoxPlotRaw(d) {
  return "values" in d;
}
function toFloat64(arr) {
  if (arr instanceof Float64Array) return arr;
  const out = new Float64Array(arr.length);
  for (let i = 0; i < arr.length; i++) out[i] = arr[i];
  return out;
}
function toFloat32(arr) {
  if (arr instanceof Float32Array) return arr;
  const out = new Float32Array(arr.length);
  for (let i = 0; i < arr.length; i++) out[i] = arr[i];
  return out;
}
function coerceXValue(x, categoryMap, categories, treatAsTime) {
  if (typeof x === "number") {
    return { numeric: x };
  }
  if (x instanceof Date) {
    return { numeric: x.getTime() };
  }
  if (treatAsTime) {
    const parsed = Date.parse(x);
    if (!Number.isNaN(parsed)) {
      return { numeric: parsed };
    }
  }
  let idx = categoryMap.get(x);
  if (idx === void 0) {
    idx = categories.length;
    categoryMap.set(x, idx);
    categories.push(x);
  }
  return { numeric: idx, category: x };
}
function scanBoundsAndMonotonic(xs, ys, y0s) {
  const n = xs.length;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let isMonotonicX = true;
  let prevX = -Infinity;
  for (let i = 0; i < n; i++) {
    const x = xs[i];
    if (Number.isFinite(x)) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (x < prevX) isMonotonicX = false;
      prevX = x;
    }
    const y = ys[i];
    if (Number.isFinite(y)) {
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    if (y0s) {
      const y0 = y0s[i];
      if (Number.isFinite(y0)) {
        if (y0 < minY) minY = y0;
        if (y0 > maxY) maxY = y0;
      }
    }
  }
  return { minX, maxX, minY, maxY, isMonotonicX };
}
function extractColumnarXY(data, categoryMap, categories, treatAsTime) {
  if (isColumnarData(data)) {
    const rawXs = toFloat64(data.x);
    const rawYs = toFloat64(data.y);
    const len = Math.min(rawXs.length, rawYs.length);
    const xs2 = rawXs.length === len ? rawXs : rawXs.subarray(0, len);
    const ys2 = rawYs.length === len ? rawYs : rawYs.subarray(0, len);
    const rawY0s = data.y0 ? toFloat64(data.y0) : null;
    const y0s2 = rawY0s ? rawY0s.length >= len ? rawY0s.subarray(0, len) : rawY0s : null;
    const rawSizes = data.size ? toFloat32(data.size) : null;
    const sizes2 = rawSizes ? rawSizes.length >= len ? rawSizes.subarray(0, len) : rawSizes : null;
    return {
      xs: xs2,
      ys: ys2,
      y0s: y0s2,
      sizes: sizes2,
      pointColors: data.color ?? null,
      pointShapes: data.shape ?? null,
      metas: data.meta ?? null,
      pointCategories: null
    };
  }
  const n = data.length;
  const xs = new Float64Array(n);
  const ys = new Float64Array(n);
  let y0s = null;
  let sizes = null;
  let pointColors = null;
  let pointShapes = null;
  let metas = null;
  let pointCategories = null;
  for (let i = 0; i < n; i++) {
    const item = data[i];
    if (Array.isArray(item)) {
      const tuple = item;
      const cx = coerceXValue(tuple[0], categoryMap, categories, treatAsTime);
      xs[i] = cx.numeric;
      if (cx.category !== void 0) {
        if (!pointCategories) pointCategories = new Array(n);
        pointCategories[i] = cx.category;
      }
      ys[i] = tuple[1] === null || tuple[1] === void 0 ? NaN : tuple[1];
    } else {
      const obj = item;
      const cx = coerceXValue(obj.x, categoryMap, categories, treatAsTime);
      xs[i] = cx.numeric;
      if (cx.category !== void 0) {
        if (!pointCategories) pointCategories = new Array(n);
        pointCategories[i] = cx.category;
      }
      ys[i] = obj.y === null || obj.y === void 0 ? NaN : obj.y;
      if (obj.y0 !== void 0) {
        if (!y0s) {
          y0s = new Float64Array(n);
          y0s.fill(NaN);
        }
        y0s[i] = obj.y0;
      }
      if (obj.size !== void 0) {
        if (!sizes) {
          sizes = new Float32Array(n);
          sizes.fill(NaN);
        }
        sizes[i] = obj.size;
      }
      if (obj.color !== void 0) {
        if (!pointColors) pointColors = new Array(n);
        pointColors[i] = obj.color;
      }
      if (obj.shape !== void 0) {
        if (!pointShapes) pointShapes = new Array(n);
        pointShapes[i] = obj.shape;
      }
      if (obj.meta !== void 0 || obj.label !== void 0) {
        if (!metas) metas = new Array(n);
        metas[i] = obj.meta ?? (obj.label ? { label: obj.label } : void 0);
      }
    }
  }
  return { xs, ys, y0s, sizes, pointColors, pointShapes, metas, pointCategories };
}
function detectXScaleType(rawSeries, xAxis, categoriesCount = 0) {
  if (xAxis?.type) return xAxis.type;
  if (categoriesCount > 0) return "band";
  for (let s = 0; s < rawSeries.length; s++) {
    const cfg = rawSeries[s];
    if (cfg.type === "line" || cfg.type === "area" || cfg.type === "scatter" || cfg.type === "bar") {
      if (Array.isArray(cfg.data) && cfg.data.length > 0) {
        const first = cfg.data[0];
        const xVal = Array.isArray(first) ? first[0] : first.x;
        if (xVal instanceof Date) return "time";
      }
    } else if (cfg.type === "boxplot" && cfg.data.length > 0) {
      if (cfg.data[0].x instanceof Date) return "time";
    }
  }
  return "linear";
}
function compilePrecomputedHistogramBins(rawBins, normalization) {
  const valid = [];
  let totalCount = 0;
  for (let i = 0; i < rawBins.length; i++) {
    const b = rawBins[i];
    if (!Number.isFinite(b.x0) || !Number.isFinite(b.x1) || !Number.isFinite(b.count)) continue;
    const x0 = Math.min(b.x0, b.x1);
    const x1 = Math.max(b.x0, b.x1);
    if (x1 <= x0) continue;
    const count = Math.max(0, b.count);
    valid.push({ ...b, x0, x1, count });
    totalCount += count;
  }
  valid.sort((a, b) => a.x0 - b.x0);
  return valid.map((b, index) => {
    const width = b.x1 - b.x0;
    const probability = b.probability ?? (totalCount > 0 ? b.count / totalCount : 0);
    const density = b.density ?? (totalCount > 0 && width > 0 ? b.count / (totalCount * width) : 0);
    const value = normalization === "density" ? density : normalization === "probability" ? probability : b.count;
    return {
      index,
      x0: b.x0,
      x1: b.x1,
      count: b.count,
      density,
      probability,
      value,
      y0: 0,
      y1: value,
      meta: b.meta
    };
  });
}
function compileDataset(options) {
  const t0 = typeof performance !== "undefined" ? performance.now() : Date.now();
  const {
    series: rawSeries,
    theme,
    xAxis,
    yAxis,
    yAxisRight,
    annotations = [],
    visibility = {},
    soloSeriesId = null,
    seriesOverrides = {}
  } = options;
  const categories = xAxis?.categories ? [...xAxis.categories] : [];
  const categoryMap = /* @__PURE__ */ new Map();
  for (let i = 0; i < categories.length; i++) {
    categoryMap.set(categories[i], i);
  }
  const treatAsTime = xAxis?.type === "time";
  let isHorizontal = false;
  for (let i = 0; i < rawSeries.length; i++) {
    const s = rawSeries[i];
    if ((s.type === "bar" || s.type === "boxplot") && s.orientation === "horizontal") {
      isHorizontal = true;
      break;
    }
  }
  const compiled = new Array(rawSeries.length);
  let totalPoints = 0;
  let hasRightAxis = false;
  const histogramStackGroups = /* @__PURE__ */ new Map();
  const barStackGroups = /* @__PURE__ */ new Map();
  const unstackedBarIndices = [];
  const areaStackGroups = /* @__PURE__ */ new Map();
  for (let i = 0; i < rawSeries.length; i++) {
    const cfg = rawSeries[i];
    const override = seriesOverrides[cfg.id];
    const baseVisible = visibility[cfg.id] !== void 0 ? visibility[cfg.id] : cfg.visible ?? true;
    const isVisible = soloSeriesId !== null ? cfg.id === soloSeriesId : baseVisible;
    const color = override?.color ?? cfg.color ?? getSeriesColor(i, theme.palette);
    const rgba = parseColor(color);
    const opacity = override?.opacity ?? cfg.opacity ?? 1;
    const lineWidthOverride = override?.lineWidth;
    const name = override?.name ?? cfg.name ?? cfg.id;
    const yAxisId = cfg.yAxisId ?? "left";
    if (yAxisId === "right") hasRightAxis = true;
    const zIndex = cfg.zIndex ?? (cfg.type === "area" ? 1 : cfg.type === "bar" || cfg.type === "histogram" ? 2 : 3);
    const showInLegend = cfg.showInLegend ?? true;
    if (cfg.type === "line" || cfg.type === "scatter" || cfg.type === "area") {
      const extracted = extractColumnarXY(cfg.data, categoryMap, categories, treatAsTime);
      const { xs, sizes, pointColors, pointShapes, metas } = extracted;
      let ys = extracted.ys;
      let y0s = extracted.y0s;
      let rawYs = null;
      const isRangeArea = cfg.type === "area" && y0s !== null && !cfg.stackGroup;
      if ((cfg.type === "line" || cfg.type === "area") && cfg.smooth) {
        const smoothCfg = resolveSmoothConfig(cfg.smooth);
        if (smoothCfg) {
          const smoothed = applySeriesSmoothing(xs, ys, smoothCfg);
          if (smoothed) {
            rawYs = ys;
            ys = smoothed;
          }
          if (isRangeArea && y0s) {
            const smoothedY0 = applySeriesSmoothing(xs, y0s, smoothCfg);
            if (smoothedY0) y0s = smoothedY0;
          }
        }
      }
      const bounds = scanBoundsAndMonotonic(xs, ys, y0s);
      if (rawYs && (cfg.type === "line" || cfg.type === "area") && typeof cfg.smooth === "object" && cfg.smooth.showRaw) {
        const rawBounds = scanBoundsAndMonotonic(xs, rawYs, null);
        if (rawBounds.minY < bounds.minY) bounds.minY = rawBounds.minY;
        if (rawBounds.maxY > bounds.maxY) bounds.maxY = rawBounds.maxY;
      }
      totalPoints += xs.length;
      compiled[i] = {
        id: cfg.id,
        name,
        type: cfg.type,
        config: cfg,
        color,
        rgba,
        opacity,
        lineWidthOverride,
        isRangeArea: isRangeArea || void 0,
        rawYs,
        visible: isVisible,
        yAxisId,
        zIndex,
        showInLegend,
        xs,
        ys,
        y0s,
        sizes,
        pointColors,
        pointShapes,
        metas,
        pointCount: xs.length,
        isMonotonicX: bounds.isMonotonicX,
        minX: bounds.minX,
        maxX: bounds.maxX,
        minY: bounds.minY,
        maxY: bounds.maxY,
        seriesIndex: i
      };
      if (cfg.type === "area" && cfg.stackGroup && isVisible) {
        const list = areaStackGroups.get(cfg.stackGroup) ?? [];
        list.push(i);
        areaStackGroups.set(cfg.stackGroup, list);
      }
    } else if (cfg.type === "bar") {
      const extracted = extractColumnarXY(cfg.data, categoryMap, categories, treatAsTime);
      const { xs, ys, y0s, pointColors, metas, pointCategories } = extracted;
      const n = xs.length;
      const bars = new Array(n);
      let hasCustomBaseline = false;
      for (let j = 0; j < n; j++) {
        const val = Number.isFinite(ys[j]) ? ys[j] : 0;
        const base = y0s && j < y0s.length && Number.isFinite(y0s[j]) ? y0s[j] : 0;
        if (base !== 0) hasCustomBaseline = true;
        const xNum = xs[j];
        const catFromIdx = Number.isInteger(xNum) && xNum >= 0 && xNum < categories.length ? categories[xNum] : void 0;
        bars[j] = {
          index: j,
          x: xNum,
          category: pointCategories?.[j] ?? catFromIdx,
          y0: base,
          y1: val,
          rawValue: val,
          groupIndex: 0,
          groupCount: 1,
          meta: metas ? metas[j] : void 0
        };
      }
      totalPoints += n;
      const bounds = scanBoundsAndMonotonic(xs, ys, y0s);
      compiled[i] = {
        id: cfg.id,
        name,
        type: "bar",
        config: cfg,
        color,
        rgba,
        opacity,
        lineWidthOverride,
        visible: isVisible,
        yAxisId,
        zIndex,
        showInLegend,
        xs,
        ys,
        y0s,
        sizes: null,
        pointColors,
        metas,
        pointCount: n,
        isMonotonicX: bounds.isMonotonicX,
        minX: bounds.minX,
        maxX: bounds.maxX,
        minY: hasCustomBaseline ? bounds.minY : Math.min(0, bounds.minY),
        maxY: hasCustomBaseline ? bounds.maxY : Math.max(0, bounds.maxY),
        bars,
        seriesIndex: i
      };
      if (isVisible) {
        if (cfg.stackGroup) {
          const list = barStackGroups.get(cfg.stackGroup) ?? [];
          list.push(i);
          barStackGroups.set(cfg.stackGroup, list);
        } else {
          unstackedBarIndices.push(i);
        }
      }
    } else if (cfg.type === "histogram") {
      const hasPreBins = Array.isArray(cfg.bins) && cfg.bins.length > 0;
      const rawVals = cfg.values ?? [];
      totalPoints += hasPreBins ? cfg.bins.length : rawVals.length;
      compiled[i] = {
        id: cfg.id,
        name,
        type: "histogram",
        config: cfg,
        color,
        rgba,
        opacity,
        lineWidthOverride,
        visible: isVisible,
        yAxisId,
        zIndex,
        showInLegend,
        xs: new Float64Array(0),
        ys: new Float64Array(0),
        y0s: null,
        sizes: null,
        pointColors: null,
        metas: null,
        pointCount: 0,
        isMonotonicX: true,
        minX: Infinity,
        maxX: -Infinity,
        minY: 0,
        maxY: 0,
        bins: [],
        seriesIndex: i
      };
      if (cfg.stackGroup) {
        if (isVisible) {
          const list = histogramStackGroups.get(cfg.stackGroup) ?? [];
          list.push(i);
          histogramStackGroups.set(cfg.stackGroup, list);
        }
      } else if (hasPreBins) {
        const bins = compilePrecomputedHistogramBins(cfg.bins, cfg.normalization ?? "count");
        populateHistogramCompiled(compiled[i], bins);
      } else {
        const edges = computeHistogramEdges(rawVals, {
          binMethod: cfg.binMethod,
          binCount: cfg.binCount,
          binWidth: cfg.binWidth,
          binEdges: cfg.binEdges,
          normalization: cfg.normalization,
          valueRange: cfg.valueRange
        });
        const bins = computeHistogramBinsFromEdges(rawVals, edges, cfg.normalization ?? "count");
        populateHistogramCompiled(compiled[i], bins);
      }
    } else {
      const bCfg = cfg;
      const n = bCfg.data.length;
      const boxes = new Array(n);
      const xs = new Float64Array(n);
      const ys = new Float64Array(n);
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      let isMonotonicX = true;
      let prevX = -Infinity;
      const doJitter = bCfg.jitterOutliers ?? true;
      for (let j = 0; j < n; j++) {
        const d = bCfg.data[j];
        const cx = coerceXValue(d.x, categoryMap, categories, treatAsTime);
        xs[j] = cx.numeric;
        if (Number.isFinite(cx.numeric)) {
          if (cx.numeric < prevX) isMonotonicX = false;
          prevX = cx.numeric;
        }
        let box;
        if (isBoxPlotRaw(d)) {
          box = computeBoxPlotStats(
            d.values,
            d.meta,
            j,
            cx.numeric,
            {
              whiskerMode: bCfg.whiskerMode,
              whiskerMultiplier: bCfg.whiskerMultiplier,
              whiskerPercentiles: bCfg.whiskerPercentiles,
              jitterOutliers: bCfg.jitterOutliers
            },
            cx.category,
            d.label
          );
          totalPoints += d.values.length;
        } else {
          const pre = d;
          const iqr = pre.q3 - pre.q1;
          const count = pre.count ?? 1;
          const notchHalf = 1.58 * iqr / Math.sqrt(Math.max(1, count));
          const outliers = (pre.outliers ?? []).map((o, oi) => {
            const jitterOffset = doJitter ? deterministicJitter((j + 1) * 997 + oi * 31) : 0;
            return typeof o === "number" ? { value: o, index: oi, jitterOffset } : { value: o.value, index: oi, jitterOffset, meta: o.meta };
          });
          box = {
            index: j,
            x: cx.numeric,
            category: cx.category,
            label: pre.label,
            min: pre.min,
            q1: pre.q1,
            median: pre.median,
            q3: pre.q3,
            max: pre.max,
            mean: pre.mean ?? pre.median,
            iqr,
            whiskerLow: pre.whiskerLow ?? pre.min,
            whiskerHigh: pre.whiskerHigh ?? pre.max,
            notchLow: Math.max(pre.q1, pre.median - notchHalf),
            notchHigh: Math.min(pre.q3, pre.median + notchHalf),
            count,
            outliers
          };
          totalPoints += 1 + outliers.length;
        }
        boxes[j] = box;
        ys[j] = box.median;
        if (cx.numeric < minX) minX = cx.numeric;
        if (cx.numeric > maxX) maxX = cx.numeric;
        const lowVal = Math.min(box.min, box.whiskerLow);
        const highVal = Math.max(box.max, box.whiskerHigh);
        if (lowVal < minY) minY = lowVal;
        if (highVal > maxY) maxY = highVal;
        for (let oi = 0; oi < box.outliers.length; oi++) {
          const ov = box.outliers[oi].value;
          if (ov < minY) minY = ov;
          if (ov > maxY) maxY = ov;
        }
      }
      compiled[i] = {
        id: cfg.id,
        name,
        type: "boxplot",
        config: cfg,
        color,
        rgba,
        opacity,
        lineWidthOverride,
        visible: isVisible,
        yAxisId,
        zIndex,
        showInLegend,
        xs,
        ys,
        y0s: null,
        sizes: null,
        pointColors: null,
        metas: null,
        pointCount: n,
        isMonotonicX,
        minX,
        maxX,
        minY,
        maxY,
        boxes,
        seriesIndex: i
      };
    }
  }
  for (const [, indices] of histogramStackGroups) {
    if (indices.length === 0) continue;
    const cfgs = indices.map((idx) => compiled[idx].config);
    const norm = cfgs.find((c) => c.normalization !== void 0)?.normalization ?? "count";
    const stackNorm = cfgs.some((c) => c.stackNormalize === "percent") ? "percent" : "none";
    const allPreBinned = cfgs.every((c) => Array.isArray(c.bins) && c.bins.length > 0);
    let groupBins;
    if (allPreBinned) {
      groupBins = cfgs.map((c) => compilePrecomputedHistogramBins(c.bins, norm));
    } else {
      const binMethod = cfgs.find((c) => c.binMethod !== void 0)?.binMethod;
      const binCount = cfgs.find((c) => c.binCount !== void 0)?.binCount;
      const binWidth = cfgs.find((c) => c.binWidth !== void 0)?.binWidth;
      const binEdges = cfgs.find((c) => c.binEdges !== void 0)?.binEdges;
      const valueRange = cfgs.find((c) => c.valueRange !== void 0)?.valueRange;
      let totalLen = 0;
      for (const idx of indices) {
        totalLen += (compiled[idx].config.values ?? []).length;
      }
      const pooled = new Float64Array(totalLen);
      let offset = 0;
      for (const idx of indices) {
        const vals = compiled[idx].config.values ?? [];
        for (let j = 0; j < vals.length; j++) {
          pooled[offset++] = vals[j];
        }
      }
      const sharedEdges = computeHistogramEdges(pooled, {
        binMethod,
        binCount,
        binWidth,
        binEdges,
        valueRange
      });
      groupBins = indices.map(
        (idx) => computeHistogramBinsFromEdges(
          compiled[idx].config.values ?? [],
          sharedEdges,
          norm
        )
      );
    }
    applyStackedHistogramBins(groupBins, stackNorm);
    for (let k = 0; k < indices.length; k++) {
      compiled[indices[k]].isPercentStacked = stackNorm === "percent";
      populateHistogramCompiled(compiled[indices[k]], groupBins[k]);
    }
  }
  const totalBarColumns = unstackedBarIndices.length + barStackGroups.size;
  let colIdx = 0;
  for (const idx of unstackedBarIndices) {
    const s = compiled[idx];
    if (s.bars) {
      for (let b = 0; b < s.bars.length; b++) {
        s.bars[b].groupIndex = colIdx;
        s.bars[b].groupCount = Math.max(1, totalBarColumns);
      }
    }
    colIdx++;
  }
  for (const [, indices] of barStackGroups) {
    if (indices.length === 0) continue;
    const stackNorm = indices.some(
      (idx) => compiled[idx].config.stackNormalize === "percent"
    ) ? "percent" : "none";
    const absTotals = /* @__PURE__ */ new Map();
    if (stackNorm === "percent") {
      for (const idx of indices) {
        const bars = compiled[idx].bars ?? [];
        for (const bar of bars) {
          absTotals.set(bar.x, (absTotals.get(bar.x) ?? 0) + Math.abs(bar.rawValue));
        }
      }
    }
    const posRunning = /* @__PURE__ */ new Map();
    const negRunning = /* @__PURE__ */ new Map();
    for (const idx of indices) {
      const s = compiled[idx];
      s.isPercentStacked = stackNorm === "percent";
      const bars = s.bars ?? [];
      let minY = Infinity;
      let maxY = -Infinity;
      for (const bar of bars) {
        bar.groupIndex = colIdx;
        bar.groupCount = Math.max(1, totalBarColumns);
        const total = absTotals.get(bar.x) ?? 0;
        const v = stackNorm === "percent" ? total > 0 ? bar.rawValue / total * 100 : 0 : bar.rawValue;
        if (v >= 0) {
          const base = posRunning.get(bar.x) ?? 0;
          bar.y0 = base;
          bar.y1 = base + v;
          posRunning.set(bar.x, bar.y1);
        } else {
          const base = negRunning.get(bar.x) ?? 0;
          bar.y0 = base;
          bar.y1 = base + v;
          negRunning.set(bar.x, bar.y1);
        }
        if (bar.y0 < minY) minY = bar.y0;
        if (bar.y1 < minY) minY = bar.y1;
        if (bar.y0 > maxY) maxY = bar.y0;
        if (bar.y1 > maxY) maxY = bar.y1;
      }
      if (Number.isFinite(minY)) s.minY = minY;
      if (Number.isFinite(maxY)) s.maxY = maxY;
    }
    colIdx++;
  }
  for (const [, indices] of areaStackGroups) {
    if (indices.length === 0) continue;
    const stackNorm = indices.some(
      (idx) => compiled[idx].config.stackNormalize === "percent"
    ) ? "percent" : "none";
    const totalsByX = /* @__PURE__ */ new Map();
    if (stackNorm === "percent") {
      for (const idx of indices) {
        const s = compiled[idx];
        for (let j = 0; j < s.pointCount; j++) {
          const y = s.ys[j];
          if (Number.isFinite(y)) {
            totalsByX.set(s.xs[j], (totalsByX.get(s.xs[j]) ?? 0) + Math.abs(y));
          }
        }
      }
    }
    const runningPos = /* @__PURE__ */ new Map();
    const runningNeg = /* @__PURE__ */ new Map();
    for (const idx of indices) {
      const s = compiled[idx];
      s.isPercentStacked = stackNorm === "percent";
      const newY0 = new Float64Array(s.pointCount);
      const newY1 = new Float64Array(s.pointCount);
      let minY = Infinity;
      let maxY = -Infinity;
      for (let j = 0; j < s.pointCount; j++) {
        const x = s.xs[j];
        const raw = s.ys[j];
        if (!Number.isFinite(raw)) {
          newY0[j] = NaN;
          newY1[j] = NaN;
          continue;
        }
        const tot = totalsByX.get(x) ?? 0;
        const v = stackNorm === "percent" ? tot > 0 ? raw / tot * 100 : 0 : raw;
        if (v >= 0) {
          const base = runningPos.get(x) ?? 0;
          newY0[j] = base;
          newY1[j] = base + v;
          runningPos.set(x, newY1[j]);
        } else {
          const base = runningNeg.get(x) ?? 0;
          newY0[j] = base;
          newY1[j] = base + v;
          runningNeg.set(x, newY1[j]);
        }
        if (newY0[j] < minY) minY = newY0[j];
        if (newY1[j] < minY) minY = newY1[j];
        if (newY0[j] > maxY) maxY = newY0[j];
        if (newY1[j] > maxY) maxY = newY1[j];
      }
      s.y0s = newY0;
      s.ys = newY1;
      if (Number.isFinite(minY)) s.minY = minY;
      if (Number.isFinite(maxY)) s.maxY = maxY;
    }
  }
  const detectedCatScale = detectXScaleType(rawSeries, xAxis, categories.length);
  const xScaleType = isHorizontal ? xAxis?.type ?? "linear" : detectedCatScale;
  const yScaleType = isHorizontal ? yAxis?.type ?? (categories.length > 0 ? "band" : "linear") : yAxis?.type ?? "linear";
  const yRightScaleType = yAxisRight?.type ?? "linear";
  let dMinX = Infinity;
  let dMaxX = -Infinity;
  let dMinY = Infinity;
  let dMaxY = -Infinity;
  let dMinYR = Infinity;
  let dMaxYR = -Infinity;
  const includeSeriesInBounds = (s) => {
    if (isHorizontal) {
      if (Number.isFinite(s.minY)) {
        if (s.minY < dMinX) dMinX = s.minY;
        if (s.maxY > dMaxX) dMaxX = s.maxY;
      }
      if (Number.isFinite(s.minX)) {
        if (s.minX < dMinY) dMinY = s.minX;
        if (s.maxX > dMaxY) dMaxY = s.maxX;
      }
    } else {
      if (Number.isFinite(s.minX)) {
        if (s.minX < dMinX) dMinX = s.minX;
        if (s.maxX > dMaxX) dMaxX = s.maxX;
      }
      if (Number.isFinite(s.minY)) {
        if (s.yAxisId === "right") {
          if (s.minY < dMinYR) dMinYR = s.minY;
          if (s.maxY > dMaxYR) dMaxYR = s.maxY;
        } else {
          if (s.minY < dMinY) dMinY = s.minY;
          if (s.maxY > dMaxY) dMaxY = s.maxY;
        }
      }
    }
  };
  let anyVisible = false;
  for (let i = 0; i < compiled.length; i++) {
    if (compiled[i].visible) {
      anyVisible = true;
      includeSeriesInBounds(compiled[i]);
    }
  }
  if (!anyVisible) {
    for (let i = 0; i < compiled.length; i++) includeSeriesInBounds(compiled[i]);
  }
  if (annotations.length > 0) {
    const resolveAnnVal = (val, scaleType) => {
      if (typeof val === "number") return val;
      if (val instanceof Date) return val.getTime();
      if (scaleType === "time") {
        const parsed = Date.parse(val);
        if (!Number.isNaN(parsed)) return parsed;
      }
      const catIdx = categoryMap.get(val);
      return catIdx !== void 0 ? catIdx : Number(val);
    };
    const expandAxis = (axis, yAxisId, raw) => {
      const targetScale = axis === "x" ? xScaleType : yAxisId === "right" ? yRightScaleType : yScaleType;
      const v = resolveAnnVal(raw, targetScale);
      if (!Number.isFinite(v)) return;
      if (axis === "x") {
        if (v < dMinX) dMinX = v;
        if (v > dMaxX) dMaxX = v;
      } else if (yAxisId === "right") {
        if (v < dMinYR) dMinYR = v;
        if (v > dMaxYR) dMaxYR = v;
      } else {
        if (v < dMinY) dMinY = v;
        if (v > dMaxY) dMaxY = v;
      }
    };
    for (let i = 0; i < annotations.length; i++) {
      const ann = annotations[i];
      if (ann.type === "line" && ann.includeInDomain) {
        expandAxis(ann.axis, ann.yAxisId, ann.value);
      } else if (ann.type === "band" && ann.includeInDomain) {
        expandAxis(ann.axis, ann.yAxisId, ann.from);
        expandAxis(ann.axis, ann.yAxisId, ann.to);
      } else if (ann.type === "box" && ann.includeInDomain) {
        if (ann.xMin !== void 0) expandAxis("x", ann.yAxisId, ann.xMin);
        if (ann.xMax !== void 0) expandAxis("x", ann.yAxisId, ann.xMax);
        if (ann.yMin !== void 0) expandAxis("y", ann.yAxisId, ann.yMin);
        if (ann.yMax !== void 0) expandAxis("y", ann.yAxisId, ann.yMax);
      }
    }
  }
  if (!Number.isFinite(dMinX) || !Number.isFinite(dMaxX)) {
    dMinX = 0;
    dMaxX = 10;
  }
  if (!Number.isFinite(dMinY) || !Number.isFinite(dMaxY)) {
    dMinY = 0;
    dMaxY = 10;
  }
  if (hasRightAxis && (!Number.isFinite(dMinYR) || !Number.isFinite(dMaxYR))) {
    dMinYR = 0;
    dMaxYR = 10;
  }
  const finalizeDomain = (lo, hi, scaleType, axisCfg, defaultPadding, includeZeroIfBars) => {
    if (scaleType === "band") {
      const padOuter = axisCfg?.paddingOuter ?? 0.5;
      const count = Math.max(categories.length, Math.round(hi) + 1);
      return [-padOuter, Math.max(0, count - 1) + padOuter];
    }
    const pinMin = axisCfg?.min === "dataMin";
    const pinMax = axisCfg?.max === "dataMax";
    let min = lo;
    let max = hi;
    if (includeZeroIfBars) {
      if (!pinMin && min > 0) min = 0;
      if (!pinMax && max < 0) max = 0;
    }
    if (min === max) {
      const delta = min === 0 ? 1 : Math.abs(min) * 0.1;
      min -= delta;
      max += delta;
    }
    const padRatio = axisCfg?.domainPadding ?? defaultPadding;
    if (padRatio > 0 && scaleType !== "log") {
      const span = max - min;
      if (!pinMin && (!includeZeroIfBars || min < 0)) min -= span * padRatio;
      if (!pinMax && (!includeZeroIfBars || max > 0)) max += span * padRatio;
    }
    if (axisCfg?.nice && (scaleType === "linear" || scaleType === "symlog")) {
      const [nMin, nMax] = niceDomain(min, max, axisCfg.tickCount ?? 5);
      if (!pinMin && typeof axisCfg.min !== "number") min = nMin;
      if (!pinMax && typeof axisCfg.max !== "number") max = nMax;
    }
    if (typeof axisCfg?.min === "number") min = axisCfg.min;
    if (typeof axisCfg?.max === "number") max = axisCfg.max;
    if (scaleType === "log") {
      min = Math.max(1e-6, min);
      max = Math.max(min * 10, max);
    }
    return [min, max];
  };
  const hasBarOrHist = compiled.some((s) => s.type === "bar" || s.type === "histogram");
  const xDomain = finalizeDomain(
    dMinX,
    dMaxX,
    xScaleType,
    xAxis,
    isHorizontal ? 0.06 : 0,
    isHorizontal && hasBarOrHist
  );
  const yDomain = finalizeDomain(
    dMinY,
    dMaxY,
    yScaleType,
    yAxis,
    isHorizontal ? 0 : 0.06,
    !isHorizontal && hasBarOrHist
  );
  const yRightDomain = hasRightAxis ? finalizeDomain(dMinYR, dMaxYR, yRightScaleType, yAxisRight, 0.06, false) : void 0;
  const t1 = typeof performance !== "undefined" ? performance.now() : Date.now();
  return {
    series: compiled,
    categories,
    xScaleType,
    yScaleType,
    yRightScaleType,
    hasRightAxis,
    isHorizontal,
    dataDomain: {
      x: xDomain,
      y: yDomain,
      yRight: yRightDomain
    },
    totalPoints,
    compileMs: t1 - t0
  };
}
function populateHistogramCompiled(target, bins) {
  const n = bins.length;
  const xs = new Float64Array(n);
  const ys = new Float64Array(n);
  const y0s = new Float64Array(n);
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = 0;
  let maxY = 0;
  for (let i = 0; i < n; i++) {
    const b = bins[i];
    xs[i] = (b.x0 + b.x1) * 0.5;
    ys[i] = b.y1;
    y0s[i] = b.y0;
    if (b.x0 < minX) minX = b.x0;
    if (b.x1 > maxX) maxX = b.x1;
    if (b.y0 < minY) minY = b.y0;
    if (b.y1 > maxY) maxY = b.y1;
  }
  target.bins = bins;
  target.xs = xs;
  target.ys = ys;
  target.y0s = y0s;
  target.pointCount = n;
  target.minX = minX;
  target.maxX = maxX;
  target.minY = minY;
  target.maxY = maxY;
}

// src/core/spatial/hitTest.ts
function buildCSRGrid(seriesList, yAxisId, cols, rows) {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let total = 0;
  for (let s = 0; s < seriesList.length; s++) {
    const ser = seriesList[s];
    if (ser.type !== "scatter" || ser.yAxisId !== yAxisId || ser.pointCount === 0) continue;
    total += ser.pointCount;
    if (ser.minX < minX) minX = ser.minX;
    if (ser.maxX > maxX) maxX = ser.maxX;
    if (ser.minY < minY) minY = ser.minY;
    if (ser.maxY > maxY) maxY = ser.maxY;
  }
  const safeMinX = Number.isFinite(minX) ? minX : 0;
  const safeMinY = Number.isFinite(minY) ? minY : 0;
  const spanX = Number.isFinite(maxX - minX) && maxX > minX ? maxX - minX : 1;
  const spanY = Number.isFinite(maxY - minY) && maxY > minY ? maxY - minY : 1;
  const invCellW = cols / spanX;
  const invCellH = rows / spanY;
  const numCells = cols * rows;
  if (total === 0) {
    return {
      cols,
      rows,
      minX: safeMinX,
      minY: safeMinY,
      invCellW,
      invCellH,
      cellOffsets: new Int32Array(numCells + 1),
      entrySeries: new Int32Array(0),
      entryPoint: new Int32Array(0),
      count: 0
    };
  }
  const cellIndex = (x, y) => {
    let cx = Math.floor((x - safeMinX) * invCellW);
    let cy = Math.floor((y - safeMinY) * invCellH);
    if (cx < 0) cx = 0;
    else if (cx >= cols) cx = cols - 1;
    if (cy < 0) cy = 0;
    else if (cy >= rows) cy = rows - 1;
    return cy * cols + cx;
  };
  const counts = new Int32Array(numCells);
  for (let s = 0; s < seriesList.length; s++) {
    const ser = seriesList[s];
    if (ser.type !== "scatter" || ser.yAxisId !== yAxisId) continue;
    const xs = ser.xs;
    const ys = ser.ys;
    const n = ser.pointCount;
    for (let i = 0; i < n; i++) {
      const y = ys[i];
      if (!Number.isFinite(y) || !Number.isFinite(xs[i])) continue;
      counts[cellIndex(xs[i], y)]++;
    }
  }
  const offsets = new Int32Array(numCells + 1);
  let running = 0;
  for (let c = 0; c < numCells; c++) {
    offsets[c] = running;
    running += counts[c];
  }
  offsets[numCells] = running;
  const cursors = offsets.slice(0, numCells);
  const entrySeries = new Int32Array(running);
  const entryPoint = new Int32Array(running);
  for (let s = 0; s < seriesList.length; s++) {
    const ser = seriesList[s];
    if (ser.type !== "scatter" || ser.yAxisId !== yAxisId) continue;
    const xs = ser.xs;
    const ys = ser.ys;
    const n = ser.pointCount;
    for (let i = 0; i < n; i++) {
      const y = ys[i];
      if (!Number.isFinite(y) || !Number.isFinite(xs[i])) continue;
      const pos = cursors[cellIndex(xs[i], y)]++;
      entrySeries[pos] = s;
      entryPoint[pos] = i;
    }
  }
  return {
    cols,
    rows,
    minX: safeMinX,
    minY: safeMinY,
    invCellW,
    invCellH,
    cellOffsets: offsets,
    entrySeries,
    entryPoint,
    count: running
  };
}
function queryCSRBucket(grid, minX, maxX, minY, maxY, visitor) {
  if (grid.count === 0) return;
  let c0 = Math.floor((minX - grid.minX) * grid.invCellW);
  let c1 = Math.floor((maxX - grid.minX) * grid.invCellW);
  let r0 = Math.floor((minY - grid.minY) * grid.invCellH);
  let r1 = Math.floor((maxY - grid.minY) * grid.invCellH);
  if (c1 < 0 || c0 >= grid.cols || r1 < 0 || r0 >= grid.rows) return;
  if (c0 < 0) c0 = 0;
  if (c1 >= grid.cols) c1 = grid.cols - 1;
  if (r0 < 0) r0 = 0;
  if (r1 >= grid.rows) r1 = grid.rows - 1;
  for (let r = r0; r <= r1; r++) {
    const rowBase = r * grid.cols;
    for (let c = c0; c <= c1; c++) {
      const cell = rowBase + c;
      const start = grid.cellOffsets[cell];
      const end = grid.cellOffsets[cell + 1];
      for (let k = start; k < end; k++) {
        visitor(grid.entrySeries[k], grid.entryPoint[k]);
      }
    }
  }
}
var SpatialPointGrid = class {
  left;
  right;
  count;
  constructor(seriesList, cols = 64, rows = 64) {
    this.left = buildCSRGrid(seriesList, "left", cols, rows);
    this.right = buildCSRGrid(seriesList, "right", cols, rows);
    this.count = this.left.count + this.right.count;
  }
  queryRect(minX, maxX, minY, maxY, visitor, yAxisId) {
    if (this.count === 0) return;
    if (yAxisId !== "right") {
      queryCSRBucket(this.left, minX, maxX, minY, maxY, visitor);
    }
    if (yAxisId !== "left") {
      queryCSRBucket(this.right, minX, maxX, minY, maxY, visitor);
    }
  }
};
function distSqToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-6) {
    const ex2 = px - ax;
    const ey2 = py - ay;
    return ex2 * ex2 + ey2 * ey2;
  }
  let t = ((px - ax) * dx + (py - ay) * dy) / lenSq;
  if (t < 0) t = 0;
  else if (t > 1) t = 1;
  const projX = ax + t * dx;
  const projY = ay + t * dy;
  const ex = px - projX;
  const ey = py - projY;
  return ex * ex + ey * ey;
}
function performHitTest(pointerX, pointerY, ctx) {
  const t0 = typeof performance !== "undefined" ? performance.now() : Date.now();
  const {
    series,
    xScale,
    yScale,
    yRightScale,
    plot,
    isHorizontal,
    categories,
    mode,
    maxItems,
    scatterGrid
  } = ctx;
  if (mode === "none" || series.length === 0) {
    return { nearest: null, items: [], totalMatched: 0, elapsedMs: 0 };
  }
  const maxRadius = ctx.maxRadiusPx ?? 28;
  const maxRadiusSq = maxRadius * maxRadius;
  const dataX = xScale.invert(pointerX);
  const xLowPx = xScale.invert(pointerX - maxRadius);
  const xHighPx = xScale.invert(pointerX + maxRadius);
  const xMinTol = Math.min(xLowPx, xHighPx);
  const xMaxTol = Math.max(xLowPx, xHighPx);
  const xCrossRadius = Math.max(maxRadius, 40);
  const xCrossLow = xScale.invert(pointerX - xCrossRadius);
  const xCrossHigh = xScale.invert(pointerX + xCrossRadius);
  const xMinCross = Math.min(xCrossLow, xCrossHigh);
  const xMaxCross = Math.max(xCrossLow, xCrossHigh);
  const yLLow = yScale.invert(pointerY - maxRadius);
  const yLHigh = yScale.invert(pointerY + maxRadius);
  const yLMinTol = Math.min(yLLow, yLHigh);
  const yLMaxTol = Math.max(yLLow, yLHigh);
  const yRLow = yRightScale ? yRightScale.invert(pointerY - maxRadius) : yLLow;
  const yRHigh = yRightScale ? yRightScale.invert(pointerY + maxRadius) : yLHigh;
  const yRMinTol = Math.min(yRLow, yRHigh);
  const yRMaxTol = Math.max(yRLow, yRHigh);
  const candidates = [];
  const cap = Math.max(1, maxItems);
  let worstCandidateDist = Infinity;
  let worstCandidateIdx = -1;
  let bestOverall = null;
  let bestDistSq = Infinity;
  let totalMatched = 0;
  const canEnterTopK = (dist) => {
    if (candidates.length < cap) return true;
    return dist < worstCandidateDist;
  };
  const considerItem = (item, distSq) => {
    totalMatched++;
    if (distSq < bestDistSq) {
      bestDistSq = distSq;
      bestOverall = item;
    }
    if (mode === "x" || mode === "nearest") {
      if (candidates.length < cap) {
        candidates.push(item);
        if (candidates.length === cap) {
          worstCandidateDist = -1;
          for (let i = 0; i < cap; i++) {
            if (candidates[i].distance > worstCandidateDist) {
              worstCandidateDist = candidates[i].distance;
              worstCandidateIdx = i;
            }
          }
        }
      } else if (item.distance < worstCandidateDist && worstCandidateIdx >= 0) {
        candidates[worstCandidateIdx] = item;
        worstCandidateDist = -1;
        for (let i = 0; i < cap; i++) {
          if (candidates[i].distance > worstCandidateDist) {
            worstCandidateDist = candidates[i].distance;
            worstCandidateIdx = i;
          }
        }
      }
    }
  };
  if (scatterGrid && scatterGrid.count > 0) {
    const visitScatter = (sIdx, pIdx) => {
      const s = series[sIdx];
      if (!s || !s.visible) return;
      const scCfg = s.config;
      if (resolveClampOutliersConfig(scCfg.clampOutliers)) return;
      const ys = s.yAxisId === "right" && yRightScale ? yRightScale : yScale;
      const x = s.xs[pIdx];
      const y = s.ys[pIdx];
      const px = xScale.forward(x);
      const py = ys.forward(y);
      const dx = px - pointerX;
      const dy = py - pointerY;
      const dSq = dx * dx + dy * dy;
      const accept = mode === "x" ? Math.abs(dx) <= maxRadius : dSq <= maxRadiusSq;
      if (accept) {
        const dist = mode === "x" ? Math.abs(dy) : Math.sqrt(dSq);
        const metricSq = mode === "x" ? dy * dy : dSq;
        const baseColor = s.pointColors?.[pIdx] ?? s.color;
        const styled = scCfg.itemStyler ? scCfg.itemStyler({
          x,
          y,
          value: y,
          index: pIdx,
          seriesId: s.id,
          seriesName: s.name,
          defaultColor: baseColor,
          meta: s.metas?.[pIdx]
        }) : void 0;
        const ptShape = styled?.shape ?? s.pointShapes?.[pIdx] ?? scCfg.shape ?? "circle";
        considerItem(
          {
            seriesId: s.id,
            seriesName: s.name,
            seriesType: s.type,
            color: styled?.color ?? baseColor,
            shape: ptShape,
            index: pIdx,
            x,
            y,
            xLabel: xScale.format(x),
            pixelX: px,
            pixelY: py,
            distance: dist,
            meta: s.metas ? s.metas[pIdx] : void 0
          },
          metricSq
        );
      }
    };
    const yLeftDomMin = Math.min(yScale.domain[0], yScale.domain[1]);
    const yLeftDomMax = Math.max(yScale.domain[0], yScale.domain[1]);
    scatterGrid.queryRect(
      xMinTol,
      xMaxTol,
      mode === "x" ? yLeftDomMin : yLMinTol,
      mode === "x" ? yLeftDomMax : yLMaxTol,
      visitScatter,
      "left"
    );
    if (yRightScale) {
      const yRightDomMin = Math.min(yRightScale.domain[0], yRightScale.domain[1]);
      const yRightDomMax = Math.max(yRightScale.domain[0], yRightScale.domain[1]);
      scatterGrid.queryRect(
        xMinTol,
        xMaxTol,
        mode === "x" ? yRightDomMin : yRMinTol,
        mode === "x" ? yRightDomMax : yRMaxTol,
        visitScatter,
        "right"
      );
    }
  }
  for (let sIdx = 0; sIdx < series.length; sIdx++) {
    const s = series[sIdx];
    if (!s.visible || s.type !== "scatter") continue;
    const scCfg = s.config;
    const clampCfg = resolveClampOutliersConfig(scCfg.clampOutliers);
    if (!clampCfg) continue;
    const ys = s.yAxisId === "right" && yRightScale ? yRightScale : yScale;
    const n = s.pointCount;
    for (let pIdx = 0; pIdx < n; pIdx++) {
      const x = s.xs[pIdx];
      const y = s.ys[pIdx];
      if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
      const rawPx = xScale.forward(x);
      const rawPy = ys.forward(y);
      const proj = projectScatterPoint(rawPx, rawPy, plot, clampCfg);
      const dx = proj.px - pointerX;
      const dy = proj.py - pointerY;
      const dSq = dx * dx + dy * dy;
      const accept = mode === "x" ? Math.abs(dx) <= maxRadius : dSq <= maxRadiusSq;
      if (!accept) continue;
      const dist = mode === "x" ? Math.abs(dy) : Math.sqrt(dSq);
      const metricSq = mode === "x" ? dy * dy : dSq;
      const baseColor = s.pointColors?.[pIdx] ?? s.color;
      const styled = scCfg.itemStyler ? scCfg.itemStyler({
        x,
        y,
        value: y,
        index: pIdx,
        seriesId: s.id,
        seriesName: s.name,
        defaultColor: baseColor,
        meta: s.metas?.[pIdx]
      }) : void 0;
      const ptShape = proj.clamped ? styled?.shape ?? clampCfg.shape : styled?.shape ?? s.pointShapes?.[pIdx] ?? scCfg.shape ?? "circle";
      const ptColor = styled?.color ?? (proj.clamped && clampCfg.color ? clampCfg.color : baseColor);
      considerItem(
        {
          seriesId: s.id,
          seriesName: s.name,
          seriesType: s.type,
          color: ptColor,
          shape: ptShape,
          clamped: proj.clamped,
          index: pIdx,
          x,
          y,
          xLabel: xScale.format(x),
          pixelX: proj.px,
          pixelY: proj.py,
          distance: dist,
          meta: s.metas ? s.metas[pIdx] : void 0
        },
        metricSq
      );
    }
  }
  for (let sIdx = 0; sIdx < series.length; sIdx++) {
    const s = series[sIdx];
    if (!s.visible || s.type === "scatter") continue;
    const ysScale = s.yAxisId === "right" && yRightScale ? yRightScale : yScale;
    const yMinTol = s.yAxisId === "right" ? yRMinTol : yLMinTol;
    const yMaxTol = s.yAxisId === "right" ? yRMaxTol : yLMaxTol;
    if (s.type === "line" || s.type === "area") {
      const n = s.pointCount;
      if (n === 0) continue;
      if (mode !== "x") {
        if (s.maxX < xMinTol || s.minX > xMaxTol || s.maxY < yMinTol || s.minY > yMaxTol) {
          continue;
        }
      } else {
        if (s.maxX < xMinCross || s.minX > xMaxCross) {
          continue;
        }
      }
      let bestIdx = -1;
      let bestLocalDistSq = Infinity;
      if (s.isMonotonicX) {
        const idx = lowerBound(s.xs, dataX, n);
        const loIdx = Math.max(0, lowerBound(s.xs, xMinTol, n) - 1);
        const hiIdx = Math.min(n - 1, lowerBound(s.xs, xMaxTol, n));
        const windowLen = hiIdx - loIdx + 1;
        const step = windowLen > 32 ? Math.ceil(windowLen / 32) : 1;
        const checkPair = (a, b) => {
          const xa = s.xs[a];
          const ya = s.ys[a];
          const xb = s.xs[b];
          const yb = s.ys[b];
          const va = Number.isFinite(xa) && Number.isFinite(ya);
          const vb = Number.isFinite(xb) && Number.isFinite(yb);
          if (va) {
            const pxa = xScale.forward(xa);
            const pya = ysScale.forward(ya);
            const da = (pxa - pointerX) ** 2 + (pya - pointerY) ** 2;
            if (da < bestLocalDistSq) {
              bestLocalDistSq = da;
              bestIdx = a;
            }
          }
          if (vb && b !== a) {
            const pxb = xScale.forward(xb);
            const pyb = ysScale.forward(yb);
            const db = (pxb - pointerX) ** 2 + (pyb - pointerY) ** 2;
            if (db < bestLocalDistSq) {
              bestLocalDistSq = db;
              bestIdx = b;
            }
          }
          if (va && vb && b !== a && mode !== "point") {
            const pxa = xScale.forward(xa);
            const pya = ysScale.forward(ya);
            const pxb = xScale.forward(xb);
            const pyb = ysScale.forward(yb);
            const segDistSq = distSqToSegment(pointerX, pointerY, pxa, pya, pxb, pyb);
            if (segDistSq < bestLocalDistSq) {
              bestLocalDistSq = segDistSq;
              bestIdx = Math.abs(pointerX - pxa) <= Math.abs(pointerX - pxb) ? a : b;
            }
          }
        };
        checkPair(Math.max(0, idx - 1), Math.min(n - 1, idx));
        if (windowLen > 2) {
          for (let i = loIdx; i < hiIdx; i += step) {
            const next = Math.min(hiIdx, i + step);
            checkPair(i, next);
          }
        }
      } else {
        for (let i = 0; i < n; i++) {
          const y = s.ys[i];
          if (!Number.isFinite(y)) continue;
          const px = xScale.forward(s.xs[i]);
          const py = ysScale.forward(y);
          const dSq = (px - pointerX) ** 2 + (py - pointerY) ** 2;
          if (dSq < bestLocalDistSq) {
            bestLocalDistSq = dSq;
            bestIdx = i;
          }
        }
      }
      if (bestIdx !== -1) {
        const x = s.xs[bestIdx];
        const y = s.ys[bestIdx];
        const px = xScale.forward(x);
        const py = ysScale.forward(y);
        const xDist = Math.abs(px - pointerX);
        const accept = mode === "x" ? xDist <= Math.max(maxRadius, 40) : bestLocalDistSq <= maxRadiusSq;
        if (accept) {
          const dist = mode === "x" ? Math.abs(py - pointerY) : Math.sqrt(bestLocalDistSq);
          const metricDistSq = mode === "x" ? dist * dist : bestLocalDistSq;
          if (metricDistSq >= bestDistSq && !canEnterTopK(dist)) {
            totalMatched++;
          } else {
            const laCfg = s.config;
            const ptShape = s.pointShapes?.[bestIdx] ?? laCfg.pointShape;
            considerItem(
              {
                seriesId: s.id,
                seriesName: s.name,
                seriesType: s.type,
                color: s.pointColors?.[bestIdx] ?? s.color,
                shape: ptShape,
                index: bestIdx,
                x,
                y,
                xLabel: xScale.format(x),
                pixelX: px,
                pixelY: py,
                distance: dist,
                meta: s.metas ? s.metas[bestIdx] : void 0
              },
              metricDistSq
            );
          }
        }
      }
    } else if (s.type === "bar" && s.bars) {
      const cfg = s.config;
      const pad = cfg.barPadding ?? 0.16;
      const catScale = isHorizontal ? ysScale : xScale;
      const valScale = isHorizontal ? xScale : ysScale;
      const bandPx = catScale.bandwidth ? catScale.bandwidth() : Math.max(12, (isHorizontal ? plot.height : plot.width) / Math.max(1, s.bars.length) * 0.72);
      for (let b = 0; b < s.bars.length; b++) {
        const bar = s.bars[b];
        const slotW = cfg.barWidth ? Math.min(cfg.barWidth, bandPx / Math.max(1, bar.groupCount)) : Math.max(2, bandPx / Math.max(1, bar.groupCount) * (1 - pad));
        const groupOffset = (bar.groupIndex - (bar.groupCount - 1) / 2) * (bandPx / Math.max(1, bar.groupCount));
        const centerCat = catScale.forward(bar.x) + groupOffset;
        const v0 = valScale.forward(bar.y0);
        const v1 = valScale.forward(bar.y1);
        let rx0;
        let rx1;
        let ry0;
        let ry1;
        let anchorX;
        let anchorY;
        if (isHorizontal) {
          ry0 = centerCat - slotW * 0.5;
          ry1 = centerCat + slotW * 0.5;
          rx0 = Math.min(v0, v1);
          rx1 = Math.max(v0, v1);
          anchorX = v1;
          anchorY = centerCat;
        } else {
          rx0 = centerCat - slotW * 0.5;
          rx1 = centerCat + slotW * 0.5;
          ry0 = Math.min(v0, v1);
          ry1 = Math.max(v0, v1);
          anchorX = centerCat;
          anchorY = v1;
        }
        const inRect = pointerX >= rx0 - 2 && pointerX <= rx1 + 2 && pointerY >= ry0 - 2 && pointerY <= ry1 + 2;
        const inCrosshairCat = mode === "x" && (isHorizontal ? Math.abs(pointerY - catScale.forward(bar.x)) <= bandPx * 0.55 : Math.abs(pointerX - catScale.forward(bar.x)) <= bandPx * 0.55);
        if (inRect || inCrosshairCat) {
          const dx = pointerX - anchorX;
          const dy = pointerY - anchorY;
          const dSq = inRect ? Math.min(1, dx * dx + dy * dy) : dx * dx + dy * dy;
          considerItem(
            {
              seriesId: s.id,
              seriesName: s.name,
              seriesType: "bar",
              color: s.color,
              index: bar.index,
              x: bar.x,
              y: bar.rawValue,
              xLabel: bar.category ?? categories[bar.x] ?? catScale.format(bar.x),
              pixelX: anchorX,
              pixelY: anchorY,
              distance: Math.sqrt(dSq),
              meta: bar.meta,
              bar: {
                y0: bar.y0,
                y1: bar.y1,
                value: bar.rawValue,
                percent: s.isPercentStacked || cfg.stackNormalize === "percent" ? bar.y1 - bar.y0 : void 0
              }
            },
            dSq
          );
        }
      }
    } else if (s.type === "histogram" && s.bins) {
      for (let b = 0; b < s.bins.length; b++) {
        const bin = s.bins[b];
        const px0 = xScale.forward(bin.x0);
        const px1 = xScale.forward(bin.x1);
        const py0 = ysScale.forward(bin.y0);
        const py1 = ysScale.forward(bin.y1);
        const left = Math.min(px0, px1);
        const right = Math.max(px0, px1);
        const top = Math.min(py0, py1);
        const bottom = Math.max(py0, py1);
        const inX = pointerX >= left && pointerX <= right;
        const inRect = inX && pointerY >= top - 2 && pointerY <= bottom + 2;
        if (inRect || mode === "x" && inX && bin.count > 0) {
          const anchorX = (left + right) * 0.5;
          const anchorY = py1;
          const dSq = inRect ? 0.5 : (pointerY - (top + bottom) * 0.5) ** 2;
          considerItem(
            {
              seriesId: s.id,
              seriesName: s.name,
              seriesType: "histogram",
              color: s.color,
              index: bin.index,
              x: (bin.x0 + bin.x1) * 0.5,
              y: bin.y1 - bin.y0,
              xLabel: `[${xScale.format(bin.x0)}, ${xScale.format(bin.x1)})`,
              pixelX: anchorX,
              pixelY: anchorY,
              distance: Math.sqrt(dSq),
              bin
            },
            dSq
          );
        }
      }
    } else if (s.type === "boxplot" && s.boxes) {
      const cfg = s.config;
      const catScale = isHorizontal ? ysScale : xScale;
      const valScale = isHorizontal ? xScale : ysScale;
      const bandPx = catScale.bandwidth ? catScale.bandwidth() : Math.max(20, (isHorizontal ? plot.height : plot.width) / Math.max(1, s.boxes.length) * 0.6);
      const boxW = Math.min(cfg.boxWidth ?? bandPx * 0.54, bandPx * 0.82);
      const showOutliers = cfg.showOutliers ?? true;
      const outlierHitR = Math.max(8, (cfg.outlierRadius ?? 3.5) + 5);
      for (let b = 0; b < s.boxes.length; b++) {
        const box = s.boxes[b];
        const centerCat = catScale.forward(box.x);
        let hitOutlier = false;
        if (showOutliers && box.outliers.length > 0) {
          for (let oi = 0; oi < box.outliers.length; oi++) {
            const out = box.outliers[oi];
            const jitterPx = out.jitterOffset * (boxW * 0.28);
            const ox = isHorizontal ? valScale.forward(out.value) : centerCat + jitterPx;
            const oy = isHorizontal ? centerCat + jitterPx : valScale.forward(out.value);
            const dSq = (pointerX - ox) ** 2 + (pointerY - oy) ** 2;
            if (dSq <= outlierHitR * outlierHitR) {
              hitOutlier = true;
              considerItem(
                {
                  seriesId: s.id,
                  seriesName: s.name,
                  seriesType: "boxplot",
                  color: cfg.outlierColor ?? s.color,
                  index: out.index,
                  x: box.x,
                  y: out.value,
                  xLabel: box.label ?? box.category ?? catScale.format(box.x),
                  pixelX: ox,
                  pixelY: oy,
                  distance: Math.sqrt(dSq) * 0.25,
                  // prioritize outlier over box body
                  meta: out.meta,
                  box,
                  outlier: out
                },
                dSq * 0.1
              );
            }
          }
        }
        const wLo = valScale.forward(box.whiskerLow);
        const wHi = valScale.forward(box.whiskerHigh);
        const medPos = valScale.forward(box.median);
        const vMin = Math.min(wLo, wHi);
        const vMax = Math.max(wLo, wHi);
        const inBox = isHorizontal ? pointerY >= centerCat - boxW * 0.6 && pointerY <= centerCat + boxW * 0.6 && (mode === "x" || pointerX >= vMin - 4 && pointerX <= vMax + 4) : pointerX >= centerCat - boxW * 0.6 && pointerX <= centerCat + boxW * 0.6 && (mode === "x" || pointerY >= vMin - 4 && pointerY <= vMax + 4);
        if (!hitOutlier && inBox) {
          const px = isHorizontal ? medPos : centerCat;
          const py = isHorizontal ? centerCat : medPos;
          const dSq = (pointerX - px) ** 2 + (pointerY - py) ** 2;
          considerItem(
            {
              seriesId: s.id,
              seriesName: s.name,
              seriesType: "boxplot",
              color: s.color,
              index: box.index,
              x: box.x,
              y: box.median,
              xLabel: box.label ?? box.category ?? catScale.format(box.x),
              pixelX: px,
              pixelY: py,
              distance: Math.sqrt(dSq),
              box
            },
            dSq
          );
        }
      }
    }
  }
  candidates.sort((a, b) => a.distance - b.distance);
  const items = mode === "point" ? bestOverall ? [bestOverall] : [] : candidates.slice(0, maxItems);
  const t1 = typeof performance !== "undefined" ? performance.now() : Date.now();
  return {
    nearest: bestOverall ?? items[0] ?? null,
    items,
    totalMatched,
    elapsedMs: t1 - t0
  };
}

// src/core/render/webglRenderer.ts
var STYLE_TEX_WIDTH = 1024;
var PRIMITIVE_RESTART = 4294967295;
var cachedWebGL2Support = null;
var LINE_VERT_SRC = `#version 300 es
precision highp float;

layout(location = 0) in vec2 a_pos;
layout(location = 1) in float a_seriesId;

uniform vec2 u_viewMin;
uniform vec2 u_viewInvSpan;
uniform vec4 u_plotNdc; // x0, y0, width, height in NDC (-1..1)
uniform sampler2D u_styleTex;

out vec4 v_color;

void main() {
  int sid = int(a_seriesId + 0.5);
  ivec2 tc = ivec2(sid & 1023, sid >> 10);
  vec4 style = texelFetch(u_styleTex, tc, 0);
  v_color = style;

  // Hide invisible series by moving outside clip space
  if (style.a <= 0.001) {
    gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
    return;
  }

  vec2 norm = (a_pos - u_viewMin) * u_viewInvSpan;
  float ndcX = u_plotNdc.x + norm.x * u_plotNdc.z;
  float ndcY = u_plotNdc.y + norm.y * u_plotNdc.w;
  gl_Position = vec4(ndcX, ndcY, 0.0, 1.0);
}
`;
var LINE_FRAG_SRC = `#version 300 es
precision mediump float;

in vec4 v_color;
out vec4 outColor;

void main() {
  if (v_color.a <= 0.001) discard;
  outColor = vec4(v_color.rgb * v_color.a, v_color.a);
}
`;
var SCATTER_VERT_SRC = `#version 300 es
precision highp float;

layout(location = 0) in vec2 a_corner;   // (-1,-1) to (1,1)
layout(location = 1) in vec2 a_center;   // normalized data space
layout(location = 2) in float a_radius;  // radius in device pixels
layout(location = 3) in float a_seriesId;
layout(location = 4) in float a_shape;

uniform vec2 u_viewMin;
uniform vec2 u_viewInvSpan;
uniform vec4 u_plotNdc;
uniform vec2 u_canvasSize; // device pixels
uniform sampler2D u_styleTex;

out vec2 v_local;
out vec4 v_color;
out float v_shape;
out float v_radiusPx;

void main() {
  int sid = int(a_seriesId + 0.5);
  ivec2 tc = ivec2(sid & 1023, sid >> 10);
  vec4 style = texelFetch(u_styleTex, tc, 0);
  v_color = style;
  v_local = a_corner;
  v_shape = a_shape;
  v_radiusPx = a_radius;

  if (style.a <= 0.001) {
    gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
    return;
  }

  vec2 norm = (a_center - u_viewMin) * u_viewInvSpan;
  // Radius-aware frustum cull before quad expansion so large bubbles never pop early at plot edges
  vec2 margin = ((a_radius + 2.0) * (2.0 / max(u_canvasSize, vec2(1.0)))) / max(abs(u_plotNdc.zw), vec2(1e-4));
  if (norm.x < -margin.x || norm.x > 1.0 + margin.x || norm.y < -margin.y || norm.y > 1.0 + margin.y) {
    gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
    return;
  }

  float ndcX = u_plotNdc.x + norm.x * u_plotNdc.z;
  float ndcY = u_plotNdc.y + norm.y * u_plotNdc.w;
  vec2 offsetNdc = (a_corner * (a_radius + 1.5)) * (2.0 / u_canvasSize);
  gl_Position = vec4(ndcX + offsetNdc.x, ndcY + offsetNdc.y, 0.0, 1.0);
}
`;
var SCATTER_FRAG_SRC = `#version 300 es
precision mediump float;

in vec2 v_local;
in vec4 v_color;
in float v_shape;
in float v_radiusPx;

out vec4 outColor;

void main() {
  if (v_color.a <= 0.001) discard;
  vec2 p = v_local;
  int shape = int(v_shape + 0.5);
  float dist = 0.0;

  if (shape == 0) {
    // Circle
    dist = length(p) - 0.85;
  } else if (shape == 1) {
    // Square
    vec2 d = abs(p) - vec2(0.78);
    dist = max(d.x, d.y);
  } else if (shape == 2) {
    // Diamond
    dist = (abs(p.x) + abs(p.y)) - 0.92;
  } else if (shape == 3) {
    // Clean equilateral upward triangle SDF
    const float k = 1.7320508;
    const float r = 0.78;
    vec2 tp = vec2(abs(p.x) - r, p.y + r / k);
    if (tp.x + k * tp.y > 0.0) tp = vec2(tp.x - k * tp.y, -k * tp.x - tp.y) * 0.5;
    tp.x -= clamp(tp.x, -2.0 * r, 0.0);
    dist = -length(tp) * sign(tp.y);
  } else {
    // Cross
    vec2 ap = abs(p);
    float h = max(ap.x - 0.85, ap.y - 0.24);
    float v = max(ap.x - 0.24, ap.y - 0.85);
    dist = min(h, v);
  }

  float aa = max(0.08, 1.2 / max(v_radiusPx, 1.0));
  float alpha = (1.0 - smoothstep(-aa, aa, dist)) * v_color.a;
  if (alpha <= 0.005) discard;
  outColor = vec4(v_color.rgb * alpha, alpha);
}
`;
function shapeToId(shape) {
  switch (shape) {
    case "square":
      return 1;
    case "diamond":
      return 2;
    case "triangle":
      return 3;
    case "cross":
      return 4;
    case "circle":
    default:
      return 0;
  }
}
function compileShader(gl, type, src) {
  const shader = gl.createShader(type);
  if (!shader) throw new Error("Slate WebGL2: failed to create shader");
  gl.shaderSource(shader, src);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader) ?? "unknown shader compile error";
    gl.deleteShader(shader);
    throw new Error(`Slate WebGL2 shader compile error: ${log}`);
  }
  return shader;
}
function createProgram(gl, vertSrc, fragSrc) {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vertSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fragSrc);
  const prog = gl.createProgram();
  if (!prog) throw new Error("Slate WebGL2: failed to create program");
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    const log = gl.getProgramInfoLog(prog) ?? "unknown link error";
    gl.deleteProgram(prog);
    throw new Error(`Slate WebGL2 program link error: ${log}`);
  }
  return prog;
}
function transformForScale(value, scale) {
  if (scale.type === "log") {
    const minDom = Math.min(scale.domain[0], scale.domain[1]);
    return Math.log(value > 0 ? value : Math.max(1e-6, minDom * 0.5));
  }
  if (scale.type === "symlog") {
    const c = scale.constant || 1;
    return Math.asinh(value / c);
  }
  return value;
}
function getScaleSignature(scale) {
  if (!scale) return "";
  if (scale.type === "symlog") {
    return `symlog:${scale.constant || 1}`;
  }
  return scale.type;
}
var WebGL2Renderer = class {
  canvas;
  gl;
  lineProgram;
  scatterProgram;
  quadVbo;
  styleTex;
  styleTexHeight = 1;
  styleData = new Uint8Array(STYLE_TEX_WIDTH * 4);
  // Uniform locations
  lineUniforms;
  scatterUniforms;
  // Origin & normalization base for Float64 -> Float32 precision preservation
  baseOriginX = 0;
  baseSpanX = 1;
  baseOriginYL = 0;
  baseSpanYL = 1;
  baseOriginYR = 0;
  baseSpanYR = 1;
  uploadedScaleSignature = "";
  lineLeft = { vao: null, vbo: null, ebo: null, indexCount: 0, vertexCount: 0 };
  lineRight = { vao: null, vbo: null, ebo: null, indexCount: 0, vertexCount: 0 };
  scatterLeft = { vao: null, instanceVbo: null, instanceCount: 0 };
  scatterRight = { vao: null, instanceVbo: null, instanceCount: 0 };
  geometryDirty = true;
  lastUploadedSeriesRef = null;
  lastDpr = 1;
  disposed = false;
  contextLost = false;
  handleContextLost;
  handleContextRestored;
  static isSupported() {
    if (cachedWebGL2Support !== null) return cachedWebGL2Support;
    if (typeof document === "undefined") return false;
    try {
      const c = document.createElement("canvas");
      const gl = c.getContext("webgl2", { antialias: true, alpha: true });
      const supported = gl !== null;
      if (gl) {
        gl.getExtension("WEBGL_lose_context")?.loseContext();
      }
      cachedWebGL2Support = supported;
      return supported;
    } catch {
      cachedWebGL2Support = false;
      return false;
    }
  }
  constructor(canvas, onContextLost) {
    this.canvas = canvas;
    const gl = canvas.getContext("webgl2", {
      alpha: true,
      antialias: true,
      premultipliedAlpha: true,
      preserveDrawingBuffer: false,
      powerPreference: "high-performance"
    });
    if (!gl) {
      throw new Error("Slate WebGL2: unable to acquire WebGL2 context");
    }
    this.gl = gl;
    this.handleContextLost = (e) => {
      e.preventDefault();
      this.contextLost = true;
      onContextLost?.();
    };
    this.handleContextRestored = () => {
      this.contextLost = false;
      this.geometryDirty = true;
    };
    canvas.addEventListener("webglcontextlost", this.handleContextLost);
    canvas.addEventListener("webglcontextrestored", this.handleContextRestored);
    this.lineProgram = createProgram(gl, LINE_VERT_SRC, LINE_FRAG_SRC);
    this.scatterProgram = createProgram(gl, SCATTER_VERT_SRC, SCATTER_FRAG_SRC);
    this.lineUniforms = {
      viewMin: gl.getUniformLocation(this.lineProgram, "u_viewMin"),
      viewInvSpan: gl.getUniformLocation(this.lineProgram, "u_viewInvSpan"),
      plotNdc: gl.getUniformLocation(this.lineProgram, "u_plotNdc"),
      styleTex: gl.getUniformLocation(this.lineProgram, "u_styleTex")
    };
    this.scatterUniforms = {
      viewMin: gl.getUniformLocation(this.scatterProgram, "u_viewMin"),
      viewInvSpan: gl.getUniformLocation(this.scatterProgram, "u_viewInvSpan"),
      plotNdc: gl.getUniformLocation(this.scatterProgram, "u_plotNdc"),
      canvasSize: gl.getUniformLocation(this.scatterProgram, "u_canvasSize"),
      styleTex: gl.getUniformLocation(this.scatterProgram, "u_styleTex")
    };
    const quadVbo = gl.createBuffer();
    if (!quadVbo) throw new Error("Slate WebGL2: failed to create quad VBO");
    this.quadVbo = quadVbo;
    gl.bindBuffer(gl.ARRAY_BUFFER, quadVbo);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW
    );
    const styleTex = gl.createTexture();
    if (!styleTex) throw new Error("Slate WebGL2: failed to create style texture");
    this.styleTex = styleTex;
    gl.bindTexture(gl.TEXTURE_2D, styleTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      STYLE_TEX_WIDTH,
      1,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      this.styleData
    );
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  markGeometryDirty() {
    this.geometryDirty = true;
  }
  uploadStyleTexture(series, highlightedSeriesId, dimOpacity) {
    const gl = this.gl;
    const count = series.length;
    const neededHeight = Math.max(1, Math.ceil(Math.max(1, count) / STYLE_TEX_WIDTH));
    const neededBytes = STYLE_TEX_WIDTH * neededHeight * 4;
    const resized = neededHeight !== this.styleTexHeight || this.styleData.length !== neededBytes;
    if (resized) {
      this.styleTexHeight = neededHeight;
      this.styleData = new Uint8Array(neededBytes);
    }
    const buf = this.styleData;
    const hasHighlight = highlightedSeriesId !== null;
    for (let i = 0; i < count; i++) {
      const s = series[i];
      const off = i * 4;
      if (!s.visible) {
        buf[off] = 0;
        buf[off + 1] = 0;
        buf[off + 2] = 0;
        buf[off + 3] = 0;
        continue;
      }
      const alphaFactor = hasHighlight && s.id !== highlightedSeriesId ? dimOpacity : 1;
      const a = Math.max(0, Math.min(1, s.rgba[3] * s.opacity * alphaFactor));
      buf[off] = Math.round(s.rgba[0] * 255);
      buf[off + 1] = Math.round(s.rgba[1] * 255);
      buf[off + 2] = Math.round(s.rgba[2] * 255);
      buf[off + 3] = Math.round(a * 255);
    }
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.styleTex);
    if (resized) {
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        STYLE_TEX_WIDTH,
        this.styleTexHeight,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        buf
      );
    } else {
      gl.texSubImage2D(
        gl.TEXTURE_2D,
        0,
        0,
        0,
        STYLE_TEX_WIDTH,
        this.styleTexHeight,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        buf
      );
    }
  }
  uploadGeometry(series, gpuSeriesMask, xScale, yScale, yRightScale, dpr) {
    const gl = this.gl;
    const tx0 = transformForScale(xScale.domain[0], xScale);
    const tx1 = transformForScale(xScale.domain[1], xScale);
    this.baseOriginX = Math.min(tx0, tx1);
    this.baseSpanX = Math.max(1e-12, Math.abs(tx1 - tx0));
    const tyl0 = transformForScale(yScale.domain[0], yScale);
    const tyl1 = transformForScale(yScale.domain[1], yScale);
    this.baseOriginYL = Math.min(tyl0, tyl1);
    this.baseSpanYL = Math.max(1e-12, Math.abs(tyl1 - tyl0));
    if (yRightScale) {
      const tyr0 = transformForScale(yRightScale.domain[0], yRightScale);
      const tyr1 = transformForScale(yRightScale.domain[1], yRightScale);
      this.baseOriginYR = Math.min(tyr0, tyr1);
      this.baseSpanYR = Math.max(1e-12, Math.abs(tyr1 - tyr0));
    }
    let lineLVerts = 0;
    let lineLIndices = 0;
    let lineRVerts = 0;
    let lineRIndices = 0;
    let scatLCount = 0;
    let scatRCount = 0;
    for (let i = 0; i < series.length; i++) {
      if (gpuSeriesMask[i] === 0) continue;
      const s = series[i];
      if (s.type === "line") {
        if (s.yAxisId === "right" && yRightScale) {
          lineRVerts += s.pointCount;
          lineRIndices += s.pointCount + 1;
        } else {
          lineLVerts += s.pointCount;
          lineLIndices += s.pointCount + 1;
        }
      } else if (s.type === "scatter") {
        if (s.yAxisId === "right" && yRightScale) {
          scatRCount += s.pointCount;
        } else {
          scatLCount += s.pointCount;
        }
      }
    }
    this.buildLineGroup(
      gl,
      this.lineLeft,
      series,
      gpuSeriesMask,
      "left",
      lineLVerts,
      lineLIndices,
      xScale,
      yScale,
      this.baseOriginYL,
      this.baseSpanYL
    );
    if (yRightScale && lineRVerts > 0) {
      this.buildLineGroup(
        gl,
        this.lineRight,
        series,
        gpuSeriesMask,
        "right",
        lineRVerts,
        lineRIndices,
        xScale,
        yRightScale,
        this.baseOriginYR,
        this.baseSpanYR
      );
    } else {
      this.lineRight.indexCount = 0;
      this.lineRight.vertexCount = 0;
    }
    this.buildScatterGroup(
      gl,
      this.scatterLeft,
      series,
      gpuSeriesMask,
      "left",
      scatLCount,
      xScale,
      yScale,
      this.baseOriginYL,
      this.baseSpanYL,
      dpr
    );
    if (yRightScale && scatRCount > 0) {
      this.buildScatterGroup(
        gl,
        this.scatterRight,
        series,
        gpuSeriesMask,
        "right",
        scatRCount,
        xScale,
        yRightScale,
        this.baseOriginYR,
        this.baseSpanYR,
        dpr
      );
    } else {
      this.scatterRight.instanceCount = 0;
    }
    this.geometryDirty = false;
    this.lastUploadedSeriesRef = series;
    this.lastDpr = dpr;
    this.uploadedScaleSignature = `${getScaleSignature(xScale)}|${getScaleSignature(yScale)}|${getScaleSignature(yRightScale)}`;
  }
  buildLineGroup(gl, target, series, gpuSeriesMask, yAxisId, maxVerts, maxIndices, xScale, yScale, originY, spanY) {
    if (maxVerts === 0) {
      target.indexCount = 0;
      target.vertexCount = 0;
      return;
    }
    const verts = new Float32Array(maxVerts * 3);
    const indices = new Uint32Array(maxIndices + 64);
    let vCursor = 0;
    let iCursor = 0;
    const invSpanX = 1 / this.baseSpanX;
    const invSpanY = 1 / spanY;
    const isLinearX = xScale.type === "linear" || xScale.type === "time" || xScale.type === "band";
    const isLinearY = yScale.type === "linear" || yScale.type === "time" || yScale.type === "band";
    const orderedIndices = [];
    for (let sIdx = 0; sIdx < series.length; sIdx++) {
      if (gpuSeriesMask[sIdx] === 0) continue;
      const s = series[sIdx];
      if (s.type === "line" && s.yAxisId === yAxisId && s.pointCount > 0) {
        orderedIndices.push(sIdx);
      }
    }
    orderedIndices.sort((a, b) => series[a].zIndex - series[b].zIndex || a - b);
    for (let oi = 0; oi < orderedIndices.length; oi++) {
      const sIdx = orderedIndices[oi];
      const s = series[sIdx];
      const connectNulls = s.config.connectNulls ?? false;
      const xs = s.xs;
      const ys = s.ys;
      const n = s.pointCount;
      let runStarted = false;
      for (let i = 0; i < n; i++) {
        const y = ys[i];
        const x = xs[i];
        if (!Number.isFinite(y) || !Number.isFinite(x)) {
          if (!connectNulls && runStarted) {
            if (iCursor < indices.length) indices[iCursor++] = PRIMITIVE_RESTART;
            runStarted = false;
          }
          continue;
        }
        const tx = isLinearX ? x : transformForScale(x, xScale);
        const ty = isLinearY ? y : transformForScale(y, yScale);
        const vOff = vCursor * 3;
        verts[vOff] = (tx - this.baseOriginX) * invSpanX;
        verts[vOff + 1] = (ty - originY) * invSpanY;
        verts[vOff + 2] = sIdx;
        if (iCursor < indices.length) indices[iCursor++] = vCursor;
        vCursor++;
        runStarted = true;
      }
      if (runStarted && iCursor < indices.length) {
        indices[iCursor++] = PRIMITIVE_RESTART;
      }
    }
    if (!target.vao) target.vao = gl.createVertexArray();
    if (!target.vbo) target.vbo = gl.createBuffer();
    if (!target.ebo) target.ebo = gl.createBuffer();
    gl.bindVertexArray(target.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, target.vbo);
    gl.bufferData(gl.ARRAY_BUFFER, verts.subarray(0, vCursor * 3), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 12, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 12, 8);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, target.ebo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices.subarray(0, iCursor), gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    target.vertexCount = vCursor;
    target.indexCount = iCursor;
  }
  buildScatterGroup(gl, target, series, gpuSeriesMask, yAxisId, maxCount, xScale, yScale, originY, spanY, dpr) {
    if (maxCount === 0) {
      target.instanceCount = 0;
      return;
    }
    const data = new Float32Array(maxCount * 5);
    let cursor = 0;
    const invSpanX = 1 / this.baseSpanX;
    const invSpanY = 1 / spanY;
    const isLinearX = xScale.type === "linear" || xScale.type === "time" || xScale.type === "band";
    const isLinearY = yScale.type === "linear" || yScale.type === "time" || yScale.type === "band";
    const orderedIndices = [];
    for (let sIdx = 0; sIdx < series.length; sIdx++) {
      if (gpuSeriesMask[sIdx] === 0) continue;
      const s = series[sIdx];
      if (s.type === "scatter" && s.yAxisId === yAxisId && s.pointCount > 0) {
        orderedIndices.push(sIdx);
      }
    }
    orderedIndices.sort((a, b) => series[a].zIndex - series[b].zIndex || a - b);
    for (let oi = 0; oi < orderedIndices.length; oi++) {
      const sIdx = orderedIndices[oi];
      const s = series[sIdx];
      const cfg = s.config;
      const defaultRadius = (cfg.pointRadius ?? 3.5) * dpr;
      const shapeId = shapeToId(cfg.shape);
      const xs = s.xs;
      const ys = s.ys;
      const sizes = s.sizes;
      const n = s.pointCount;
      let minSz = Infinity;
      let maxSz = -Infinity;
      if (sizes && cfg.sizeRange) {
        for (let i = 0; i < n; i++) {
          const sv = sizes[i];
          if (Number.isFinite(sv)) {
            if (sv < minSz) minSz = sv;
            if (sv > maxSz) maxSz = sv;
          }
        }
      }
      const szSpan = maxSz - minSz || 1;
      for (let i = 0; i < n; i++) {
        const x = xs[i];
        const y = ys[i];
        if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
        let r = defaultRadius;
        if (sizes && Number.isFinite(sizes[i])) {
          if (cfg.sizeRange) {
            const t = (sizes[i] - minSz) / szSpan;
            r = (cfg.sizeRange[0] + t * (cfg.sizeRange[1] - cfg.sizeRange[0])) * dpr;
          } else {
            r = Math.max(1.5, sizes[i]) * dpr;
          }
        }
        const tx = isLinearX ? x : transformForScale(x, xScale);
        const ty = isLinearY ? y : transformForScale(y, yScale);
        const off = cursor * 5;
        data[off] = (tx - this.baseOriginX) * invSpanX;
        data[off + 1] = (ty - originY) * invSpanY;
        data[off + 2] = r;
        data[off + 3] = sIdx;
        data[off + 4] = shapeId;
        cursor++;
      }
    }
    if (!target.vao) target.vao = gl.createVertexArray();
    if (!target.instanceVbo) target.instanceVbo = gl.createBuffer();
    gl.bindVertexArray(target.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadVbo);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0);
    gl.vertexAttribDivisor(0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, target.instanceVbo);
    gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, cursor * 5), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 0);
    gl.vertexAttribDivisor(1, 1);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 20, 8);
    gl.vertexAttribDivisor(2, 1);
    gl.enableVertexAttribArray(3);
    gl.vertexAttribPointer(3, 1, gl.FLOAT, false, 20, 12);
    gl.vertexAttribDivisor(3, 1);
    gl.enableVertexAttribArray(4);
    gl.vertexAttribPointer(4, 1, gl.FLOAT, false, 20, 16);
    gl.vertexAttribDivisor(4, 1);
    gl.bindVertexArray(null);
    target.instanceCount = cursor;
  }
  render(params) {
    if (this.disposed || this.contextLost) return 0;
    const {
      series,
      xScale,
      yScale,
      yRightScale,
      plot,
      width,
      height,
      dpr,
      deviceWidth,
      deviceHeight,
      highlightedSeriesId,
      dimOpacity,
      gpuSeriesMask
    } = params;
    const gl = this.gl;
    const devW = Math.max(1, Math.round(deviceWidth ?? width * dpr));
    const devH = Math.max(1, Math.round(deviceHeight ?? height * dpr));
    if (this.canvas.width !== devW || this.canvas.height !== devH) {
      this.canvas.width = devW;
      this.canvas.height = devH;
    }
    const curSpanX = Math.abs(
      transformForScale(xScale.domain[1], xScale) - transformForScale(xScale.domain[0], xScale)
    );
    const curSpanYL = Math.abs(
      transformForScale(yScale.domain[1], yScale) - transformForScale(yScale.domain[0], yScale)
    );
    const scaleSig = `${getScaleSignature(xScale)}|${getScaleSignature(yScale)}|${getScaleSignature(yRightScale)}`;
    const needsRebase = curSpanX > 0 && (this.baseSpanX / curSpanX > 5e3 || curSpanX / this.baseSpanX > 5e3) || curSpanYL > 0 && (this.baseSpanYL / curSpanYL > 5e3 || curSpanYL / this.baseSpanYL > 5e3);
    if (this.geometryDirty || this.lastUploadedSeriesRef !== series || this.lastDpr !== dpr || this.uploadedScaleSignature !== scaleSig || needsRebase) {
      this.uploadGeometry(series, gpuSeriesMask, xScale, yScale, yRightScale, dpr);
    }
    this.uploadStyleTexture(series, highlightedSeriesId, dimOpacity);
    gl.viewport(0, 0, devW, devH);
    gl.disable(gl.SCISSOR_TEST);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (plot.width <= 0 || plot.height <= 0) return 0;
    const scaleX = devW / width;
    const scaleY = devH / height;
    const scX = Math.max(0, Math.floor(plot.x * scaleX));
    const scY = Math.max(0, Math.floor((height - (plot.y + plot.height)) * scaleY));
    const scW = Math.max(1, Math.ceil(plot.width * scaleX));
    const scH = Math.max(1, Math.ceil(plot.height * scaleY));
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(scX, scY, scW, scH);
    const ndcX0 = plot.x / width * 2 - 1;
    const ndcW = plot.width / width * 2;
    const ndcY0 = (height - (plot.y + plot.height)) / height * 2 - 1;
    const ndcH = plot.height / height * 2;
    const rawMinX = (transformForScale(xScale.domain[0], xScale) - this.baseOriginX) / this.baseSpanX;
    const rawMaxX = (transformForScale(xScale.domain[1], xScale) - this.baseOriginX) / this.baseSpanX;
    const xInverted = xScale.range[0] > xScale.range[1];
    const viewMinX = xInverted ? rawMaxX : rawMinX;
    const viewMaxX = xInverted ? rawMinX : rawMaxX;
    const invViewSpanX = 1 / (viewMaxX - viewMinX || 1e-12);
    const rawMinYL = (transformForScale(yScale.domain[0], yScale) - this.baseOriginYL) / this.baseSpanYL;
    const rawMaxYL = (transformForScale(yScale.domain[1], yScale) - this.baseOriginYL) / this.baseSpanYL;
    const yLInverted = yScale.range[0] < yScale.range[1];
    const viewMinYL = yLInverted ? rawMaxYL : rawMinYL;
    const viewMaxYL = yLInverted ? rawMinYL : rawMaxYL;
    const invViewSpanYL = 1 / (viewMaxYL - viewMinYL || 1e-12);
    let viewMinYR = 0;
    let invViewSpanYR = 1;
    if (yRightScale) {
      const rawMinYR = (transformForScale(yRightScale.domain[0], yRightScale) - this.baseOriginYR) / this.baseSpanYR;
      const rawMaxYR = (transformForScale(yRightScale.domain[1], yRightScale) - this.baseOriginYR) / this.baseSpanYR;
      const yRInverted = yRightScale.range[0] < yRightScale.range[1];
      viewMinYR = yRInverted ? rawMaxYR : rawMinYR;
      const viewMaxYR = yRInverted ? rawMinYR : rawMaxYR;
      invViewSpanYR = 1 / (viewMaxYR - viewMinYR || 1e-12);
    }
    let drawnVertices = 0;
    if (this.lineLeft.indexCount > 0 || this.lineRight.indexCount > 0) {
      gl.useProgram(this.lineProgram);
      gl.uniform4f(this.lineUniforms.plotNdc, ndcX0, ndcY0, ndcW, ndcH);
      gl.uniform1i(this.lineUniforms.styleTex, 0);
      if (this.lineLeft.indexCount > 0 && this.lineLeft.vao) {
        gl.uniform2f(this.lineUniforms.viewMin, viewMinX, viewMinYL);
        gl.uniform2f(this.lineUniforms.viewInvSpan, invViewSpanX, invViewSpanYL);
        gl.bindVertexArray(this.lineLeft.vao);
        gl.drawElements(gl.LINE_STRIP, this.lineLeft.indexCount, gl.UNSIGNED_INT, 0);
        drawnVertices += this.lineLeft.vertexCount;
      }
      if (this.lineRight.indexCount > 0 && this.lineRight.vao && yRightScale) {
        gl.uniform2f(this.lineUniforms.viewMin, viewMinX, viewMinYR);
        gl.uniform2f(this.lineUniforms.viewInvSpan, invViewSpanX, invViewSpanYR);
        gl.bindVertexArray(this.lineRight.vao);
        gl.drawElements(gl.LINE_STRIP, this.lineRight.indexCount, gl.UNSIGNED_INT, 0);
        drawnVertices += this.lineRight.vertexCount;
      }
      gl.bindVertexArray(null);
    }
    if (this.scatterLeft.instanceCount > 0 || this.scatterRight.instanceCount > 0) {
      gl.useProgram(this.scatterProgram);
      gl.uniform4f(this.scatterUniforms.plotNdc, ndcX0, ndcY0, ndcW, ndcH);
      gl.uniform2f(this.scatterUniforms.canvasSize, devW, devH);
      gl.uniform1i(this.scatterUniforms.styleTex, 0);
      if (this.scatterLeft.instanceCount > 0 && this.scatterLeft.vao) {
        gl.uniform2f(this.scatterUniforms.viewMin, viewMinX, viewMinYL);
        gl.uniform2f(this.scatterUniforms.viewInvSpan, invViewSpanX, invViewSpanYL);
        gl.bindVertexArray(this.scatterLeft.vao);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.scatterLeft.instanceCount);
        drawnVertices += this.scatterLeft.instanceCount;
      }
      if (this.scatterRight.instanceCount > 0 && this.scatterRight.vao && yRightScale) {
        gl.uniform2f(this.scatterUniforms.viewMin, viewMinX, viewMinYR);
        gl.uniform2f(this.scatterUniforms.viewInvSpan, invViewSpanX, invViewSpanYR);
        gl.bindVertexArray(this.scatterRight.vao);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.scatterRight.instanceCount);
        drawnVertices += this.scatterRight.instanceCount;
      }
      gl.bindVertexArray(null);
    }
    gl.disable(gl.SCISSOR_TEST);
    return drawnVertices;
  }
  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.canvas.removeEventListener("webglcontextlost", this.handleContextLost);
    this.canvas.removeEventListener("webglcontextrestored", this.handleContextRestored);
    if (this.contextLost) return;
    const gl = this.gl;
    const freeLine = (g) => {
      if (g.vao) gl.deleteVertexArray(g.vao);
      if (g.vbo) gl.deleteBuffer(g.vbo);
      if (g.ebo) gl.deleteBuffer(g.ebo);
    };
    const freeScat = (g) => {
      if (g.vao) gl.deleteVertexArray(g.vao);
      if (g.instanceVbo) gl.deleteBuffer(g.instanceVbo);
    };
    freeLine(this.lineLeft);
    freeLine(this.lineRight);
    freeScat(this.scatterLeft);
    freeScat(this.scatterRight);
    gl.deleteBuffer(this.quadVbo);
    gl.deleteTexture(this.styleTex);
    gl.deleteProgram(this.lineProgram);
    gl.deleteProgram(this.scatterProgram);
  }
};

// src/core/export.ts
var svgClipCounter = 0;
function triggerBrowserDownload(blobOrUrl, filename) {
  if (typeof document === "undefined") return;
  const link = document.createElement("a");
  let objectUrl = null;
  if (typeof blobOrUrl === "string") {
    link.href = blobOrUrl;
  } else {
    objectUrl = URL.createObjectURL(blobOrUrl);
    link.href = objectUrl;
  }
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  if (objectUrl) {
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1e3);
  }
}
async function exportChartImage(source, options) {
  const format = options?.format ?? "png";
  const quality = options?.quality ?? 0.96;
  const dpr = Math.max(1, Math.min(4, options?.pixelRatio ?? 2));
  const theme = options?.backgroundColor ? { ...source.theme, background: options.backgroundColor, plotBackground: options.backgroundColor } : source.theme;
  const chartW = Math.max(120, Math.round(options?.width ?? source.width));
  const chartH = Math.max(100, Math.round(options?.height ?? source.height));
  const layout = source.buildExportLayout(chartW, chartH, false);
  const titleHeight = options?.title ? options?.subtitle ? 52 : 34 : options?.subtitle ? 26 : 0;
  const visibleLegendSeries = options?.includeLegend ? source.series.filter((s) => s.showInLegend && s.visible).slice(0, 20) : [];
  const legendHeight = visibleLegendSeries.length > 0 ? 34 : 0;
  const footerHeight = options?.footer ? 24 : 0;
  const outW = chartW;
  const outH = chartH + titleHeight + legendHeight + footerHeight;
  const pixelWidth = Math.round(outW * dpr);
  const pixelHeight = Math.round(outH * dpr);
  const outCanvas = document.createElement("canvas");
  outCanvas.width = pixelWidth;
  outCanvas.height = pixelHeight;
  const ctx = outCanvas.getContext("2d");
  if (!ctx) throw new Error("Slate export: unable to create 2D canvas context");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = theme.background;
  ctx.fillRect(0, 0, outW, outH);
  const hairline = crispLineWidth(1, dpr);
  if (options?.title || options?.subtitle) {
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    if (options.title) {
      ctx.fillStyle = theme.text;
      ctx.font = `700 15.5px ${theme.fontFamily}`;
      ctx.fillText(options.title, snapPixel(16, dpr), snapPixel(11, dpr));
    }
    if (options.subtitle) {
      ctx.fillStyle = theme.textMuted;
      ctx.font = `400 11.5px ${theme.fontFamily}`;
      ctx.fillText(options.subtitle, snapPixel(16, dpr), snapPixel(options.title ? 31 : 8, dpr));
    }
    ctx.strokeStyle = theme.gridLine;
    ctx.lineWidth = hairline;
    const ruleY = snapStroke(titleHeight - 1, dpr, 1);
    ctx.beginPath();
    ctx.moveTo(snapPixel(16, dpr), ruleY);
    ctx.lineTo(snapPixel(outW - 16, dpr), ruleY);
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(0, titleHeight);
  renderBackgroundLayer({
    ctx,
    width: layout.width,
    height: layout.height,
    dpr,
    plot: layout.plot,
    theme,
    xScale: layout.xScale,
    yScale: layout.yScale,
    yRightScale: layout.yRightScale,
    xAxis: source.xAxis,
    yAxis: source.yAxis,
    yAxisRight: source.yAxisRight,
    grid: source.grid,
    plotBorder: source.plotBorder,
    annotations: source.annotations,
    categories: source.categories,
    series: source.series,
    isHorizontal: source.isHorizontal,
    plugins: source.plugins
  });
  if (source.hasGpuSeries) {
    const gpuPass = source.renderWebGLAtResolution(layout, dpr);
    if (gpuPass) {
      try {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(gpuPass.canvas, 0, 0, layout.width, layout.height);
      } finally {
        gpuPass.restore();
      }
    }
  }
  const dataLayerCanvas = document.createElement("canvas");
  dataLayerCanvas.width = Math.round(layout.width * dpr);
  dataLayerCanvas.height = Math.round(layout.height * dpr);
  const dataCtx = dataLayerCanvas.getContext("2d");
  if (dataCtx) {
    dataCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderCanvasDataAndAxesLayer({
      ctx: dataCtx,
      width: layout.width,
      height: layout.height,
      dpr,
      plot: layout.plot,
      theme,
      series: source.series,
      gpuSeriesMask: source.hasGpuSeries ? source.gpuSeriesMask : null,
      xScale: layout.xScale,
      yScale: layout.yScale,
      yRightScale: layout.yRightScale,
      xAxis: source.xAxis,
      yAxis: source.yAxis,
      yAxisRight: source.yAxisRight,
      grid: source.grid,
      plotBorder: source.plotBorder,
      annotations: source.annotations,
      categories: source.categories,
      isHorizontal: source.isHorizontal,
      highlightedSeriesId: null,
      dimOpacity: source.dimOpacity,
      plugins: source.plugins
    });
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(dataLayerCanvas, 0, 0, layout.width, layout.height);
  }
  if (options?.watermark) {
    ctx.save();
    ctx.fillStyle = theme.textMuted;
    ctx.globalAlpha = 0.14;
    ctx.font = `700 13px ${theme.monoFontFamily}`;
    ctx.textAlign = "right";
    ctx.textBaseline = "bottom";
    ctx.fillText(
      options.watermark.toUpperCase(),
      snapPixel(layout.plot.x + layout.plot.width - 8, dpr),
      snapPixel(layout.plot.y + layout.plot.height - 6, dpr)
    );
    ctx.restore();
  }
  ctx.restore();
  let bottomCursor = titleHeight + chartH;
  if (visibleLegendSeries.length > 0) {
    const ruleY = snapStroke(bottomCursor + 3, dpr, 1);
    ctx.strokeStyle = theme.gridLine;
    ctx.lineWidth = hairline;
    ctx.beginPath();
    ctx.moveTo(snapPixel(16, dpr), ruleY);
    ctx.lineTo(snapPixel(outW - 16, dpr), ruleY);
    ctx.stroke();
    const ly = bottomCursor + 18;
    let lx = 16;
    ctx.font = `500 ${theme.fontSize}px ${theme.fontFamily}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    for (const s of visibleLegendSeries) {
      const labelW = ctx.measureText(s.name).width;
      if (lx + labelW + 24 > outW - 12) break;
      ctx.fillStyle = s.color;
      if (s.type === "line") {
        ctx.fillRect(snapPixel(lx, dpr), snapPixel(ly - 1, dpr), 11, 2);
      } else {
        ctx.fillRect(snapPixel(lx, dpr), snapPixel(ly - 4, dpr), 8, 8);
      }
      ctx.fillStyle = theme.textMuted;
      ctx.fillText(s.name, snapPixel(lx + 15, dpr), snapPixel(ly, dpr));
      lx += labelW + 28;
    }
    bottomCursor += legendHeight;
  }
  if (options?.footer) {
    ctx.fillStyle = theme.textMuted;
    ctx.font = `400 10px ${theme.monoFontFamily}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(options.footer, snapPixel(16, dpr), snapPixel(bottomCursor + 11, dpr));
  }
  const mime = format === "jpeg" ? "image/jpeg" : format === "webp" ? "image/webp" : "image/png";
  const dataUrl = outCanvas.toDataURL(mime, quality);
  const blob = await new Promise(
    (resolve) => outCanvas.toBlob((b) => resolve(b), mime, quality)
  );
  return { dataUrl, blob, width: outW, height: outH, pixelWidth, pixelHeight, pixelRatio: dpr };
}
function escapeXml(str) {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function svgMarkerPath(cx, cy, r, shape) {
  const x = cx.toFixed(2);
  const y = cy.toFixed(2);
  switch (shape) {
    case "square":
      return `<rect x="${(cx - r).toFixed(2)}" y="${(cy - r).toFixed(2)}" width="${(r * 2).toFixed(2)}" height="${(r * 2).toFixed(2)}"`;
    case "diamond":
      return `<polygon points="${x},${(cy - r * 1.2).toFixed(2)} ${(cx + r * 1.2).toFixed(2)},${y} ${x},${(cy + r * 1.2).toFixed(2)} ${(cx - r * 1.2).toFixed(2)},${y}"`;
    case "triangle":
      return `<polygon points="${x},${(cy - r * 1.25).toFixed(2)} ${(cx + r * 1.15).toFixed(2)},${(cy + r * 0.9).toFixed(2)} ${(cx - r * 1.15).toFixed(2)},${(cy + r * 0.9).toFixed(2)}"`;
    case "cross":
      return `<path d="M${(cx - r).toFixed(2)},${y}L${(cx + r).toFixed(2)},${y}M${x},${(cy - r).toFixed(2)}L${x},${(cy + r).toFixed(2)}"`;
    case "circle":
    default:
      return `<circle cx="${x}" cy="${y}" r="${r.toFixed(2)}"`;
  }
}
function buildSvgCurvePath(pts, curve, moveToFirst = true, tension = 0.5) {
  const n = pts.length;
  if (n === 0) return "";
  const xs = new Float64Array(n);
  const ys = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    xs[i] = pts[i][0];
    ys[i] = pts[i][1];
  }
  const f = (v) => v.toFixed(1);
  let d = "";
  traceCurvePath(
    {
      moveTo: (x, y) => {
        d += `M${f(x)},${f(y)}`;
      },
      lineTo: (x, y) => {
        d += `L${f(x)},${f(y)}`;
      },
      bezierCurveTo: (c1x, c1y, c2x, c2y, x, y) => {
        d += `C${f(c1x)},${f(c1y)} ${f(c2x)},${f(c2y)} ${f(x)},${f(y)}`;
      }
    },
    xs,
    ys,
    n,
    curve,
    moveToFirst,
    tension
  );
  return d;
}
function selectSvgSeriesIndices(s, xScale, plotW) {
  const n = s.pointCount;
  if (n === 0) return new Int32Array(0);
  if (!s.isMonotonicX) {
    const stride = Math.max(1, Math.ceil(n / 4e3));
    const len = Math.ceil(n / stride);
    const out = new Int32Array(len);
    for (let k = 0, i = 0; i < n; i += stride, k++) out[k] = i;
    return out;
  }
  const dMin = Math.min(xScale.domain[0], xScale.domain[1]);
  const dMax = Math.max(xScale.domain[0], xScale.domain[1]);
  const [start, end] = sliceVisibleRange(s.xs, dMin, dMax, n);
  if (start > end) return new Int32Array(0);
  const xTransform = xScale.type === "log" ? (x) => Math.log(x > 0 ? x : Math.max(1e-6, dMin * 0.5)) : xScale.type === "symlog" ? (x) => Math.asinh(x / (xScale.constant || 1)) : void 0;
  return decimateM4(s.xs, s.ys, start, end, Math.min(plotW, 1200), dMin, dMax, xTransform);
}
function buildSvgTicks(scale, axis, defaultCount) {
  if (axis?.tickValues && axis.tickValues.length > 0) {
    return axis.tickValues.map((v) => ({
      value: v,
      label: scale.format(v),
      position: scale.forward(v),
      major: true
    }));
  }
  if (axis?.tickStep !== void 0 && axis.tickStep > 0 && scale.type !== "band") {
    return generateIntervalTicks(scale, axis.tickStep, axis.maxTicks ?? 150);
  }
  return scale.ticks(axis?.tickCount ?? defaultCount);
}
function exportChartSVG(source, options) {
  const chartW = Math.max(120, Math.round(options?.width ?? source.width));
  const chartH = Math.max(100, Math.round(options?.height ?? source.height));
  const layout = source.buildExportLayout(chartW, chartH, false);
  const { plot, xScale, yScale, yRightScale } = layout;
  const { theme, series, xAxis, yAxis, yAxisRight, grid, annotations, isHorizontal, categories } = source;
  const titleHeight = options?.title ? options.subtitle ? 50 : 32 : options?.subtitle ? 24 : 0;
  const visibleLegend = options?.includeLegend ? series.filter((s) => s.showInLegend && s.visible).slice(0, 18) : [];
  const legendHeight = visibleLegend.length > 0 ? 32 : 0;
  const footerHeight = options?.footer ? 22 : 0;
  const totalH = chartH + titleHeight + legendHeight + footerHeight;
  const bg = options?.backgroundColor ?? theme.background;
  const clipId = `slate-plot-clip-${++svgClipCounter}`;
  const parts = [];
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${chartW}" height="${totalH}" viewBox="0 0 ${chartW} ${totalH}" font-family="${escapeXml(theme.fontFamily)}" text-rendering="geometricPrecision">`
  );
  parts.push(`<rect width="${chartW}" height="${totalH}" fill="${escapeXml(bg)}" />`);
  if (options?.title || options?.subtitle) {
    if (options.title) {
      parts.push(
        `<text x="16" y="23" fill="${escapeXml(theme.text)}" font-size="15.5" font-weight="700">${escapeXml(options.title)}</text>`
      );
    }
    if (options.subtitle) {
      parts.push(
        `<text x="16" y="${options.title ? 40 : 17}" fill="${escapeXml(theme.textMuted)}" font-size="11.5">${escapeXml(options.subtitle)}</text>`
      );
    }
    parts.push(
      `<line x1="16" y1="${titleHeight - 1}" x2="${chartW - 16}" y2="${titleHeight - 1}" stroke="${escapeXml(theme.gridLine)}" stroke-width="1" shape-rendering="crispEdges" />`
    );
  }
  parts.push(`<g transform="translate(0,${titleHeight})">`);
  parts.push(
    `<defs><clipPath id="${clipId}"><rect x="${plot.x}" y="${plot.y}" width="${plot.width}" height="${plot.height}" /></clipPath></defs>`
  );
  if (theme.plotBackground !== bg) {
    parts.push(
      `<rect x="${plot.x}" y="${plot.y}" width="${plot.width}" height="${plot.height}" fill="${escapeXml(theme.plotBackground)}" />`
    );
  }
  const svgBoxLabels = [];
  parts.push(`<g clip-path="url(#${clipId})">`);
  for (const ann of annotations) {
    if (ann.type === "band") {
      const fill = ann.color ?? theme.palette[0];
      const op = ann.opacity ?? 0.14;
      const borderAttr = ann.borderColor ? ` stroke="${escapeXml(ann.borderColor)}" stroke-width="${ann.borderWidth ?? 1}"` : "";
      if (ann.axis === "x") {
        const a = xScale.forward(resolveScaleValue(ann.from, xScale, categories));
        const b = xScale.forward(resolveScaleValue(ann.to, xScale, categories));
        if (!Number.isFinite(a) || !Number.isFinite(b)) continue;
        const x0 = Math.min(a, b);
        parts.push(
          `<rect x="${x0.toFixed(1)}" y="${plot.y}" width="${Math.abs(b - a).toFixed(1)}" height="${plot.height}" fill="${escapeXml(fill)}" fill-opacity="${op}"${borderAttr} shape-rendering="crispEdges" />`
        );
        if (ann.label && ann.showLabel !== false) {
          svgBoxLabels.push(
            `<text x="${Math.max(plot.x + 6, x0 + 6).toFixed(1)}" y="${(plot.y + 15).toFixed(1)}" fill="${escapeXml(theme.text)}" stroke="${escapeXml(theme.plotBackground)}" stroke-width="2.5" stroke-linejoin="round" paint-order="stroke" font-size="${theme.fontSize}" font-weight="600">${escapeXml(ann.label)}</text>`
          );
        }
      } else {
        const ys = ann.yAxisId === "right" && yRightScale ? yRightScale : yScale;
        const a = ys.forward(resolveScaleValue(ann.from, ys, categories));
        const b = ys.forward(resolveScaleValue(ann.to, ys, categories));
        if (!Number.isFinite(a) || !Number.isFinite(b)) continue;
        const y0 = Math.min(a, b);
        parts.push(
          `<rect x="${plot.x}" y="${y0.toFixed(1)}" width="${plot.width}" height="${Math.abs(b - a).toFixed(1)}" fill="${escapeXml(fill)}" fill-opacity="${op}"${borderAttr} shape-rendering="crispEdges" />`
        );
        if (ann.label && ann.showLabel !== false) {
          svgBoxLabels.push(
            `<text x="${(plot.x + plot.width - 6).toFixed(1)}" y="${Math.max(plot.y + 14, y0 + 14).toFixed(1)}" fill="${escapeXml(theme.text)}" stroke="${escapeXml(theme.plotBackground)}" stroke-width="2.5" stroke-linejoin="round" paint-order="stroke" font-size="${theme.fontSize}" font-weight="600" text-anchor="end">${escapeXml(ann.label)}</text>`
          );
        }
      }
    } else if (ann.type === "box") {
      const ys = ann.yAxisId === "right" && yRightScale ? yRightScale : yScale;
      const yAxisCfg = ann.yAxisId === "right" ? yAxisRight : yAxis;
      const xLowEdge = xAxis?.invert ? plot.x + plot.width : plot.x;
      const xHighEdge = xAxis?.invert ? plot.x : plot.x + plot.width;
      const yLowEdge = yAxisCfg?.invert ? plot.y : plot.y + plot.height;
      const yHighEdge = yAxisCfg?.invert ? plot.y + plot.height : plot.y;
      const xa = ann.xMin !== void 0 ? xScale.forward(resolveScaleValue(ann.xMin, xScale, categories)) : xLowEdge;
      const xb = ann.xMax !== void 0 ? xScale.forward(resolveScaleValue(ann.xMax, xScale, categories)) : xHighEdge;
      const ya = ann.yMin !== void 0 ? ys.forward(ann.yMin) : yLowEdge;
      const yb = ann.yMax !== void 0 ? ys.forward(ann.yMax) : yHighEdge;
      if (!Number.isFinite(xa) || !Number.isFinite(xb) || !Number.isFinite(ya) || !Number.isFinite(yb)) {
        continue;
      }
      const x0 = Math.max(plot.x, Math.min(xa, xb));
      const x1 = Math.min(plot.x + plot.width, Math.max(xa, xb));
      const y0 = Math.max(plot.y, Math.min(ya, yb));
      const y1 = Math.min(plot.y + plot.height, Math.max(ya, yb));
      if (x1 <= x0 || y1 <= y0) continue;
      const fill = ann.color ?? theme.palette[0];
      const op = ann.opacity ?? 0.14;
      const dashAttr = ann.borderDash && ann.borderDash.length > 0 ? ` stroke-dasharray="${ann.borderDash.join(" ")}"` : "";
      const borderAttr = ann.borderColor ? ` stroke="${escapeXml(ann.borderColor)}" stroke-width="${ann.borderWidth ?? 1}"${dashAttr}` : "";
      parts.push(
        `<rect x="${x0.toFixed(1)}" y="${y0.toFixed(1)}" width="${(x1 - x0).toFixed(1)}" height="${(y1 - y0).toFixed(1)}" fill="${escapeXml(fill)}" fill-opacity="${op}"${borderAttr} shape-rendering="crispEdges" />`
      );
      if ((ann.label || ann.sublabel) && ann.showLabel !== false && x1 - x0 >= 28 && y1 - y0 >= 18) {
        const pos = ann.labelAlign ?? "top-left";
        const pad = 8;
        const anchor = pos.endsWith("right") ? "end" : pos === "center" ? "middle" : "start";
        const lx = pos.endsWith("right") ? x1 - pad : pos === "center" ? (x0 + x1) * 0.5 : x0 + pad;
        const ink = ann.labelColor ?? theme.text;
        const halo = ann.color ?? theme.plotBackground;
        const subFs = Math.max(9.5, theme.fontSize - 1);
        const ly = pos.startsWith("bottom") ? y1 - pad - (ann.sublabel ? subFs + 3 : 0) : pos === "center" ? (y0 + y1) * 0.5 : y0 + pad + theme.fontSize;
        if (ann.label) {
          svgBoxLabels.push(
            `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" fill="${escapeXml(ink)}" stroke="${escapeXml(halo)}" stroke-width="2.5" stroke-linejoin="round" paint-order="stroke" font-size="${theme.fontSize}" font-weight="600" text-anchor="${anchor}">${escapeXml(ann.label)}</text>`
          );
        }
        if (ann.sublabel) {
          const subY = pos.startsWith("bottom") ? y1 - pad : ly + subFs + 3;
          svgBoxLabels.push(
            `<text x="${lx.toFixed(1)}" y="${subY.toFixed(1)}" fill="${escapeXml(ink)}" fill-opacity="0.82" stroke="${escapeXml(halo)}" stroke-width="2.2" stroke-linejoin="round" paint-order="stroke" font-size="${subFs}" text-anchor="${anchor}">${escapeXml(ann.sublabel)}</text>`
          );
        }
      }
    }
  }
  parts.push(`</g>`);
  const defaultGridX = yScale.type === "band";
  const defaultGridY = yScale.type !== "band";
  const showGridX = xAxis?.grid !== void 0 ? xAxis.grid : grid === true ? true : grid === false ? false : typeof grid === "object" ? grid.x ?? defaultGridX : defaultGridX;
  const showGridY = yAxis?.grid !== void 0 ? yAxis.grid : grid === true ? true : grid === false ? false : typeof grid === "object" ? grid.y ?? defaultGridY : defaultGridY;
  const gridObj = typeof grid === "object" ? grid : null;
  const gridColor = gridObj?.color ?? theme.gridLine;
  const gridLW = gridObj?.lineWidth ?? 1;
  const gridOpAttr = gridObj?.opacity !== void 0 ? ` stroke-opacity="${gridObj.opacity}"` : "";
  const gridDashAttr = gridObj?.lineDash && gridObj.lineDash.length > 0 ? ` stroke-dasharray="${gridObj.lineDash.join(" ")}"` : gridObj?.dashed ? ` stroke-dasharray="4 4"` : "";
  const yTicks = buildSvgTicks(yScale, yAxis, Math.max(3, Math.floor(plot.height / (yScale.type === "band" ? 22 : 52))));
  const xTicks = buildSvgTicks(xScale, xAxis, Math.max(3, Math.floor(plot.width / 100)));
  if (showGridY) {
    for (const t of yTicks) {
      if (t.position < plot.y - 1 || t.position > plot.y + plot.height + 1) continue;
      const y = Math.round(t.position);
      parts.push(
        `<line x1="${plot.x}" y1="${y}" x2="${plot.x + plot.width}" y2="${y}" stroke="${escapeXml(gridColor)}" stroke-width="${gridLW}"${gridOpAttr}${gridDashAttr} shape-rendering="crispEdges" />`
      );
    }
  }
  if (showGridX) {
    for (const t of xTicks) {
      if (t.position < plot.x - 1 || t.position > plot.x + plot.width + 1) continue;
      const x = Math.round(t.position);
      parts.push(
        `<line x1="${x}" y1="${plot.y}" x2="${x}" y2="${plot.y + plot.height}" stroke="${escapeXml(gridColor)}" stroke-width="${gridLW}"${gridOpAttr}${gridDashAttr} shape-rendering="crispEdges" />`
      );
    }
  }
  const plotBorderColor = typeof source.plotBorder === "object" ? source.plotBorder.color ?? theme.plotBorder ?? theme.axisLine : source.plotBorder === true ? theme.plotBorder ?? theme.axisLine : source.plotBorder === false ? null : theme.plotBorder ?? null;
  if (plotBorderColor) {
    const bw = typeof source.plotBorder === "object" && source.plotBorder.width ? source.plotBorder.width : 1;
    parts.push(
      `<rect x="${plot.x}" y="${plot.y}" width="${plot.width}" height="${plot.height}" fill="none" stroke="${escapeXml(plotBorderColor)}" stroke-width="${bw}" shape-rendering="crispEdges" />`
    );
  }
  if (yAxis?.visible !== false) {
    if (yAxis?.axisLine !== false) {
      parts.push(
        `<line x1="${plot.x}" y1="${plot.y}" x2="${plot.x}" y2="${plot.y + plot.height}" stroke="${escapeXml(yScale.type === "band" ? theme.axisLine : theme.gridLine)}" stroke-width="1" shape-rendering="crispEdges" />`
      );
    }
    for (let i = 0; i < yTicks.length; i++) {
      const t = yTicks[i];
      if (t.position < plot.y - 1 || t.position > plot.y + plot.height + 1) continue;
      const y = Math.round(t.position);
      const label = yAxis?.tickFormat ? yAxis.tickFormat(yScale.type === "band" ? t.label : t.value, i) : t.label;
      if (yAxis?.tickLine !== false) {
        parts.push(`<line x1="${plot.x - 4}" y1="${y}" x2="${plot.x}" y2="${y}" stroke="${escapeXml(theme.axisLine)}" stroke-width="1" shape-rendering="crispEdges" />`);
      }
      parts.push(
        `<text x="${plot.x - 8}" y="${y}" fill="${escapeXml(theme.textMuted)}" font-size="${theme.fontSize}" font-family="${escapeXml(yScale.type === "band" ? theme.fontFamily : theme.monoFontFamily)}" text-anchor="end" dominant-baseline="middle">${escapeXml(label)}</text>`
      );
    }
    if (yAxis?.label) {
      parts.push(`<text x="14" y="${(plot.y + plot.height * 0.5).toFixed(1)}" fill="${escapeXml(theme.textMuted)}" font-size="10" font-weight="600" text-anchor="middle" transform="rotate(-90 14 ${(plot.y + plot.height * 0.5).toFixed(1)})">${escapeXml(yAxis.label.toUpperCase())}</text>`);
    }
  }
  if (xAxis?.visible !== false) {
    if (xAxis?.axisLine !== false) {
      parts.push(`<line x1="${plot.x}" y1="${plot.y + plot.height}" x2="${plot.x + plot.width}" y2="${plot.y + plot.height}" stroke="${escapeXml(theme.axisLine)}" stroke-width="1" shape-rendering="crispEdges" />`);
    }
    const rot = xAxis?.tickRotation ?? 0;
    for (let i = 0; i < xTicks.length; i++) {
      const t = xTicks[i];
      if (t.position < plot.x - 1 || t.position > plot.x + plot.width + 1) continue;
      const x = Math.round(t.position);
      const label = xAxis?.tickFormat ? xAxis.tickFormat(xScale.type === "band" ? t.label : t.value, i) : t.label;
      if (xAxis?.tickLine !== false) {
        parts.push(`<line x1="${x}" y1="${plot.y + plot.height}" x2="${x}" y2="${plot.y + plot.height + 4}" stroke="${escapeXml(theme.axisLine)}" stroke-width="1" shape-rendering="crispEdges" />`);
      }
      const ty = plot.y + plot.height + 17;
      const anchor = rot !== 0 ? rot > 0 ? "start" : "end" : "middle";
      const tfm = rot !== 0 ? ` transform="rotate(${rot} ${x} ${ty})"` : "";
      parts.push(
        `<text x="${x}" y="${ty}" fill="${escapeXml(theme.textMuted)}" font-size="${theme.fontSize}" font-family="${escapeXml(xScale.type === "band" ? theme.fontFamily : theme.monoFontFamily)}" text-anchor="${anchor}"${tfm}>${escapeXml(label)}</text>`
      );
    }
    if (xAxis?.label) {
      parts.push(`<text x="${(plot.x + plot.width * 0.5).toFixed(1)}" y="${chartH - 5}" fill="${escapeXml(theme.textMuted)}" font-size="10" font-weight="600" text-anchor="middle">${escapeXml(xAxis.label.toUpperCase())}</text>`);
    }
  }
  if (yRightScale && yAxisRight?.visible !== false) {
    const rx = Math.round(plot.x + plot.width);
    if (yAxisRight?.axisLine !== false) {
      parts.push(`<line x1="${rx}" y1="${plot.y}" x2="${rx}" y2="${plot.y + plot.height}" stroke="${escapeXml(theme.gridLine)}" stroke-width="1" shape-rendering="crispEdges" />`);
    }
    const rTicks = buildSvgTicks(yRightScale, yAxisRight, Math.max(3, Math.floor(plot.height / 52)));
    for (let i = 0; i < rTicks.length; i++) {
      const t = rTicks[i];
      if (t.position < plot.y - 1 || t.position > plot.y + plot.height + 1) continue;
      const y = Math.round(t.position);
      const label = yAxisRight?.tickFormat ? yAxisRight.tickFormat(t.value, i) : t.label;
      if (yAxisRight?.tickLine !== false) {
        parts.push(`<line x1="${rx}" y1="${y}" x2="${rx + 4}" y2="${y}" stroke="${escapeXml(theme.axisLine)}" stroke-width="1" shape-rendering="crispEdges" />`);
      }
      parts.push(`<text x="${rx + 8}" y="${y}" fill="${escapeXml(theme.textMuted)}" font-size="${theme.fontSize}" font-family="${escapeXml(theme.monoFontFamily)}" text-anchor="start" dominant-baseline="middle">${escapeXml(label)}</text>`);
    }
    if (yAxisRight?.label) {
      const lx = Math.max(plot.x + plot.width + 26, chartW - 12);
      const ly = plot.y + plot.height * 0.5;
      parts.push(`<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" fill="${escapeXml(theme.textMuted)}" font-size="10" font-weight="600" text-anchor="middle" transform="rotate(90 ${lx.toFixed(1)} ${ly.toFixed(1)})">${escapeXml(yAxisRight.label.toUpperCase())}</text>`);
    }
  }
  parts.push(`<g clip-path="url(#${clipId})">`);
  const ordered = series.slice().sort((a, b) => a.zIndex - b.zIndex);
  const maxSeriesForSvg = 200;
  let emittedSeries = 0;
  for (const s of ordered) {
    if (!s.visible) continue;
    if (emittedSeries >= maxSeriesForSvg) break;
    emittedSeries++;
    const ys = s.yAxisId === "right" && yRightScale ? yRightScale : yScale;
    if (s.type === "area") {
      const cfg = s.config;
      const curve = cfg.curve ?? "linear";
      const tension = cfg.curveTension ?? 0.5;
      const reverseCurve = reverseCurveType(curve);
      const connectNulls = cfg.connectNulls ?? false;
      const fillOp = (cfg.fillOpacity ?? 0.25) * s.opacity;
      const isRangeBand = s.isRangeArea === true;
      const lw = s.lineWidthOverride ?? cfg.lineWidth ?? (isRangeBand ? 0 : 2);
      const strokeEdge = cfg.strokeEdge ?? (isRangeBand ? lw > 0 ? "both" : "none" : "top");
      const dashAttr = cfg.lineDash && cfg.lineDash.length > 0 ? ` stroke-dasharray="${cfg.lineDash.join(" ")}"` : "";
      const basePy = typeof cfg.baseline === "number" ? ys.forward(cfg.baseline) : cfg.baseline === "min" ? plot.y + plot.height : Math.max(plot.y, Math.min(plot.y + plot.height, ys.forward(0)));
      const indices = selectSvgSeriesIndices(s, xScale, plot.width);
      let segTop = [];
      let segBot = [];
      const flushArea = () => {
        if (segTop.length >= 2) {
          const topD = buildSvgCurvePath(segTop, curve, true, tension);
          const botD = s.y0s ? buildSvgCurvePath(segBot.slice().reverse(), reverseCurve, false, tension) : `L${segTop[segTop.length - 1][0].toFixed(1)},${basePy.toFixed(1)}L${segTop[0][0].toFixed(1)},${basePy.toFixed(1)}`;
          parts.push(`<path d="${topD}${botD}Z" fill="${escapeXml(s.color)}" fill-opacity="${fillOp.toFixed(3)}" />`);
          if (lw > 0 && strokeEdge !== "none") {
            parts.push(`<path d="${topD}" fill="none" stroke="${escapeXml(s.color)}" stroke-width="${lw}" stroke-opacity="${s.opacity}"${dashAttr} stroke-linejoin="round" />`);
            if (strokeEdge === "both" && s.y0s) {
              const lowerD = buildSvgCurvePath(segBot, curve, true, tension);
              parts.push(`<path d="${lowerD}" fill="none" stroke="${escapeXml(s.color)}" stroke-width="${lw}" stroke-opacity="${s.opacity}"${dashAttr} stroke-linejoin="round" />`);
            }
          }
        }
        segTop = [];
        segBot = [];
      };
      for (let k = 0; k < indices.length; k++) {
        const i = indices[k];
        const x = s.xs[i];
        const y = s.ys[i];
        if (!Number.isFinite(x) || !Number.isFinite(y)) {
          if (!connectNulls) flushArea();
          continue;
        }
        const px = xScale.forward(x);
        segTop.push([px, ys.forward(y)]);
        const y0v = s.y0s && i < s.y0s.length ? s.y0s[i] : NaN;
        segBot.push([px, Number.isFinite(y0v) ? ys.forward(y0v) : basePy]);
      }
      flushArea();
      if (cfg.showPoints && indices.length <= 2e3) {
        const r = cfg.pointRadius ?? 3;
        for (let k = 0; k < indices.length; k++) {
          const i = indices[k];
          if (!Number.isFinite(s.xs[i]) || !Number.isFinite(s.ys[i])) continue;
          parts.push(
            `<circle cx="${xScale.forward(s.xs[i]).toFixed(1)}" cy="${ys.forward(s.ys[i]).toFixed(1)}" r="${r}" fill="${escapeXml(s.color)}" fill-opacity="${s.opacity}" />`
          );
        }
      }
    } else if (s.type === "line") {
      const cfg = s.config;
      const curve = cfg.curve ?? "linear";
      const tension = cfg.curveTension ?? 0.5;
      const connectNulls = cfg.connectNulls ?? false;
      const lw = s.lineWidthOverride ?? cfg.lineWidth ?? 2;
      const dashAttr = cfg.lineDash && cfg.lineDash.length > 0 ? ` stroke-dasharray="${cfg.lineDash.join(" ")}"` : "";
      const indices = selectSvgSeriesIndices(s, xScale, plot.width);
      if (s.rawYs && typeof cfg.smooth === "object" && cfg.smooth.showRaw) {
        let rawD = "";
        let rSeg = [];
        const flushRaw = () => {
          if (rSeg.length >= 2) rawD += buildSvgCurvePath(rSeg, "linear", true);
          rSeg = [];
        };
        for (let k = 0; k < indices.length; k++) {
          const i = indices[k];
          const x = s.xs[i];
          const ry = s.rawYs[i];
          if (!Number.isFinite(x) || !Number.isFinite(ry)) {
            if (!connectNulls) flushRaw();
            continue;
          }
          rSeg.push([xScale.forward(x), ys.forward(ry)]);
        }
        flushRaw();
        if (rawD) {
          const rawOp = (cfg.smooth.rawOpacity ?? 0.24) * s.opacity;
          parts.push(
            `<path d="${rawD}" fill="none" stroke="${escapeXml(s.color)}" stroke-width="${Math.max(1, lw * 0.72).toFixed(2)}" stroke-opacity="${rawOp.toFixed(3)}" stroke-linejoin="round" stroke-linecap="round" />`
          );
        }
      }
      let fullD = "";
      let seg = [];
      const flushLine = () => {
        if (seg.length >= 2) fullD += buildSvgCurvePath(seg, curve, true, tension);
        seg = [];
      };
      for (let k = 0; k < indices.length; k++) {
        const i = indices[k];
        const x = s.xs[i];
        const y = s.ys[i];
        if (!Number.isFinite(x) || !Number.isFinite(y)) {
          if (!connectNulls) flushLine();
          continue;
        }
        seg.push([xScale.forward(x), ys.forward(y)]);
      }
      flushLine();
      if (fullD) {
        parts.push(
          `<path d="${fullD}" fill="none" stroke="${escapeXml(s.color)}" stroke-width="${lw}" stroke-opacity="${s.opacity}"${dashAttr} stroke-linejoin="round" stroke-linecap="round" />`
        );
      }
      if (cfg.showPoints && indices.length <= 2e3) {
        const r = cfg.pointRadius ?? 3;
        const shape = cfg.pointShape ?? "circle";
        for (let k = 0; k < indices.length; k++) {
          const i = indices[k];
          if (!Number.isFinite(s.xs[i]) || !Number.isFinite(s.ys[i])) continue;
          const ptShape = s.pointShapes?.[i] ?? shape;
          const ptColor = s.pointColors?.[i] ?? s.color;
          const tag = svgMarkerPath(xScale.forward(s.xs[i]), ys.forward(s.ys[i]), r, ptShape);
          if (ptShape === "cross") {
            parts.push(`${tag} stroke="${escapeXml(ptColor)}" stroke-width="1.5" stroke-opacity="${s.opacity}" />`);
          } else {
            parts.push(`${tag} fill="${escapeXml(ptColor)}" fill-opacity="${s.opacity}" />`);
          }
        }
      }
    } else if (s.type === "scatter") {
      const cfg = s.config;
      const shape = cfg.shape ?? "circle";
      const clampCfg = resolveClampOutliersConfig(cfg.clampOutliers);
      const defaultR = cfg.pointRadius ?? 3.5;
      const sizes = s.sizes;
      const colors = s.pointColors;
      const pointShapes = s.pointShapes;
      let minSz = Infinity;
      let maxSz = -Infinity;
      if (sizes && cfg.sizeRange) {
        for (let i = 0; i < s.pointCount; i++) {
          const sv = sizes[i];
          if (Number.isFinite(sv)) {
            if (sv < minSz) minSz = sv;
            if (sv > maxSz) maxSz = sv;
          }
        }
      }
      const szSpan = maxSz - minSz || 1;
      const stride = Math.max(1, Math.ceil(s.pointCount / 4e3));
      for (let i = 0; i < s.pointCount; i += stride) {
        const x = s.xs[i];
        const y = s.ys[i];
        if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
        const rawPx = xScale.forward(x);
        const rawPy = ys.forward(y);
        const proj = projectScatterPoint(rawPx, rawPy, plot, clampCfg);
        let r = defaultR;
        if (sizes && i < sizes.length && Number.isFinite(sizes[i])) {
          r = cfg.sizeRange ? cfg.sizeRange[0] + (sizes[i] - minSz) / szSpan * (cfg.sizeRange[1] - cfg.sizeRange[0]) : Math.max(1.5, sizes[i]);
        }
        const baseColor = colors?.[i] ?? s.color;
        const styled = cfg.itemStyler ? cfg.itemStyler({
          x,
          y,
          value: y,
          index: i,
          seriesId: s.id,
          seriesName: s.name,
          defaultColor: baseColor,
          meta: s.metas?.[i]
        }) : void 0;
        const ptShape = proj.clamped ? styled?.shape ?? clampCfg.shape : styled?.shape ?? pointShapes?.[i] ?? shape;
        if (styled?.pointRadius !== void 0) {
          r = styled.pointRadius;
        } else if (proj.clamped && clampCfg.pointRadius !== void 0) {
          r = clampCfg.pointRadius;
        }
        const ptOp = (styled?.opacity ?? 1) * s.opacity;
        const ptColor = styled?.color ?? (proj.clamped && clampCfg.color ? clampCfg.color : baseColor);
        const strokeC = styled?.strokeColor ?? (proj.clamped && clampCfg.strokeColor ? clampCfg.strokeColor : cfg.strokeColor);
        const strokeW = styled?.strokeWidth ?? (proj.clamped && clampCfg.strokeWidth !== void 0 ? clampCfg.strokeWidth : cfg.strokeWidth ?? 1);
        const strokeAttr = strokeC ? ` stroke="${escapeXml(strokeC)}" stroke-width="${strokeW}"` : "";
        const tag = svgMarkerPath(proj.px, proj.py, r, ptShape);
        if (ptShape === "cross") {
          parts.push(`${tag} stroke="${escapeXml(strokeC ?? ptColor)}" stroke-width="${strokeW || 1.5}" stroke-opacity="${ptOp}" />`);
        } else {
          parts.push(`${tag} fill="${escapeXml(ptColor)}" fill-opacity="${ptOp}"${strokeAttr} />`);
        }
      }
    } else if (s.type === "bar" && s.bars) {
      const cfg = s.config;
      const pad = cfg.barPadding ?? 0.16;
      const radius = cfg.stackGroup ? 0 : cfg.borderRadius ?? 0;
      const catScale = isHorizontal ? ys : xScale;
      const valScale = isHorizontal ? xScale : ys;
      const bandPx = catScale.bandwidth ? catScale.bandwidth() : Math.max(12, (isHorizontal ? plot.height : plot.width) / Math.max(1, s.bars.length) * 0.72);
      const strokeAttr = cfg.strokeColor ? ` stroke="${escapeXml(cfg.strokeColor)}" stroke-width="${cfg.strokeWidth ?? 1}"` : "";
      const rxAttr = radius > 0 ? ` rx="${radius}" ry="${radius}"` : "";
      const dlCfg = cfg.dataLabels === true ? { enabled: true } : cfg.dataLabels && cfg.dataLabels.enabled !== false ? cfg.dataLabels : null;
      for (const bar of s.bars) {
        if (bar.y0 === bar.y1) continue;
        const slotW = cfg.barWidth ? Math.min(cfg.barWidth, bandPx / Math.max(1, bar.groupCount)) : Math.max(2, bandPx / Math.max(1, bar.groupCount) * (1 - pad));
        const groupOffset = (bar.groupIndex - (bar.groupCount - 1) / 2) * (bandPx / Math.max(1, bar.groupCount));
        const c = catScale.forward(bar.x) + groupOffset;
        const p0 = valScale.forward(bar.y0);
        const p1 = valScale.forward(bar.y1);
        const rx = isHorizontal ? Math.min(p0, p1) : c - slotW * 0.5;
        const ry = isHorizontal ? c - slotW * 0.5 : Math.min(p0, p1);
        const rw = isHorizontal ? Math.abs(p1 - p0) : slotW;
        const rh = isHorizontal ? slotW : Math.abs(p1 - p0);
        const ptColor = s.pointColors?.[bar.index] ?? s.color;
        const styled = cfg.itemStyler ? cfg.itemStyler({
          x: bar.x,
          y: bar.y1,
          value: bar.rawValue,
          index: bar.index,
          seriesId: s.id,
          seriesName: s.name,
          category: bar.category,
          defaultColor: ptColor,
          meta: bar.meta
        }) : void 0;
        const fill = styled?.color ?? ptColor;
        const op = (styled?.opacity ?? 1) * s.opacity;
        const barStrokeAttr = styled?.strokeColor ? ` stroke="${escapeXml(styled.strokeColor)}" stroke-width="${styled.strokeWidth ?? cfg.strokeWidth ?? 1}"` : strokeAttr;
        parts.push(`<rect x="${rx.toFixed(1)}" y="${ry.toFixed(1)}" width="${Math.max(1, rw).toFixed(1)}" height="${Math.max(1, rh).toFixed(1)}"${rxAttr} fill="${escapeXml(fill)}" fill-opacity="${op}"${barStrokeAttr} shape-rendering="crispEdges" />`);
        if (dlCfg) {
          const pct = s.isPercentStacked ? Math.abs(bar.y1 - bar.y0) : void 0;
          const labelTxt = dlCfg.formatter ? dlCfg.formatter({
            x: bar.x,
            y: bar.y1,
            value: bar.rawValue,
            index: bar.index,
            seriesId: s.id,
            seriesName: s.name,
            category: bar.category,
            percent: pct,
            meta: bar.meta
          }) : cfg.valueFormatter ? cfg.valueFormatter(bar.rawValue) : pct !== void 0 ? `${pct.toFixed(0)}%` : formatNumericValue(bar.rawValue);
          const lx = isHorizontal ? bar.rawValue >= 0 ? rx + rw + 5 : rx - 5 : rx + rw * 0.5;
          const ly = isHorizontal ? ry + rh * 0.5 : bar.rawValue >= 0 ? ry - 5 : ry + rh + 12;
          const anchor = isHorizontal ? bar.rawValue >= 0 ? "start" : "end" : "middle";
          parts.push(
            `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" fill="${escapeXml(dlCfg.color ?? theme.text)}" stroke="${escapeXml(theme.plotBackground)}" stroke-width="3" stroke-linejoin="round" paint-order="stroke" font-size="${dlCfg.fontSize ?? Math.max(9.5, theme.fontSize - 1)}" font-family="${escapeXml(theme.monoFontFamily)}" font-weight="${dlCfg.fontWeight ?? 600}" text-anchor="${anchor}" dominant-baseline="middle">${escapeXml(labelTxt)}</text>`
          );
        }
      }
    } else if (s.type === "histogram" && s.bins) {
      const cfg = s.config;
      const gapPx = cfg.barPadding ?? 1;
      const strokeAttr = cfg.strokeColor ? ` stroke="${escapeXml(cfg.strokeColor)}" stroke-width="${cfg.strokeWidth ?? 1}"` : "";
      for (const bin of s.bins) {
        if (bin.y1 <= bin.y0) continue;
        const x0 = xScale.forward(bin.x0);
        const x1 = xScale.forward(bin.x1);
        const y0 = ys.forward(bin.y0);
        const y1 = ys.forward(bin.y1);
        parts.push(
          `<rect x="${(Math.min(x0, x1) + gapPx * 0.5).toFixed(1)}" y="${Math.min(y0, y1).toFixed(1)}" width="${Math.max(1, Math.abs(x1 - x0) - gapPx).toFixed(1)}" height="${Math.max(1, Math.abs(y0 - y1)).toFixed(1)}" fill="${escapeXml(s.color)}" fill-opacity="${s.opacity}"${strokeAttr} shape-rendering="crispEdges" />`
        );
      }
    } else if (s.type === "boxplot" && s.boxes) {
      const cfg = s.config;
      const catScale = isHorizontal ? ys : xScale;
      const valScale = isHorizontal ? xScale : ys;
      const bandPx = catScale.bandwidth ? catScale.bandwidth() : Math.max(20, (isHorizontal ? plot.height : plot.width) / Math.max(1, s.boxes.length) * 0.6);
      const boxW = Math.min(cfg.boxWidth ?? bandPx * 0.54, bandPx * 0.82);
      const halfW = boxW * 0.5;
      const capHalf = boxW * 0.28;
      const sw = cfg.strokeWidth ?? 1.5;
      const fillOp = (cfg.fillOpacity ?? 0.22) * s.opacity;
      const medColor = cfg.medianColor ?? theme.text;
      const meanColor = cfg.meanColor ?? theme.text;
      for (const box of s.boxes) {
        if (box.count === 0) continue;
        const c = catScale.forward(box.x);
        const q1 = valScale.forward(box.q1);
        const q3 = valScale.forward(box.q3);
        const med = valScale.forward(box.median);
        const wlo = valScale.forward(box.whiskerLow);
        const whi = valScale.forward(box.whiskerHigh);
        const mean = valScale.forward(box.mean);
        const medHalf = cfg.showNotch ? halfW * 0.62 : halfW;
        if (isHorizontal) {
          parts.push(`<line x1="${wlo.toFixed(1)}" y1="${c.toFixed(1)}" x2="${q1.toFixed(1)}" y2="${c.toFixed(1)}" stroke="${escapeXml(s.color)}" stroke-width="${sw}" shape-rendering="crispEdges" />`);
          parts.push(`<line x1="${q3.toFixed(1)}" y1="${c.toFixed(1)}" x2="${whi.toFixed(1)}" y2="${c.toFixed(1)}" stroke="${escapeXml(s.color)}" stroke-width="${sw}" shape-rendering="crispEdges" />`);
          parts.push(`<line x1="${wlo.toFixed(1)}" y1="${(c - capHalf).toFixed(1)}" x2="${wlo.toFixed(1)}" y2="${(c + capHalf).toFixed(1)}" stroke="${escapeXml(s.color)}" stroke-width="${sw}" shape-rendering="crispEdges" />`);
          parts.push(`<line x1="${whi.toFixed(1)}" y1="${(c - capHalf).toFixed(1)}" x2="${whi.toFixed(1)}" y2="${(c + capHalf).toFixed(1)}" stroke="${escapeXml(s.color)}" stroke-width="${sw}" shape-rendering="crispEdges" />`);
          if (cfg.showNotch) {
            const nlo = valScale.forward(box.notchLow);
            const nhi = valScale.forward(box.notchHigh);
            const nw = halfW * 0.62;
            const pts = [
              [q1, c - halfW],
              [nlo, c - halfW],
              [med, c - nw],
              [nhi, c - halfW],
              [q3, c - halfW],
              [q3, c + halfW],
              [nhi, c + halfW],
              [med, c + nw],
              [nlo, c + halfW],
              [q1, c + halfW]
            ].map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`).join(" ");
            parts.push(`<polygon points="${pts}" fill="${escapeXml(s.color)}" fill-opacity="${fillOp.toFixed(3)}" stroke="${escapeXml(s.color)}" stroke-width="${sw}" />`);
          } else {
            parts.push(`<rect x="${Math.min(q1, q3).toFixed(1)}" y="${(c - halfW).toFixed(1)}" width="${Math.abs(q3 - q1).toFixed(1)}" height="${boxW.toFixed(1)}" fill="${escapeXml(s.color)}" fill-opacity="${fillOp.toFixed(3)}" stroke="${escapeXml(s.color)}" stroke-width="${sw}" shape-rendering="crispEdges" />`);
          }
          parts.push(`<line x1="${med.toFixed(1)}" y1="${(c - medHalf).toFixed(1)}" x2="${med.toFixed(1)}" y2="${(c + medHalf).toFixed(1)}" stroke="${escapeXml(medColor)}" stroke-width="${(sw + 0.75).toFixed(2)}" shape-rendering="crispEdges" />`);
          if (cfg.showMean) {
            parts.push(`${svgMarkerPath(mean, c, 4, "diamond")} fill="${escapeXml(meanColor)}" />`);
          }
          if (cfg.showOutliers !== false) {
            for (const out of box.outliers) {
              const ox = valScale.forward(out.value);
              const oy = c + out.jitterOffset * (boxW * 0.28);
              parts.push(`<circle cx="${ox.toFixed(1)}" cy="${oy.toFixed(1)}" r="${cfg.outlierRadius ?? 3.5}" fill="${escapeXml(cfg.outlierColor ?? s.color)}" stroke="${escapeXml(bg)}" stroke-width="1" />`);
            }
          }
        } else {
          parts.push(`<line x1="${c.toFixed(1)}" y1="${wlo.toFixed(1)}" x2="${c.toFixed(1)}" y2="${q1.toFixed(1)}" stroke="${escapeXml(s.color)}" stroke-width="${sw}" shape-rendering="crispEdges" />`);
          parts.push(`<line x1="${c.toFixed(1)}" y1="${q3.toFixed(1)}" x2="${c.toFixed(1)}" y2="${whi.toFixed(1)}" stroke="${escapeXml(s.color)}" stroke-width="${sw}" shape-rendering="crispEdges" />`);
          parts.push(`<line x1="${(c - capHalf).toFixed(1)}" y1="${wlo.toFixed(1)}" x2="${(c + capHalf).toFixed(1)}" y2="${wlo.toFixed(1)}" stroke="${escapeXml(s.color)}" stroke-width="${sw}" shape-rendering="crispEdges" />`);
          parts.push(`<line x1="${(c - capHalf).toFixed(1)}" y1="${whi.toFixed(1)}" x2="${(c + capHalf).toFixed(1)}" y2="${whi.toFixed(1)}" stroke="${escapeXml(s.color)}" stroke-width="${sw}" shape-rendering="crispEdges" />`);
          if (cfg.showNotch) {
            const nlo = valScale.forward(box.notchLow);
            const nhi = valScale.forward(box.notchHigh);
            const nw = halfW * 0.62;
            const pts = [
              [c - halfW, q1],
              [c - halfW, nlo],
              [c - nw, med],
              [c - halfW, nhi],
              [c - halfW, q3],
              [c + halfW, q3],
              [c + halfW, nhi],
              [c + nw, med],
              [c + halfW, nlo],
              [c + halfW, q1]
            ].map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`).join(" ");
            parts.push(`<polygon points="${pts}" fill="${escapeXml(s.color)}" fill-opacity="${fillOp.toFixed(3)}" stroke="${escapeXml(s.color)}" stroke-width="${sw}" />`);
          } else {
            parts.push(`<rect x="${(c - halfW).toFixed(1)}" y="${Math.min(q1, q3).toFixed(1)}" width="${boxW.toFixed(1)}" height="${Math.abs(q1 - q3).toFixed(1)}" fill="${escapeXml(s.color)}" fill-opacity="${fillOp.toFixed(3)}" stroke="${escapeXml(s.color)}" stroke-width="${sw}" shape-rendering="crispEdges" />`);
          }
          parts.push(`<line x1="${(c - medHalf).toFixed(1)}" y1="${med.toFixed(1)}" x2="${(c + medHalf).toFixed(1)}" y2="${med.toFixed(1)}" stroke="${escapeXml(medColor)}" stroke-width="${(sw + 0.75).toFixed(2)}" shape-rendering="crispEdges" />`);
          if (cfg.showMean) {
            parts.push(`${svgMarkerPath(c, mean, 4, "diamond")} fill="${escapeXml(meanColor)}" />`);
          }
          if (cfg.showOutliers !== false) {
            for (const out of box.outliers) {
              const ox = c + out.jitterOffset * (boxW * 0.28);
              const oy = valScale.forward(out.value);
              parts.push(`<circle cx="${ox.toFixed(1)}" cy="${oy.toFixed(1)}" r="${cfg.outlierRadius ?? 3.5}" fill="${escapeXml(cfg.outlierColor ?? s.color)}" stroke="${escapeXml(bg)}" stroke-width="1" />`);
            }
          }
        }
      }
    }
  }
  const outsideGutterSvg = [];
  for (const bl of svgBoxLabels) parts.push(bl);
  for (const ann of annotations) {
    if (ann.type === "line") {
      const color = ann.color ?? "#c67d14";
      const lw = ann.lineWidth ?? 1.5;
      const op = ann.opacity ?? 0.9;
      const dash = ann.lineDash ? ann.lineDash.join(" ") : "5 3";
      const dashAttr = dash ? ` stroke-dasharray="${dash}"` : "";
      if (ann.axis === "x") {
        const val = resolveScaleValue(ann.value, xScale, categories);
        const x = Math.round(xScale.forward(val));
        if (!Number.isFinite(x)) continue;
        parts.push(`<line x1="${x}" y1="${plot.y}" x2="${x}" y2="${plot.y + plot.height}" stroke="${escapeXml(color)}" stroke-width="${lw}" stroke-opacity="${op}"${dashAttr} shape-rendering="crispEdges" />`);
        if (ann.label && ann.showLabel !== false) {
          const bw = Math.round(ann.label.length * 6.3 + 14);
          const bh = 18;
          if (ann.labelPlacement === "outside") {
            if (x >= plot.x - 2 && x <= plot.x + plot.width + 2) {
              const bx = Math.max(4, Math.min(chartW - bw - 4, x - bw * 0.5));
              const by = Math.max(2, plot.y - bh - 5);
              outsideGutterSvg.push(
                `<line x1="${x}" y1="${plot.y}" x2="${(bx + bw * 0.5).toFixed(1)}" y2="${(by + bh).toFixed(1)}" stroke="${escapeXml(color)}" stroke-opacity="0.65" stroke-width="1" />`,
                `<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${bw}" height="${bh}" fill="${escapeXml(theme.tooltipBackground)}" stroke="${escapeXml(theme.gridLine)}" stroke-width="1" shape-rendering="crispEdges" />`,
                `<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="2.5" height="${bh}" fill="${escapeXml(color)}" shape-rendering="crispEdges" />`,
                `<text x="${(bx + 6.5).toFixed(1)}" y="${(by + bh * 0.5).toFixed(1)}" fill="${escapeXml(theme.text)}" font-size="10" font-family="${escapeXml(theme.monoFontFamily)}" font-weight="600" dominant-baseline="middle">${escapeXml(ann.label)}</text>`
              );
            }
          } else {
            const by = ann.labelPosition === "end" ? plot.y + plot.height - 23 : ann.labelPosition === "center" ? plot.y + plot.height * 0.5 - 9 : plot.y + 6;
            const bx = Math.min(plot.x + plot.width - bw - 4, Math.max(plot.x + 4, x + 4));
            parts.push(
              `<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${bw}" height="${bh}" fill="${escapeXml(theme.tooltipBackground)}" stroke="${escapeXml(theme.gridLine)}" stroke-width="1" shape-rendering="crispEdges" />`,
              `<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="2.5" height="${bh}" fill="${escapeXml(color)}" shape-rendering="crispEdges" />`,
              `<text x="${(bx + 6.5).toFixed(1)}" y="${(by + bh * 0.5).toFixed(1)}" fill="${escapeXml(theme.text)}" font-size="10.5" font-weight="600" dominant-baseline="middle">${escapeXml(ann.label)}</text>`
            );
          }
        }
      } else {
        const ys = ann.yAxisId === "right" && yRightScale ? yRightScale : yScale;
        const val = resolveScaleValue(ann.value, ys, categories);
        const y = Math.round(ys.forward(val));
        if (!Number.isFinite(y)) continue;
        parts.push(`<line x1="${plot.x}" y1="${y}" x2="${plot.x + plot.width}" y2="${y}" stroke="${escapeXml(color)}" stroke-width="${lw}" stroke-opacity="${op}"${dashAttr} shape-rendering="crispEdges" />`);
        if (ann.label && ann.showLabel !== false) {
          const bw = Math.round(ann.label.length * 6.3 + 14);
          const bh = 18;
          if (ann.labelPlacement === "outside") {
            if (y >= plot.y - 2 && y <= plot.y + plot.height + 2) {
              const bx = Math.min(chartW - bw - 2, plot.x + plot.width + 7);
              const by = Math.max(plot.y + 1, Math.min(plot.y + plot.height - bh - 1, y - bh * 0.5));
              outsideGutterSvg.push(
                `<line x1="${plot.x + plot.width}" y1="${y}" x2="${(bx - 1).toFixed(1)}" y2="${(by + bh * 0.5).toFixed(1)}" stroke="${escapeXml(color)}" stroke-opacity="0.6" stroke-width="1" />`,
                `<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${bw}" height="${bh}" fill="${escapeXml(theme.tooltipBackground)}" stroke="${escapeXml(theme.gridLine)}" stroke-width="1" shape-rendering="crispEdges" />`,
                `<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="2.5" height="${bh}" fill="${escapeXml(color)}" shape-rendering="crispEdges" />`,
                `<text x="${(bx + 6.5).toFixed(1)}" y="${(by + bh * 0.5).toFixed(1)}" fill="${escapeXml(theme.text)}" font-size="10" font-family="${escapeXml(theme.monoFontFamily)}" font-weight="600" dominant-baseline="middle">${escapeXml(ann.label)}</text>`
              );
            }
          } else {
            const bx = ann.labelPosition === "start" ? plot.x + 6 : ann.labelPosition === "center" ? plot.x + (plot.width - bw) * 0.5 : plot.x + plot.width - bw - 6;
            const by = y - 21 < plot.y + 3 ? y + 4 : y - 21;
            parts.push(
              `<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${bw}" height="${bh}" fill="${escapeXml(theme.tooltipBackground)}" stroke="${escapeXml(theme.gridLine)}" stroke-width="1" shape-rendering="crispEdges" />`,
              `<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="2.5" height="${bh}" fill="${escapeXml(color)}" shape-rendering="crispEdges" />`,
              `<text x="${(bx + 6.5).toFixed(1)}" y="${(by + bh * 0.5).toFixed(1)}" fill="${escapeXml(theme.text)}" font-size="10.5" font-weight="600" dominant-baseline="middle">${escapeXml(ann.label)}</text>`
            );
          }
        }
      }
    } else if (ann.type === "point") {
      const ys = ann.yAxisId === "right" && yRightScale ? yRightScale : yScale;
      const px = isHorizontal ? xScale.forward(ann.y) : xScale.forward(resolveScaleValue(ann.x, xScale, categories));
      const py = isHorizontal ? ys.forward(resolveScaleValue(ann.x, ys, categories)) : ys.forward(ann.y);
      if (!Number.isFinite(px) || !Number.isFinite(py)) continue;
      const color = ann.color ?? "#c83e32";
      const r = ann.radius ?? 4;
      const shape = ann.shape ?? "circle";
      parts.push(`${svgMarkerPath(px, py, r + 3.5, shape)} fill="none" stroke="${escapeXml(color)}" stroke-opacity="0.55" stroke-width="1" />`);
      if (shape === "cross") {
        parts.push(`${svgMarkerPath(px, py, r, shape)} fill="none" stroke="${escapeXml(color)}" stroke-width="2" />`);
      } else {
        parts.push(`${svgMarkerPath(px, py, r, shape)} fill="${escapeXml(color)}" stroke="${escapeXml(bg)}" stroke-width="1.5" />`);
      }
      if (ann.label && ann.showLabel !== false) {
        parts.push(`<text x="${px.toFixed(1)}" y="${(py - r - 8).toFixed(1)}" fill="${escapeXml(theme.text)}" font-size="10.5" font-weight="600" text-anchor="middle">${escapeXml(ann.label)}</text>`);
        if (ann.sublabel) {
          parts.push(`<text x="${px.toFixed(1)}" y="${(py - r - 20).toFixed(1)}" fill="${escapeXml(theme.textMuted)}" font-size="9.5" font-family="${escapeXml(theme.monoFontFamily)}" text-anchor="middle">${escapeXml(ann.sublabel)}</text>`);
        }
      }
    } else if (ann.type === "text") {
      const ys = ann.yAxisId === "right" && yRightScale ? yRightScale : yScale;
      const px = (isHorizontal ? xScale.forward(ann.y) : xScale.forward(resolveScaleValue(ann.x, xScale, categories))) + (ann.offsetX ?? 0);
      const py = (isHorizontal ? ys.forward(resolveScaleValue(ann.x, ys, categories)) : ys.forward(ann.y)) + (ann.offsetY ?? 0);
      if (!Number.isFinite(px) || !Number.isFinite(py)) continue;
      const anchor = ann.align === "left" ? "start" : ann.align === "right" ? "end" : "middle";
      parts.push(`<text x="${px.toFixed(1)}" y="${py.toFixed(1)}" fill="${escapeXml(ann.color ?? theme.text)}" font-size="${ann.fontSize ?? theme.fontSize}" font-weight="600" text-anchor="${anchor}" dominant-baseline="middle">${escapeXml(ann.text)}</text>`);
    }
  }
  parts.push(`</g>`);
  for (const og of outsideGutterSvg) parts.push(og);
  parts.push(`</g>`);
  let bottomY = titleHeight + chartH;
  if (visibleLegend.length > 0) {
    parts.push(`<line x1="16" y1="${bottomY + 3}" x2="${chartW - 16}" y2="${bottomY + 3}" stroke="${escapeXml(theme.gridLine)}" stroke-width="1" shape-rendering="crispEdges" />`);
    let lx = 16;
    const ly = bottomY + 18;
    for (const s of visibleLegend) {
      if (lx + s.name.length * 7 + 28 > chartW - 16) break;
      if (s.type === "line") {
        parts.push(`<rect x="${lx}" y="${ly - 1}" width="11" height="2" fill="${escapeXml(s.color)}" shape-rendering="crispEdges" />`);
      } else {
        parts.push(`<rect x="${lx}" y="${ly - 4}" width="8" height="8" fill="${escapeXml(s.color)}" shape-rendering="crispEdges" />`);
      }
      parts.push(`<text x="${lx + 15}" y="${ly}" fill="${escapeXml(theme.textMuted)}" font-size="${theme.fontSize}" dominant-baseline="middle">${escapeXml(s.name)}</text>`);
      lx += s.name.length * 6.8 + 30;
    }
    bottomY += legendHeight;
  }
  if (options?.footer) {
    parts.push(`<text x="16" y="${bottomY + 13}" fill="${escapeXml(theme.textMuted)}" font-size="10" font-family="${escapeXml(theme.monoFontFamily)}">${escapeXml(options.footer)}</text>`);
  }
  parts.push(`</svg>`);
  return parts.join("\n");
}
function exportChartCSV(series, categories) {
  const rows = [];
  const visible = series.filter((s) => s.visible);
  if (visible.length === 0) return "";
  const allBoxPlot = visible.every((s) => s.type === "boxplot");
  if (allBoxPlot) {
    rows.push("series,category,count,min,whiskerLow,q1,median,mean,q3,whiskerHigh,max,outlierCount");
    for (const s of visible) {
      if (!s.boxes) continue;
      for (const b of s.boxes) {
        rows.push(
          [
            csvEscape(s.name),
            csvEscape(b.label ?? b.category ?? String(b.x)),
            b.count,
            b.min,
            b.whiskerLow,
            b.q1,
            b.median,
            b.mean.toFixed(4),
            b.q3,
            b.whiskerHigh,
            b.max,
            b.outliers.length
          ].join(",")
        );
      }
    }
    return rows.join("\n");
  }
  const allHistogram = visible.every((s) => s.type === "histogram");
  if (allHistogram) {
    rows.push("series,binIndex,x0,x1,count,density,probability,y0,y1");
    for (const s of visible) {
      if (!s.bins) continue;
      for (const bin of s.bins) {
        rows.push(
          [
            csvEscape(s.name),
            bin.index,
            bin.x0,
            bin.x1,
            bin.count,
            bin.density.toFixed(6),
            bin.probability.toFixed(6),
            bin.y0,
            bin.y1
          ].join(",")
        );
      }
    }
    return rows.join("\n");
  }
  rows.push("series,index,x,y");
  for (const s of visible) {
    for (let i = 0; i < s.pointCount; i++) {
      const xv = s.xs[i];
      const xVal = categories.length > 0 && Number.isInteger(xv) && xv >= 0 && xv < categories.length ? categories[xv] : String(xv);
      rows.push(`${csvEscape(s.name)},${i},${csvEscape(xVal)},${Number.isFinite(s.ys[i]) ? s.ys[i] : ""}`);
    }
  }
  return rows.join("\n");
}
function csvEscape(v) {
  if (v.includes(",") || v.includes('"') || v.includes("\n") || v.includes("\r")) {
    return `"${v.replace(/"/g, '""')}"`;
  }
  return v;
}

// src/core/engine.ts
var DEFAULT_PADDING = {
  top: 20};
function shallowBoolRecordEqual(a, b) {
  if (a === b) return true;
  if (!a || !b) return false;
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;
  for (let i = 0; i < keysA.length; i++) {
    const k = keysA[i];
    if (a[k] !== b[k]) return false;
  }
  return true;
}
var EMPTY_HOVER = {
  active: false,
  pointer: null,
  dataCoords: null,
  nearest: null,
  items: [],
  totalMatched: 0,
  pinned: false
};
var EMPTY_SELECTION = {
  seriesIds: [],
  points: [],
  brushRange: null
};
var engineCounter = 0;
function nextPow2(n) {
  let p = 1;
  while (p < n) p <<= 1;
  return p;
}
function transformScaleValue(value, scale) {
  if (scale.type === "log") {
    const minDom = Math.min(scale.domain[0], scale.domain[1]);
    return Math.log(value > 0 ? value : Math.max(1e-6, minDom * 0.5));
  }
  if (scale.type === "symlog") {
    const c = scale.constant || 1;
    return Math.asinh(value / c);
  }
  return value;
}
function untransformScaleValue(t, scale) {
  if (scale.type === "log") {
    return Math.exp(t);
  }
  if (scale.type === "symlog") {
    const c = scale.constant || 1;
    return Math.sinh(t) * c;
  }
  return t;
}
var ChartEngine = class {
  id;
  config;
  theme;
  rendererMode;
  // Declarative React-registered overlays/series merged with config.series
  declarativeSeries = /* @__PURE__ */ new Map();
  declarativeSeriesCounter = 0;
  declarativeAxes = {};
  declarativeAnnotations = /* @__PURE__ */ new Map();
  registeredPlugins = /* @__PURE__ */ new Map();
  pluginCounter = 0;
  // Persistent growable buffers for imperative streaming (`appendPoints`) so recompiles never wipe live data
  streamedBuffers = /* @__PURE__ */ new Map();
  // Mutable user state (serializable)
  visibility = {};
  soloSeriesId = null;
  seriesOverrides = {};
  imperativeAnnotations = [];
  zoomedDomain = null;
  interactionMode = "pan";
  // Undo / Redo history
  historyStack = [];
  historyIndex = -1;
  historyVersion = 0;
  // Compiled dataset & spatial index
  dataset;
  scatterGrid = null;
  gpuSeriesMask = new Uint8Array(0);
  activeRenderer = "canvas";
  webglSupported = false;
  // Layout & scales (with exact physical device-pixel backing dimensions)
  width = 640;
  height = 360;
  dpr = 1;
  deviceWidth = 640;
  deviceHeight = 360;
  plot = { x: 56, y: 20, width: 560, height: 298 };
  xScale;
  yScale;
  yRightScale = null;
  // Interactive runtime state
  hover = EMPTY_HOVER;
  selection = EMPTY_SELECTION;
  highlightedSeriesId = null;
  keyboardFocus = null;
  brushRect = null;
  // Mounted DOM surfaces
  container = null;
  bgCanvas = null;
  webglCanvas = null;
  dataCanvas = null;
  overlayCanvas = null;
  webglRenderer = null;
  detachListeners = null;
  // Dirty flags & rAF scheduling
  dirtyBase = true;
  dirtyData = true;
  dirtyOverlay = true;
  rafId = null;
  inertiaRafId = null;
  wheelCommitTimer = null;
  pendingCompile = null;
  pendingCompileScheduled = false;
  disposed = false;
  // Sync group
  syncUnsubscribe = null;
  syncGroup = null;
  // Telemetry
  metrics = {
    fps: 0,
    lastFrameMs: 0,
    hitTestMs: 0,
    compileMs: 0,
    activeRenderer: "canvas",
    totalSeries: 0,
    visibleSeries: 0,
    totalPoints: 0,
    drawnPoints: 0,
    webglSupported: false
  };
  frameTimestamps = [];
  lastMetricsEmitTime = 0;
  clickListeners = /* @__PURE__ */ new Set();
  contextMenuListeners = /* @__PURE__ */ new Set();
  // Fine-grained store listeners & cached snapshots (for useSyncExternalStore referential stability!)
  listeners = /* @__PURE__ */ new Map();
  cachedViewportSnap = null;
  cachedLegendSnap = null;
  cachedAnnotationsSnap = null;
  cachedHistorySnap = null;
  constructor(initialConfig = {}) {
    this.id = `slate-${++engineCounter}`;
    this.config = initialConfig;
    this.theme = resolveTheme(initialConfig.theme);
    this.rendererMode = initialConfig.renderer ?? "auto";
    this.webglSupported = WebGL2Renderer.isSupported();
    if (initialConfig.annotations) {
      this.imperativeAnnotations = [...initialConfig.annotations];
    }
    if (initialConfig.zoomPan && typeof initialConfig.zoomPan === "object" && initialConfig.zoomPan.mode) {
      this.interactionMode = initialConfig.zoomPan.mode;
    }
    if (initialConfig.initialState) {
      this.applySavedStateInternal(initialConfig.initialState, false);
    }
    this.dataset = this.runCompile();
    if (initialConfig.initialState) {
      if (initialConfig.initialState.viewport || initialConfig.initialState.selection) {
        this.applySavedStateInternal(
          {
            viewport: initialConfig.initialState.viewport,
            selection: initialConfig.initialState.selection
          },
          false
        );
      }
    }
    if (this.dataset.series.some((s) => s.type === "scatter")) {
      this.scatterGrid = new SpatialPointGrid(this.dataset.series);
    }
    this.computeGpuRouting();
    if (initialConfig.viewport && (initialConfig.viewport.x || initialConfig.viewport.y || initialConfig.viewport.yRight)) {
      const base = this.dataset.dataDomain;
      this.zoomedDomain = {
        x: initialConfig.viewport.x ?? base.x,
        y: initialConfig.viewport.y ?? base.y,
        yRight: initialConfig.viewport.yRight ?? base.yRight
      };
    }
    this.xScale = createScale("linear", [0, 10], [0, 100]);
    this.yScale = createScale("linear", [0, 10], [100, 0]);
    this.computeLayout();
    this.rebuildScales();
    this.pushHistorySnapshot();
  }
  // ============================================================================
  // Subscriptions & Snapshots (useSyncExternalStore friendly)
  // ============================================================================
  subscribe(topic, listener) {
    let set = this.listeners.get(topic);
    if (!set) {
      set = /* @__PURE__ */ new Set();
      this.listeners.set(topic, set);
    }
    set.add(listener);
    return () => {
      set?.delete(listener);
    };
  }
  onPlotClick(listener) {
    this.clickListeners.add(listener);
    return () => {
      this.clickListeners.delete(listener);
    };
  }
  onContextMenu(listener) {
    this.contextMenuListeners.add(listener);
    return () => {
      this.contextMenuListeners.delete(listener);
    };
  }
  emit(topics) {
    for (let i = 0; i < topics.length; i++) {
      const topic = topics[i];
      if (topic === "viewport" || topic === "layout") this.cachedViewportSnap = null;
      if (topic === "legend" || topic === "data") this.cachedLegendSnap = null;
      if (topic === "annotations") this.cachedAnnotationsSnap = null;
      if (topic === "state") this.cachedHistorySnap = null;
      const set = this.listeners.get(topic);
      if (set) {
        for (const fn of set) fn();
      }
    }
  }
  getViewportSnapshot = () => {
    this.flushPendingCompile(true);
    if (!this.cachedViewportSnap) {
      this.cachedViewportSnap = {
        domain: this.getActiveDomain(),
        dataDomain: this.dataset.dataDomain,
        isZoomed: this.zoomedDomain !== null,
        plot: { ...this.plot },
        width: this.width,
        height: this.height,
        interactionMode: this.interactionMode
      };
    }
    return this.cachedViewportSnap;
  };
  getHoverSnapshot = () => this.hover;
  getSelectionSnapshot = () => this.selection;
  getMetricsSnapshot = () => this.metrics;
  getLegendSnapshot = () => {
    this.flushPendingCompile(true);
    if (!this.cachedLegendSnap) {
      const hiddenIds = /* @__PURE__ */ new Set();
      let visibleCount = 0;
      const items = this.dataset.series.map((s) => {
        if (s.visible) visibleCount++;
        else hiddenIds.add(s.id);
        return {
          id: s.id,
          name: s.name,
          color: s.color,
          type: s.type,
          visible: s.visible,
          solo: this.soloSeriesId === s.id,
          highlighted: this.highlightedSeriesId === s.id,
          pointCount: s.pointCount,
          showInLegend: s.showInLegend
        };
      });
      this.cachedLegendSnap = {
        items,
        hiddenIds,
        soloSeriesId: this.soloSeriesId,
        highlightedSeriesId: this.highlightedSeriesId,
        totalCount: items.length,
        visibleCount
      };
    }
    return this.cachedLegendSnap;
  };
  getAnnotationsSnapshot = () => {
    if (!this.cachedAnnotationsSnap) {
      const merged = [];
      for (const ann of this.declarativeAnnotations.values()) merged.push(ann);
      for (const ann of this.imperativeAnnotations) merged.push(ann);
      this.cachedAnnotationsSnap = merged;
    }
    return this.cachedAnnotationsSnap;
  };
  getHistorySnapshot = () => {
    if (!this.cachedHistorySnap) {
      this.cachedHistorySnap = {
        canUndo: this.historyIndex > 0,
        canRedo: this.historyIndex < this.historyStack.length - 1,
        version: this.historyVersion
      };
    }
    return this.cachedHistorySnap;
  };
  getTheme = () => this.theme;
  getConfig() {
    return this.config;
  }
  getCompiledDataset() {
    this.flushPendingCompile(true);
    return this.dataset;
  }
  getScales() {
    this.flushPendingCompile(true);
    return { x: this.xScale, y: this.yScale, yRight: this.yRightScale };
  }
  getAxesConfig() {
    return {
      x: this.getEffectiveAxis("x"),
      y: this.getEffectiveAxis("y"),
      yRight: this.getEffectiveAxis("yRight")
    };
  }
  getPlotRect() {
    return this.plot;
  }
  dataToPixel(x, y, yAxisId = "left") {
    this.flushPendingCompile(true);
    const ys = yAxisId === "right" && this.yRightScale ? this.yRightScale : this.yScale;
    if (this.dataset.isHorizontal) {
      const numCat = resolveScaleValue(x, ys, this.dataset.categories);
      return {
        x: this.xScale.forward(y),
        y: ys.forward(numCat)
      };
    }
    const numX = resolveScaleValue(x, this.xScale, this.dataset.categories);
    return {
      x: this.xScale.forward(numX),
      y: ys.forward(y)
    };
  }
  pixelToData(px, py) {
    this.flushPendingCompile(true);
    return {
      x: this.xScale.invert(px),
      y: this.yScale.invert(py),
      yRight: this.yRightScale ? this.yRightScale.invert(py) : void 0
    };
  }
  // ============================================================================
  // Configuration & Declarative Registration
  // ============================================================================
  updateConfig(nextConfig) {
    const prev = this.config;
    const prevTheme = this.theme;
    this.config = nextConfig;
    this.theme = resolveTheme(nextConfig.theme);
    const themeChanged = prevTheme !== this.theme && (prevTheme.name !== this.theme.name || prevTheme.background !== this.theme.background || prevTheme.plotBackground !== this.theme.plotBackground || prevTheme.palette !== this.theme.palette || prevTheme.text !== this.theme.text || prevTheme.textMuted !== this.theme.textMuted || prevTheme.axisLine !== this.theme.axisLine || prevTheme.gridLine !== this.theme.gridLine || prevTheme.crosshair !== this.theme.crosshair || prevTheme.tooltipBackground !== this.theme.tooltipBackground || prevTheme.tooltipBorder !== this.theme.tooltipBorder || prevTheme.fontFamily !== this.theme.fontFamily || prevTheme.monoFontFamily !== this.theme.monoFontFamily || prevTheme.fontSize !== this.theme.fontSize || prevTheme.plotBorder !== this.theme.plotBorder || prevTheme.axisLabelUppercase !== this.theme.axisLabelUppercase || prevTheme.tooltipRadius !== this.theme.tooltipRadius);
    const prevRenderer = this.rendererMode;
    this.rendererMode = nextConfig.renderer ?? "auto";
    let annotationsDomainChanged = false;
    let annotationsGutterChanged = false;
    if (nextConfig.annotations !== prev.annotations && nextConfig.annotations !== void 0) {
      const hadDomainAnn = this.hasDomainAnnotations(this.imperativeAnnotations);
      const hadGutterAnn = this.hasOutsideGutterAnnotations(this.imperativeAnnotations);
      this.imperativeAnnotations = [...nextConfig.annotations];
      annotationsDomainChanged = hadDomainAnn || this.hasDomainAnnotations(this.imperativeAnnotations);
      annotationsGutterChanged = hadGutterAnn || this.hasOutsideGutterAnnotations(this.imperativeAnnotations);
      this.emit(["annotations"]);
    }
    if (nextConfig.zoomPan && typeof nextConfig.zoomPan === "object" && nextConfig.zoomPan.mode) {
      this.interactionMode = nextConfig.zoomPan.mode;
    }
    let viewportChanged = false;
    if (nextConfig.viewport && (nextConfig.viewport.x || nextConfig.viewport.y || nextConfig.viewport.yRight)) {
      const cur = this.getActiveDomain();
      this.zoomedDomain = {
        x: nextConfig.viewport.x ?? cur.x,
        y: nextConfig.viewport.y ?? cur.y,
        yRight: nextConfig.viewport.yRight ?? cur.yRight
      };
      viewportChanged = true;
    } else if (prev.viewport && !nextConfig.viewport) {
      this.zoomedDomain = null;
      viewportChanged = true;
    }
    const visibilityChanged = !shallowBoolRecordEqual(prev.visibility, nextConfig.visibility);
    const titleLayoutChanged = prev.title !== nextConfig.title || prev.subtitle !== nextConfig.subtitle || prev.showTitle !== nextConfig.showTitle || prev.titleAlign !== nextConfig.titleAlign;
    const seriesChanged = prev.series !== nextConfig.series;
    const axesChanged = prev.xAxis !== nextConfig.xAxis || prev.yAxis !== nextConfig.yAxis || prev.yAxisRight !== nextConfig.yAxisRight;
    const needsCompile = seriesChanged || axesChanged || prevTheme.palette !== this.theme.palette || annotationsDomainChanged;
    if (themeChanged) {
      this.emit(["theme"]);
    }
    if (needsCompile) {
      this.recompileAndRender(seriesChanged);
      return;
    }
    if (visibilityChanged) {
      this.applyVisibilityUpdate(false);
    }
    if (prevRenderer !== this.rendererMode || prev.webglThreshold !== nextConfig.webglThreshold) {
      this.computeGpuRouting();
      this.webglRenderer?.markGeometryDirty();
    }
    if (prev.padding !== nextConfig.padding || prev.plugins !== nextConfig.plugins || prev.a11y !== nextConfig.a11y || titleLayoutChanged || annotationsGutterChanged || viewportChanged) {
      this.computeLayout();
      this.rebuildScales();
      this.emit(["viewport", "layout"]);
    }
    this.dirtyBase = true;
    this.dirtyData = true;
    this.dirtyOverlay = true;
    this.scheduleRender();
  }
  /**
   * Register a custom Canvas 2D plugin (runs in live render AND high-DPI image export).
   */
  use(plugin) {
    const existing = this.registeredPlugins.get(plugin.id);
    const order = existing ? existing.order : ++this.pluginCounter;
    this.registeredPlugins.set(plugin.id, { order, plugin });
    if (plugin.hasEndLabel) {
      this.computeLayout();
      this.rebuildScales();
      this.emit(["layout", "viewport"]);
    }
    this.dirtyBase = true;
    this.dirtyData = true;
    this.dirtyOverlay = true;
    this.scheduleRender();
    return () => {
      if (this.registeredPlugins.delete(plugin.id)) {
        if (plugin.hasEndLabel) {
          this.computeLayout();
          this.rebuildScales();
          this.emit(["layout", "viewport"]);
        }
        this.dirtyBase = true;
        this.dirtyData = true;
        this.dirtyOverlay = true;
        this.scheduleRender();
      }
    };
  }
  getEffectivePlugins() {
    const out = [];
    if (this.config.plugins) {
      for (let i = 0; i < this.config.plugins.length; i++) out.push(this.config.plugins[i]);
    }
    if (this.registeredPlugins.size > 0) {
      const reg = Array.from(this.registeredPlugins.values()).sort((a, b) => a.order - b.order);
      for (let i = 0; i < reg.length; i++) out.push(reg[i].plugin);
    }
    return out;
  }
  /**
   * High-frequency incremental streaming API.
   * Appends 1 or N points directly into growable columnar Float64Array buffers
   * with optional rolling window (`maxPoints`) and smooth live `autoFollow` scrolling —
   * zero React reconciliations per tick, and streamed points survive subsequent legend/theme recompiles!
   */
  appendPoints(seriesId, xValues, yValues, options) {
    this.flushPendingCompile();
    const s = this.dataset.series.find((item) => item.id === seriesId);
    if (!s || s.type !== "line" && s.type !== "area" && s.type !== "scatter") return;
    const addX = typeof xValues === "number" ? [xValues] : xValues;
    const addY = typeof yValues === "number" ? [yValues] : yValues;
    const addLen = Math.min(addX.length, addY.length);
    if (addLen === 0) return;
    const maxPoints = options?.maxPoints ?? 0;
    const prevLen = s.pointCount;
    const rawTotal = prevLen + addLen;
    const drop = maxPoints > 0 && rawTotal > maxPoints ? rawTotal - maxPoints : 0;
    const nextLen = rawTotal - drop;
    let entry = this.streamedBuffers.get(seriesId);
    if (!entry) {
      const cap = Math.max(256, nextPow2(Math.max(nextLen, maxPoints)));
      const bufX = new Float64Array(cap);
      const bufY = new Float64Array(cap);
      if (prevLen > 0) {
        bufX.set(s.xs.subarray(0, prevLen), 0);
        bufY.set(s.ys.subarray(0, prevLen), 0);
      }
      const sourceDataRef = s.config.data;
      entry = { xs: bufX, ys: bufY, len: prevLen, sourceDataRef };
      this.streamedBuffers.set(seriesId, entry);
    }
    if (nextLen > entry.xs.length) {
      const nextCap = Math.max(256, nextPow2(nextLen));
      const newX = new Float64Array(nextCap);
      const newY = new Float64Array(nextCap);
      const keepStart = Math.min(entry.len, drop);
      const keptLen = entry.len - keepStart;
      if (keptLen > 0) {
        newX.set(entry.xs.subarray(keepStart, entry.len), 0);
        newY.set(entry.ys.subarray(keepStart, entry.len), 0);
      }
      entry.xs = newX;
      entry.ys = newY;
      entry.len = keptLen;
    } else if (drop > 0) {
      const keepStart = Math.min(entry.len, drop);
      const keptLen = entry.len - keepStart;
      if (keptLen > 0 && keepStart > 0) {
        entry.xs.copyWithin(0, keepStart, entry.len);
        entry.ys.copyWithin(0, keepStart, entry.len);
      }
      entry.len = keptLen;
    }
    const addOffset = Math.max(0, drop - prevLen);
    let writePos = entry.len;
    for (let i = addOffset; i < addLen; i++) {
      entry.xs[writePos] = addX[i];
      entry.ys[writePos] = addY[i];
      writePos++;
    }
    entry.len = nextLen;
    const nextXs = entry.xs.subarray(0, nextLen);
    const nextYs = entry.ys.subarray(0, nextLen);
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    let isMonotonicX = true;
    let prevX = -Infinity;
    for (let i = 0; i < nextLen; i++) {
      const x = nextXs[i];
      const y = nextYs[i];
      if (Number.isFinite(x)) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (x < prevX) isMonotonicX = false;
        prevX = x;
      }
      if (Number.isFinite(y)) {
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
    const deltaPts = nextLen - prevLen;
    s.xs = nextXs;
    s.ys = nextYs;
    if (drop > 0 || addLen > 0) {
      if (s.y0s && s.y0s.length !== nextLen) s.y0s = null;
      if (s.sizes && s.sizes.length !== nextLen) s.sizes = null;
      if (s.pointColors && s.pointColors.length !== nextLen) s.pointColors = null;
      if (s.metas && s.metas.length !== nextLen) s.metas = null;
    }
    s.pointCount = nextLen;
    s.isMonotonicX = isMonotonicX;
    s.minX = minX;
    s.maxX = maxX;
    s.minY = minY;
    s.maxY = maxY;
    this.dataset.totalPoints += deltaPts;
    this.recomputeDataDomainFromSeries();
    let viewportMoved = false;
    if (options?.autoFollow && this.zoomedDomain && Number.isFinite(maxX)) {
      const span = this.zoomedDomain.x[1] - this.zoomedDomain.x[0];
      this.zoomedDomain = {
        ...this.zoomedDomain,
        x: [maxX - span, maxX]
      };
      viewportMoved = true;
    }
    if (s.type === "scatter") {
      this.scatterGrid = new SpatialPointGrid(this.dataset.series);
    }
    this.computeGpuRouting();
    this.rebuildScales();
    this.webglRenderer?.markGeometryDirty();
    this.dirtyBase = true;
    this.dirtyData = true;
    this.dirtyOverlay = true;
    this.emit(["viewport", "data"]);
    if (viewportMoved && this.zoomedDomain) {
      this.config.onViewportChange?.(this.zoomedDomain, true);
      this.syncGroup?.emitViewport({
        sourceId: this.id,
        domain: this.zoomedDomain,
        isZoomed: true
      });
    }
    this.scheduleRender();
  }
  /**
   * Imperatively replace data for a single series without recreating React props.
   */
  updateSeriesData(seriesId, nextData) {
    this.streamedBuffers.delete(seriesId);
    const existing = this.declarativeSeries.get(seriesId);
    if (existing && (existing.config.type === "line" || existing.config.type === "area" || existing.config.type === "scatter" || existing.config.type === "bar")) {
      existing.config = { ...existing.config, data: nextData };
      this.recompileAndRender(true);
      return;
    }
    if (this.config.series) {
      const nextList = this.config.series.map(
        (s) => s.id === seriesId && (s.type === "line" || s.type === "area" || s.type === "scatter" || s.type === "bar") ? { ...s, data: nextData } : s
      );
      this.config = { ...this.config, series: nextList };
      this.recompileAndRender(true);
    }
  }
  /**
   * Zoom smoothly to the bounding extent of a single series.
   */
  zoomToSeries(seriesId, padRatio = 0.06) {
    this.flushPendingCompile();
    const s = this.dataset.series.find((item) => item.id === seriesId);
    if (!s || !Number.isFinite(s.minX) || !Number.isFinite(s.minY)) return;
    if (this.dataset.isHorizontal) {
      const dx2 = (s.maxY - s.minY || 1) * padRatio;
      const dy2 = (s.maxX - s.minX || 1) * padRatio;
      this.zoomTo({ x: [s.minY - dx2, s.maxY + dx2], y: [s.minX - dy2, s.maxX + dy2] }, true);
      return;
    }
    const dx = (s.maxX - s.minX || 1) * padRatio;
    const dy = (s.maxY - s.minY || 1) * padRatio;
    if (s.yAxisId === "right" && this.dataset.hasRightAxis) {
      this.zoomTo({ x: [s.minX - dx, s.maxX + dx], yRight: [s.minY - dy, s.maxY + dy] }, true);
    } else {
      this.zoomTo({ x: [s.minX - dx, s.maxX + dx], y: [s.minY - dy, s.maxY + dy] }, true);
    }
  }
  /**
   * Return the visible data slice (x, y) for a series within the current viewport.
   */
  getVisibleData(seriesId) {
    this.flushPendingCompile();
    const s = this.dataset.series.find((item) => item.id === seriesId);
    if (!s || s.pointCount === 0) return null;
    const dom = this.getActiveDomain();
    if (s.isMonotonicX) {
      const [start, end] = sliceVisibleRange(s.xs, dom.x[0], dom.x[1], s.pointCount);
      if (start > end) return { x: new Float64Array(0), y: new Float64Array(0), startIndex: 0, endIndex: -1 };
      return {
        x: s.xs.subarray(start, end + 1),
        y: s.ys.subarray(start, end + 1),
        startIndex: start,
        endIndex: end
      };
    }
    return { x: s.xs, y: s.ys, startIndex: 0, endIndex: s.pointCount - 1 };
  }
  scheduleDeclarativeCompile(resetScatter) {
    if (!this.pendingCompile) {
      this.pendingCompile = { resetScatter };
    } else if (resetScatter) {
      this.pendingCompile.resetScatter = true;
    }
    if (!this.pendingCompileScheduled) {
      this.pendingCompileScheduled = true;
      queueMicrotask(() => {
        this.pendingCompileScheduled = false;
        this.flushPendingCompile();
      });
    }
  }
  flushPendingCompile(deferEmit = false) {
    if (!this.pendingCompile) return;
    const { resetScatter } = this.pendingCompile;
    this.pendingCompile = null;
    this.recompileAndRender(resetScatter, deferEmit);
  }
  upsertDeclarativeSeries(id, cfg) {
    const existing = this.declarativeSeries.get(id);
    if (existing && this.config.visibility === void 0 && existing.config.visible !== cfg.visible) {
      delete this.visibility[id];
    }
    const order = existing ? existing.order : ++this.declarativeSeriesCounter;
    this.declarativeSeries.set(id, { order, config: cfg });
    this.scheduleDeclarativeCompile(true);
  }
  removeDeclarativeSeries(id) {
    if (this.declarativeSeries.delete(id)) {
      this.streamedBuffers.delete(id);
      this.scheduleDeclarativeCompile(true);
    }
  }
  registerDeclarativeSeries(id, cfg) {
    this.upsertDeclarativeSeries(id, cfg);
    return () => this.removeDeclarativeSeries(id);
  }
  registerDeclarativeAxis(slot, cfg) {
    this.declarativeAxes[slot] = cfg;
    this.scheduleDeclarativeCompile(false);
  }
  isDomainAnnotation(a) {
    return a !== void 0 && (a.type === "line" || a.type === "band" || a.type === "box") && Boolean(a.includeInDomain);
  }
  hasDomainAnnotations(list) {
    for (let i = 0; i < list.length; i++) {
      if (this.isDomainAnnotation(list[i])) return true;
    }
    return false;
  }
  isOutsideGutterAnnotation(a) {
    return a !== void 0 && a.type === "line" && a.labelPlacement === "outside" && Boolean(a.label) && a.showLabel !== false;
  }
  hasOutsideGutterAnnotations(list) {
    for (let i = 0; i < list.length; i++) {
      if (this.isOutsideGutterAnnotation(list[i])) return true;
    }
    return false;
  }
  getRawAnnotations() {
    const merged = [];
    for (const ann of this.declarativeAnnotations.values()) merged.push(ann);
    for (const ann of this.imperativeAnnotations) merged.push(ann);
    return merged;
  }
  getEffectiveVisibilityMap() {
    return this.config.visibility ?? this.visibility;
  }
  buildCompleteVisibilityMap(overrides, soloId = this.soloSeriesId) {
    const map = {};
    for (let i = 0; i < this.dataset.series.length; i++) {
      const s = this.dataset.series[i];
      const base = overrides[s.id] !== void 0 ? overrides[s.id] : s.config.visible ?? true;
      map[s.id] = soloId !== null ? s.id === soloId : base;
    }
    return map;
  }
  upsertDeclarativeAnnotation(id, ann) {
    const prev = this.declarativeAnnotations.get(id);
    const affectsDomain = this.isDomainAnnotation(ann) || this.isDomainAnnotation(prev);
    const affectsGutter = this.isOutsideGutterAnnotation(ann) || this.isOutsideGutterAnnotation(prev);
    this.declarativeAnnotations.set(id, ann);
    this.dirtyBase = true;
    this.dirtyData = true;
    this.emit(["annotations"]);
    if (affectsDomain) {
      this.scheduleDeclarativeCompile(false);
    } else {
      if (affectsGutter) {
        this.computeLayout();
        this.rebuildScales();
        this.emit(["layout", "viewport"]);
      }
      this.scheduleRender();
    }
  }
  removeDeclarativeAnnotation(id) {
    const prev = this.declarativeAnnotations.get(id);
    if (this.declarativeAnnotations.delete(id)) {
      const affectsDomain = this.isDomainAnnotation(prev);
      const affectsGutter = this.isOutsideGutterAnnotation(prev);
      this.dirtyBase = true;
      this.dirtyData = true;
      this.emit(["annotations"]);
      if (affectsDomain) {
        this.scheduleDeclarativeCompile(false);
      } else {
        if (affectsGutter) {
          this.computeLayout();
          this.rebuildScales();
          this.emit(["layout", "viewport"]);
        }
        this.scheduleRender();
      }
    }
  }
  registerDeclarativeAnnotation(id, ann) {
    this.upsertDeclarativeAnnotation(id, ann);
    return () => this.removeDeclarativeAnnotation(id);
  }
  getMergedSeriesConfigs() {
    const applyStream = (cfg) => {
      if (cfg.type !== "line" && cfg.type !== "area" && cfg.type !== "scatter") return cfg;
      const streamed = this.streamedBuffers.get(cfg.id);
      if (!streamed) return cfg;
      if (cfg.data === streamed.sourceDataRef) {
        return {
          ...cfg,
          data: {
            x: streamed.xs.subarray(0, streamed.len),
            y: streamed.ys.subarray(0, streamed.len)
          }
        };
      }
      this.streamedBuffers.delete(cfg.id);
      return cfg;
    };
    const out = [];
    if (this.config.series) {
      for (let i = 0; i < this.config.series.length; i++) {
        out.push(applyStream(this.config.series[i]));
      }
    }
    if (this.declarativeSeries.size > 0) {
      const dec = Array.from(this.declarativeSeries.values()).sort((a, b) => a.order - b.order);
      for (let i = 0; i < dec.length; i++) {
        out.push(applyStream(dec[i].config));
      }
    }
    return out;
  }
  getEffectiveAxis(slot) {
    const fromCfg = slot === "x" ? this.config.xAxis : slot === "y" ? this.config.yAxis : this.config.yAxisRight;
    const fromDec = this.declarativeAxes[slot];
    if (!fromCfg && !fromDec) return void 0;
    return { ...fromCfg, ...fromDec };
  }
  runCompile() {
    const allSeries = this.getMergedSeriesConfigs();
    return compileDataset({
      series: allSeries,
      theme: this.theme,
      xAxis: this.getEffectiveAxis("x"),
      yAxis: this.getEffectiveAxis("y"),
      yAxisRight: this.getEffectiveAxis("yRight"),
      annotations: this.getRawAnnotations(),
      visibility: this.getEffectiveVisibilityMap(),
      soloSeriesId: this.config.visibility !== void 0 ? null : this.soloSeriesId,
      seriesOverrides: this.seriesOverrides
    });
  }
  computeGpuRouting() {
    const series = this.dataset.series;
    const mask = new Uint8Array(series.length);
    const canUseWebGL = this.webglSupported && this.rendererMode !== "canvas";
    if (!canUseWebGL || series.length === 0) {
      this.gpuSeriesMask = mask;
      this.activeRenderer = "canvas";
      return;
    }
    const vertThreshold = this.config.webglThreshold?.vertices ?? 15e3;
    const seriesThreshold = this.config.webglThreshold?.series ?? 60;
    let eligibleVertices = 0;
    let eligibleSeries = 0;
    let hasCanvasOnlySeries = false;
    for (let i = 0; i < series.length; i++) {
      const s = series[i];
      if (this.isWebGLEligibleSeries(s)) {
        eligibleSeries++;
        eligibleVertices += s.pointCount;
      } else {
        hasCanvasOnlySeries = true;
      }
    }
    const engageWebGL = this.rendererMode === "webgl" || eligibleVertices >= vertThreshold || eligibleSeries >= seriesThreshold;
    if (!engageWebGL || eligibleSeries === 0) {
      this.gpuSeriesMask = mask;
      this.activeRenderer = "canvas";
      return;
    }
    for (let i = 0; i < series.length; i++) {
      if (this.isWebGLEligibleSeries(series[i])) {
        mask[i] = 1;
      }
    }
    this.gpuSeriesMask = mask;
    this.activeRenderer = hasCanvasOnlySeries ? "hybrid" : "webgl2";
  }
  isWebGLEligibleSeries(s) {
    if (s.type === "line") {
      const cfg = s.config;
      if (cfg.lineDash && cfg.lineDash.length > 0) return false;
      if (cfg.curve && cfg.curve !== "linear") return false;
      if (cfg.smooth && (cfg.smooth === true || cfg.smooth.enabled !== false)) return false;
      if (cfg.showPoints) return false;
      if (cfg.itemStyler || cfg.dataLabels) return false;
      return true;
    }
    if (s.type === "scatter") {
      const cfg = s.config;
      if (s.pointColors || s.pointShapes || resolveClampOutliersConfig(cfg.clampOutliers) || cfg.strokeColor || cfg.itemStyler || cfg.dataLabels) {
        return false;
      }
      return true;
    }
    return false;
  }
  recomputeDataDomainFromSeries() {
    const series = this.dataset.series;
    let dMinX = Infinity;
    let dMaxX = -Infinity;
    let dMinY = Infinity;
    let dMaxY = -Infinity;
    let dMinYR = Infinity;
    let dMaxYR = -Infinity;
    const includeBounds = (ser) => {
      if (this.dataset.isHorizontal) {
        if (Number.isFinite(ser.minY)) {
          if (ser.minY < dMinX) dMinX = ser.minY;
          if (ser.maxY > dMaxX) dMaxX = ser.maxY;
        }
        if (Number.isFinite(ser.minX)) {
          if (ser.minX < dMinY) dMinY = ser.minX;
          if (ser.maxX > dMaxY) dMaxY = ser.maxX;
        }
      } else {
        if (Number.isFinite(ser.minX)) {
          if (ser.minX < dMinX) dMinX = ser.minX;
          if (ser.maxX > dMaxX) dMaxX = ser.maxX;
        }
        if (Number.isFinite(ser.minY)) {
          if (ser.yAxisId === "right") {
            if (ser.minY < dMinYR) dMinYR = ser.minY;
            if (ser.maxY > dMaxYR) dMaxYR = ser.maxY;
          } else {
            if (ser.minY < dMinY) dMinY = ser.minY;
            if (ser.maxY > dMaxY) dMaxY = ser.maxY;
          }
        }
      }
    };
    let anyVisible = false;
    for (let i = 0; i < series.length; i++) {
      if (series[i].visible) {
        anyVisible = true;
        includeBounds(series[i]);
      }
    }
    if (!anyVisible) {
      for (let i = 0; i < series.length; i++) includeBounds(series[i]);
    }
    const anns = this.getRawAnnotations();
    for (let i = 0; i < anns.length; i++) {
      const ann = anns[i];
      if (!this.isDomainAnnotation(ann)) continue;
      if (ann.type === "box") {
        if (ann.xMin !== void 0) {
          const v = resolveScaleValue(ann.xMin, this.xScale, this.dataset.categories);
          if (Number.isFinite(v)) {
            if (v < dMinX) dMinX = v;
            if (v > dMaxX) dMaxX = v;
          }
        }
        if (ann.xMax !== void 0) {
          const v = resolveScaleValue(ann.xMax, this.xScale, this.dataset.categories);
          if (Number.isFinite(v)) {
            if (v < dMinX) dMinX = v;
            if (v > dMaxX) dMaxX = v;
          }
        }
        if (ann.yMin !== void 0 && Number.isFinite(ann.yMin)) {
          if (ann.yAxisId === "right") {
            if (ann.yMin < dMinYR) dMinYR = ann.yMin;
            if (ann.yMin > dMaxYR) dMaxYR = ann.yMin;
          } else {
            if (ann.yMin < dMinY) dMinY = ann.yMin;
            if (ann.yMin > dMaxY) dMaxY = ann.yMin;
          }
        }
        if (ann.yMax !== void 0 && Number.isFinite(ann.yMax)) {
          if (ann.yAxisId === "right") {
            if (ann.yMax < dMinYR) dMinYR = ann.yMax;
            if (ann.yMax > dMaxYR) dMaxYR = ann.yMax;
          } else {
            if (ann.yMax < dMinY) dMinY = ann.yMax;
            if (ann.yMax > dMaxY) dMaxY = ann.yMax;
          }
        }
        continue;
      }
      if (ann.type !== "line" && ann.type !== "band") continue;
      const expandVal = (raw) => {
        const scale = ann.axis === "x" ? this.xScale : ann.yAxisId === "right" && this.yRightScale ? this.yRightScale : this.yScale;
        const v = resolveScaleValue(raw, scale, this.dataset.categories);
        if (!Number.isFinite(v)) return;
        if (ann.axis === "x") {
          if (v < dMinX) dMinX = v;
          if (v > dMaxX) dMaxX = v;
        } else if (ann.yAxisId === "right") {
          if (v < dMinYR) dMinYR = v;
          if (v > dMaxYR) dMaxYR = v;
        } else {
          if (v < dMinY) dMinY = v;
          if (v > dMaxY) dMaxY = v;
        }
      };
      if (ann.type === "line") {
        expandVal(ann.value);
      } else {
        expandVal(ann.from);
        expandVal(ann.to);
      }
    }
    const xAxis = this.getEffectiveAxis("x");
    const yAxis = this.getEffectiveAxis("y");
    const yAxisRight = this.getEffectiveAxis("yRight");
    const padAxis = (lo, hi, scaleType, axisCfg, defaultPad) => {
      if (!Number.isFinite(lo) || !Number.isFinite(hi)) return [0, 10];
      let min = lo;
      let max = hi;
      if (min === max) {
        const d = min === 0 ? 1 : Math.abs(min) * 0.1;
        min -= d;
        max += d;
      }
      const padRatio = axisCfg?.domainPadding ?? defaultPad;
      if (padRatio > 0 && scaleType !== "log") {
        const span = max - min;
        if (axisCfg?.min !== "dataMin") min -= span * padRatio;
        if (axisCfg?.max !== "dataMax") max += span * padRatio;
      }
      if (typeof axisCfg?.min === "number") min = axisCfg.min;
      if (typeof axisCfg?.max === "number") max = axisCfg.max;
      if (scaleType === "log") {
        min = Math.max(1e-6, min);
        max = Math.max(min * 10, max);
      }
      return [min, max];
    };
    const nextX = this.dataset.xScaleType === "band" ? this.dataset.dataDomain.x : padAxis(dMinX, dMaxX, this.dataset.xScaleType, xAxis, this.dataset.isHorizontal ? 0.06 : 0);
    const nextY = this.dataset.yScaleType === "band" ? this.dataset.dataDomain.y : padAxis(dMinY, dMaxY, this.dataset.yScaleType, yAxis, this.dataset.isHorizontal ? 0 : 0.06);
    const nextYR = this.dataset.hasRightAxis && Number.isFinite(dMinYR) && Number.isFinite(dMaxYR) ? padAxis(dMinYR, dMaxYR, this.dataset.yRightScaleType, yAxisRight, 0.06) : this.dataset.dataDomain.yRight;
    this.dataset.dataDomain = { x: nextX, y: nextY, yRight: nextYR };
  }
  recompileAndRender(resetScatterIndex = true, deferEmit = false) {
    this.dataset = this.runCompile();
    if (resetScatterIndex) {
      const hasScatter = this.dataset.series.some((s) => s.type === "scatter");
      this.scatterGrid = hasScatter ? new SpatialPointGrid(this.dataset.series) : null;
    }
    this.computeGpuRouting();
    this.computeLayout();
    this.rebuildScales();
    this.webglRenderer?.markGeometryDirty();
    this.dirtyBase = true;
    this.dirtyData = true;
    this.dirtyOverlay = true;
    if (deferEmit) {
      this.cachedViewportSnap = null;
      this.cachedLegendSnap = null;
      queueMicrotask(() => {
        if (!this.disposed) {
          this.emit(["data", "legend", "viewport"]);
        }
      });
    } else {
      this.emit(["data", "legend", "viewport"]);
    }
    this.scheduleRender();
  }
  // ============================================================================
  // Layout & Scales
  // ============================================================================
  shouldDrawCanvasTitle() {
    return this.config.showTitle !== false && Boolean(this.config.title || this.config.subtitle);
  }
  getCanvasTitleHeight() {
    if (!this.shouldDrawCanvasTitle()) return 0;
    if (this.config.title && this.config.subtitle) return 44;
    if (this.config.title) return 28;
    return 22;
  }
  computePlotRectForSize(targetW, targetH, includeTitleHeader = true) {
    const xAxis = this.getEffectiveAxis("x");
    const yAxis = this.getEffectiveAxis("y");
    const yAxisRight = this.getEffectiveAxis("yRight");
    const p = this.config.padding;
    let autoLeft = yAxis?.visible === false ? 14 : yAxis?.label ? 68 : 56;
    if (yAxis?.visible !== false && this.dataset.yScaleType === "band" && this.dataset.categories.length > 0) {
      let maxChars = 0;
      for (let i = 0; i < this.dataset.categories.length; i++) {
        if (this.dataset.categories[i].length > maxChars) {
          maxChars = this.dataset.categories[i].length;
        }
      }
      const estimatedTickW = Math.ceil(maxChars * 7.2) + 18;
      autoLeft = Math.min(180, Math.max(autoLeft, estimatedTickW + (yAxis?.label ? 24 : 4)));
    }
    const rawAnns = this.getRawAnnotations();
    let hasOutsideXLabel = false;
    let maxOutsideYChars = 0;
    for (let i = 0; i < rawAnns.length; i++) {
      const a = rawAnns[i];
      if (a.type === "line" && a.labelPlacement === "outside" && a.label && a.showLabel !== false) {
        if (a.axis === "x") {
          hasOutsideXLabel = true;
        } else {
          if (a.label.length > maxOutsideYChars) maxOutsideYChars = a.label.length;
        }
      }
    }
    const hasOutsideYLabel = maxOutsideYChars > 0;
    const hasEndLabels = hasOutsideYLabel || this.dataset.series.some((s) => {
      if (!s.visible || s.type !== "line" && s.type !== "area") return false;
      const dl = s.config.dataLabels;
      if (!dl) return false;
      if (typeof dl === "object" && dl.enabled === false) return false;
      if (typeof dl === "object" && dl.position === "end") return true;
      if (dl === true && s.pointCount > 24) return true;
      return false;
    }) || this.getEffectivePlugins().some((pl) => pl.hasEndLabel === true);
    const autoRightForLabels = maxOutsideYChars > 0 ? Math.min(124, Math.max(78, Math.ceil(maxOutsideYChars * 6.8) + 26)) : 78;
    const padLeft = p?.left ?? autoLeft;
    const padRight = p?.right ?? (this.dataset.hasRightAxis ? yAxisRight?.label ? 68 : 54 : hasEndLabels ? autoRightForLabels : 20);
    const titleH = includeTitleHeader ? this.getCanvasTitleHeight() : 0;
    const extraTop = hasOutsideXLabel ? 16 : 0;
    const padTop = (p?.top ?? DEFAULT_PADDING.top) + titleH + extraTop;
    const padBottom = p?.bottom ?? (xAxis?.visible === false ? 14 : xAxis?.label ? 52 : 36);
    return {
      x: padLeft,
      y: padTop,
      width: Math.max(10, targetW - padLeft - padRight),
      height: Math.max(10, targetH - padTop - padBottom)
    };
  }
  computeLayout() {
    this.plot = this.computePlotRectForSize(this.width, this.height);
  }
  getActiveDomain() {
    return this.zoomedDomain ?? this.dataset.dataDomain;
  }
  buildScalesForPlot(plot, dom) {
    const xAxis = this.getEffectiveAxis("x");
    const yAxis = this.getEffectiveAxis("y");
    const yAxisRight = this.getEffectiveAxis("yRight");
    const xRange = xAxis?.invert ? [plot.x + plot.width, plot.x] : [plot.x, plot.x + plot.width];
    const yRange = yAxis?.invert ? [plot.y, plot.y + plot.height] : [plot.y + plot.height, plot.y];
    const yRightRange = yAxisRight?.invert ? [plot.y, plot.y + plot.height] : [plot.y + plot.height, plot.y];
    const x = createScale(this.dataset.xScaleType, dom.x, xRange, {
      timezone: xAxis?.timezone,
      logBase: xAxis?.logBase,
      symlogConstant: xAxis?.symlogConstant,
      categories: this.dataset.categories,
      paddingInner: xAxis?.paddingInner,
      paddingOuter: xAxis?.paddingOuter
    });
    const y = createScale(this.dataset.yScaleType, dom.y, yRange, {
      timezone: yAxis?.timezone,
      logBase: yAxis?.logBase,
      symlogConstant: yAxis?.symlogConstant,
      categories: this.dataset.categories,
      paddingInner: yAxis?.paddingInner,
      paddingOuter: yAxis?.paddingOuter
    });
    const yRight = this.dataset.hasRightAxis && dom.yRight ? createScale(this.dataset.yRightScaleType, dom.yRight, yRightRange, {
      logBase: yAxisRight?.logBase,
      symlogConstant: yAxisRight?.symlogConstant
    }) : null;
    return { x, y, yRight };
  }
  rebuildScales() {
    const scales = this.buildScalesForPlot(this.plot, this.getActiveDomain());
    this.xScale = scales.x;
    this.yScale = scales.y;
    this.yRightScale = scales.yRight;
  }
  resize(width, height, dpr, exactDeviceSize) {
    const nextW = Math.max(1, width);
    const nextH = Math.max(1, height);
    const nativeDpr = this.config.pixelRatio ?? dpr ?? (typeof window !== "undefined" ? Math.min(window.devicePixelRatio || 1, 4) : 1);
    const nextDevW = exactDeviceSize ? Math.max(1, Math.round(exactDeviceSize.width)) : Math.max(1, Math.round(nextW * nativeDpr));
    const nextDevH = exactDeviceSize ? Math.max(1, Math.round(exactDeviceSize.height)) : Math.max(1, Math.round(nextH * nativeDpr));
    const effectiveDpr = exactDeviceSize ? nextDevW / nextW : nativeDpr;
    if (Math.abs(nextW - this.width) < 0.05 && Math.abs(nextH - this.height) < 0.05 && nextDevW === this.deviceWidth && nextDevH === this.deviceHeight) {
      return;
    }
    this.width = nextW;
    this.height = nextH;
    this.dpr = effectiveDpr;
    this.deviceWidth = nextDevW;
    this.deviceHeight = nextDevH;
    this.computeLayout();
    this.rebuildScales();
    this.dirtyBase = true;
    this.dirtyData = true;
    this.dirtyOverlay = true;
    this.emit(["layout", "viewport"]);
    this.scheduleRender();
  }
  // ============================================================================
  // DOM Mounting & Rendering Pipeline
  // ============================================================================
  mount(container, canvases) {
    this.unmount();
    this.disposed = false;
    this.container = container;
    this.bgCanvas = canvases.bg;
    this.webglCanvas = canvases.webgl;
    this.dataCanvas = canvases.data;
    this.overlayCanvas = canvases.overlay;
    if (this.webglSupported && !this.webglRenderer) {
      try {
        this.webglRenderer = new WebGL2Renderer(canvases.webgl, () => {
          this.webglSupported = false;
          this.computeGpuRouting();
          this.dirtyData = true;
          this.scheduleRender();
        });
      } catch {
        this.webglSupported = false;
        this.webglRenderer = null;
        this.computeGpuRouting();
      }
    }
    this.flushPendingCompile();
    this.detachListeners = this.attachInputListeners(container);
    const rect = container.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      const nativeDpr = this.config.pixelRatio ?? (typeof window !== "undefined" ? Math.min(window.devicePixelRatio || 1, 4) : 1);
      this.width = Math.max(1, rect.width);
      this.height = Math.max(1, rect.height);
      this.dpr = nativeDpr;
      this.deviceWidth = Math.max(1, Math.round(this.width * nativeDpr));
      this.deviceHeight = Math.max(1, Math.round(this.height * nativeDpr));
      this.computeLayout();
      this.rebuildScales();
      this.emit(["layout", "viewport"]);
    }
    this.dirtyBase = true;
    this.dirtyData = true;
    this.dirtyOverlay = true;
    this.renderNow();
    return () => this.unmount();
  }
  revive() {
    this.disposed = false;
    if (this.bgCanvas) {
      this.dirtyBase = true;
      this.dirtyData = true;
      this.dirtyOverlay = true;
      this.scheduleRender();
    }
  }
  unmount() {
    if (this.detachListeners) {
      this.detachListeners();
      this.detachListeners = null;
    }
    if (this.rafId !== null && typeof cancelAnimationFrame !== "undefined") {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.wheelCommitTimer !== null) {
      clearTimeout(this.wheelCommitTimer);
      this.wheelCommitTimer = null;
    }
    this.stopInertia();
    this.webglRenderer?.dispose();
    this.webglRenderer = null;
    this.container = null;
    this.bgCanvas = null;
    this.webglCanvas = null;
    this.dataCanvas = null;
    this.overlayCanvas = null;
  }
  dispose() {
    this.disposed = true;
    this.unmount();
    this.detachSyncGroup();
  }
  scheduleRender() {
    if (this.disposed || !this.bgCanvas || this.rafId !== null) return;
    if (typeof requestAnimationFrame === "undefined") {
      this.renderNow();
      return;
    }
    this.rafId = requestAnimationFrame(() => {
      this.rafId = null;
      this.renderNow();
    });
  }
  prepareCanvas2D(canvas) {
    const devW = Math.max(1, this.deviceWidth);
    const devH = Math.max(1, this.deviceHeight);
    if (canvas.width !== devW || canvas.height !== devH) {
      canvas.width = devW;
      canvas.height = devH;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.setTransform(devW / this.width, 0, 0, devH / this.height, 0, 0);
    return ctx;
  }
  renderNow() {
    this.flushPendingCompile();
    if (this.disposed || !this.bgCanvas || !this.dataCanvas || !this.overlayCanvas) return;
    const t0 = performance.now();
    const annotations = this.getAnnotationsSnapshot();
    const plugins = this.getEffectivePlugins();
    const dimOpacity = this.config.dimOpacity ?? 0.16;
    let drawnPoints = this.metrics.drawnPoints;
    if (this.dirtyBase) {
      const bgCtx = this.prepareCanvas2D(this.bgCanvas);
      if (bgCtx) {
        renderBackgroundLayer({
          ctx: bgCtx,
          width: this.width,
          height: this.height,
          dpr: this.dpr,
          plot: this.plot,
          theme: this.theme,
          xScale: this.xScale,
          yScale: this.yScale,
          yRightScale: this.yRightScale,
          xAxis: this.getEffectiveAxis("x"),
          yAxis: this.getEffectiveAxis("y"),
          yAxisRight: this.getEffectiveAxis("yRight"),
          grid: this.config.grid,
          plotBorder: this.config.plotBorder,
          annotations,
          categories: this.dataset.categories,
          series: this.dataset.series,
          isHorizontal: this.dataset.isHorizontal,
          plugins,
          title: this.shouldDrawCanvasTitle() ? this.config.title : void 0,
          subtitle: this.shouldDrawCanvasTitle() ? this.config.subtitle : void 0,
          titleAlign: this.config.titleAlign
        });
      }
      this.dirtyBase = false;
    }
    if (this.dirtyData) {
      let gpuDrawn = 0;
      if (this.activeRenderer !== "canvas" && this.webglRenderer) {
        gpuDrawn = this.webglRenderer.render({
          series: this.dataset.series,
          xScale: this.xScale,
          yScale: this.yScale,
          yRightScale: this.yRightScale,
          plot: this.plot,
          width: this.width,
          height: this.height,
          dpr: this.dpr,
          deviceWidth: this.deviceWidth,
          deviceHeight: this.deviceHeight,
          highlightedSeriesId: this.highlightedSeriesId,
          dimOpacity,
          gpuSeriesMask: this.gpuSeriesMask
        });
      } else if (this.webglRenderer) {
        const gl = this.webglRenderer.gl;
        gl.disable(gl.SCISSOR_TEST);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
      }
      const dataCtx = this.prepareCanvas2D(this.dataCanvas);
      let c2dDrawn = 0;
      if (dataCtx) {
        c2dDrawn = renderCanvasDataAndAxesLayer({
          ctx: dataCtx,
          width: this.width,
          height: this.height,
          dpr: this.dpr,
          plot: this.plot,
          theme: this.theme,
          series: this.dataset.series,
          gpuSeriesMask: this.activeRenderer !== "canvas" ? this.gpuSeriesMask : null,
          xScale: this.xScale,
          yScale: this.yScale,
          yRightScale: this.yRightScale,
          xAxis: this.getEffectiveAxis("x"),
          yAxis: this.getEffectiveAxis("y"),
          yAxisRight: this.getEffectiveAxis("yRight"),
          grid: this.config.grid,
          plotBorder: this.config.plotBorder,
          annotations,
          categories: this.dataset.categories,
          isHorizontal: this.dataset.isHorizontal,
          highlightedSeriesId: this.highlightedSeriesId,
          dimOpacity,
          plugins
        });
      }
      drawnPoints = gpuDrawn + c2dDrawn;
      this.dirtyData = false;
    }
    if (this.dirtyOverlay) {
      const ovCtx = this.prepareCanvas2D(this.overlayCanvas);
      if (ovCtx) {
        renderInteractionOverlay({
          ctx: ovCtx,
          width: this.width,
          height: this.height,
          dpr: this.dpr,
          plot: this.plot,
          theme: this.theme,
          series: this.dataset.series,
          xScale: this.xScale,
          yScale: this.yScale,
          yRightScale: this.yRightScale,
          xAxis: this.getEffectiveAxis("x"),
          yAxis: this.getEffectiveAxis("y"),
          yAxisRight: this.getEffectiveAxis("yRight"),
          isHorizontal: this.dataset.isHorizontal,
          categories: this.dataset.categories,
          hover: this.hover,
          selection: this.selection,
          highlightedSeriesId: this.highlightedSeriesId,
          crosshair: this.config.crosshair ?? true,
          brushRect: this.brushRect,
          plugins
        });
      }
      this.dirtyOverlay = false;
    }
    const t1 = performance.now();
    this.recordFrameMetrics(t1 - t0, drawnPoints);
  }
  recordFrameMetrics(frameMs, drawnPoints) {
    const now = performance.now();
    this.frameTimestamps.push(now);
    while (this.frameTimestamps.length > 0 && now - this.frameTimestamps[0] > 1e3) {
      this.frameTimestamps.shift();
    }
    let visibleSeries = 0;
    for (let i = 0; i < this.dataset.series.length; i++) {
      if (this.dataset.series[i].visible) visibleSeries++;
    }
    const prevRenderer = this.metrics.activeRenderer;
    const prevSeries = this.metrics.totalSeries;
    const prevPoints = this.metrics.totalPoints;
    this.metrics = {
      fps: this.frameTimestamps.length,
      lastFrameMs: Number(frameMs.toFixed(2)),
      hitTestMs: this.metrics.hitTestMs,
      compileMs: Number(this.dataset.compileMs.toFixed(2)),
      activeRenderer: this.activeRenderer,
      totalSeries: this.dataset.series.length,
      visibleSeries,
      totalPoints: this.dataset.totalPoints,
      drawnPoints,
      webglSupported: this.webglSupported
    };
    const structuralChange = prevRenderer !== this.metrics.activeRenderer || prevSeries !== this.metrics.totalSeries || prevPoints !== this.metrics.totalPoints;
    if (structuralChange || now - this.lastMetricsEmitTime >= 100) {
      this.lastMetricsEmitTime = now;
      this.emit(["metrics"]);
    }
  }
  // ============================================================================
  // Zoom, Pan, Brush, Touch & Keyboard Interactions
  // ============================================================================
  getZoomConfig() {
    const zp = this.config.zoomPan;
    if (zp === false) {
      return {
        enabled: false,
        axes: "none",
        wheelZoom: false,
        dragPan: false,
        pinchZoom: false,
        shiftBrushZoom: false,
        doubleClickReset: false,
        inertia: false,
        minZoom: 0.25,
        maxZoom: 1e6,
        mode: this.interactionMode
      };
    }
    const obj = typeof zp === "object" ? zp : {};
    return {
      enabled: obj.enabled ?? true,
      axes: obj.axes ?? "xy",
      wheelZoom: obj.wheelZoom ?? true,
      dragPan: obj.dragPan ?? true,
      pinchZoom: obj.pinchZoom ?? true,
      shiftBrushZoom: obj.shiftBrushZoom ?? true,
      doubleClickReset: obj.doubleClickReset ?? true,
      inertia: obj.inertia ?? true,
      minZoom: obj.minZoom ?? 0.25,
      maxZoom: obj.maxZoom ?? 1e6,
      mode: this.interactionMode
    };
  }
  setInteractionMode(mode) {
    if (this.interactionMode === mode) return;
    this.interactionMode = mode;
    this.emit(["viewport"]);
  }
  scheduleWheelHistoryCommit() {
    if (this.wheelCommitTimer !== null) {
      clearTimeout(this.wheelCommitTimer);
    }
    this.wheelCommitTimer = setTimeout(() => {
      this.wheelCommitTimer = null;
      if (this.disposed) return;
      this.pushHistorySnapshot();
      this.emit(["state"]);
      this.config.onStateChange?.(this.exportState());
    }, 300);
  }
  zoomBy(factor, anchorPx, commitHistory = false) {
    this.flushPendingCompile();
    const zcfg = this.getZoomConfig();
    if (!zcfg.enabled || zcfg.axes === "none") return;
    const cur = this.getActiveDomain();
    const base = this.dataset.dataDomain;
    const ax = anchorPx?.x ?? this.plot.x + this.plot.width * 0.5;
    const ay = anchorPx?.y ?? this.plot.y + this.plot.height * 0.5;
    const zoomAxis = (scale, curDom, baseDom, anchorPixel) => {
      const baseT0 = transformScaleValue(baseDom[0], scale);
      const baseT1 = transformScaleValue(baseDom[1], scale);
      const baseTSpan = Math.abs(baseT1 - baseT0) || 1;
      const curT0 = transformScaleValue(curDom[0], scale);
      const curT1 = transformScaleValue(curDom[1], scale);
      const curTSpan = Math.abs(curT1 - curT0) || 1;
      const minTSpan = baseTSpan / zcfg.maxZoom;
      const maxTSpan = baseTSpan / zcfg.minZoom;
      const targetTSpan = Math.max(minTSpan, Math.min(maxTSpan, curTSpan * factor));
      const effFactor = targetTSpan / curTSpan;
      const r0 = scale.range[0];
      const r1 = scale.range[1];
      const p0 = anchorPixel + (r0 - anchorPixel) * effFactor;
      const p1 = anchorPixel + (r1 - anchorPixel) * effFactor;
      const d0 = scale.invert(p0);
      const d1 = scale.invert(p1);
      if (!Number.isFinite(d0) || !Number.isFinite(d1) || d0 === d1) {
        return [...curDom];
      }
      return [d0, d1];
    };
    const nextX = zcfg.axes === "x" || zcfg.axes === "xy" ? zoomAxis(this.xScale, cur.x, base.x, ax) : [...cur.x];
    const nextY = zcfg.axes === "y" || zcfg.axes === "xy" ? zoomAxis(this.yScale, cur.y, base.y, ay) : [...cur.y];
    const nextYR = cur.yRight && base.yRight && this.yRightScale ? zcfg.axes === "y" || zcfg.axes === "xy" ? zoomAxis(this.yRightScale, cur.yRight, base.yRight, ay) : [...cur.yRight] : cur.yRight;
    this.setViewportDomain({ x: nextX, y: nextY, yRight: nextYR }, commitHistory);
  }
  zoomIn(factor = 0.72) {
    this.zoomBy(factor, void 0, true);
  }
  zoomOut(factor = 1.38) {
    this.zoomBy(factor, void 0, true);
  }
  zoomTo(domain, commitHistory = true) {
    this.flushPendingCompile();
    const cur = this.getActiveDomain();
    this.setViewportDomain(
      {
        x: domain.x ?? cur.x,
        y: domain.y ?? cur.y,
        yRight: domain.yRight ?? cur.yRight
      },
      commitHistory
    );
  }
  panByPixels(dxPx, dyPx, commitHistory = false) {
    this.flushPendingCompile();
    const zcfg = this.getZoomConfig();
    if (!zcfg.enabled || zcfg.axes === "none") return;
    const cur = this.getActiveDomain();
    let nextX = [...cur.x];
    let nextY = [...cur.y];
    let nextYR = cur.yRight ? [...cur.yRight] : void 0;
    if ((zcfg.axes === "x" || zcfg.axes === "xy") && dxPx !== 0) {
      const x0 = this.xScale.invert(this.xScale.range[0] - dxPx);
      const x1 = this.xScale.invert(this.xScale.range[1] - dxPx);
      if (Number.isFinite(x0) && Number.isFinite(x1) && x0 !== x1) {
        nextX = [x0, x1];
      }
    }
    if ((zcfg.axes === "y" || zcfg.axes === "xy") && dyPx !== 0) {
      const y0 = this.yScale.invert(this.yScale.range[0] - dyPx);
      const y1 = this.yScale.invert(this.yScale.range[1] - dyPx);
      if (Number.isFinite(y0) && Number.isFinite(y1) && y0 !== y1) {
        nextY = [y0, y1];
      }
      if (nextYR && this.yRightScale) {
        const yr0 = this.yRightScale.invert(this.yRightScale.range[0] - dyPx);
        const yr1 = this.yRightScale.invert(this.yRightScale.range[1] - dyPx);
        if (Number.isFinite(yr0) && Number.isFinite(yr1) && yr0 !== yr1) {
          nextYR = [yr0, yr1];
        }
      }
    }
    this.setViewportDomain({ x: nextX, y: nextY, yRight: nextYR }, commitHistory);
  }
  resetZoom(commitHistory = true) {
    this.stopInertia();
    this.zoomedDomain = null;
    this.rebuildScales();
    this.dirtyBase = true;
    this.dirtyData = true;
    this.dirtyOverlay = true;
    if (commitHistory) this.pushHistorySnapshot();
    this.emit(["viewport", "state"]);
    this.config.onViewportChange?.(this.dataset.dataDomain, false);
    if (commitHistory) this.config.onStateChange?.(this.exportState());
    this.syncGroup?.emitViewport({
      sourceId: this.id,
      domain: this.dataset.dataDomain,
      isZoomed: false
    });
    this.scheduleRender();
  }
  clampDomainRange(dom, clampSpec, dataBounds, scale) {
    if (clampSpec === false) return dom;
    const rawBounds = Array.isArray(clampSpec) ? clampSpec : dataBounds;
    const bMin = Math.min(rawBounds[0], rawBounds[1]);
    const bMax = Math.max(rawBounds[0], rawBounds[1]);
    if (!Number.isFinite(bMin) || !Number.isFinite(bMax) || bMin === bMax) return dom;
    if (scale.type === "log" || scale.type === "symlog") {
      const tbMin = transformScaleValue(bMin, scale);
      const tbMax = transformScaleValue(bMax, scale);
      let tLo = transformScaleValue(dom[0], scale);
      let tHi = transformScaleValue(dom[1], scale);
      const span2 = tHi - tLo;
      const maxSpan2 = tbMax - tbMin;
      if (Math.abs(span2) >= Math.abs(maxSpan2)) return [bMin, bMax];
      if (tLo < tbMin) {
        tLo = tbMin;
        tHi = tbMin + span2;
      } else if (tHi > tbMax) {
        tHi = tbMax;
        tLo = tbMax - span2;
      }
      return [untransformScaleValue(tLo, scale), untransformScaleValue(tHi, scale)];
    }
    const span = dom[1] - dom[0];
    const maxSpan = bMax - bMin;
    if (Math.abs(span) >= Math.abs(maxSpan)) return [bMin, bMax];
    let lo = dom[0];
    let hi = dom[1];
    if (lo < bMin) {
      lo = bMin;
      hi = bMin + span;
    } else if (hi > bMax) {
      hi = bMax;
      lo = bMax - span;
    }
    return [lo, hi];
  }
  autoFitYForXWindow(xDom, yAxisId) {
    const xLo = Math.min(xDom[0], xDom[1]);
    const xHi = Math.max(xDom[0], xDom[1]);
    let minY = Infinity;
    let maxY = -Infinity;
    const includeY = (v) => {
      if (Number.isFinite(v)) {
        if (v < minY) minY = v;
        if (v > maxY) maxY = v;
      }
    };
    for (let sIdx = 0; sIdx < this.dataset.series.length; sIdx++) {
      const s = this.dataset.series[sIdx];
      if (!s.visible || s.yAxisId !== yAxisId) continue;
      if (s.type === "bar" && s.bars) {
        for (let b = 0; b < s.bars.length; b++) {
          const bar = s.bars[b];
          if (bar.x >= xLo && bar.x <= xHi) {
            includeY(bar.y0);
            includeY(bar.y1);
          }
        }
        continue;
      }
      if (s.type === "histogram" && s.bins) {
        for (let b = 0; b < s.bins.length; b++) {
          const bin = s.bins[b];
          if (bin.x1 >= xLo && bin.x0 <= xHi) {
            includeY(bin.y0);
            includeY(bin.y1);
          }
        }
        continue;
      }
      if (s.type === "boxplot" && s.boxes) {
        for (let b = 0; b < s.boxes.length; b++) {
          const box = s.boxes[b];
          if (box.x >= xLo && box.x <= xHi && box.count > 0) {
            includeY(box.min);
            includeY(box.max);
            includeY(box.whiskerLow);
            includeY(box.whiskerHigh);
            for (let oi = 0; oi < box.outliers.length; oi++) includeY(box.outliers[oi].value);
          }
        }
        continue;
      }
      if (s.pointCount === 0) continue;
      if (s.isMonotonicX) {
        const [start, end] = sliceVisibleRange(s.xs, xLo, xHi, s.pointCount);
        for (let i = start; i <= end; i++) {
          const x = s.xs[i];
          if (x < xLo || x > xHi) continue;
          includeY(s.ys[i]);
          if (s.y0s && i < s.y0s.length) includeY(s.y0s[i]);
        }
      } else {
        for (let i = 0; i < s.pointCount; i++) {
          const x = s.xs[i];
          if (x >= xLo && x <= xHi) {
            includeY(s.ys[i]);
            if (s.y0s && i < s.y0s.length) includeY(s.y0s[i]);
          }
        }
      }
    }
    if (!Number.isFinite(minY) || !Number.isFinite(maxY)) return null;
    const scaleType = yAxisId === "right" ? this.dataset.yRightScaleType : this.dataset.yScaleType;
    if (scaleType === "log") {
      const safeMin = Math.max(1e-6, minY);
      const safeMax = Math.max(safeMin * 10, maxY);
      return [safeMin, safeMax];
    }
    const span = maxY - minY || Math.max(1, Math.abs(minY) * 0.1);
    const pad = span * 0.06;
    return [minY - pad, maxY + pad];
  }
  setViewportDomain(domain, commitHistory, fromSync = false) {
    const xAxis = this.getEffectiveAxis("x");
    const yAxis = this.getEffectiveAxis("y");
    const yAxisRight = this.getEffectiveAxis("yRight");
    const clampedX = this.clampDomainRange(domain.x, xAxis?.domainClamp, this.dataset.dataDomain.x, this.xScale);
    let nextY = this.clampDomainRange(domain.y, yAxis?.domainClamp, this.dataset.dataDomain.y, this.yScale);
    let nextYR = domain.yRight && this.yRightScale && this.dataset.dataDomain.yRight ? this.clampDomainRange(
      domain.yRight,
      yAxisRight?.domainClamp,
      this.dataset.dataDomain.yRight,
      this.yRightScale
    ) : domain.yRight;
    if (yAxis?.autoScaleOnZoom) {
      const fitted = this.autoFitYForXWindow(clampedX, "left");
      if (fitted) nextY = fitted;
    }
    if (yAxisRight?.autoScaleOnZoom && this.dataset.hasRightAxis) {
      const fittedR = this.autoFitYForXWindow(clampedX, "right");
      if (fittedR) nextYR = fittedR;
    }
    const finalDomain = { x: clampedX, y: nextY, yRight: nextYR };
    this.zoomedDomain = finalDomain;
    this.rebuildScales();
    this.dirtyBase = true;
    this.dirtyData = true;
    this.dirtyOverlay = true;
    if (commitHistory) this.pushHistorySnapshot();
    this.emit(["viewport", ...commitHistory ? ["state"] : []]);
    this.config.onViewportChange?.(finalDomain, true);
    if (commitHistory) this.config.onStateChange?.(this.exportState());
    if (!fromSync) {
      this.syncGroup?.emitViewport({
        sourceId: this.id,
        domain: finalDomain,
        isZoomed: true
      });
    }
    this.scheduleRender();
  }
  stopInertia() {
    if (this.inertiaRafId !== null && typeof cancelAnimationFrame !== "undefined") {
      cancelAnimationFrame(this.inertiaRafId);
      this.inertiaRafId = null;
    }
  }
  attachInputListeners(el) {
    let dragging = false;
    let dragMode = "pan";
    let downX = 0;
    let downY = 0;
    let lastX = 0;
    let lastY = 0;
    let vx = 0;
    let vy = 0;
    let lastMoveTime = 0;
    let didMove = false;
    let activePinchDist = 0;
    const getLocalPoint = (clientX, clientY) => {
      const rect = el.getBoundingClientRect();
      return { x: clientX - rect.left, y: clientY - rect.top };
    };
    const isInsidePlot = (pt) => pt.x >= this.plot.x && pt.x <= this.plot.x + this.plot.width && pt.y >= this.plot.y && pt.y <= this.plot.y + this.plot.height;
    const isInteractiveOverlayTarget = (target) => {
      return typeof HTMLElement !== "undefined" && target instanceof HTMLElement && target.closest('[data-slate-interactive="true"]') !== null;
    };
    const onWheel = (e) => {
      if (isInteractiveOverlayTarget(e.target)) return;
      const zcfg = this.getZoomConfig();
      if (!zcfg.enabled || !zcfg.wheelZoom) return;
      const pt = getLocalPoint(e.clientX, e.clientY);
      if (!isInsidePlot(pt)) return;
      e.preventDefault();
      this.stopInertia();
      const intensity = e.ctrlKey ? 8e-3 : 18e-4;
      const factor = Math.exp(e.deltaY * intensity);
      this.zoomBy(factor, pt, false);
      this.scheduleWheelHistoryCommit();
    };
    const onPointerDown = (e) => {
      if (e.button !== 0 || isInteractiveOverlayTarget(e.target)) return;
      const pt = getLocalPoint(e.clientX, e.clientY);
      if (!isInsidePlot(pt)) return;
      const zcfg = this.getZoomConfig();
      this.stopInertia();
      dragging = true;
      didMove = false;
      downX = pt.x;
      downY = pt.y;
      lastX = pt.x;
      lastY = pt.y;
      vx = 0;
      vy = 0;
      lastMoveTime = performance.now();
      if (e.shiftKey && zcfg.shiftBrushZoom || this.interactionMode === "brush-zoom") {
        dragMode = "brush-zoom";
        this.brushRect = { x0: pt.x, y0: pt.y, x1: pt.x, y1: pt.y };
      } else if (this.interactionMode === "brush-select") {
        dragMode = "brush-select";
        this.brushRect = { x0: pt.x, y0: pt.y, x1: pt.x, y1: pt.y };
      } else if (zcfg.enabled && zcfg.dragPan) {
        dragMode = "pan";
      } else {
        dragging = false;
      }
      if (dragging) {
        try {
          el.setPointerCapture(e.pointerId);
        } catch {
        }
      }
    };
    const onWindowPointerMove = (e) => {
      if (!dragging) return;
      const pt = getLocalPoint(e.clientX, e.clientY);
      const dx = pt.x - lastX;
      const dy = pt.y - lastY;
      if (Math.hypot(pt.x - downX, pt.y - downY) > 3) didMove = true;
      if (dragMode === "pan") {
        const now = performance.now();
        const dt = Math.max(1, now - lastMoveTime);
        vx = dx / dt;
        vy = dy / dt;
        lastMoveTime = now;
        this.panByPixels(dx, dy, false);
      } else if (this.brushRect) {
        this.brushRect = {
          ...this.brushRect,
          x1: Math.max(this.plot.x, Math.min(this.plot.x + this.plot.width, pt.x)),
          y1: Math.max(this.plot.y, Math.min(this.plot.y + this.plot.height, pt.y))
        };
        this.dirtyOverlay = true;
        this.scheduleRender();
      }
      lastX = pt.x;
      lastY = pt.y;
    };
    const onLocalPointerMove = (e) => {
      if (dragging || isInteractiveOverlayTarget(e.target)) return;
      const pt = getLocalPoint(e.clientX, e.clientY);
      if (!this.hover.pinned) {
        if (isInsidePlot(pt)) {
          this.updateHoverAtPixel(pt.x, pt.y);
        } else if (this.hover.active) {
          this.clearHover();
        }
      }
    };
    const onPointerUp = (e) => {
      const pt = getLocalPoint(e.clientX, e.clientY);
      const wasDragging = dragging;
      dragging = false;
      if (wasDragging) {
        try {
          el.releasePointerCapture(e.pointerId);
        } catch {
        }
      }
      if (wasDragging && dragMode === "brush-zoom" && this.brushRect) {
        const r = this.brushRect;
        this.brushRect = null;
        const zcfg = this.getZoomConfig();
        const zoomX = zcfg.axes === "x" || zcfg.axes === "xy";
        const zoomY = zcfg.axes === "y" || zcfg.axes === "xy";
        const hasSpanX = Math.abs(r.x1 - r.x0) > 8;
        const hasSpanY = Math.abs(r.y1 - r.y0) > 8;
        const validBrush = zoomX && zoomY ? hasSpanX && hasSpanY : zoomX ? hasSpanX : zoomY ? hasSpanY : false;
        if (validBrush) {
          const nextDom = {};
          if (zoomX) {
            const x0 = this.xScale.invert(Math.min(r.x0, r.x1));
            const x1 = this.xScale.invert(Math.max(r.x0, r.x1));
            nextDom.x = [Math.min(x0, x1), Math.max(x0, x1)];
          }
          if (zoomY) {
            const y0 = this.yScale.invert(Math.max(r.y0, r.y1));
            const y1 = this.yScale.invert(Math.min(r.y0, r.y1));
            nextDom.y = [Math.min(y0, y1), Math.max(y0, y1)];
            if (this.yRightScale) {
              const yr0 = this.yRightScale.invert(Math.max(r.y0, r.y1));
              const yr1 = this.yRightScale.invert(Math.min(r.y0, r.y1));
              nextDom.yRight = [Math.min(yr0, yr1), Math.max(yr0, yr1)];
            }
          }
          this.zoomTo(nextDom, true);
        } else {
          this.dirtyOverlay = true;
          this.scheduleRender();
        }
        return;
      }
      if (wasDragging && dragMode === "brush-select" && this.brushRect) {
        const r = this.brushRect;
        this.brushRect = null;
        const zcfg = this.getZoomConfig();
        const dx = Math.abs(r.x1 - r.x0);
        const dy = Math.abs(r.y1 - r.y0);
        if (dx > 6 || dy > 6) {
          const range = {};
          if ((zcfg.axes === "x" || zcfg.axes === "xy") && dx > 6) {
            const x0 = this.xScale.invert(Math.min(r.x0, r.x1));
            const x1 = this.xScale.invert(Math.max(r.x0, r.x1));
            range.x = [Math.min(x0, x1), Math.max(x0, x1)];
          }
          if (zcfg.axes === "y" && dy > 6) {
            const y0 = this.yScale.invert(Math.max(r.y0, r.y1));
            const y1 = this.yScale.invert(Math.min(r.y0, r.y1));
            range.y = [Math.min(y0, y1), Math.max(y0, y1)];
          } else if (zcfg.axes === "xy" && dy > 6 && this.dataset.series.some((s) => s.visible && s.type === "scatter")) {
            const y0 = this.yScale.invert(Math.max(r.y0, r.y1));
            const y1 = this.yScale.invert(Math.min(r.y0, r.y1));
            range.y = [Math.min(y0, y1), Math.max(y0, y1)];
          }
          this.setBrushSelection(range.x || range.y ? range : null);
        } else {
          this.setBrushSelection(null);
        }
        return;
      }
      if (wasDragging && dragMode === "pan" && didMove) {
        const zcfg = this.getZoomConfig();
        if (zcfg.inertia && (Math.abs(vx) > 0.15 || Math.abs(vy) > 0.15)) {
          let curVx = vx * 16;
          let curVy = vy * 16;
          const step = () => {
            curVx *= 0.9;
            curVy *= 0.9;
            if (Math.abs(curVx) < 0.35 && Math.abs(curVy) < 0.35) {
              this.inertiaRafId = null;
              this.pushHistorySnapshot();
              this.emit(["state"]);
              this.config.onStateChange?.(this.exportState());
              return;
            }
            this.panByPixels(curVx, curVy, false);
            this.inertiaRafId = requestAnimationFrame(step);
          };
          this.inertiaRafId = requestAnimationFrame(step);
        } else {
          this.pushHistorySnapshot();
          this.emit(["state"]);
          this.config.onStateChange?.(this.exportState());
        }
        return;
      }
      if (!didMove && e.button === 0 && !isInteractiveOverlayTarget(e.target) && el.contains(e.target) && isInsidePlot(pt) && this.clickListeners.size > 0) {
        const hit = performHitTest(pt.x, pt.y, {
          series: this.dataset.series,
          xScale: this.xScale,
          yScale: this.yScale,
          yRightScale: this.yRightScale,
          plot: this.plot,
          isHorizontal: this.dataset.isHorizontal,
          categories: this.dataset.categories,
          mode: this.config.tooltipMode ?? "nearest",
          maxItems: this.config.tooltipMaxItems ?? 12,
          scatterGrid: this.scatterGrid
        });
        const evt = {
          pointer: pt,
          dataCoords: this.pixelToData(pt.x, pt.y),
          nearest: hit.nearest,
          items: hit.items,
          shiftKey: e.shiftKey,
          altKey: e.altKey
        };
        for (const fn of this.clickListeners) fn(evt);
      }
    };
    const onPointerCancel = () => {
      if (!dragging) return;
      dragging = false;
      if (this.brushRect) {
        this.brushRect = null;
        this.dirtyOverlay = true;
        this.scheduleRender();
      }
    };
    const onPointerLeave = () => {
      if (!dragging && !this.hover.pinned && this.hover.active) {
        this.clearHover();
      }
    };
    const onDoubleClick = (e) => {
      if (isInteractiveOverlayTarget(e.target)) return;
      const zcfg = this.getZoomConfig();
      if (!zcfg.enabled || !zcfg.doubleClickReset) return;
      const pt = getLocalPoint(e.clientX, e.clientY);
      if (isInsidePlot(pt)) {
        this.resetZoom(true);
      }
    };
    const onTouchStart = (e) => {
      const zcfg = this.getZoomConfig();
      if (e.touches.length === 2 && zcfg.enabled && zcfg.pinchZoom) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        activePinchDist = Math.hypot(dx, dy);
      }
    };
    const onTouchMove = (e) => {
      const zcfg = this.getZoomConfig();
      if (e.touches.length === 2 && zcfg.enabled && zcfg.pinchZoom && activePinchDist > 0) {
        e.preventDefault();
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const dist = Math.hypot(dx, dy);
        const midX = (e.touches[0].clientX + e.touches[1].clientX) * 0.5;
        const midY = (e.touches[0].clientY + e.touches[1].clientY) * 0.5;
        const factor = activePinchDist / Math.max(1, dist);
        activePinchDist = dist;
        this.zoomBy(factor, getLocalPoint(midX, midY), false);
        this.scheduleWheelHistoryCommit();
      }
    };
    const onTouchEnd = () => {
      activePinchDist = 0;
    };
    const onKeyDown = (e) => {
      const targetIsButton = typeof HTMLButtonElement !== "undefined" && e.target instanceof HTMLButtonElement;
      if (e.key === "Escape") {
        this.keyboardFocus = null;
        if (this.hover.pinned) this.unpinTooltip();
        else if (this.hover.active) this.clearHover();
        if (this.selection.points.length > 0 || this.selection.brushRange) this.clearSelection();
        return;
      }
      const zcfg = this.getZoomConfig();
      const kbPointNav = this.getA11yConfig().keyboardNavigation;
      if (zcfg.enabled && (e.key === "+" || e.key === "=")) {
        e.preventDefault();
        this.zoomIn();
        return;
      }
      if (zcfg.enabled && (e.key === "-" || e.key === "_")) {
        e.preventDefault();
        this.zoomOut();
        return;
      }
      if (zcfg.enabled && e.key === "0") {
        e.preventDefault();
        this.resetZoom();
        return;
      }
      if (zcfg.enabled && (e.shiftKey || !kbPointNav)) {
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          this.panByPixels(this.plot.width * 0.12, 0, true);
          return;
        }
        if (e.key === "ArrowRight") {
          e.preventDefault();
          this.panByPixels(-this.plot.width * 0.12, 0, true);
          return;
        }
        if (e.key === "ArrowUp") {
          e.preventDefault();
          this.panByPixels(0, this.plot.height * 0.12, true);
          return;
        }
        if (e.key === "ArrowDown") {
          e.preventDefault();
          this.panByPixels(0, -this.plot.height * 0.12, true);
          return;
        }
      }
      if (kbPointNav) {
        if (e.key === "ArrowRight") {
          e.preventDefault();
          this.stepKeyboardFocus(1, 0);
          return;
        }
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          this.stepKeyboardFocus(-1, 0);
          return;
        }
        if (e.key === "PageDown") {
          e.preventDefault();
          this.stepKeyboardFocus(0, 1);
          return;
        }
        if (e.key === "PageUp") {
          e.preventDefault();
          this.stepKeyboardFocus(0, -1);
          return;
        }
        if (e.key === "ArrowDown") {
          e.preventDefault();
          const visSeriesCount = this.getNavigableSeries().length;
          this.stepKeyboardFocus(visSeriesCount > 1 ? 0 : 1, visSeriesCount > 1 ? 1 : 0);
          return;
        }
        if (e.key === "ArrowUp") {
          e.preventDefault();
          const visSeriesCount = this.getNavigableSeries().length;
          this.stepKeyboardFocus(visSeriesCount > 1 ? 0 : -1, visSeriesCount > 1 ? -1 : 0);
          return;
        }
        if (e.key === "Home") {
          e.preventDefault();
          this.focusEdgePoint("first");
          return;
        }
        if (e.key === "End") {
          e.preventDefault();
          this.focusEdgePoint("last");
          return;
        }
        if (!targetIsButton && (e.key === "Enter" || e.key === " ")) {
          if (this.hover.active && this.hover.nearest) {
            e.preventDefault();
            this.activateFocusedPoint(e.shiftKey);
          }
        }
      }
    };
    const onContextMenu = (e) => {
      if (this.contextMenuListeners.size === 0) return;
      if (isInteractiveOverlayTarget(e.target)) return;
      const pt = getLocalPoint(e.clientX, e.clientY);
      e.preventDefault();
      const inPlot = isInsidePlot(pt);
      const hit = inPlot ? performHitTest(pt.x, pt.y, {
        series: this.dataset.series,
        xScale: this.xScale,
        yScale: this.yScale,
        yRightScale: this.yRightScale,
        plot: this.plot,
        isHorizontal: this.dataset.isHorizontal,
        categories: this.dataset.categories,
        mode: this.config.tooltipMode ?? "nearest",
        maxItems: this.config.tooltipMaxItems ?? 12,
        scatterGrid: this.scatterGrid
      }) : { nearest: null, items: []};
      const evt = {
        clientX: e.clientX,
        clientY: e.clientY,
        pointer: pt,
        inPlot,
        dataCoords: this.pixelToData(pt.x, pt.y),
        nearest: hit.nearest,
        items: hit.items,
        shiftKey: e.shiftKey,
        altKey: e.altKey,
        ctrlKey: e.ctrlKey,
        metaKey: e.metaKey
      };
      for (const fn of this.contextMenuListeners) fn(evt);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("pointerdown", onPointerDown);
    el.addEventListener("pointermove", onLocalPointerMove);
    window.addEventListener("pointermove", onWindowPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerCancel);
    el.addEventListener("pointerleave", onPointerLeave);
    el.addEventListener("dblclick", onDoubleClick);
    el.addEventListener("contextmenu", onContextMenu);
    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchmove", onTouchMove, { passive: false });
    el.addEventListener("touchend", onTouchEnd);
    el.addEventListener("keydown", onKeyDown);
    return () => {
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("pointerdown", onPointerDown);
      el.removeEventListener("pointermove", onLocalPointerMove);
      window.removeEventListener("pointermove", onWindowPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerCancel);
      el.removeEventListener("pointerleave", onPointerLeave);
      el.removeEventListener("dblclick", onDoubleClick);
      el.removeEventListener("contextmenu", onContextMenu);
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
      el.removeEventListener("touchend", onTouchEnd);
      el.removeEventListener("keydown", onKeyDown);
    };
  }
  // ============================================================================
  // Keyboard Accessibility & Screen-Reader Point Navigation
  // ============================================================================
  getA11yConfig() {
    const raw = this.config.a11y;
    if (raw === false) {
      return {
        enabled: false,
        keyboardNavigation: false,
        tabThroughPoints: false,
        maxFocusablePoints: 0
      };
    }
    if (!raw || raw === true) {
      return {
        enabled: true,
        keyboardNavigation: true,
        tabThroughPoints: false,
        maxFocusablePoints: 200
      };
    }
    const enabled = raw.enabled !== false;
    return {
      enabled,
      keyboardNavigation: enabled && raw.keyboardNavigation !== false,
      tabThroughPoints: enabled && raw.tabThroughPoints === true,
      maxFocusablePoints: Math.max(1, raw.maxFocusablePoints ?? 200),
      pointLabel: raw.pointLabel
    };
  }
  getNavigableSeries() {
    this.flushPendingCompile(true);
    const out = [];
    for (let i = 0; i < this.dataset.series.length; i++) {
      const s = this.dataset.series[i];
      if (!s.visible) continue;
      const count = s.type === "histogram" ? s.bins?.length ?? 0 : s.type === "boxplot" ? s.boxes?.length ?? 0 : s.pointCount;
      if (count > 0) out.push(s);
    }
    return out;
  }
  buildHoverItemForPoint(s, pIdx) {
    const ys = s.yAxisId === "right" && this.yRightScale ? this.yRightScale : this.yScale;
    if (s.type === "histogram") {
      const bin = s.bins?.[pIdx];
      if (!bin) return null;
      const midX = (bin.x0 + bin.x1) * 0.5;
      const px2 = this.xScale.forward(midX);
      const py2 = ys.forward(bin.value);
      return {
        seriesId: s.id,
        seriesName: s.name,
        seriesType: s.type,
        color: s.color,
        index: pIdx,
        x: midX,
        y: bin.value,
        xLabel: `[${this.xScale.format(bin.x0)}, ${this.xScale.format(bin.x1)})`,
        pixelX: px2,
        pixelY: py2,
        distance: 0,
        bin,
        meta: bin.meta
      };
    }
    if (s.type === "boxplot") {
      const box = s.boxes?.[pIdx];
      if (!box) return null;
      const px2 = this.dataset.isHorizontal ? this.xScale.forward(box.median) : this.xScale.forward(box.x);
      const py2 = this.dataset.isHorizontal ? ys.forward(box.x) : ys.forward(box.median);
      return {
        seriesId: s.id,
        seriesName: s.name,
        seriesType: s.type,
        color: s.color,
        index: pIdx,
        x: box.x,
        y: box.median,
        xLabel: box.category ?? this.xScale.format(box.x),
        pixelX: px2,
        pixelY: py2,
        distance: 0,
        box
      };
    }
    if (pIdx < 0 || pIdx >= s.pointCount) return null;
    const x = s.xs[pIdx];
    const y = s.ys[pIdx];
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
    const rawPx = this.dataset.isHorizontal ? this.xScale.forward(y) : this.xScale.forward(x);
    const rawPy = this.dataset.isHorizontal ? ys.forward(x) : ys.forward(y);
    let px = rawPx;
    let py = rawPy;
    let clamped = false;
    let color = s.pointColors?.[pIdx] ?? s.color;
    let shape;
    if (s.type === "scatter") {
      const scCfg = s.config;
      const clampCfg = resolveClampOutliersConfig(scCfg.clampOutliers);
      const proj = projectScatterPoint(rawPx, rawPy, this.plot, clampCfg);
      px = proj.px;
      py = proj.py;
      clamped = proj.clamped;
      const styled = scCfg.itemStyler ? scCfg.itemStyler({
        x,
        y,
        value: y,
        index: pIdx,
        seriesId: s.id,
        seriesName: s.name,
        defaultColor: color,
        meta: s.metas?.[pIdx]
      }) : void 0;
      shape = clamped ? styled?.shape ?? clampCfg.shape : styled?.shape ?? s.pointShapes?.[pIdx] ?? scCfg.shape ?? "circle";
      color = styled?.color ?? (clamped && clampCfg.color ? clampCfg.color : color);
    } else if (s.type === "line" || s.type === "area") {
      const laCfg = s.config;
      shape = s.pointShapes?.[pIdx] ?? laCfg.pointShape;
    }
    const cat = this.dataset.categories.length > 0 && x >= 0 && x < this.dataset.categories.length ? this.dataset.categories[Math.round(x)] : void 0;
    return {
      seriesId: s.id,
      seriesName: s.name,
      seriesType: s.type,
      color,
      shape,
      clamped: clamped || void 0,
      index: pIdx,
      x,
      y,
      xLabel: cat ?? this.xScale.format(x),
      pixelX: px,
      pixelY: py,
      distance: 0,
      meta: s.metas?.[pIdx]
    };
  }
  getOrderedNavIndices(s) {
    if (s.type === "histogram") {
      const len = s.bins?.length ?? 0;
      const out = [];
      for (let i = 0; i < len; i++) out.push(i);
      return out;
    }
    if (s.type === "boxplot") {
      const len = s.boxes?.length ?? 0;
      const out = [];
      for (let i = 0; i < len; i++) out.push(i);
      return out;
    }
    const n = s.pointCount;
    const finite = [];
    for (let i = 0; i < n; i++) {
      if (Number.isFinite(s.xs[i]) && Number.isFinite(s.ys[i])) finite.push(i);
    }
    if (s.isMonotonicX || finite.length > 2e3) return finite;
    const ys = s.yAxisId === "right" && this.yRightScale ? this.yRightScale : this.yScale;
    const clampCfg = s.type === "scatter" ? resolveClampOutliersConfig(s.config.clampOutliers) : null;
    const coords = /* @__PURE__ */ new Map();
    for (let k = 0; k < finite.length; k++) {
      const i = finite[k];
      const rx = this.dataset.isHorizontal ? this.xScale.forward(s.ys[i]) : this.xScale.forward(s.xs[i]);
      const ry = this.dataset.isHorizontal ? ys.forward(s.xs[i]) : ys.forward(s.ys[i]);
      const proj = clampCfg ? projectScatterPoint(rx, ry, this.plot, clampCfg) : { px: rx, py: ry };
      coords.set(i, [proj.px, proj.py]);
    }
    finite.sort((a, b) => {
      const ca = coords.get(a);
      const cb = coords.get(b);
      return Math.abs(ca[0] - cb[0]) > 0.5 ? ca[0] - cb[0] : ca[1] - cb[1];
    });
    return finite;
  }
  /** Programmatically focus/hover a specific data point (used by keyboard navigation & a11y DOM buttons). */
  focusPoint(seriesId, pointIndex) {
    this.flushPendingCompile(true);
    const s = this.dataset.series.find((ser) => ser.id === seriesId && ser.visible);
    if (!s) return null;
    const item = this.buildHoverItemForPoint(s, pointIndex);
    if (!item) return null;
    this.keyboardFocus = { seriesId, index: pointIndex };
    this.hover = {
      active: true,
      pointer: { x: item.pixelX, y: item.pixelY },
      dataCoords: { x: item.x, y: item.y },
      nearest: item,
      items: [item],
      totalMatched: 1,
      pinned: false
    };
    this.dirtyOverlay = true;
    this.emit(["hover"]);
    this.config.onHoverChange?.(this.hover);
    this.scheduleRender();
    return item;
  }
  /** Step roving keyboard focus by `deltaPoint` within the active series or `deltaSeries` across visible series. */
  stepKeyboardFocus(deltaPoint, deltaSeries = 0) {
    const navSeries = this.getNavigableSeries();
    if (navSeries.length === 0) return null;
    let sIdx = this.keyboardFocus ? navSeries.findIndex((s2) => s2.id === this.keyboardFocus.seriesId) : -1;
    const prevX = this.hover.nearest?.x;
    if (sIdx === -1) {
      sIdx = deltaSeries < 0 ? navSeries.length - 1 : 0;
    } else if (deltaSeries !== 0) {
      sIdx = (sIdx + deltaSeries + navSeries.length) % navSeries.length;
    }
    const s = navSeries[sIdx];
    const order = this.getOrderedNavIndices(s);
    if (order.length === 0) return null;
    if (deltaSeries !== 0 || !this.keyboardFocus || this.keyboardFocus.seriesId !== s.id) {
      let targetIdx = order[0];
      if (deltaPoint < 0 && deltaSeries === 0) {
        targetIdx = order[order.length - 1];
      } else if (prevX !== void 0 && Number.isFinite(prevX) && s.pointCount > 0) {
        let bestDiff = Infinity;
        for (let k = 0; k < order.length; k++) {
          const idx = order[k];
          const diff = Math.abs(s.xs[idx] - prevX);
          if (diff < bestDiff) {
            bestDiff = diff;
            targetIdx = idx;
          }
        }
      }
      return this.focusPoint(s.id, targetIdx);
    }
    const curPos = order.indexOf(this.keyboardFocus.index);
    const nextPos = curPos === -1 ? deltaPoint >= 0 ? 0 : order.length - 1 : (curPos + deltaPoint + order.length) % order.length;
    return this.focusPoint(s.id, order[nextPos]);
  }
  /** Jump keyboard focus to the first or last point in the active (or first visible) series. */
  focusEdgePoint(edge) {
    const navSeries = this.getNavigableSeries();
    if (navSeries.length === 0) return null;
    const s = this.keyboardFocus && navSeries.find((ser) => ser.id === this.keyboardFocus.seriesId) || navSeries[0];
    const order = this.getOrderedNavIndices(s);
    if (order.length === 0) return null;
    return this.focusPoint(s.id, edge === "first" ? order[0] : order[order.length - 1]);
  }
  /** Select the currently keyboard-focused/hovered point and emit `onPlotClick`. */
  activateFocusedPoint(shiftKey = false) {
    const item = this.hover.nearest;
    if (!item) return;
    this.selectPoint(
      {
        seriesId: item.seriesId,
        index: item.index,
        x: item.x,
        y: item.y,
        meta: item.meta
      },
      shiftKey
    );
    if (this.clickListeners.size > 0) {
      const evt = {
        pointer: { x: item.pixelX, y: item.pixelY },
        dataCoords: { x: item.x, y: item.y },
        nearest: item,
        items: this.hover.items,
        shiftKey,
        altKey: false
      };
      for (const fn of this.clickListeners) fn(evt);
    }
  }
  /** Returns up to `maxPoints` focusable points in reading order for optional DOM Tab-navigation (`a11y.tabThroughPoints`). */
  getA11yPoints(maxPoints) {
    this.flushPendingCompile(true);
    const limit = Math.max(1, maxPoints ?? this.getA11yConfig().maxFocusablePoints);
    const navSeries = this.getNavigableSeries();
    const out = [];
    const minX = this.plot.x - 4;
    const maxX = this.plot.x + this.plot.width + 4;
    const minY = this.plot.y - 4;
    const maxY = this.plot.y + this.plot.height + 4;
    for (let si = 0; si < navSeries.length && out.length < limit; si++) {
      const s = navSeries[si];
      const order = this.getOrderedNavIndices(s);
      for (let k = 0; k < order.length && out.length < limit; k++) {
        const item = this.buildHoverItemForPoint(s, order[k]);
        if (!item) continue;
        if (item.pixelX < minX || item.pixelX > maxX || item.pixelY < minY || item.pixelY > maxY) {
          continue;
        }
        out.push(item);
      }
    }
    return out;
  }
  /** Formats a screen-reader label for a hovered or focused datum. */
  formatA11yPointLabel(item) {
    const s = this.dataset.series.find((ser) => ser.id === item.seriesId);
    const ys = s?.yAxisId === "right" && this.yRightScale ? this.yRightScale : this.yScale;
    const a11y = this.getA11yConfig();
    if (a11y.pointLabel) {
      return a11y.pointLabel(item, {
        formatX: (v) => this.xScale.format(v),
        formatY: (v) => ys.format(v)
      });
    }
    const yStr = s?.config.valueFormatter ? s.config.valueFormatter(item.y, item) : ys.format(item.y);
    const xStr = item.xLabel ?? this.xScale.format(item.x);
    const clampedTag = item.clamped ? " (clamped off-scale)" : "";
    return `${item.seriesName}, ${xStr}, ${yStr}${clampedTag}`;
  }
  // ============================================================================
  // Hover, Pinning & Selection
  // ============================================================================
  updateHoverAtPixel(px, py, fromSync = false) {
    const mode = this.config.tooltipMode ?? "nearest";
    const maxItems = this.config.tooltipMaxItems ?? 12;
    const hit = performHitTest(px, py, {
      series: this.dataset.series,
      xScale: this.xScale,
      yScale: this.yScale,
      yRightScale: this.yRightScale,
      plot: this.plot,
      isHorizontal: this.dataset.isHorizontal,
      categories: this.dataset.categories,
      mode,
      maxItems,
      scatterGrid: this.scatterGrid
    });
    const dataCoords = this.pixelToData(px, py);
    this.metrics = { ...this.metrics, hitTestMs: Number(hit.elapsedMs.toFixed(3)) };
    this.hover = {
      active: true,
      pointer: { x: px, y: py },
      dataCoords,
      nearest: hit.nearest,
      items: hit.items,
      totalMatched: hit.totalMatched,
      pinned: false
    };
    this.dirtyOverlay = true;
    const now = typeof performance !== "undefined" ? performance.now() : Date.now();
    if (now - this.lastMetricsEmitTime >= 100) {
      this.lastMetricsEmitTime = now;
      this.emit(["hover", "metrics"]);
    } else {
      this.emit(["hover"]);
    }
    this.config.onHoverChange?.(this.hover);
    this.scheduleRender();
    if (!fromSync) {
      this.syncGroup?.emitHover({
        sourceId: this.id,
        active: true,
        dataX: hit.nearest ? hit.nearest.x : dataCoords.x,
        dataY: hit.nearest ? hit.nearest.y : dataCoords.y
      });
    }
  }
  clearHover(fromSync = false) {
    if (!this.hover.active && !this.hover.pinned) return;
    this.hover = EMPTY_HOVER;
    this.dirtyOverlay = true;
    this.emit(["hover"]);
    this.config.onHoverChange?.(this.hover);
    this.scheduleRender();
    if (!fromSync) {
      this.syncGroup?.emitHover({
        sourceId: this.id,
        active: false,
        dataX: null,
        dataY: null
      });
    }
  }
  pinTooltip() {
    if (!this.hover.active) return;
    this.hover = { ...this.hover, pinned: true };
    this.emit(["hover"]);
  }
  unpinTooltip() {
    if (!this.hover.pinned) return;
    this.hover = EMPTY_HOVER;
    this.dirtyOverlay = true;
    this.emit(["hover"]);
    this.scheduleRender();
  }
  togglePinTooltip() {
    if (this.hover.pinned) this.unpinTooltip();
    else if (this.hover.active && this.hover.nearest) this.pinTooltip();
  }
  selectPoint(point, append = false) {
    const exists = this.selection.points.some(
      (p) => p.seriesId === point.seriesId && p.index === point.index
    );
    const nextPoints = append ? exists ? this.selection.points.filter((p) => !(p.seriesId === point.seriesId && p.index === point.index)) : [...this.selection.points, point] : exists && this.selection.points.length === 1 ? [] : [point];
    this.selection = { ...this.selection, points: nextPoints };
    this.dirtyOverlay = true;
    this.emit(["selection"]);
    this.config.onSelectionChange?.(this.selection);
    this.scheduleRender();
  }
  selectSeries(seriesId, append = false) {
    const exists = this.selection.seriesIds.includes(seriesId);
    const nextIds = append ? exists ? this.selection.seriesIds.filter((id) => id !== seriesId) : [...this.selection.seriesIds, seriesId] : exists && this.selection.seriesIds.length === 1 ? [] : [seriesId];
    this.selection = { ...this.selection, seriesIds: nextIds };
    this.dirtyOverlay = true;
    this.emit(["selection"]);
    this.config.onSelectionChange?.(this.selection);
    this.scheduleRender();
  }
  setBrushSelection(range, fromSync = false) {
    this.selection = { ...this.selection, brushRange: range };
    this.dirtyOverlay = true;
    this.emit(["selection"]);
    this.config.onSelectionChange?.(this.selection);
    this.scheduleRender();
    if (!fromSync) {
      this.syncGroup?.emitBrush({ sourceId: this.id, range });
    }
  }
  clearSelection() {
    this.selection = EMPTY_SELECTION;
    this.dirtyOverlay = true;
    this.emit(["selection"]);
    this.config.onSelectionChange?.(this.selection);
    this.syncGroup?.emitBrush({ sourceId: this.id, range: null });
    this.scheduleRender();
  }
  // ============================================================================
  // Legend & Series Visibility / Highlighting / Overrides
  // ============================================================================
  /**
   * Fast-path visibility update: when no series requires stack/group recomputation,
   * updates `CompiledSeries.visible` in place and lets WebGL2 refresh ONLY its
   * 40 KB style texture (< 0.05 ms) without touching vertex buffers or recompiling!
   */
  applyVisibilityUpdate(recordHistory = true) {
    this.flushPendingCompile();
    const needsStructuralRecompile = this.dataset.series.some((s) => {
      if (s.type === "bar") return true;
      const cfg = s.config;
      return Boolean(cfg.stackGroup);
    });
    const effVis = this.getEffectiveVisibilityMap();
    const effSolo = this.config.visibility !== void 0 ? null : this.soloSeriesId;
    if (needsStructuralRecompile) {
      this.recompileAndRender(false);
    } else {
      for (let i = 0; i < this.dataset.series.length; i++) {
        const s = this.dataset.series[i];
        const baseVisible = effVis[s.id] !== void 0 ? effVis[s.id] : s.config.visible ?? true;
        s.visible = effSolo !== null ? s.id === effSolo : baseVisible;
      }
      this.recomputeDataDomainFromSeries();
      this.computeLayout();
      this.rebuildScales();
      this.dirtyBase = true;
      this.dirtyData = true;
      this.dirtyOverlay = true;
      this.emit(["legend", "viewport"]);
      this.scheduleRender();
    }
    if (recordHistory) {
      this.pushHistorySnapshot();
      this.emit(["state"]);
      this.config.onStateChange?.(this.exportState());
    }
  }
  toggleSeries(seriesId) {
    this.flushPendingCompile();
    if (this.config.visibility !== void 0) {
      const next = this.buildCompleteVisibilityMap(this.config.visibility, null);
      next[seriesId] = !(next[seriesId] ?? true);
      this.config.onVisibilityChange?.(next, seriesId);
      return;
    }
    if (this.soloSeriesId !== null) {
      const wasSolo = this.soloSeriesId === seriesId;
      this.soloSeriesId = null;
      if (wasSolo) {
        this.visibility = {};
      } else {
        this.visibility[seriesId] = true;
      }
    } else {
      const current = this.dataset.series.find((s) => s.id === seriesId)?.visible ?? true;
      this.visibility[seriesId] = !current;
    }
    this.applyVisibilityUpdate(true);
    this.config.onVisibilityChange?.(this.buildCompleteVisibilityMap(this.visibility), seriesId);
  }
  setSeriesVisible(seriesId, visible) {
    this.flushPendingCompile();
    if (this.config.visibility !== void 0) {
      const next = this.buildCompleteVisibilityMap(this.config.visibility, null);
      next[seriesId] = visible;
      this.config.onVisibilityChange?.(next, seriesId);
      return;
    }
    this.visibility[seriesId] = visible;
    this.applyVisibilityUpdate(true);
    this.config.onVisibilityChange?.(this.buildCompleteVisibilityMap(this.visibility), seriesId);
  }
  soloSeries(seriesId) {
    this.flushPendingCompile();
    if (this.config.visibility !== void 0) {
      const cur = this.buildCompleteVisibilityMap(this.config.visibility, null);
      const visibleIds = Object.keys(cur).filter((id) => cur[id]);
      const alreadySolo = seriesId !== null && visibleIds.length === 1 && visibleIds[0] === seriesId;
      const next = {};
      for (let i = 0; i < this.dataset.series.length; i++) {
        const id = this.dataset.series[i].id;
        next[id] = seriesId === null || alreadySolo ? true : id === seriesId;
      }
      this.config.onVisibilityChange?.(next, seriesId ?? void 0);
      return;
    }
    this.soloSeriesId = this.soloSeriesId === seriesId ? null : seriesId;
    this.applyVisibilityUpdate(true);
    this.config.onVisibilityChange?.(this.buildCompleteVisibilityMap(this.visibility), seriesId ?? void 0);
  }
  showAllSeries() {
    this.flushPendingCompile();
    if (this.config.visibility !== void 0) {
      const next = {};
      for (let i = 0; i < this.dataset.series.length; i++) next[this.dataset.series[i].id] = true;
      this.config.onVisibilityChange?.(next);
      return;
    }
    this.soloSeriesId = null;
    this.visibility = {};
    this.applyVisibilityUpdate(true);
    this.config.onVisibilityChange?.(this.buildCompleteVisibilityMap(this.visibility));
  }
  hideAllSeries() {
    this.flushPendingCompile();
    const next = {};
    for (let i = 0; i < this.dataset.series.length; i++) {
      next[this.dataset.series[i].id] = false;
    }
    if (this.config.visibility !== void 0) {
      this.config.onVisibilityChange?.(next);
      return;
    }
    this.soloSeriesId = null;
    this.visibility = next;
    this.applyVisibilityUpdate(true);
    this.config.onVisibilityChange?.(this.buildCompleteVisibilityMap(this.visibility));
  }
  highlightSeries(seriesId) {
    if (this.highlightedSeriesId === seriesId) return;
    this.highlightedSeriesId = seriesId;
    this.dirtyData = true;
    this.dirtyOverlay = true;
    this.emit(["legend"]);
    this.scheduleRender();
  }
  setSeriesOverride(seriesId, override) {
    if (override === null) {
      delete this.seriesOverrides[seriesId];
    } else {
      this.seriesOverrides[seriesId] = { ...this.seriesOverrides[seriesId], ...override };
    }
    this.recompileAndRender(false);
    this.pushHistorySnapshot();
    this.emit(["state"]);
    this.config.onStateChange?.(this.exportState());
  }
  // ============================================================================
  // Annotations CRUD
  // ============================================================================
  finishAnnotationMutation(affectsDomain, affectsGutter = false) {
    this.dirtyBase = true;
    this.dirtyData = true;
    this.emit(["annotations"]);
    if (affectsDomain) {
      this.recompileAndRender(false);
    } else if (affectsGutter) {
      this.computeLayout();
      this.rebuildScales();
      this.emit(["layout", "viewport"]);
    }
    this.pushHistorySnapshot();
    this.emit(["state"]);
    this.config.onAnnotationsChange?.(this.getAnnotationsSnapshot());
    this.config.onStateChange?.(this.exportState());
    if (!affectsDomain) {
      this.scheduleRender();
    }
  }
  addAnnotation(annotation) {
    const affectsDomain = this.isDomainAnnotation(annotation);
    const affectsGutter = this.isOutsideGutterAnnotation(annotation);
    this.imperativeAnnotations = [...this.imperativeAnnotations, annotation];
    this.finishAnnotationMutation(affectsDomain, affectsGutter);
  }
  updateAnnotation(id, patch) {
    const had = this.hasDomainAnnotations(this.imperativeAnnotations);
    const hadGutter = this.hasOutsideGutterAnnotations(this.imperativeAnnotations);
    this.imperativeAnnotations = this.imperativeAnnotations.map(
      (a) => a.id === id ? { ...a, ...patch } : a
    );
    const has = this.hasDomainAnnotations(this.imperativeAnnotations);
    const hasGutter = this.hasOutsideGutterAnnotations(this.imperativeAnnotations);
    this.finishAnnotationMutation(had || has, hadGutter || hasGutter);
  }
  removeAnnotation(id) {
    const prev = this.imperativeAnnotations.find((a) => a.id === id);
    const affectsDomain = this.isDomainAnnotation(prev);
    const affectsGutter = this.isOutsideGutterAnnotation(prev);
    this.imperativeAnnotations = this.imperativeAnnotations.filter((a) => a.id !== id);
    this.finishAnnotationMutation(affectsDomain, affectsGutter);
  }
  setAnnotations(annotations) {
    const had = this.hasDomainAnnotations(this.imperativeAnnotations);
    const hadGutter = this.hasOutsideGutterAnnotations(this.imperativeAnnotations);
    this.imperativeAnnotations = [...annotations];
    const has = this.hasDomainAnnotations(this.imperativeAnnotations);
    const hasGutter = this.hasOutsideGutterAnnotations(this.imperativeAnnotations);
    this.finishAnnotationMutation(had || has, hadGutter || hasGutter);
  }
  clearAnnotations() {
    const had = this.hasDomainAnnotations(this.imperativeAnnotations);
    const hadGutter = this.hasOutsideGutterAnnotations(this.imperativeAnnotations);
    this.imperativeAnnotations = [];
    this.finishAnnotationMutation(had, hadGutter);
  }
  // ============================================================================
  // Saved State Serialization & Undo/Redo
  // ============================================================================
  exportState() {
    this.flushPendingCompile();
    const dom = this.zoomedDomain;
    return {
      version: 1,
      viewport: {
        x: dom ? [dom.x[0], dom.x[1]] : void 0,
        y: dom ? [dom.y[0], dom.y[1]] : void 0,
        yRight: dom?.yRight ? [dom.yRight[0], dom.yRight[1]] : void 0,
        isZoomed: dom !== null
      },
      visibility: { ...this.visibility },
      soloSeriesId: this.soloSeriesId,
      seriesOverrides: JSON.parse(JSON.stringify(this.seriesOverrides)),
      annotations: JSON.parse(JSON.stringify(this.imperativeAnnotations)),
      selection: {
        seriesIds: [...this.selection.seriesIds],
        points: this.selection.points.map((p) => ({ seriesId: p.seriesId, index: p.index })),
        brushRange: this.selection.brushRange ? JSON.parse(JSON.stringify(this.selection.brushRange)) : null
      },
      options: {
        renderer: this.rendererMode,
        theme: this.theme.name
      }
    };
  }
  exportStateJSON(pretty = true) {
    return JSON.stringify(this.exportState(), null, pretty ? 2 : 0);
  }
  importState(state, recordHistory = true) {
    this.applySavedStateInternal(state, true);
    if (recordHistory) this.pushHistorySnapshot();
    this.emit(["data", "legend", "viewport", "annotations", "selection", "state", "theme"]);
    if (recordHistory) this.config.onStateChange?.(this.exportState());
  }
  importStateJSON(json) {
    try {
      const parsed = JSON.parse(json);
      if (!parsed || typeof parsed !== "object") return false;
      this.importState(parsed, true);
      return true;
    } catch {
      return false;
    }
  }
  resetState() {
    this.visibility = {};
    this.soloSeriesId = null;
    this.seriesOverrides = {};
    this.imperativeAnnotations = this.config.annotations ? [...this.config.annotations] : [];
    this.zoomedDomain = null;
    this.selection = EMPTY_SELECTION;
    this.highlightedSeriesId = null;
    this.recompileAndRender(false);
    this.pushHistorySnapshot();
    this.emit(["annotations", "selection", "state"]);
    this.config.onStateChange?.(this.exportState());
  }
  applySavedStateInternal(state, recompile) {
    if (state.visibility) {
      this.visibility = { ...state.visibility };
    }
    if (state.soloSeriesId !== void 0) {
      this.soloSeriesId = state.soloSeriesId;
    }
    if (state.seriesOverrides) {
      this.seriesOverrides = JSON.parse(JSON.stringify(state.seriesOverrides));
    }
    if (state.annotations) {
      this.imperativeAnnotations = JSON.parse(JSON.stringify(state.annotations));
    }
    if (state.options?.renderer) {
      this.rendererMode = state.options.renderer;
    }
    if (state.options?.theme === "light" || state.options?.theme === "dark") {
      this.theme = resolveTheme(state.options.theme);
    }
    if (state.viewport) {
      if (state.viewport.isZoomed && (state.viewport.x || state.viewport.y || state.viewport.yRight)) {
        const base = this.dataset?.dataDomain ?? { x: [0, 10], y: [0, 10] };
        const vx = state.viewport.x;
        const vy = state.viewport.y;
        const vyr = state.viewport.yRight;
        this.zoomedDomain = {
          x: vx && Number.isFinite(vx[0]) && Number.isFinite(vx[1]) ? [vx[0], vx[1]] : [...base.x],
          y: vy && Number.isFinite(vy[0]) && Number.isFinite(vy[1]) ? [vy[0], vy[1]] : [...base.y],
          yRight: vyr && Number.isFinite(vyr[0]) && Number.isFinite(vyr[1]) ? [vyr[0], vyr[1]] : base.yRight ? [...base.yRight] : void 0
        };
      } else {
        this.zoomedDomain = null;
      }
    }
    if (recompile) {
      this.recompileAndRender(false);
    }
    if (state.selection) {
      const restoredPoints = [];
      const savedPts = state.selection.points ?? [];
      if (savedPts.length > 0 && this.dataset) {
        for (let i = 0; i < savedPts.length; i++) {
          const ref = savedPts[i];
          const ser = this.dataset.series.find((s) => s.id === ref.seriesId);
          if (ser && ref.index >= 0 && ref.index < ser.pointCount) {
            restoredPoints.push({
              seriesId: ref.seriesId,
              index: ref.index,
              x: ser.xs[ref.index],
              y: ser.ys[ref.index],
              meta: ser.metas ? ser.metas[ref.index] : void 0
            });
          }
        }
      }
      this.selection = {
        seriesIds: [...state.selection.seriesIds ?? []],
        points: restoredPoints,
        brushRange: state.selection.brushRange ?? null
      };
    }
  }
  pushHistorySnapshot() {
    const snap = this.exportState();
    if (this.historyIndex < this.historyStack.length - 1) {
      this.historyStack = this.historyStack.slice(0, this.historyIndex + 1);
    }
    this.historyStack.push(snap);
    if (this.historyStack.length > 50) {
      this.historyStack.shift();
    }
    this.historyIndex = this.historyStack.length - 1;
    this.historyVersion++;
  }
  undo() {
    if (this.historyIndex <= 0) return false;
    this.historyIndex--;
    this.historyVersion++;
    this.applySavedStateInternal(this.historyStack[this.historyIndex], true);
    this.emit(["data", "legend", "viewport", "annotations", "selection", "state", "theme"]);
    this.config.onStateChange?.(this.exportState());
    return true;
  }
  redo() {
    if (this.historyIndex >= this.historyStack.length - 1) return false;
    this.historyIndex++;
    this.historyVersion++;
    this.applySavedStateInternal(this.historyStack[this.historyIndex], true);
    this.emit(["data", "legend", "viewport", "annotations", "selection", "state", "theme"]);
    this.config.onStateChange?.(this.exportState());
    return true;
  }
  // ============================================================================
  // Synchronization Across Charts
  // ============================================================================
  attachSyncGroup(group) {
    this.detachSyncGroup();
    this.syncGroup = group;
    const participant = {
      id: this.id,
      onSyncHover: (payload) => {
        if (this.hover.pinned) return;
        if (!payload.active || payload.dataX === null) {
          this.clearHover(true);
          return;
        }
        const px = this.xScale.forward(payload.dataX);
        const py = payload.dataY !== null ? Math.max(this.plot.y, Math.min(this.plot.y + this.plot.height, this.yScale.forward(payload.dataY))) : this.plot.y + this.plot.height * 0.5;
        if (px >= this.plot.x && px <= this.plot.x + this.plot.width) {
          this.updateHoverAtPixel(px, py, true);
        } else {
          this.clearHover(true);
        }
      },
      onSyncViewport: (payload) => {
        if (!payload.isZoomed) {
          this.zoomedDomain = null;
          this.rebuildScales();
          this.dirtyBase = true;
          this.dirtyData = true;
          this.dirtyOverlay = true;
          this.emit(["viewport"]);
          this.scheduleRender();
          return;
        }
        const cur = this.getActiveDomain();
        this.setViewportDomain(
          {
            x: payload.domain.x ?? cur.x,
            y: payload.domain.y ?? cur.y,
            yRight: payload.domain.yRight ?? cur.yRight
          },
          false,
          true
        );
      },
      onSyncBrush: (payload) => {
        this.setBrushSelection(payload.range, true);
      }
    };
    this.syncUnsubscribe = group.join(participant);
    return () => this.detachSyncGroup();
  }
  detachSyncGroup() {
    if (this.syncUnsubscribe) {
      this.syncUnsubscribe();
      this.syncUnsubscribe = null;
    }
    this.syncGroup = null;
  }
  // ============================================================================
  // Export (PNG / JPEG / WebP, SVG, CSV)
  // ============================================================================
  getExportSource() {
    this.flushPendingCompile();
    const activeDom = this.getActiveDomain();
    const hasGpuSeries = this.activeRenderer !== "canvas" && this.webglRenderer !== null;
    return {
      width: this.width,
      height: this.height,
      plot: this.plot,
      theme: this.theme,
      series: this.dataset.series,
      gpuSeriesMask: hasGpuSeries ? this.gpuSeriesMask : null,
      hasGpuSeries,
      xScale: this.xScale,
      yScale: this.yScale,
      yRightScale: this.yRightScale,
      xAxis: this.getEffectiveAxis("x"),
      yAxis: this.getEffectiveAxis("y"),
      yAxisRight: this.getEffectiveAxis("yRight"),
      grid: this.config.grid,
      plotBorder: this.config.plotBorder,
      annotations: this.getAnnotationsSnapshot(),
      plugins: this.getEffectivePlugins(),
      categories: this.dataset.categories,
      isHorizontal: this.dataset.isHorizontal,
      dimOpacity: this.config.dimOpacity ?? 0.16,
      buildExportLayout: (targetW, targetH, includeTitleHeader = false) => {
        const plot = this.computePlotRectForSize(targetW, targetH, includeTitleHeader);
        const scales = this.buildScalesForPlot(plot, activeDom);
        return {
          width: targetW,
          height: targetH,
          plot,
          xScale: scales.x,
          yScale: scales.y,
          yRightScale: scales.yRight
        };
      },
      renderWebGLAtResolution: (layout, exportDpr) => {
        if (!this.webglRenderer || !this.webglCanvas) return null;
        this.webglRenderer.render({
          series: this.dataset.series,
          xScale: layout.xScale,
          yScale: layout.yScale,
          yRightScale: layout.yRightScale,
          plot: layout.plot,
          width: layout.width,
          height: layout.height,
          dpr: exportDpr,
          highlightedSeriesId: null,
          dimOpacity: this.config.dimOpacity ?? 0.16,
          gpuSeriesMask: this.gpuSeriesMask
        });
        return {
          canvas: this.webglCanvas,
          restore: () => {
            this.dirtyData = true;
            this.renderNow();
          }
        };
      }
    };
  }
  async exportImage(options) {
    return exportChartImage(this.getExportSource(), {
      title: this.config.title,
      subtitle: this.config.subtitle,
      ...options
    });
  }
  async downloadImage(filename, options) {
    const format = options?.format ?? "png";
    const res = await this.exportImage(options);
    const name = filename ?? options?.filename ?? `slate-chart.${format}`;
    triggerBrowserDownload(res.blob ?? res.dataUrl, name);
  }
  exportSVG(options) {
    return exportChartSVG(this.getExportSource(), {
      title: this.config.title,
      subtitle: this.config.subtitle,
      ...options
    });
  }
  downloadSVG(filename = "slate-chart.svg", options) {
    const svg = this.exportSVG(options);
    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    triggerBrowserDownload(blob, filename);
  }
  exportCSV() {
    this.flushPendingCompile();
    return exportChartCSV(this.dataset.series, this.dataset.categories);
  }
  downloadCSV(filename = "slate-data.csv") {
    const csv = this.exportCSV();
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    triggerBrowserDownload(blob, filename);
  }
  getContainerElement() {
    return this.container;
  }
};

exports.BLUEPRINT_THEME = BLUEPRINT_THEME;
exports.BandScale = BandScale;
exports.ChartEngine = ChartEngine;
exports.DARK_THEME = DARK_THEME;
exports.FINANCIAL_THEME = FINANCIAL_THEME;
exports.HIGH_CONTRAST_THEME = HIGH_CONTRAST_THEME;
exports.LIGHT_THEME = LIGHT_THEME;
exports.LabelPlacer = LabelPlacer;
exports.LinearScale = LinearScale;
exports.LogScale = LogScale;
exports.PALETTES = PALETTES;
exports.SpatialPointGrid = SpatialPointGrid;
exports.SymLogScale = SymLogScale;
exports.THEMES = THEMES;
exports.TimeScale = TimeScale;
exports.WARM_THEME = WARM_THEME;
exports.WebGL2Renderer = WebGL2Renderer;
exports.applySeriesSmoothing = applySeriesSmoothing;
exports.applyStackedHistogramBins = applyStackedHistogramBins;
exports.coerceXValue = coerceXValue;
exports.compileDataset = compileDataset;
exports.computeBoxPlotStats = computeBoxPlotStats;
exports.computeEMA = computeEMA;
exports.computeGaussianSmooth = computeGaussianSmooth;
exports.computeHistogramBinsFromEdges = computeHistogramBinsFromEdges;
exports.computeHistogramEdges = computeHistogramEdges;
exports.computeLinearRegression = computeLinearRegression;
exports.computeLoess = computeLoess;
exports.computeMovingAverage = computeMovingAverage;
exports.computeRollingStats = computeRollingStats;
exports.computeSavitzkyGolay = computeSavitzkyGolay;
exports.createConfidenceBandPlugin = createConfidenceBandPlugin;
exports.createErrorBarsPlugin = createErrorBarsPlugin;
exports.createLinearRegressionPlugin = createLinearRegressionPlugin;
exports.createMovingAveragePlugin = createMovingAveragePlugin;
exports.createScale = createScale;
exports.createTheme = createTheme;
exports.createThresholdHighlightPlugin = createThresholdHighlightPlugin;
exports.crispLineWidth = crispLineWidth;
exports.decimateLTTB = decimateLTTB;
exports.decimateM4 = decimateM4;
exports.deterministicJitter = deterministicJitter;
exports.drawEditorialBadge = drawEditorialBadge;
exports.drawHaloText = drawHaloText;
exports.drawMarkerShape = drawMarkerShape;
exports.exportChartCSV = exportChartCSV;
exports.exportChartImage = exportChartImage;
exports.exportChartSVG = exportChartSVG;
exports.formatNumericValue = formatNumericValue;
exports.formatTimeAdaptive = formatTimeAdaptive;
exports.formatTimestampFull = formatTimestampFull;
exports.generateIntervalTicks = generateIntervalTicks;
exports.getSeriesColor = getSeriesColor;
exports.hslToRgba = hslToRgba;
exports.lowerBound = lowerBound;
exports.niceDomain = niceDomain;
exports.niceStep = niceStep;
exports.parseColor = parseColor;
exports.performHitTest = performHitTest;
exports.projectScatterPoint = projectScatterPoint;
exports.quantileSorted = quantileSorted;
exports.renderBackgroundLayer = renderBackgroundLayer;
exports.renderCanvasDataAndAxesLayer = renderCanvasDataAndAxesLayer;
exports.renderInteractionOverlay = renderInteractionOverlay;
exports.resolveClampOutliersConfig = resolveClampOutliersConfig;
exports.resolveScaleValue = resolveScaleValue;
exports.resolveSmoothConfig = resolveSmoothConfig;
exports.resolveTheme = resolveTheme;
exports.reverseCurveType = reverseCurveType;
exports.rgbaToCss = rgbaToCss;
exports.rgbaToHex = rgbaToHex;
exports.roundForAxisDomain = roundForAxisDomain;
exports.sliceVisibleRange = sliceVisibleRange;
exports.snapPixel = snapPixel;
exports.snapStroke = snapStroke;
exports.traceCurvePath = traceCurvePath;
exports.triggerBrowserDownload = triggerBrowserDownload;
exports.upperBound = upperBound;
exports.withAlpha = withAlpha;
//# sourceMappingURL=chunk-EZDKYNQE.cjs.map
//# sourceMappingURL=chunk-EZDKYNQE.cjs.map