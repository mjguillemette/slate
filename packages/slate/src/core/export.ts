import { reverseCurveType, traceCurvePath } from './math/curves.js';
import { formatNumericValue, generateIntervalTicks, type Scale, type SymLogScale } from './math/scales.js';
import { decimateM4, sliceVisibleRange } from './math/stats.js';
import {
  crispLineWidth,
  projectScatterPoint,
  renderBackgroundLayer,
  renderCanvasDataAndAxesLayer,
  resolveClampOutliersConfig,
  resolveScaleValue,
  snapPixel,
  snapStroke,
} from './render/canvasRenderer.js';
import type {
  AnnotationConfig,
  AreaSeriesConfig,
  AxisConfig,
  BarSeriesConfig,
  BoxPlotSeriesConfig,
  ChartPlugin,
  ChartTheme,
  CompiledSeries,
  CurveType,
  ExportImageOptions,
  ExportSVGOptions,
  GridConfig,
  HistogramSeriesConfig,
  LineSeriesConfig,
  PlotRect,
  ScatterSeriesConfig,
  ScatterShape,
} from './types.js';

let svgClipCounter = 0;

export interface ImageExportResult {
  dataUrl: string;
  blob: Blob | null;
  width: number;
  height: number;
  pixelWidth: number;
  pixelHeight: number;
  pixelRatio: number;
}

export interface ExportLayout {
  width: number;
  height: number;
  plot: PlotRect;
  xScale: Scale;
  yScale: Scale;
  yRightScale: Scale | null;
}

export interface ExportLayersSource {
  width: number;
  height: number;
  plot: PlotRect;
  theme: ChartTheme;
  series: readonly CompiledSeries[];
  gpuSeriesMask: Uint8Array | null;
  hasGpuSeries: boolean;
  xScale: Scale;
  yScale: Scale;
  yRightScale: Scale | null;
  xAxis?: AxisConfig;
  yAxis?: AxisConfig;
  yAxisRight?: AxisConfig;
  grid?: GridConfig | boolean;
  plotBorder?: boolean | { color?: string; width?: number };
  annotations: readonly AnnotationConfig[];
  plugins: readonly ChartPlugin[];
  categories: readonly string[];
  isHorizontal: boolean;
  dimOpacity: number;
  /** Build exact plot rect & scales for an arbitrary target export width & height */
  buildExportLayout(targetW: number, targetH: number, includeTitleHeader?: boolean): ExportLayout;
  /**
   * Render WebGL2 layer synchronously at exact target physical pixel dimensions (targetW * dpr, targetH * dpr),
   * avoiding any bitmap upscaling blur, then restore live canvas state afterward.
   */
  renderWebGLAtResolution(
    layout: ExportLayout,
    dpr: number
  ): { canvas: HTMLCanvasElement; restore: () => void } | null;
}

export function triggerBrowserDownload(blobOrUrl: Blob | string, filename: string): void {
  if (typeof document === 'undefined') return;
  const link = document.createElement('a');
  let objectUrl: string | null = null;
  if (typeof blobOrUrl === 'string') {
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
    setTimeout(() => URL.revokeObjectURL(objectUrl!), 1000);
  }
}

/**
 * Native high-DPI raster export (`png`, `jpeg`, `webp`).
 * Renders ALL vector marks, gridlines, axes, typography, annotations, plugins,
 * and WebGL2 GPU geometry natively at exact `exportWidth * pixelRatio` x `exportHeight * pixelRatio`
 * — ZERO screen-bitmap upscaling blur even for giant 3x/4x print-resolution exports!
 */
