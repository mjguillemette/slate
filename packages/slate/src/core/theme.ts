import { PALETTES } from './color.js';
import type { BuiltinThemeName, ChartTheme, ThemeInput } from './types.js';

const SANS_STACK =
  '"IBM Plex Sans", "Helvetica Neue", "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
const MONO_STACK =
  '"IBM Plex Mono", "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

/**
 * Default Swiss / Editorial Paper theme.
 * High data-ink ratio, archival paper ground, stark ink typography, hairline rules.
 */
export const LIGHT_THEME: ChartTheme = {
  name: 'light',
  background: '#fbfbfa',
  plotBackground: '#fbfbfa',
  text: '#111214',
  textMuted: '#595d66',
  axisLine: '#23262b',
  gridLine: 'rgba(17, 18, 20, 0.09)',
  crosshair: 'rgba(17, 18, 20, 0.42)',
  selectionFill: 'rgba(29, 95, 167, 0.12)',
  selectionStroke: '#1d5fa7',
  tooltipBackground: '#ffffff',
  tooltipBorder: '#111214',
  tooltipText: '#111214',
  tooltipShadow: '0 4px 14px rgba(17, 18, 20, 0.10)',
  fontFamily: SANS_STACK,
  monoFontFamily: MONO_STACK,
  fontSize: 11,
  palette: PALETTES.slate,
  axisLabelUppercase: true,
  tooltipRadius: 0,
};

/**
 * Matte Drafting Charcoal theme.
 * Low-glare architectural charcoal ground, bone ink typography, subtle hairline rules.
 */
export const DARK_THEME: ChartTheme = {
  name: 'dark',
  background: '#111317',
  plotBackground: '#111317',
  text: '#f0f1f4',
  textMuted: '#8d94a0',
  axisLine: '#505764',
  gridLine: 'rgba(240, 241, 244, 0.08)',
  crosshair: 'rgba(240, 241, 244, 0.42)',
  selectionFill: 'rgba(92, 156, 230, 0.16)',
  selectionStroke: '#5c9ce6',
  tooltipBackground: '#16191f',
  tooltipBorder: '#434955',
  tooltipText: '#f0f1f4',
  tooltipShadow: '0 6px 20px rgba(0, 0, 0, 0.42)',
  fontFamily: SANS_STACK,
  monoFontFamily: MONO_STACK,
  fontSize: 11,
  palette: PALETTES['slate-dark'],
  axisLabelUppercase: true,
  tooltipRadius: 0,
};

/**
 * Financial Terminal theme.
 * Obsidian analytical surface with distinct plot ground and high-signal telemetry palette.
 */
export const FINANCIAL_THEME: ChartTheme = {
  name: 'financial',
  background: '#0a0e14',
  plotBackground: '#0e141d',
  text: '#e6edf3',
  textMuted: '#7d8a99',
  axisLine: '#334155',
  gridLine: 'rgba(148, 163, 184, 0.11)',
  crosshair: 'rgba(34, 211, 238, 0.55)',
  selectionFill: 'rgba(34, 211, 238, 0.14)',
  selectionStroke: '#22d3ee',
  tooltipBackground: '#0d131c',
  tooltipBorder: '#22d3ee',
  tooltipText: '#e6edf3',
  tooltipShadow: '0 8px 24px rgba(0, 0, 0, 0.55)',
  fontFamily: SANS_STACK,
  monoFontFamily: MONO_STACK,
  fontSize: 11,
  palette: PALETTES.terminal,
  plotBorder: 'rgba(148, 163, 184, 0.22)',
  axisLabelUppercase: true,
  tooltipRadius: 0,
};

/**
 * Architectural Blueprint theme.
 * Deep Prussian drafting sheet with crisp technical cyan and chalk ink readouts.
 */