export async function exportChartImage(
  source: ExportLayersSource,
  options?: ExportImageOptions
): Promise<ImageExportResult> {
  const format = options?.format ?? 'png';
  const quality = options?.quality ?? 0.96;
  const dpr = Math.max(1, Math.min(4, options?.pixelRatio ?? 2));
  const theme = options?.backgroundColor
    ? { ...source.theme, background: options.backgroundColor, plotBackground: options.backgroundColor }
    : source.theme;

  const chartW = Math.max(120, Math.round(options?.width ?? source.width));
  const chartH = Math.max(100, Math.round(options?.height ?? source.height));
  const layout = source.buildExportLayout(chartW, chartH, false);

  const titleHeight = options?.title ? (options?.subtitle ? 52 : 34) : options?.subtitle ? 26 : 0;
  const visibleLegendSeries = options?.includeLegend
    ? source.series.filter((s) => s.showInLegend && s.visible).slice(0, 20)
    : [];
  const legendHeight = visibleLegendSeries.length > 0 ? 34 : 0;
  const footerHeight = options?.footer ? 24 : 0;

  const outW = chartW;
  const outH = chartH + titleHeight + legendHeight + footerHeight;
  const pixelWidth = Math.round(outW * dpr);
  const pixelHeight = Math.round(outH * dpr);

  const outCanvas = document.createElement('canvas');
  outCanvas.width = pixelWidth;
  outCanvas.height = pixelHeight;
  const ctx = outCanvas.getContext('2d');
  if (!ctx) throw new Error('Slate export: unable to create 2D canvas context');

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = theme.background;
  ctx.fillRect(0, 0, outW, outH);

  const hairline = crispLineWidth(1, dpr);

  // 1. Editorial Masthead (native DPR typography)
  if (options?.title || options?.subtitle) {
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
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

  // 2. Render Layer 0 (Background, Reference Bands, Crisp Hairline Grid, beforeData plugins) natively at export DPR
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
    plugins: source.plugins,
  });

  // 3. Render Layer 1 (WebGL2) natively at exact target pixel resolution (zero upscaling!)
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

  // 4. Render Layer 2 (Canvas 2D Series, Plugins, Annotations & Crisp Axes) onto a native-DPR offscreen
  // canvas so clearRect never erases Layer 0 / Layer 1, then composite 1:1 with zero smoothing!
  const dataLayerCanvas = document.createElement('canvas');
  dataLayerCanvas.width = Math.round(layout.width * dpr);
  dataLayerCanvas.height = Math.round(layout.height * dpr);
  const dataCtx = dataLayerCanvas.getContext('2d');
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
      plugins: source.plugins,
    });
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(dataLayerCanvas, 0, 0, layout.width, layout.height);
  }

  // Optional subtle watermark inside plot
  if (options?.watermark) {
    ctx.save();
    ctx.fillStyle = theme.textMuted;
    ctx.globalAlpha = 0.14;
    ctx.font = `700 13px ${theme.monoFontFamily}`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillText(
      options.watermark.toUpperCase(),
      snapPixel(layout.plot.x + layout.plot.width - 8, dpr),
      snapPixel(layout.plot.y + layout.plot.height - 6, dpr)
    );
    ctx.restore();
  }
  ctx.restore();

  // 5. Editorial Legend Strip (sharp geometric marks)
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
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    for (const s of visibleLegendSeries) {
      const labelW = ctx.measureText(s.name).width;
      if (lx + labelW + 24 > outW - 12) break;
      ctx.fillStyle = s.color;
      if (s.type === 'line') {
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

  // 6. Optional Editorial Footer / Source Attribution
  if (options?.footer) {
    ctx.fillStyle = theme.textMuted;
    ctx.font = `400 10px ${theme.monoFontFamily}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(options.footer, snapPixel(16, dpr), snapPixel(bottomCursor + 11, dpr));
  }

  const mime = format === 'jpeg' ? 'image/jpeg' : format === 'webp' ? 'image/webp' : 'image/png';
  const dataUrl = outCanvas.toDataURL(mime, quality);
  const blob = await new Promise<Blob | null>((resolve) =>
    outCanvas.toBlob((b) => resolve(b), mime, quality)
  );

  return { dataUrl, blob, width: outW, height: outH, pixelWidth, pixelHeight, pixelRatio: dpr };
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function svgMarkerPath(cx: number, cy: number, r: number, shape: string): string {
  const x = cx.toFixed(2);
  const y = cy.toFixed(2);
  switch (shape) {
    case 'square':
      return `<rect x="${(cx - r).toFixed(2)}" y="${(cy - r).toFixed(2)}" width="${(r * 2).toFixed(2)}" height="${(r * 2).toFixed(2)}"`;
    case 'diamond':
      return `<polygon points="${x},${(cy - r * 1.2).toFixed(2)} ${(cx + r * 1.2).toFixed(2)},${y} ${x},${(cy + r * 1.2).toFixed(2)} ${(cx - r * 1.2).toFixed(2)},${y}"`;
    case 'triangle':
      return `<polygon points="${x},${(cy - r * 1.25).toFixed(2)} ${(cx + r * 1.15).toFixed(2)},${(cy + r * 0.9).toFixed(2)} ${(cx - r * 1.15).toFixed(2)},${(cy + r * 0.9).toFixed(2)}"`;
    case 'cross':
      return `<path d="M${(cx - r).toFixed(2)},${y}L${(cx + r).toFixed(2)},${y}M${x},${(cy - r).toFixed(2)}L${x},${(cy + r).toFixed(2)}"`;
    case 'circle':
    default:
      return `<circle cx="${x}" cy="${y}" r="${r.toFixed(2)}"`;
  }
}

function buildSvgCurvePath(
  pts: ReadonlyArray<readonly [number, number]>,
  curve: CurveType,
  moveToFirst = true,
  tension = 0.5
): string {
  const n = pts.length;
  if (n === 0) return '';
  const xs = new Float64Array(n);
  const ys = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    xs[i] = pts[i][0];
    ys[i] = pts[i][1];
  }
  const f = (v: number) => v.toFixed(1);
  let d = '';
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
      },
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

function selectSvgSeriesIndices(s: CompiledSeries, xScale: Scale, plotW: number): Int32Array {
  const n = s.pointCount;
  if (n === 0) return new Int32Array(0);
  if (!s.isMonotonicX) {
    const stride = Math.max(1, Math.ceil(n / 4000));
    const len = Math.ceil(n / stride);
    const out = new Int32Array(len);
    for (let k = 0, i = 0; i < n; i += stride, k++) out[k] = i;
    return out;
  }
  const dMin = Math.min(xScale.domain[0], xScale.domain[1]);
  const dMax = Math.max(xScale.domain[0], xScale.domain[1]);
  const [start, end] = sliceVisibleRange(s.xs, dMin, dMax, n);
  if (start > end) return new Int32Array(0);
  const xTransform =
    xScale.type === 'log'
      ? (x: number) => Math.log(x > 0 ? x : Math.max(1e-6, dMin * 0.5))
      : xScale.type === 'symlog'
      ? (x: number) => Math.asinh(x / ((xScale as SymLogScale).constant || 1))
      : undefined;
  return decimateM4(s.xs, s.ys, start, end, Math.min(plotW, 1200), dMin, dMax, xTransform);
}

function buildSvgTicks(scale: Scale, axis: AxisConfig | undefined, defaultCount: number) {
  if (axis?.tickValues && axis.tickValues.length > 0) {
    return axis.tickValues.map((v) => ({
      value: v,
      label: scale.format(v),
      position: scale.forward(v),
      major: true,
    }));
  }
  if (axis?.tickStep !== undefined && axis.tickStep > 0 && scale.type !== 'band') {
    return generateIntervalTicks(scale, axis.tickStep, axis.maxTicks ?? 150);
  }
  return scale.ticks(axis?.tickCount ?? defaultCount);
}

/**
 * Generates publication-grade crisp vector SVG with shape-rendering="crispEdges" on hairlines & bars,
 * geometricPrecision text, zIndex ordering, curves, dashes, dual Y-axes, all annotation types,
 * stacked areas, scatter shapes/sizes/colors, notched box plots with outliers, masthead, legend, and footer.
 */
export function exportChartSVG(
  source: ExportLayersSource,
  options?: ExportSVGOptions
): string {
  const chartW = Math.max(120, Math.round(options?.width ?? source.width));
  const chartH = Math.max(100, Math.round(options?.height ?? source.height));
  const layout = source.buildExportLayout(chartW, chartH, false);
  const { plot, xScale, yScale, yRightScale } = layout;
  const { theme, series, xAxis, yAxis, yAxisRight, grid, annotations, isHorizontal, categories } = source;

  const titleHeight = options?.title ? (options.subtitle ? 50 : 32) : options?.subtitle ? 24 : 0;
  const visibleLegend = options?.includeLegend
    ? series.filter((s) => s.showInLegend && s.visible).slice(0, 18)
    : [];
  const legendHeight = visibleLegend.length > 0 ? 32 : 0;
  const footerHeight = options?.footer ? 22 : 0;
  const totalH = chartH + titleHeight + legendHeight + footerHeight;
  const bg = options?.backgroundColor ?? theme.background;
  const clipId = `slate-plot-clip-${++svgClipCounter}`;

  const parts: string[] = [];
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

  // Reference bands & 2D ReferenceBoxes behind gridlines
  const svgBoxLabels: string[] = [];
  parts.push(`<g clip-path="url(#${clipId})">`);
  for (const ann of annotations) {
    if (ann.type === 'band') {
      const fill = ann.color ?? theme.palette[0];
      const op = ann.opacity ?? 0.14;
      const borderAttr = ann.borderColor
        ? ` stroke="${escapeXml(ann.borderColor)}" stroke-width="${ann.borderWidth ?? 1}"`
        : '';
      if (ann.axis === 'x') {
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
        const ys = ann.yAxisId === 'right' && yRightScale ? yRightScale : yScale;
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
    } else if (ann.type === 'box') {
      const ys = ann.yAxisId === 'right' && yRightScale ? yRightScale : yScale;
      const yAxisCfg = ann.yAxisId === 'right' ? yAxisRight : yAxis;
      const xLowEdge = xAxis?.invert ? plot.x + plot.width : plot.x;
      const xHighEdge = xAxis?.invert ? plot.x : plot.x + plot.width;
      const yLowEdge = yAxisCfg?.invert ? plot.y : plot.y + plot.height;
      const yHighEdge = yAxisCfg?.invert ? plot.y + plot.height : plot.y;

      const xa =
        ann.xMin !== undefined
          ? xScale.forward(resolveScaleValue(ann.xMin, xScale, categories))
          : xLowEdge;
      const xb =
        ann.xMax !== undefined
          ? xScale.forward(resolveScaleValue(ann.xMax, xScale, categories))
          : xHighEdge;
      const ya = ann.yMin !== undefined ? ys.forward(ann.yMin) : yLowEdge;
      const yb = ann.yMax !== undefined ? ys.forward(ann.yMax) : yHighEdge;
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
      const dashAttr =
        ann.borderDash && ann.borderDash.length > 0 ? ` stroke-dasharray="${ann.borderDash.join(' ')}"` : '';
      const borderAttr = ann.borderColor
        ? ` stroke="${escapeXml(ann.borderColor)}" stroke-width="${ann.borderWidth ?? 1}"${dashAttr}`
        : '';
      parts.push(
        `<rect x="${x0.toFixed(1)}" y="${y0.toFixed(1)}" width="${(x1 - x0).toFixed(1)}" height="${(y1 - y0).toFixed(1)}" fill="${escapeXml(fill)}" fill-opacity="${op}"${borderAttr} shape-rendering="crispEdges" />`
      );
      if ((ann.label || ann.sublabel) && ann.showLabel !== false && x1 - x0 >= 28 && y1 - y0 >= 18) {
        const pos = ann.labelAlign ?? 'top-left';
        const pad = 8;
        const anchor = pos.endsWith('right') ? 'end' : pos === 'center' ? 'middle' : 'start';
        const lx = pos.endsWith('right') ? x1 - pad : pos === 'center' ? (x0 + x1) * 0.5 : x0 + pad;
        const ink = ann.labelColor ?? theme.text;
        const halo = ann.color ?? theme.plotBackground;
        const subFs = Math.max(9.5, theme.fontSize - 1);
        const ly = pos.startsWith('bottom')
          ? y1 - pad - (ann.sublabel ? subFs + 3 : 0)
          : pos === 'center'
          ? (y0 + y1) * 0.5
          : y0 + pad + theme.fontSize;
        if (ann.label) {
          svgBoxLabels.push(
            `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" fill="${escapeXml(ink)}" stroke="${escapeXml(halo)}" stroke-width="2.5" stroke-linejoin="round" paint-order="stroke" font-size="${theme.fontSize}" font-weight="600" text-anchor="${anchor}">${escapeXml(ann.label)}</text>`
          );
        }
        if (ann.sublabel) {
          const subY = pos.startsWith('bottom') ? y1 - pad : ly + subFs + 3;
          svgBoxLabels.push(
            `<text x="${lx.toFixed(1)}" y="${subY.toFixed(1)}" fill="${escapeXml(ink)}" fill-opacity="0.82" stroke="${escapeXml(halo)}" stroke-width="2.2" stroke-linejoin="round" paint-order="stroke" font-size="${subFs}" text-anchor="${anchor}">${escapeXml(ann.sublabel)}</text>`
          );
        }
      }
    }
  }
  parts.push(`</g>`);

  // Grid config matching Canvas renderer
  const defaultGridX = yScale.type === 'band';
  const defaultGridY = yScale.type !== 'band';
  const showGridX =
    xAxis?.grid !== undefined
      ? xAxis.grid
      : grid === true
      ? true
      : grid === false
      ? false
      : typeof grid === 'object'
      ? grid.x ?? defaultGridX
      : defaultGridX;
  const showGridY =
    yAxis?.grid !== undefined
      ? yAxis.grid
      : grid === true
      ? true
      : grid === false
      ? false
      : typeof grid === 'object'
      ? grid.y ?? defaultGridY
      : defaultGridY;
  const gridObj = typeof grid === 'object' ? grid : null;
  const gridColor = gridObj?.color ?? theme.gridLine;
  const gridLW = gridObj?.lineWidth ?? 1;
  const gridOpAttr = gridObj?.opacity !== undefined ? ` stroke-opacity="${gridObj.opacity}"` : '';
  const gridDashAttr =
    gridObj?.lineDash && gridObj.lineDash.length > 0
      ? ` stroke-dasharray="${gridObj.lineDash.join(' ')}"`
      : gridObj?.dashed
      ? ` stroke-dasharray="4 4"`
      : '';

  const yTicks = buildSvgTicks(yScale, yAxis, Math.max(3, Math.floor(plot.height / (yScale.type === 'band' ? 22 : 52))));
  const xTicks = buildSvgTicks(xScale, xAxis, Math.max(3, Math.floor(plot.width / 100)));

  // Grid lines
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
  const plotBorderColor =
    typeof source.plotBorder === 'object'
      ? source.plotBorder.color ?? theme.plotBorder ?? theme.axisLine
      : source.plotBorder === true
      ? theme.plotBorder ?? theme.axisLine
      : source.plotBorder === false
      ? null
      : theme.plotBorder ?? null;
  if (plotBorderColor) {
    const bw = typeof source.plotBorder === 'object' && source.plotBorder.width ? source.plotBorder.width : 1;
    parts.push(
      `<rect x="${plot.x}" y="${plot.y}" width="${plot.width}" height="${plot.height}" fill="none" stroke="${escapeXml(plotBorderColor)}" stroke-width="${bw}" shape-rendering="crispEdges" />`
    );
  }

  // Left Y Axis
  if (yAxis?.visible !== false) {
    if (yAxis?.axisLine !== false) {
      parts.push(
        `<line x1="${plot.x}" y1="${plot.y}" x2="${plot.x}" y2="${plot.y + plot.height}" stroke="${escapeXml(yScale.type === 'band' ? theme.axisLine : theme.gridLine)}" stroke-width="1" shape-rendering="crispEdges" />`
      );
    }
    for (let i = 0; i < yTicks.length; i++) {
      const t = yTicks[i];
      if (t.position < plot.y - 1 || t.position > plot.y + plot.height + 1) continue;
      const y = Math.round(t.position);
      const label = yAxis?.tickFormat ? yAxis.tickFormat(yScale.type === 'band' ? t.label : t.value, i) : t.label;
      if (yAxis?.tickLine !== false) {
        parts.push(`<line x1="${plot.x - 4}" y1="${y}" x2="${plot.x}" y2="${y}" stroke="${escapeXml(theme.axisLine)}" stroke-width="1" shape-rendering="crispEdges" />`);
      }
      parts.push(
        `<text x="${plot.x - 8}" y="${y}" fill="${escapeXml(theme.textMuted)}" font-size="${theme.fontSize}" font-family="${escapeXml(yScale.type === 'band' ? theme.fontFamily : theme.monoFontFamily)}" text-anchor="end" dominant-baseline="middle">${escapeXml(label)}</text>`
      );
    }
    if (yAxis?.label) {
      parts.push(`<text x="14" y="${(plot.y + plot.height * 0.5).toFixed(1)}" fill="${escapeXml(theme.textMuted)}" font-size="10" font-weight="600" text-anchor="middle" transform="rotate(-90 14 ${(plot.y + plot.height * 0.5).toFixed(1)})">${escapeXml(yAxis.label.toUpperCase())}</text>`);
    }
  }

  // Bottom X Axis
  if (xAxis?.visible !== false) {
    if (xAxis?.axisLine !== false) {
      parts.push(`<line x1="${plot.x}" y1="${plot.y + plot.height}" x2="${plot.x + plot.width}" y2="${plot.y + plot.height}" stroke="${escapeXml(theme.axisLine)}" stroke-width="1" shape-rendering="crispEdges" />`);
    }
    const rot = xAxis?.tickRotation ?? 0;
    for (let i = 0; i < xTicks.length; i++) {
      const t = xTicks[i];
      if (t.position < plot.x - 1 || t.position > plot.x + plot.width + 1) continue;
      const x = Math.round(t.position);
      const label = xAxis?.tickFormat ? xAxis.tickFormat(xScale.type === 'band' ? t.label : t.value, i) : t.label;
      if (xAxis?.tickLine !== false) {
        parts.push(`<line x1="${x}" y1="${plot.y + plot.height}" x2="${x}" y2="${plot.y + plot.height + 4}" stroke="${escapeXml(theme.axisLine)}" stroke-width="1" shape-rendering="crispEdges" />`);
      }
      const ty = plot.y + plot.height + 17;
      const anchor = rot !== 0 ? (rot > 0 ? 'start' : 'end') : 'middle';
      const tfm = rot !== 0 ? ` transform="rotate(${rot} ${x} ${ty})"` : '';
      parts.push(
        `<text x="${x}" y="${ty}" fill="${escapeXml(theme.textMuted)}" font-size="${theme.fontSize}" font-family="${escapeXml(xScale.type === 'band' ? theme.fontFamily : theme.monoFontFamily)}" text-anchor="${anchor}"${tfm}>${escapeXml(label)}</text>`
      );
    }
    if (xAxis?.label) {
      parts.push(`<text x="${(plot.x + plot.width * 0.5).toFixed(1)}" y="${chartH - 5}" fill="${escapeXml(theme.textMuted)}" font-size="10" font-weight="600" text-anchor="middle">${escapeXml(xAxis.label.toUpperCase())}</text>`);
    }
  }

  // Right Y axis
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

  // Series inside clip path (sorted by zIndex stably to match Canvas renderer)
  parts.push(`<g clip-path="url(#${clipId})">`);
  const ordered = series.slice().sort((a, b) => a.zIndex - b.zIndex);
  const maxSeriesForSvg = 200;
  let emittedSeries = 0;

  for (const s of ordered) {
    if (!s.visible) continue;
    if (emittedSeries >= maxSeriesForSvg) break;
    emittedSeries++;
    const ys = s.yAxisId === 'right' && yRightScale ? yRightScale : yScale;

    if (s.type === 'area') {
      const cfg = s.config as AreaSeriesConfig;
      const curve = cfg.curve ?? 'linear';
      const tension = cfg.curveTension ?? 0.5;
      const reverseCurve: CurveType = reverseCurveType(curve);
      const connectNulls = cfg.connectNulls ?? false;
      const fillOp = (cfg.fillOpacity ?? 0.25) * s.opacity;
      const isRangeBand = s.isRangeArea === true;
      const lw = s.lineWidthOverride ?? cfg.lineWidth ?? (isRangeBand ? 0 : 2);
      const strokeEdge = cfg.strokeEdge ?? (isRangeBand ? (lw > 0 ? 'both' : 'none') : 'top');
      const dashAttr = cfg.lineDash && cfg.lineDash.length > 0 ? ` stroke-dasharray="${cfg.lineDash.join(' ')}"` : '';
      const basePy =
        typeof cfg.baseline === 'number'
          ? ys.forward(cfg.baseline)
          : cfg.baseline === 'min'
          ? plot.y + plot.height
          : Math.max(plot.y, Math.min(plot.y + plot.height, ys.forward(0)));

      const indices = selectSvgSeriesIndices(s, xScale, plot.width);
      let segTop: Array<[number, number]> = [];
      let segBot: Array<[number, number]> = [];
      const flushArea = () => {
        if (segTop.length >= 2) {
          const topD = buildSvgCurvePath(segTop, curve, true, tension);
          const botD = s.y0s
            ? buildSvgCurvePath(segBot.slice().reverse(), reverseCurve, false, tension)
            : `L${segTop[segTop.length - 1][0].toFixed(1)},${basePy.toFixed(1)}L${segTop[0][0].toFixed(1)},${basePy.toFixed(1)}`;
          parts.push(`<path d="${topD}${botD}Z" fill="${escapeXml(s.color)}" fill-opacity="${fillOp.toFixed(3)}" />`);
          if (lw > 0 && strokeEdge !== 'none') {
            parts.push(`<path d="${topD}" fill="none" stroke="${escapeXml(s.color)}" stroke-width="${lw}" stroke-opacity="${s.opacity}"${dashAttr} stroke-linejoin="round" />`);
            if (strokeEdge === 'both' && s.y0s) {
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
      if (cfg.showPoints && indices.length <= 2000) {
        const r = cfg.pointRadius ?? 3;
        for (let k = 0; k < indices.length; k++) {
          const i = indices[k];
          if (!Number.isFinite(s.xs[i]) || !Number.isFinite(s.ys[i])) continue;
          parts.push(
            `<circle cx="${xScale.forward(s.xs[i]).toFixed(1)}" cy="${ys.forward(s.ys[i]).toFixed(1)}" r="${r}" fill="${escapeXml(s.color)}" fill-opacity="${s.opacity}" />`
          );
        }
      }
    } else if (s.type === 'line') {
      const cfg = s.config as LineSeriesConfig;
      const curve = cfg.curve ?? 'linear';
      const tension = cfg.curveTension ?? 0.5;
      const connectNulls = cfg.connectNulls ?? false;
      const lw = s.lineWidthOverride ?? cfg.lineWidth ?? 2;
      const dashAttr = cfg.lineDash && cfg.lineDash.length > 0 ? ` stroke-dasharray="${cfg.lineDash.join(' ')}"` : '';
      const indices = selectSvgSeriesIndices(s, xScale, plot.width);

      if (s.rawYs && typeof cfg.smooth === 'object' && cfg.smooth.showRaw) {
        let rawD = '';
        let rSeg: Array<[number, number]> = [];
        const flushRaw = () => {
          if (rSeg.length >= 2) rawD += buildSvgCurvePath(rSeg, 'linear', true);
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

      let fullD = '';
      let seg: Array<[number, number]> = [];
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
      if (cfg.showPoints && indices.length <= 2000) {
        const r = cfg.pointRadius ?? 3;
        const shape = cfg.pointShape ?? 'circle';
        for (let k = 0; k < indices.length; k++) {
          const i = indices[k];
          if (!Number.isFinite(s.xs[i]) || !Number.isFinite(s.ys[i])) continue;
          const ptShape = s.pointShapes?.[i] ?? shape;
          const ptColor = s.pointColors?.[i] ?? s.color;
          const tag = svgMarkerPath(xScale.forward(s.xs[i]), ys.forward(s.ys[i]), r, ptShape);
          if (ptShape === 'cross') {
            parts.push(`${tag} stroke="${escapeXml(ptColor)}" stroke-width="1.5" stroke-opacity="${s.opacity}" />`);
          } else {
            parts.push(`${tag} fill="${escapeXml(ptColor)}" fill-opacity="${s.opacity}" />`);
          }
        }
      }
    } else if (s.type === 'scatter') {
      const cfg = s.config as ScatterSeriesConfig;
      const shape = cfg.shape ?? 'circle';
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

      const stride = Math.max(1, Math.ceil(s.pointCount / 4000));
      for (let i = 0; i < s.pointCount; i += stride) {
        const x = s.xs[i];
        const y = s.ys[i];
        if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
        const rawPx = xScale.forward(x);
        const rawPy = ys.forward(y);
        const proj = projectScatterPoint(rawPx, rawPy, plot, clampCfg);
        let r = defaultR;
        if (sizes && i < sizes.length && Number.isFinite(sizes[i])) {
          r = cfg.sizeRange
            ? cfg.sizeRange[0] + ((sizes[i] - minSz) / szSpan) * (cfg.sizeRange[1] - cfg.sizeRange[0])
            : Math.max(1.5, sizes[i]);
        }
        const baseColor = colors?.[i] ?? s.color;
        const styled = cfg.itemStyler
          ? cfg.itemStyler({
              x,
              y,
              value: y,
              index: i,
              seriesId: s.id,
              seriesName: s.name,
              defaultColor: baseColor,
              meta: s.metas?.[i],
            })
          : undefined;
        const ptShape: ScatterShape = proj.clamped
          ? styled?.shape ?? clampCfg!.shape
          : styled?.shape ?? pointShapes?.[i] ?? shape;
        if (styled?.pointRadius !== undefined) {
          r = styled.pointRadius;
        } else if (proj.clamped && clampCfg!.pointRadius !== undefined) {
          r = clampCfg!.pointRadius;
        }
        const ptOp = (styled?.opacity ?? 1) * s.opacity;
        const ptColor = styled?.color ?? (proj.clamped && clampCfg!.color ? clampCfg!.color : baseColor);
        const strokeC =
          styled?.strokeColor ?? (proj.clamped && clampCfg!.strokeColor ? clampCfg!.strokeColor : cfg.strokeColor);
        const strokeW =
          styled?.strokeWidth ??
          (proj.clamped && clampCfg!.strokeWidth !== undefined ? clampCfg!.strokeWidth : cfg.strokeWidth ?? 1);
        const strokeAttr = strokeC ? ` stroke="${escapeXml(strokeC)}" stroke-width="${strokeW}"` : '';

        const tag = svgMarkerPath(proj.px, proj.py, r, ptShape);
        if (ptShape === 'cross') {
          parts.push(`${tag} stroke="${escapeXml(strokeC ?? ptColor)}" stroke-width="${strokeW || 1.5}" stroke-opacity="${ptOp}" />`);
        } else {
          parts.push(`${tag} fill="${escapeXml(ptColor)}" fill-opacity="${ptOp}"${strokeAttr} />`);
        }
      }
    } else if (s.type === 'bar' && s.bars) {
      const cfg = s.config as BarSeriesConfig;
      const pad = cfg.barPadding ?? 0.16;
      const radius = cfg.stackGroup ? 0 : cfg.borderRadius ?? 0;
      const catScale = isHorizontal ? ys : xScale;
      const valScale = isHorizontal ? xScale : ys;
      const bandPx = catScale.bandwidth
        ? catScale.bandwidth()
        : Math.max(12, ((isHorizontal ? plot.height : plot.width) / Math.max(1, s.bars.length)) * 0.72);
      const strokeAttr = cfg.strokeColor
        ? ` stroke="${escapeXml(cfg.strokeColor)}" stroke-width="${cfg.strokeWidth ?? 1}"`
        : '';
      const rxAttr = radius > 0 ? ` rx="${radius}" ry="${radius}"` : '';
      const dlCfg = cfg.dataLabels === true ? { enabled: true } : cfg.dataLabels && cfg.dataLabels.enabled !== false ? cfg.dataLabels : null;
      for (const bar of s.bars) {
        if (bar.y0 === bar.y1) continue;
        const slotW = cfg.barWidth
          ? Math.min(cfg.barWidth, bandPx / Math.max(1, bar.groupCount))
          : Math.max(2, (bandPx / Math.max(1, bar.groupCount)) * (1 - pad));
        const groupOffset = (bar.groupIndex - (bar.groupCount - 1) / 2) * (bandPx / Math.max(1, bar.groupCount));
        const c = catScale.forward(bar.x) + groupOffset;
        const p0 = valScale.forward(bar.y0);
        const p1 = valScale.forward(bar.y1);
        const rx = isHorizontal ? Math.min(p0, p1) : c - slotW * 0.5;
        const ry = isHorizontal ? c - slotW * 0.5 : Math.min(p0, p1);
        const rw = isHorizontal ? Math.abs(p1 - p0) : slotW;
        const rh = isHorizontal ? slotW : Math.abs(p1 - p0);
        const ptColor = s.pointColors?.[bar.index] ?? s.color;
        const styled = cfg.itemStyler
          ? cfg.itemStyler({
              x: bar.x,
              y: bar.y1,
              value: bar.rawValue,
              index: bar.index,
              seriesId: s.id,
              seriesName: s.name,
              category: bar.category,
              defaultColor: ptColor,
              meta: bar.meta,
            })
          : undefined;
        const fill = styled?.color ?? ptColor;
        const op = (styled?.opacity ?? 1) * s.opacity;
        const barStrokeAttr = styled?.strokeColor
          ? ` stroke="${escapeXml(styled.strokeColor)}" stroke-width="${styled.strokeWidth ?? cfg.strokeWidth ?? 1}"`
          : strokeAttr;
        parts.push(`<rect x="${rx.toFixed(1)}" y="${ry.toFixed(1)}" width="${Math.max(1, rw).toFixed(1)}" height="${Math.max(1, rh).toFixed(1)}"${rxAttr} fill="${escapeXml(fill)}" fill-opacity="${op}"${barStrokeAttr} shape-rendering="crispEdges" />`);
        if (dlCfg) {
          const pct = s.isPercentStacked ? Math.abs(bar.y1 - bar.y0) : undefined;
          const labelTxt = dlCfg.formatter
            ? dlCfg.formatter({
                x: bar.x,
                y: bar.y1,
                value: bar.rawValue,
                index: bar.index,
                seriesId: s.id,
                seriesName: s.name,
                category: bar.category,
                percent: pct,
                meta: bar.meta,
              })
            : cfg.valueFormatter
            ? cfg.valueFormatter(bar.rawValue)
            : pct !== undefined
            ? `${pct.toFixed(0)}%`
            : formatNumericValue(bar.rawValue);
          const lx = isHorizontal ? (bar.rawValue >= 0 ? rx + rw + 5 : rx - 5) : rx + rw * 0.5;
          const ly = isHorizontal ? ry + rh * 0.5 : bar.rawValue >= 0 ? ry - 5 : ry + rh + 12;
          const anchor = isHorizontal ? (bar.rawValue >= 0 ? 'start' : 'end') : 'middle';
          parts.push(
            `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" fill="${escapeXml(dlCfg.color ?? theme.text)}" stroke="${escapeXml(theme.plotBackground)}" stroke-width="3" stroke-linejoin="round" paint-order="stroke" font-size="${dlCfg.fontSize ?? Math.max(9.5, theme.fontSize - 1)}" font-family="${escapeXml(theme.monoFontFamily)}" font-weight="${dlCfg.fontWeight ?? 600}" text-anchor="${anchor}" dominant-baseline="middle">${escapeXml(labelTxt)}</text>`
          );
        }
      }
    } else if (s.type === 'histogram' && s.bins) {
      const cfg = s.config as HistogramSeriesConfig;
      const gapPx = cfg.barPadding ?? 1;
      const strokeAttr = cfg.strokeColor
        ? ` stroke="${escapeXml(cfg.strokeColor)}" stroke-width="${cfg.strokeWidth ?? 1}"`
        : '';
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
    } else if (s.type === 'boxplot' && s.boxes) {
      const cfg = s.config as BoxPlotSeriesConfig;
      const catScale = isHorizontal ? ys : xScale;
      const valScale = isHorizontal ? xScale : ys;
      const bandPx = catScale.bandwidth
        ? catScale.bandwidth()
        : Math.max(20, ((isHorizontal ? plot.height : plot.width) / Math.max(1, s.boxes.length)) * 0.6);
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
              [q1, c - halfW], [nlo, c - halfW], [med, c - nw], [nhi, c - halfW], [q3, c - halfW],
              [q3, c + halfW], [nhi, c + halfW], [med, c + nw], [nlo, c + halfW], [q1, c + halfW],
            ].map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`).join(' ');
            parts.push(`<polygon points="${pts}" fill="${escapeXml(s.color)}" fill-opacity="${fillOp.toFixed(3)}" stroke="${escapeXml(s.color)}" stroke-width="${sw}" />`);
          } else {
            parts.push(`<rect x="${Math.min(q1, q3).toFixed(1)}" y="${(c - halfW).toFixed(1)}" width="${Math.abs(q3 - q1).toFixed(1)}" height="${boxW.toFixed(1)}" fill="${escapeXml(s.color)}" fill-opacity="${fillOp.toFixed(3)}" stroke="${escapeXml(s.color)}" stroke-width="${sw}" shape-rendering="crispEdges" />`);
          }
          parts.push(`<line x1="${med.toFixed(1)}" y1="${(c - medHalf).toFixed(1)}" x2="${med.toFixed(1)}" y2="${(c + medHalf).toFixed(1)}" stroke="${escapeXml(medColor)}" stroke-width="${(sw + 0.75).toFixed(2)}" shape-rendering="crispEdges" />`);
          if (cfg.showMean) {
            parts.push(`${svgMarkerPath(mean, c, 4, 'diamond')} fill="${escapeXml(meanColor)}" />`);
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
              [c - halfW, q1], [c - halfW, nlo], [c - nw, med], [c - halfW, nhi], [c - halfW, q3],
              [c + halfW, q3], [c + halfW, nhi], [c + nw, med], [c + halfW, nlo], [c + halfW, q1],
            ].map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`).join(' ');
            parts.push(`<polygon points="${pts}" fill="${escapeXml(s.color)}" fill-opacity="${fillOp.toFixed(3)}" stroke="${escapeXml(s.color)}" stroke-width="${sw}" />`);
          } else {
            parts.push(`<rect x="${(c - halfW).toFixed(1)}" y="${Math.min(q1, q3).toFixed(1)}" width="${boxW.toFixed(1)}" height="${Math.abs(q1 - q3).toFixed(1)}" fill="${escapeXml(s.color)}" fill-opacity="${fillOp.toFixed(3)}" stroke="${escapeXml(s.color)}" stroke-width="${sw}" shape-rendering="crispEdges" />`);
          }
          parts.push(`<line x1="${(c - medHalf).toFixed(1)}" y1="${med.toFixed(1)}" x2="${(c + medHalf).toFixed(1)}" y2="${med.toFixed(1)}" stroke="${escapeXml(medColor)}" stroke-width="${(sw + 0.75).toFixed(2)}" shape-rendering="crispEdges" />`);
          if (cfg.showMean) {
            parts.push(`${svgMarkerPath(c, mean, 4, 'diamond')} fill="${escapeXml(meanColor)}" />`);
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

  // Foreground annotations (line, point, text, plus band/box corner labels)
  const outsideGutterSvg: string[] = [];
  for (const bl of svgBoxLabels) parts.push(bl);

  for (const ann of annotations) {
    if (ann.type === 'line') {
      const color = ann.color ?? '#c67d14';
      const lw = ann.lineWidth ?? 1.5;
      const op = ann.opacity ?? 0.9;
      const dash = ann.lineDash ? ann.lineDash.join(' ') : '5 3';
      const dashAttr = dash ? ` stroke-dasharray="${dash}"` : '';
      if (ann.axis === 'x') {
        const val = resolveScaleValue(ann.value, xScale, categories);
        const x = Math.round(xScale.forward(val));
        if (!Number.isFinite(x)) continue;
        parts.push(`<line x1="${x}" y1="${plot.y}" x2="${x}" y2="${plot.y + plot.height}" stroke="${escapeXml(color)}" stroke-width="${lw}" stroke-opacity="${op}"${dashAttr} shape-rendering="crispEdges" />`);
        if (ann.label && ann.showLabel !== false) {
          const bw = Math.round(ann.label.length * 6.3 + 14);
          const bh = 18;
          if (ann.labelPlacement === 'outside') {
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
            const by =
              ann.labelPosition === 'end'
                ? plot.y + plot.height - 23
                : ann.labelPosition === 'center'
                ? plot.y + plot.height * 0.5 - 9
                : plot.y + 6;
            const bx = Math.min(plot.x + plot.width - bw - 4, Math.max(plot.x + 4, x + 4));
            parts.push(
              `<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${bw}" height="${bh}" fill="${escapeXml(theme.tooltipBackground)}" stroke="${escapeXml(theme.gridLine)}" stroke-width="1" shape-rendering="crispEdges" />`,
              `<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="2.5" height="${bh}" fill="${escapeXml(color)}" shape-rendering="crispEdges" />`,
              `<text x="${(bx + 6.5).toFixed(1)}" y="${(by + bh * 0.5).toFixed(1)}" fill="${escapeXml(theme.text)}" font-size="10.5" font-weight="600" dominant-baseline="middle">${escapeXml(ann.label)}</text>`
            );
          }
        }
      } else {
        const ys = ann.yAxisId === 'right' && yRightScale ? yRightScale : yScale;
        const val = resolveScaleValue(ann.value, ys, categories);
        const y = Math.round(ys.forward(val));
        if (!Number.isFinite(y)) continue;
        parts.push(`<line x1="${plot.x}" y1="${y}" x2="${plot.x + plot.width}" y2="${y}" stroke="${escapeXml(color)}" stroke-width="${lw}" stroke-opacity="${op}"${dashAttr} shape-rendering="crispEdges" />`);
        if (ann.label && ann.showLabel !== false) {
          const bw = Math.round(ann.label.length * 6.3 + 14);
          const bh = 18;
          if (ann.labelPlacement === 'outside') {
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
            const bx =
              ann.labelPosition === 'start'
                ? plot.x + 6
                : ann.labelPosition === 'center'
                ? plot.x + (plot.width - bw) * 0.5
                : plot.x + plot.width - bw - 6;
            const by = y - 21 < plot.y + 3 ? y + 4 : y - 21;
            parts.push(
              `<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${bw}" height="${bh}" fill="${escapeXml(theme.tooltipBackground)}" stroke="${escapeXml(theme.gridLine)}" stroke-width="1" shape-rendering="crispEdges" />`,
              `<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="2.5" height="${bh}" fill="${escapeXml(color)}" shape-rendering="crispEdges" />`,
              `<text x="${(bx + 6.5).toFixed(1)}" y="${(by + bh * 0.5).toFixed(1)}" fill="${escapeXml(theme.text)}" font-size="10.5" font-weight="600" dominant-baseline="middle">${escapeXml(ann.label)}</text>`
            );
          }
        }
      }
    } else if (ann.type === 'point') {
      const ys = ann.yAxisId === 'right' && yRightScale ? yRightScale : yScale;
      const px = isHorizontal ? xScale.forward(ann.y) : xScale.forward(resolveScaleValue(ann.x, xScale, categories));
      const py = isHorizontal ? ys.forward(resolveScaleValue(ann.x, ys, categories)) : ys.forward(ann.y);
      if (!Number.isFinite(px) || !Number.isFinite(py)) continue;
      const color = ann.color ?? '#c83e32';
      const r = ann.radius ?? 4;
      const shape = ann.shape ?? 'circle';
      parts.push(`${svgMarkerPath(px, py, r + 3.5, shape)} fill="none" stroke="${escapeXml(color)}" stroke-opacity="0.55" stroke-width="1" />`);
      if (shape === 'cross') {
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
    } else if (ann.type === 'text') {
      const ys = ann.yAxisId === 'right' && yRightScale ? yRightScale : yScale;
      const px = (isHorizontal ? xScale.forward(ann.y) : xScale.forward(resolveScaleValue(ann.x, xScale, categories))) + (ann.offsetX ?? 0);
      const py = (isHorizontal ? ys.forward(resolveScaleValue(ann.x, ys, categories)) : ys.forward(ann.y)) + (ann.offsetY ?? 0);
      if (!Number.isFinite(px) || !Number.isFinite(py)) continue;
      const anchor = ann.align === 'left' ? 'start' : ann.align === 'right' ? 'end' : 'middle';
      parts.push(`<text x="${px.toFixed(1)}" y="${py.toFixed(1)}" fill="${escapeXml(ann.color ?? theme.text)}" font-size="${ann.fontSize ?? theme.fontSize}" font-weight="600" text-anchor="${anchor}" dominant-baseline="middle">${escapeXml(ann.text)}</text>`);
    }
  }

  parts.push(`</g>`);
  for (const og of outsideGutterSvg) parts.push(og);
  parts.push(`</g>`);

  // Optional legend strip
  let bottomY = titleHeight + chartH;
  if (visibleLegend.length > 0) {
    parts.push(`<line x1="16" y1="${bottomY + 3}" x2="${chartW - 16}" y2="${bottomY + 3}" stroke="${escapeXml(theme.gridLine)}" stroke-width="1" shape-rendering="crispEdges" />`);
    let lx = 16;
    const ly = bottomY + 18;
    for (const s of visibleLegend) {
      if (lx + s.name.length * 7 + 28 > chartW - 16) break;
      if (s.type === 'line') {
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
  return parts.join('\n');
}

/**
 * Exports visible series (or computed histogram bins / box plot stats) to CSV text.
 * Uses specialized schemas for pure BoxPlot / Histogram charts and a unified XY schema
 * for mixed-type charts so no visible series is ever silently dropped.
 */
export function exportChartCSV(series: readonly CompiledSeries[], categories: readonly string[]): string {
  const rows: string[] = [];
  const visible = series.filter((s) => s.visible);
  if (visible.length === 0) return '';

  const allBoxPlot = visible.every((s) => s.type === 'boxplot');
  if (allBoxPlot) {
    rows.push('series,category,count,min,whiskerLow,q1,median,mean,q3,whiskerHigh,max,outlierCount');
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
            b.outliers.length,
          ].join(',')
        );
      }
    }
    return rows.join('\n');
  }

  const allHistogram = visible.every((s) => s.type === 'histogram');
  if (allHistogram) {
    rows.push('series,binIndex,x0,x1,count,density,probability,y0,y1');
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
            bin.y1,
          ].join(',')
        );
      }
    }
    return rows.join('\n');
  }

  rows.push('series,index,x,y');
  for (const s of visible) {
    for (let i = 0; i < s.pointCount; i++) {
      const xv = s.xs[i];
      const xVal =
        categories.length > 0 && Number.isInteger(xv) && xv >= 0 && xv < categories.length
          ? categories[xv]
          : String(xv);
      rows.push(`${csvEscape(s.name)},${i},${csvEscape(xVal)},${Number.isFinite(s.ys[i]) ? s.ys[i] : ''}`);
    }
  }
  return rows.join('\n');
}

function csvEscape(v: string): string {
  if (v.includes(',') || v.includes('"') || v.includes('\n') || v.includes('\r')) {
    return `"${v.replace(/"/g, '""')}"`;
  }
  return v;
}