export const BLUEPRINT_THEME: ChartTheme = {
  name: 'blueprint',
  background: '#0b2545',
  plotBackground: '#0e2d52',
  text: '#f1f7fe',
  textMuted: '#9cc2e6',
  axisLine: 'rgba(186, 230, 253, 0.65)',
  gridLine: 'rgba(125, 211, 252, 0.16)',
  crosshair: 'rgba(253, 224, 71, 0.72)',
  selectionFill: 'rgba(125, 211, 252, 0.18)',
  selectionStroke: '#fde047',
  tooltipBackground: '#091f3a',
  tooltipBorder: '#7dd3fc',
  tooltipText: '#f1f7fe',
  tooltipShadow: '0 6px 20px rgba(4, 15, 30, 0.5)',
  fontFamily: SANS_STACK,
  monoFontFamily: MONO_STACK,
  fontSize: 11,
  palette: PALETTES.blueprint,
  plotBorder: 'rgba(125, 211, 252, 0.35)',
  axisLabelUppercase: true,
  tooltipRadius: 0,
};

/**
 * Broadsheet / Editorial Newsprint theme.
 * Warm archival salmon-ivory stock with claret, Oxford blue, and pine ink.
 */
export const WARM_THEME: ChartTheme = {
  name: 'warm',
  background: '#fbf5ec',
  plotBackground: '#fbf5ec',
  text: '#241e1a',
  textMuted: '#6d6259',
  axisLine: '#4a4038',
  gridLine: 'rgba(36, 30, 26, 0.11)',
  crosshair: 'rgba(153, 15, 61, 0.45)',
  selectionFill: 'rgba(15, 84, 153, 0.12)',
  selectionStroke: '#0f5499',
  tooltipBackground: '#fffdf9',
  tooltipBorder: '#241e1a',
  tooltipText: '#241e1a',
  tooltipShadow: '0 4px 14px rgba(36, 30, 26, 0.12)',
  fontFamily: SANS_STACK,
  monoFontFamily: MONO_STACK,
  fontSize: 11,
  palette: PALETTES.broadsheet,
  axisLabelUppercase: true,
  tooltipRadius: 0,
};

/**
 * WCAG AAA High-Contrast Accessibility theme paired with Okabe-Ito colorblind-safe palette.
 */
export const HIGH_CONTRAST_THEME: ChartTheme = {
  name: 'high-contrast',
  background: '#ffffff',
  plotBackground: '#ffffff',
  text: '#000000',
  textMuted: '#1f2328',
  axisLine: '#000000',
  gridLine: 'rgba(0, 0, 0, 0.18)',
  crosshair: 'rgba(0, 0, 0, 0.78)',
  selectionFill: 'rgba(0, 114, 178, 0.18)',
  selectionStroke: '#000000',
  tooltipBackground: '#ffffff',
  tooltipBorder: '#000000',
  tooltipText: '#000000',
  tooltipShadow: '0 2px 8px rgba(0, 0, 0, 0.24)',
  fontFamily: SANS_STACK,
  monoFontFamily: MONO_STACK,
  fontSize: 12,
  palette: PALETTES['okabe-ito'],
  plotBorder: '#000000',
  axisLabelUppercase: true,
  tooltipRadius: 0,
};

export const THEMES: Record<BuiltinThemeName, ChartTheme> = {
  light: LIGHT_THEME,
  dark: DARK_THEME,
  financial: FINANCIAL_THEME,
  blueprint: BLUEPRINT_THEME,
  warm: WARM_THEME,
  'high-contrast': HIGH_CONTRAST_THEME,
};

/**
 * Compose a custom Slate ChartTheme starting from any built-in preset or existing theme object.
 */
export function createTheme(
  base: BuiltinThemeName | ChartTheme,
  overrides: Partial<ChartTheme>
): ChartTheme {
  const baseTheme = typeof base === 'string' ? THEMES[base] ?? LIGHT_THEME : base;
  return {
    ...baseTheme,
    ...overrides,
    palette: overrides.palette ?? baseTheme.palette,
  };
}

export function resolveTheme(input?: ThemeInput): ChartTheme {
  if (!input) return LIGHT_THEME;
  if (typeof input === 'string') {
    return THEMES[input] ?? LIGHT_THEME;
  }
  const base =
    input.name && input.name in THEMES
      ? THEMES[input.name as BuiltinThemeName]
      : LIGHT_THEME;
  return {
    ...base,
    ...input,
    palette: input.palette ?? base.palette,
  };
}
