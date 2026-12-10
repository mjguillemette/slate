import { withAlpha } from '../color.js';
import { reverseCurveType, traceCurvePath } from '../math/curves.js';
import { formatNumericValue, generateIntervalTicks, roundForAxisDomain, type Scale, type SymLogScale } from '../math/scales.js';
import { decimateLTTB, decimateM4, sliceVisibleRange } from '../math/stats.js';
import type {
  AnnotationConfig,
  AreaSeriesConfig,
  AxisConfig,
  BarSeriesConfig,
  BoxPlotSeriesConfig,
  ChartPlugin,
  ChartTheme,
  ClampOutliersConfig,
  CompiledSeries,
  CrosshairConfig,
  CurveType,
  DataLabelConfig,
  DataLabelContext,
  EndLabelItem,
  GridConfig,
  HistogramSeriesConfig,
  HoverState,
  LineSeriesConfig,
  PlotRect,
  PluginDrawContext,
  ScatterSeriesConfig,
  ScatterShape,
  SelectionState,
  XValue,
} from '../types.js';
import { drawEditorialBadge, drawHaloText, LabelPlacer } from './labelPlacer.js';

export interface CanvasBaseRenderParams {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  dpr: number;
  plot: PlotRect;
  theme: ChartTheme;
  xScale: Scale;
  yScale: Scale;
  yRightScale: Scale | null;
  xAxis?: AxisConfig;
  yAxis?: AxisConfig;
  yAxisRight?: AxisConfig;
  grid?: GridConfig | boolean;
  plotBorder?: boolean | { color?: string; width?: number };
  annotations: readonly AnnotationConfig[];
  categories: readonly string[];
  series?: readonly CompiledSeries[];
  isHorizontal?: boolean;
  plugins?: readonly ChartPlugin[];
  title?: string;
  subtitle?: string;
  titleAlign?: 'left' | 'center' | 'right';
}

export interface CanvasDataRenderParams extends CanvasBaseRenderParams {
  series: readonly CompiledSeries[];
  gpuSeriesMask: Uint8Array | null;
  isHorizontal: boolean;
  highlightedSeriesId: string | null;
  dimOpacity: number;
  plugins?: readonly ChartPlugin[];
}

export interface InteractionOverlayParams {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  dpr: number;
  plot: PlotRect;
  theme: ChartTheme;
  series: readonly CompiledSeries[];
  xScale: Scale;
  yScale: Scale;
  yRightScale: Scale | null;
  xAxis?: AxisConfig;
  yAxis?: AxisConfig;
  yAxisRight?: AxisConfig;
  isHorizontal: boolean;
  categories: readonly string[];
  hover: HoverState;
  selection: SelectionState;
  highlightedSeriesId: string | null;
  crosshair: boolean | CrosshairConfig;
  brushRect: { x0: number; y0: number; x1: number; y1: number } | null;
  plugins?: readonly ChartPlugin[];
}

/**
 * Snap a coordinate to an exact physical device pixel boundary (for crisp rects/bars/text).
 */
export function snapPixel(pos: number, dpr: number): number {
  return Math.round(pos * dpr) / dpr;
}

/**
 * Compute an exact integer device-pixel stroke width in CSS coordinates.
 */
export function crispLineWidth(cssWidth: number, dpr: number): number {
  return Math.max(1, Math.round(cssWidth * dpr)) / dpr;
}

/**
 * Snap a horizontal/vertical line center so odd device-pixel widths land on half-pixels
 * and even device-pixel widths land on integer pixels — razor sharp at 1x, 1.25x, 1.5x, 2x, 3x!
 */
export function snapStroke(pos: number, dpr: number, cssLineWidth = 1): number {
  const devLW = Math.max(1, Math.round(cssLineWidth * dpr));
  if ((devLW & 1) === 1) {
    return (Math.floor(pos * dpr) + 0.5) / dpr;
  }
  return Math.round(pos * dpr) / dpr;
}

function buildTicksForAxis(
  scale: Scale,
  axis: AxisConfig | undefined,
  defaultCount: number
) {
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

function createPluginDrawContext(params: {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  dpr: number;
  plot: PlotRect;
  theme: ChartTheme;
  series: readonly CompiledSeries[];
  xScale: Scale;
  yScale: Scale;
  yRightScale: Scale | null;
  isHorizontal: boolean;
  categories: readonly string[];
  labelPlacer?: LabelPlacer;
  endLabels?: EndLabelItem[];
}): PluginDrawContext {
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
    dataToPixel: (x: XValue, y: number, yAxisId: 'left' | 'right' = 'left') => {
      const ys = yAxisId === 'right' && yRightScale ? yRightScale : yScale;
      if (isHorizontal) {
        const numCat = resolveScaleValue(x, ys, categories);
        return { x: xScale.forward(y), y: ys.forward(numCat) };
      }
      const numX = resolveScaleValue(x, xScale, categories);
      return { x: xScale.forward(numX), y: ys.forward(y) };
    },
    pixelToData: (px: number, py: number) => ({
      x: xScale.invert(px),
      y: yScale.invert(py),
      yRight: yRightScale ? yRightScale.invert(py) : undefined,
    }),
    placeLabel: (box, options) => placer.place(box, options),
    queueEndLabel: (item) => {
      if (endQueue) endQueue.push(item);
    },
  };
}

export function resolveScaleValue(value: XValue, scale: Scale, categories: readonly string[]): number {
  if (typeof value === 'number') return value;
  if (value instanceof Date) return value.getTime();
  if (scale.type === 'time') {
    const parsed = Date.parse(value);
    if (!Number.isNaN(parsed)) return parsed;
  }
  const idx = categories.indexOf(value);
  return idx >= 0 ? idx : Number(value);
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  roundMode: 'all' | 'top' | 'bottom' | 'right' | 'left' = 'all'
): void {
  const rad = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
  ctx.beginPath();
  if (rad < 0.5) {
    ctx.rect(x, y, w, h);
    return;
  }
  const tl = roundMode === 'all' || roundMode === 'top' || roundMode === 'left' ? rad : 0;
  const tr = roundMode === 'all' || roundMode === 'top' || roundMode === 'right' ? rad : 0;
  const br = roundMode === 'all' || roundMode === 'bottom' || roundMode === 'right' ? rad : 0;
  const bl = roundMode === 'all' || roundMode === 'bottom' || roundMode === 'left' ? rad : 0;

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

export function drawMarkerShape(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  shape: ScatterShape = 'circle'
): void {
  switch (shape) {
    case 'square':
      ctx.beginPath();
      ctx.rect(x - r, y - r, r * 2, r * 2);
      break;
    case 'diamond':
      ctx.beginPath();
      ctx.moveTo(x, y - r * 1.2);
      ctx.lineTo(x + r * 1.2, y);
      ctx.lineTo(x, y + r * 1.2);
      ctx.lineTo(x - r * 1.2, y);
      ctx.closePath();
      break;
    case 'triangle':
      ctx.beginPath();
      ctx.moveTo(x, y - r * 1.25);
      ctx.lineTo(x + r * 1.15, y + r * 0.9);
      ctx.lineTo(x - r * 1.15, y + r * 0.9);
      ctx.closePath();
      break;
    case 'cross':
      ctx.beginPath();
      ctx.moveTo(x - r, y);
      ctx.lineTo(x + r, y);
      ctx.moveTo(x, y - r);
      ctx.lineTo(x, y + r);
      break;
    case 'circle':
    default:
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      break;
  }
}

export interface ResolvedClampOutliersConfig {
  shape: ScatterShape;
  color?: string;
  strokeColor?: string;
  strokeWidth?: number;
  pointRadius?: number;
  inset: number;
}

export function resolveClampOutliersConfig(
  raw: boolean | ClampOutliersConfig | undefined
): ResolvedClampOutliersConfig | null {
  if (!raw) return null;
  if (raw === true) return { shape: 'diamond', inset: 6 };
  if (raw.enabled === false) return null;
  return {
    shape: raw.shape ?? 'diamond',
    color: raw.color,
    strokeColor: raw.strokeColor,
    strokeWidth: raw.strokeWidth,
    pointRadius: raw.pointRadius,
    inset: Math.max(0, raw.inset ?? 6),
  };
}

export interface ProjectedScatterPoint {
  px: number;
  py: number;
  clamped: boolean;
  clampedX: boolean;
  clampedY: boolean;
}

/**
 * Projects a scatter point's raw pixel coordinate into the visible plot rectangle,
 * dynamically clamping off-scale points to the plot edge (inset by `clampCfg.inset`)
 * so zooming out or panning seamlessly reveals true unclamped coordinates.
 */
export function projectScatterPoint(
  rawPx: number,
  rawPy: number,
  plot: PlotRect,
  clampCfg: ResolvedClampOutliersConfig | null
): ProjectedScatterPoint {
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

/**
 * Trace a polyline / spline curve through pixel coordinates (px, py) onto ctx.
 * Delegates to the shared math/curves generator (linear, monotone, natural, catmull-rom, cardinal, basis, steps).
 */
function traceCurveSegment(
  ctx: CanvasRenderingContext2D,
  pxs: Float64Array,
  pys: Float64Array,
  count: number,
  curve: CurveType,
  moveToFirst = true,
  tension = 0.5
): void {
  traceCurvePath(ctx, pxs, pys, count, curve, moveToFirst, tension);
}

function resolveDataLabelConfig(
  raw: boolean | DataLabelConfig | undefined
): DataLabelConfig | null {
  if (!raw) return null;
  if (raw === true) return { enabled: true };
  return raw.enabled === false ? null : raw;
}

function formatDataLabelText(
  s: CompiledSeries,
  cfg: DataLabelConfig,
  labelCtx: DataLabelContext
): string {
  if (cfg.formatter) return cfg.formatter(labelCtx);
  if (s.config.valueFormatter) return s.config.valueFormatter(labelCtx.value);
  if (labelCtx.percent !== undefined) return `${labelCtx.percent.toFixed(0)}%`;
  return formatNumericValue(labelCtx.value);
}

/**
 * Layer 0: Background, Plot Fill, Behind-Data Reference Bands, Gridlines,
 * and `beforeData` Plugins (rendered behind both WebGL2 Layer 1 and Canvas 2D Layer 2).
 */
export function renderBackgroundLayer(params: CanvasBaseRenderParams): void {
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
    titleAlign = 'left',
  } = params;

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = theme.background;
  ctx.fillRect(0, 0, width, height);

  // Live Canvas Title & Subtitle header (aligned to plot grid)
  if (title || subtitle) {
    ctx.save();
    const tx =
      titleAlign === 'center'
        ? plot.x + plot.width * 0.5
        : titleAlign === 'right'
        ? plot.x + plot.width
        : plot.x;
    ctx.textAlign = titleAlign;
    ctx.textBaseline = 'top';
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
  const dashedGrid = typeof grid === 'object' && grid.dashed === true;

  ctx.save();
  ctx.beginPath();
  ctx.rect(plot.x, plot.y, plot.width, plot.height);
  ctx.clip();

  // Reference bands & 2D ReferenceBoxes behind gridlines & data (so opaque pastel fills stay crisp under gridlines)
  for (let i = 0; i < annotations.length; i++) {
    const ann = annotations[i];
    if (ann.type === 'band') {
      ctx.save();
      ctx.fillStyle = withAlpha(ann.color ?? theme.palette[0], ann.opacity ?? 0.14);
      if (ann.axis === 'x') {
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
        const ys = ann.yAxisId === 'right' && yRightScale ? yRightScale : yScale;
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

  // Create shared plugin context for Layer 0 hooks (beforeGrid & beforeData)
  const bgPluginCtx =
    plugins && plugins.length > 0 && series
      ? createPluginDrawContext({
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
        })
      : null;

  // Plugin hook: beforeGrid (runs behind gridlines — ideal for opaque quadrant/zone fills)
  if (plugins && bgPluginCtx) {
    for (let p = 0; p < plugins.length; p++) {
      if (plugins[p].beforeGrid) {
        ctx.save();
        plugins[p].beforeGrid!(bgPluginCtx);
        ctx.restore();
      }
    }
  }

  // Crisp DPR-snapped gridlines (supports custom color, lineWidth, lineDash, opacity)
  const gridObj = typeof grid === 'object' ? grid : null;
  const gridLW = gridObj?.lineWidth ?? 1;
  const hairlineW = crispLineWidth(gridLW, dpr);
  const gridBaseColor = gridObj?.color ?? theme.gridLine;
  ctx.strokeStyle =
    gridObj?.opacity !== undefined ? withAlpha(gridBaseColor, gridObj.opacity) : gridBaseColor;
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

  // Plugin hook: beforeData (runs above gridlines and behind BOTH WebGL2 and Canvas 2D data)
  if (plugins && bgPluginCtx) {
    for (let p = 0; p < plugins.length; p++) {
      if (plugins[p].beforeData) {
        ctx.save();
        plugins[p].beforeData!(bgPluginCtx);
        ctx.restore();
      }
    }
  }

  ctx.restore();
}

/**
 * Layer 2: Canvas 2D Data Series (all non-GPU series), Axes, Ticks, and Foreground Annotations.
 * Returns number of points/primitives drawn for telemetry.
 */
export function renderCanvasDataAndAxesLayer(params: CanvasDataRenderParams): number {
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
    plugins,
  } = params;

  ctx.clearRect(0, 0, width, height);
  let drawnPoints = 0;

  // Sort by zIndex stably
  const ordered = series.slice().sort((a, b) => a.zIndex - b.zIndex);

  // Per-frame shared label collision registry, unclipped right/top gutter label queues,
  // and deferred foreground typography queue (drawn above all curves/bars/reference lines with crisp halos)
  const labelPlacer = new LabelPlacer();
  const endLabels: EndLabelItem[] = [];
  const topGutterLabels: TopGutterLabelItem[] = [];
  const deferredDataLabels: Array<() => void> = [];
  const bandLabelsToDraw: RegionLabelItem[] = [];

  // Reserve ReferenceBand & ReferenceBox label areas upfront so plugins, ReferenceLine badges, & data labels never collide with them
  for (let i = 0; i < annotations.length; i++) {
    const ann = annotations[i];
    if (ann.type === 'band') {
      if (!ann.label || ann.showLabel === false) continue;
      ctx.font = `600 ${theme.fontSize}px ${theme.fontFamily}`;
      const tw = ctx.measureText(ann.label).width;
      const th = theme.fontSize + 4;
      if (ann.axis === 'x') {
        const a = xScale.forward(resolveScaleValue(ann.from, xScale, categories));
        const b = xScale.forward(resolveScaleValue(ann.to, xScale, categories));
        if (Number.isFinite(a) && Number.isFinite(b)) {
          const x0 = Math.min(a, b);
          const x1 = Math.max(a, b);
          if (x1 > plot.x + 12 && x0 < plot.x + plot.width - 12) {
            const lx = Math.max(plot.x + 6, x0 + 6);
            const ly = plot.y + 6;
            labelPlacer.reserve({ x: lx - 2, y: ly - 2, width: tw + 4, height: th });
            bandLabelsToDraw.push({ text: ann.label, x: lx, y: ly, align: 'left', baseline: 'top' });
          }
        }
      } else {
        const ys = ann.yAxisId === 'right' && yRightScale ? yRightScale : yScale;
        const a = ys.forward(resolveScaleValue(ann.from, ys, categories));
        const b = ys.forward(resolveScaleValue(ann.to, ys, categories));
        if (Number.isFinite(a) && Number.isFinite(b)) {
          const y0 = Math.min(a, b);
          const y1 = Math.max(a, b);
          if (y1 > plot.y + 12 && y0 < plot.y + plot.height - 12) {
            const lx = plot.x + plot.width - 6;
            const ly = Math.max(plot.y + 5, y0 + 5);
            labelPlacer.reserve({ x: lx - tw - 2, y: ly - 2, width: tw + 4, height: th });
            bandLabelsToDraw.push({ text: ann.label, x: lx, y: ly, align: 'right', baseline: 'top' });
          }
        }
      }
    } else if (ann.type === 'box') {
      if ((!ann.label && !ann.sublabel) || ann.showLabel === false) continue;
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
      if (x1 - x0 < 28 || y1 - y0 < 18) continue;

      const mainText = ann.label ?? '';
      const subText = ann.sublabel;
      ctx.font = `600 ${theme.fontSize}px ${theme.fontFamily}`;
      const mainW = mainText ? ctx.measureText(mainText).width : 0;
      ctx.font = `400 ${Math.max(9.5, theme.fontSize - 1)}px ${theme.fontFamily}`;
      const subW = subText ? ctx.measureText(subText).width : 0;
      const tw = Math.max(mainW, subW);
      const th = (mainText ? theme.fontSize + 2 : 0) + (subText ? Math.max(9.5, theme.fontSize - 1) + 4 : 0);

      const pos = ann.labelAlign ?? 'top-left';
      const pad = 8;
      let lx: number;
      let ly: number;
      let align: CanvasTextAlign;
      let baseline: CanvasTextBaseline;
      if (pos === 'top-right') {
        lx = x1 - pad;
        ly = y0 + pad;
        align = 'right';
        baseline = 'top';
      } else if (pos === 'bottom-left') {
        lx = x0 + pad;
        ly = y1 - pad;
        align = 'left';
        baseline = 'bottom';
      } else if (pos === 'bottom-right') {
        lx = x1 - pad;
        ly = y1 - pad;
        align = 'right';
        baseline = 'bottom';
      } else if (pos === 'center') {
        lx = (x0 + x1) * 0.5;
        ly = (y0 + y1) * 0.5;
        align = 'center';
        baseline = 'middle';
      } else {
        lx = x0 + pad;
        ly = y0 + pad;
        align = 'left';
        baseline = 'top';
      }

      const rx = align === 'right' ? lx - tw - 2 : align === 'center' ? lx - tw * 0.5 - 2 : lx - 2;
      const ry = baseline === 'bottom' ? ly - th - 2 : baseline === 'middle' ? ly - th * 0.5 - 2 : ly - 2;
      labelPlacer.reserve({ x: rx, y: ry, width: tw + 4, height: th + 4 });
      bandLabelsToDraw.push({
        text: mainText,
        sublabel: subText,
        x: lx,
        y: ly,
        align,
        baseline,
        color: ann.labelColor,
        haloColor: ann.color ? withAlpha(ann.color, Math.min(0.92, (ann.opacity ?? 0.14) + 0.55)) : undefined,
      });
    }
  }

  const pluginCtx =
    plugins && plugins.length > 0
      ? createPluginDrawContext({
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
          endLabels,
        })
      : null;

  // ---- 1. Clipped Data Plot Region ----
  ctx.save();
  ctx.beginPath();
  ctx.rect(plot.x, plot.y, plot.width, plot.height);
  ctx.clip();

  const hasHighlight = highlightedSeriesId !== null;

  for (let idx = 0; idx < ordered.length; idx++) {
    const s = ordered[idx];
    if (!s.visible) continue;
    if (gpuSeriesMask && gpuSeriesMask[s.seriesIndex] === 1) continue; // rendered on WebGL2 layer

    const alphaScale = hasHighlight && s.id !== highlightedSeriesId ? dimOpacity : 1;
    const effectiveOpacity = s.opacity * alphaScale;
    if (effectiveOpacity <= 0.005) continue;

    const ysScale = s.yAxisId === 'right' && yRightScale ? yRightScale : yScale;

    if (s.type === 'area') {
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
    } else if (s.type === 'line') {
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
    } else if (s.type === 'scatter') {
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
    } else if (s.type === 'bar') {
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
    } else if (s.type === 'histogram') {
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
    } else if (s.type === 'boxplot') {
      drawnPoints += drawBoxPlotSeries(ctx, s, xScale, ysScale, plot, isHorizontal, theme, effectiveOpacity, dpr);
    }
  }

  // Plugin hook: afterData
  if (plugins && pluginCtx) {
    for (let p = 0; p < plugins.length; p++) {
      if (plugins[p].afterData) {
        ctx.save();
        plugins[p].afterData!(pluginCtx);
        ctx.restore();
      }
    }
  }

  // ---- 2. Foreground Annotations (lines/markers + crisp collision-free badges & band/box labels) ----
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

  // ---- 2a. Deferred Series Data Labels (drawn above all lines/bars/reference lines with crisp halos & AABB collision) ----
  for (let i = 0; i < deferredDataLabels.length; i++) {
    ctx.save();
    deferredDataLabels[i]();
    ctx.restore();
  }

  ctx.restore();

  // ---- 2b. Optional Plot Frame Border ----
  const resolvedPlotBorderColor =
    typeof plotBorder === 'object'
      ? plotBorder.color ?? theme.plotBorder ?? theme.axisLine
      : plotBorder === true
      ? theme.plotBorder ?? theme.axisLine
      : plotBorder === false
      ? null
      : theme.plotBorder ?? null;
  if (resolvedPlotBorderColor) {
    const bw = typeof plotBorder === 'object' && plotBorder.width ? plotBorder.width : 1;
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

  // ---- 3. Axes, Ticks & Labels ----
  renderAxes(ctx, width, height, dpr, plot, theme, xScale, yScale, yRightScale, xAxis, yAxis, yAxisRight);

  // ---- 4. Direct End-of-Line & Outside-Y Threshold Labels (unclipped right gutter with vertical relaxation) ----
  if (endLabels.length > 0) {
    renderEndLabels(ctx, endLabels, width, plot, yRightScale !== null, theme, dpr, labelPlacer);
  }

  // ---- 5. Outside-X Threshold Labels (unclipped top gutter above plot.y with horizontal relaxation) ----
  if (topGutterLabels.length > 0) {
    renderTopGutterLabels(ctx, topGutterLabels, width, plot, theme, dpr);
  }

  return drawnPoints;
}

interface RegionLabelItem {
  text: string;
  sublabel?: string;
  x: number;
  y: number;
  align: CanvasTextAlign;
  baseline: CanvasTextBaseline;
  color?: string;
  haloColor?: string;
}

interface TopGutterLabelItem {
  anchorX: number;
  text: string;
  accentColor: string;
  textColor?: string;
  fontSize?: number;
  fontWeight?: number | string;
  opacity?: number;
}

function renderTopGutterLabels(
  ctx: CanvasRenderingContext2D,
  items: readonly TopGutterLabelItem[],
  canvasWidth: number,
  plot: PlotRect,
  theme: ChartTheme,
  dpr: number
): void {
  const gapX = 4;
  interface MeasuredTop {
    item: TopGutterLabelItem;
    font: string;
    bw: number;
    bh: number;
    x: number;
  }

  const measured: MeasuredTop[] = items.map((item) => {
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

  // Sort left-to-right and relax overlaps horizontally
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
    if (item.opacity !== undefined && item.opacity < 1) {
      ctx.globalAlpha = Math.max(0.05, item.opacity);
    }

    // Crisp hairline leader tick connecting top plot border at exact anchorX up to the badge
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

/**
 * Renders direct endpoint labels (from LineSeries/AreaSeries `position: 'end'` and plugins like MovingAverage)
 * with zero collisions: sorts top-to-bottom, relaxes clustered Y positions symmetrically apart,
 * places badges in the dedicated right gutter when free (or neatly inside the plot when a right Y axis exists),
 * and draws crisp hairline leader ticks back to the exact data endpoint.
 */
function renderEndLabels(
  ctx: CanvasRenderingContext2D,
  items: readonly EndLabelItem[],
  canvasWidth: number,
  plot: PlotRect,
  hasRightAxis: boolean,
  theme: ChartTheme,
  dpr: number,
  labelPlacer: LabelPlacer
): void {
  const rightGutter = canvasWidth - (plot.x + plot.width);
  const useGutter = !hasRightAxis && rightGutter >= 46;
  const gapY = 3;

  interface MeasuredEnd {
    item: EndLabelItem;
    font: string;
    bw: number;
    bh: number;
    y: number;
  }

  const measured: MeasuredEnd[] = items.map((item) => {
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

  // Sort top-to-bottom by exact data anchorY so stacked labels preserve vertical visual order
  measured.sort((a, b) => a.item.anchorY - b.item.anchorY);

  // Classic two-pass vertical relaxation (push down overlaps, then pull back inside bottom bound)
  const minY = plot.y + 1;
  const maxBottom = plot.y + plot.height - 1;
  for (let i = 1; i < measured.length; i++) {
    const prev = measured[i - 1];
    const cur = measured[i];
    const minTop = prev.y + prev.bh + gapY;
    if (cur.y < minTop) {
      // Split displacement slightly upward on prev if room exists so two colliding labels center cleanly around their true midpoint
      const overlap = minTop - cur.y;
      const prevRoom = i === 1 ? prev.y - minY : prev.y - (measured[i - 2].y + measured[i - 2].bh + gapY);
      const lift = Math.min(overlap * 0.5, Math.max(0, prevRoom));
      prev.y -= lift;
      cur.y = prev.y + prev.bh + gapY;
    }
  }
  // Pull up from bottom edge if the stack overflowed plot bottom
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
    if (item.opacity !== undefined && item.opacity < 1) {
      ctx.globalAlpha = Math.max(0.05, item.opacity);
    }

    let bx: number;
    let by = m.y;

    if (useGutter) {
      bx = snapPixel(Math.min(canvasWidth - bw - 2, plot.x + plot.width + 7), dpr);
      // Still register in labelPlacer
      labelPlacer.reserve({ x: bx, y: by, width: bw, height: bh });
    } else {
      const prefX = snapPixel(Math.max(plot.x + 4, plot.x + plot.width - bw - 6), dpr);
      const placed = labelPlacer.place(
        { x: prefX, y: by, width: bw, height: bh },
        {
          mode: 'dodge',
          bounds: { x: plot.x + 4, y: plot.y + 2, width: plot.width - 8, height: plot.height - 4 },
          stepY: bh + gapY,
        }
      );
      if (!placed.placed) {
        ctx.restore();
        continue;
      }
      bx = placed.x;
      by = placed.y;
    }

    // Subtle leader tick connecting data endpoint to badge center (always crisp in right gutter or when dodged)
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

function selectLineIndices(
  s: CompiledSeries,
  xScale: Scale,
  plot: PlotRect,
  decimation: 'm4' | 'lttb' | 'none'
): Int32Array {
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

  if (decimation === 'none') {
    const len = end - start + 1;
    const arr = new Int32Array(len);
    for (let i = 0; i < len; i++) arr[i] = start + i;
    return arr;
  }
  if (decimation === 'lttb') {
    return decimateLTTB(s.xs, s.ys, start, end, Math.max(64, Math.floor(plot.width * 1.5)));
  }
  const xTransform =
    xScale.type === 'log'
      ? (x: number) => Math.log(x > 0 ? x : Math.max(1e-6, dMin * 0.5))
      : xScale.type === 'symlog'
      ? (x: number) => Math.asinh(x / ((xScale as SymLogScale).constant || 1))
      : undefined;
  return decimateM4(s.xs, s.ys, start, end, plot.width, dMin, dMax, xTransform);
}

function resolveCollisionMode(cfg: DataLabelConfig, fallback: 'dodge' | 'hide' = 'hide'): 'dodge' | 'hide' | 'none' {
  if (!cfg.collision || cfg.collision === 'auto') return fallback;
  return cfg.collision;
}

function drawStyledDataLabel(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  centerY: number,
  tw: number,
  th: number,
  dlCfg: DataLabelConfig,
  fillColor: string,
  theme: ChartTheme,
  dpr: number,
  allowHalo = true
): void {
  if (dlCfg.background) {
    const bgColor = typeof dlCfg.background === 'string' ? dlCfg.background : theme.tooltipBackground;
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
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, snapPixel(centerX, dpr), snapPixel(centerY, dpr));
    return;
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (allowHalo && dlCfg.halo !== false) {
    const haloColor = typeof dlCfg.halo === 'string' ? dlCfg.halo : theme.plotBackground;
    drawHaloText(ctx, text, snapPixel(centerX, dpr), snapPixel(centerY, dpr), fillColor, haloColor, 3.2);
  } else {
    ctx.fillStyle = fillColor;
    ctx.fillText(text, snapPixel(centerX, dpr), snapPixel(centerY, dpr));
  }
}

function drawLineSeries(
  ctx: CanvasRenderingContext2D,
  s: CompiledSeries,
  xScale: Scale,
  yScale: Scale,
  plot: PlotRect,
  theme: ChartTheme,
  opacity: number,
  dpr: number,
  labelPlacer: LabelPlacer,
  endLabels: EndLabelItem[],
  deferredDataLabels: Array<() => void>
): number {
  const cfg = s.config as LineSeriesConfig;
  const indices = selectLineIndices(s, xScale, plot, cfg.decimation ?? 'm4');
  if (indices.length === 0) return 0;

  const curve = cfg.curve ?? 'linear';
  const tension = cfg.curveTension ?? 0.5;
  const connectNulls = cfg.connectNulls ?? false;
  const lineWidth = s.lineWidthOverride ?? cfg.lineWidth ?? 2;

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Optional faint raw unsmoothed ghost trace when smooth.showRaw is enabled
  if (s.rawYs && typeof cfg.smooth === 'object' && cfg.smooth.showRaw) {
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

  if (cfg.showPoints && indices.length <= 4000) {
    const baseR = cfg.pointRadius ?? 3;
    const shape = cfg.pointShape ?? 'circle';
    ctx.setLineDash([]);
    for (let k = 0; k < indices.length; k++) {
      const i = indices[k];
      const x = s.xs[i];
      const y = s.ys[i];
      if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
      const styled = cfg.itemStyler
        ? cfg.itemStyler({
            x,
            y,
            value: y,
            index: i,
            seriesId: s.id,
            seriesName: s.name,
            defaultColor: s.pointColors?.[i] ?? s.color,
            meta: s.metas?.[i],
          })
        : undefined;
      const ptColor = styled?.color ?? s.pointColors?.[i] ?? s.color;
      const ptOp = (styled?.opacity ?? 1) * opacity;
      const ptShape = styled?.shape ?? s.pointShapes?.[i] ?? shape;
      const r = styled?.pointRadius ?? baseR;
      const fill = cfg.pointFillColor ?? ptColor;
      const stroke = styled?.strokeColor ?? cfg.pointStrokeColor;
      const sw = styled?.strokeWidth ?? cfg.pointStrokeWidth ?? 1.5;

      drawMarkerShape(ctx, xScale.forward(x), yScale.forward(y), r, ptShape);
      if (ptShape === 'cross') {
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

  // Optional direct data labels ('end' for unclipped right-gutter editorial labeling, or per-point via LabelPlacer)
  const dlCfg = resolveDataLabelConfig(cfg.dataLabels);
  if (dlCfg) {
    const pos = dlCfg.position ?? (indices.length > 24 ? 'end' : 'top');
    const fontSize = dlCfg.fontSize ?? Math.max(9.5, theme.fontSize - 1);
    const fontWeight = dlCfg.fontWeight ?? 600;
    const offset = dlCfg.offset ?? 7;

    if (pos === 'end') {
      // Find last visible finite point inside plot and queue into unclipped collision-free right-gutter pass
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
          meta: s.metas?.[i],
        });
        endLabels.push({
          anchorX: px,
          anchorY: py,
          text,
          accentColor: s.color,
          textColor: dlCfg.color,
          fontSize,
          fontWeight,
          opacity,
        });
        break;
      }
    } else if (indices.length <= 120) {
      const items: Array<{ px: number; py: number; text: string }> = [];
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
            meta: s.metas?.[i],
          }),
        });
      }
      if (items.length > 0) {
        const mode = resolveCollisionMode(dlCfg, 'hide');
        const plotBounds = { x: plot.x + 2, y: plot.y + 2, width: plot.width - 4, height: plot.height - 4 };
        deferredDataLabels.push(() => {
          ctx.setLineDash([]);
          ctx.font = `${fontWeight} ${fontSize}px ${theme.monoFontFamily}`;
          const fill = withAlpha(dlCfg.color ?? theme.text, opacity);
          const th = fontSize + 2;
          for (let k = 0; k < items.length; k++) {
            const it = items[k];
            const tw = ctx.measureText(it.text).width;
            const prefY = pos === 'bottom' ? it.py + offset : it.py - offset - th;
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

function drawAreaSeries(
  ctx: CanvasRenderingContext2D,
  s: CompiledSeries,
  xScale: Scale,
  yScale: Scale,
  plot: PlotRect,
  theme: ChartTheme,
  opacity: number,
  dpr: number,
  labelPlacer: LabelPlacer,
  endLabels: EndLabelItem[],
  deferredDataLabels: Array<() => void>
): number {
  const cfg = s.config as AreaSeriesConfig;
  const indices = selectLineIndices(s, xScale, plot, cfg.decimation ?? 'm4');
  if (indices.length === 0) return 0;

  const curve = cfg.curve ?? 'linear';
  const tension = cfg.curveTension ?? 0.5;
  const reverseCurve: CurveType = reverseCurveType(curve);
  const connectNulls = cfg.connectNulls ?? false;
  const fillOpacity = (cfg.fillOpacity ?? 0.25) * opacity;
  const isRangeBand = s.isRangeArea === true;
  const defaultLW = isRangeBand ? 0 : 2;
  const lineWidth = s.lineWidthOverride ?? cfg.lineWidth ?? defaultLW;
  const strokeEdge = cfg.strokeEdge ?? (isRangeBand ? (lineWidth > 0 ? 'both' : 'none') : 'top');
  const useGradient = cfg.gradient !== undefined ? cfg.gradient !== false : !isRangeBand;

  let basePixelY: number;
  if (typeof cfg.baseline === 'number') {
    basePixelY = yScale.forward(cfg.baseline);
  } else if (cfg.baseline === 'min') {
    basePixelY = plot.y + plot.height;
  } else {
    basePixelY = Math.max(plot.y, Math.min(plot.y + plot.height, yScale.forward(0)));
  }

  ctx.save();
  let fillStyle: string | CanvasGradient = withAlpha(s.color, fillOpacity);
  if (useGradient) {
    const gradObj = typeof cfg.gradient === 'object' ? cfg.gradient : null;
    const fromColor = gradObj?.fromColor ?? s.color;
    const toColor = gradObj?.toColor ?? s.color;
    const fromOp = gradObj?.fromOpacity !== undefined ? gradObj.fromOpacity * opacity : Math.min(1, fillOpacity * 1.45);
    const toOp = gradObj?.toOpacity !== undefined ? gradObj.toOpacity * opacity : Math.max(0.02, fillOpacity * 0.12);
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
    // Fill polygon
    ctx.beginPath();
    traceCurveSegment(ctx, segX, segY, segLen, curve, true, tension);
    if (s.y0s) {
      // Trace lower contour reversed (inverting step-before/step-after for exact stack/range seam alignment)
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

    // Stroke contour edge(s): 'top', 'both' (upper & lower range band edges), or 'none'
    if (lineWidth > 0 && strokeEdge !== 'none') {
      ctx.strokeStyle = withAlpha(s.color, opacity);
      ctx.lineWidth = lineWidth;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      if (cfg.lineDash && cfg.lineDash.length > 0) ctx.setLineDash([...cfg.lineDash]);

      ctx.beginPath();
      traceCurveSegment(ctx, segX, segY, segLen, curve, true, tension);
      if (strokeEdge === 'both' && s.y0s) {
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

  if (cfg.showPoints && indices.length <= 4000) {
    const baseR = cfg.pointRadius ?? 3;
    const shape = cfg.pointShape ?? 'circle';
    for (let k = 0; k < indices.length; k++) {
      const i = indices[k];
      const x = s.xs[i];
      const y = s.ys[i];
      if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
      const styled = cfg.itemStyler
        ? cfg.itemStyler({
            x,
            y,
            value: y,
            index: i,
            seriesId: s.id,
            seriesName: s.name,
            defaultColor: s.pointColors?.[i] ?? s.color,
            meta: s.metas?.[i],
          })
        : undefined;
      const ptColor = styled?.color ?? s.pointColors?.[i] ?? s.color;
      const ptOp = (styled?.opacity ?? 1) * opacity;
      const ptShape = styled?.shape ?? s.pointShapes?.[i] ?? shape;
      const r = styled?.pointRadius ?? baseR;
      const fill = cfg.pointFillColor ?? ptColor;
      const stroke = styled?.strokeColor ?? cfg.pointStrokeColor;
      const sw = styled?.strokeWidth ?? cfg.pointStrokeWidth ?? 1.5;

      drawMarkerShape(ctx, xScale.forward(x), yScale.forward(y), r, ptShape);
      if (ptShape === 'cross') {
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
    const pos = dlCfg.position ?? (indices.length > 24 ? 'end' : 'top');
    const fontSize = dlCfg.fontSize ?? Math.max(9.5, theme.fontSize - 1);
    const fontWeight = dlCfg.fontWeight ?? 600;
    const offset = dlCfg.offset ?? 6;

    if (pos === 'end') {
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
          percent: s.isPercentStacked ? rawVal : undefined,
          meta: s.metas?.[i],
        });
        endLabels.push({
          anchorX: px,
          anchorY: py,
          text,
          accentColor: s.color,
          textColor: dlCfg.color,
          fontSize,
          fontWeight,
          opacity,
        });
        break;
      }
    } else if (indices.length <= 120) {
      const items: Array<{ px: number; py: number; text: string }> = [];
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
            percent: s.isPercentStacked ? rawVal : undefined,
            meta: s.metas?.[i],
          }),
        });
      }
      if (items.length > 0) {
        const mode = resolveCollisionMode(dlCfg, 'hide');
        const plotBounds = { x: plot.x + 2, y: plot.y + 2, width: plot.width - 4, height: plot.height - 4 };
        deferredDataLabels.push(() => {
          ctx.setLineDash([]);
          ctx.font = `${fontWeight} ${fontSize}px ${theme.monoFontFamily}`;
          const fill = withAlpha(dlCfg.color ?? theme.text, opacity);
          const th = fontSize + 2;
          for (let k = 0; k < items.length; k++) {
            const it = items[k];
            const tw = ctx.measureText(it.text).width;
            const prefY = pos === 'bottom' ? it.py + offset : it.py - offset - th;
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

function drawScatterSeries(
  ctx: CanvasRenderingContext2D,
  s: CompiledSeries,
  xScale: Scale,
  yScale: Scale,
  plot: PlotRect,
  theme: ChartTheme,
  opacity: number,
  dpr: number,
  labelPlacer: LabelPlacer,
  deferredDataLabels: Array<() => void>
): number {
  const cfg = s.config as ScatterSeriesConfig;
  const defaultR = cfg.pointRadius ?? 4;
  const shape = cfg.shape ?? 'circle';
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
  } else if (shape === 'cross') {
    ctx.strokeStyle = baseFill;
    ctx.lineWidth = 1.6;
  }

  let drawn = 0;
  const minPx = plot.x - 16;
  const maxPx = plot.x + plot.width + 16;
  const minPy = plot.y - 16;
  const maxPy = plot.y + plot.height + 16;

  // Fast batched path when uniform circle with uniform color & radius and no per-point overrides / clamping
  if (
    shape === 'circle' &&
    !sizes &&
    !colors &&
    !pointShapes &&
    !cfg.strokeColor &&
    !cfg.itemStyler &&
    !dlCfg &&
    !clampCfg
  ) {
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

  const labelCoords: Array<{ px: number; py: number; r: number; idx: number; x: number; y: number }> = [];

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

    const ptShape: ScatterShape = isClamped
      ? styled?.shape ?? clampCfg!.shape
      : styled?.shape ?? pointShapes?.[i] ?? shape;

    if (styled?.pointRadius !== undefined) {
      r = styled.pointRadius;
    } else if (isClamped && clampCfg!.pointRadius !== undefined) {
      r = clampCfg!.pointRadius;
    }

    const ptOp = (styled?.opacity ?? 1) * opacity;
    const fillBase = styled?.color ?? (isClamped && clampCfg!.color ? clampCfg!.color : baseColor);
    const ptColor = withAlpha(fillBase, ptOp);
    const strokeC =
      styled?.strokeColor ?? (isClamped && clampCfg!.strokeColor ? clampCfg!.strokeColor : cfg.strokeColor);
    const strokeW =
      styled?.strokeWidth ??
      (isClamped && clampCfg!.strokeWidth !== undefined ? clampCfg!.strokeWidth : cfg.strokeWidth ?? 1);

    ctx.fillStyle = ptColor;
    if (ptShape === 'cross') {
      ctx.strokeStyle = strokeC ? withAlpha(strokeC, ptOp) : ptColor;
      ctx.lineWidth = strokeW || 1.6;
    } else if (strokeC) {
      ctx.strokeStyle = withAlpha(strokeC, ptOp);
      ctx.lineWidth = strokeW;
    }

    drawMarkerShape(ctx, px, py, r, ptShape);
    if (ptShape === 'cross') {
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
    const mode = resolveCollisionMode(dlCfg, 'hide');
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
          meta: s.metas?.[lc.idx],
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

function drawBarSeries(
  ctx: CanvasRenderingContext2D,
  s: CompiledSeries,
  xScale: Scale,
  yScale: Scale,
  plot: PlotRect,
  isHorizontal: boolean,
  theme: ChartTheme,
  opacity: number,
  dpr: number,
  labelPlacer: LabelPlacer,
  deferredDataLabels: Array<() => void>
): number {
  if (!s.bars || s.bars.length === 0) return 0;
  const cfg = s.config as BarSeriesConfig;
  const pad = cfg.barPadding ?? 0.16;
  const radius = cfg.borderRadius ?? 0;
  const catScale = isHorizontal ? yScale : xScale;
  const valScale = isHorizontal ? xScale : yScale;
  const bandPx = catScale.bandwidth
    ? catScale.bandwidth()
    : Math.max(12, ((isHorizontal ? plot.height : plot.width) / Math.max(1, s.bars.length)) * 0.72);
  const dlCfg = resolveDataLabelConfig(cfg.dataLabels);
  const baseFill = withAlpha(s.color, opacity);

  ctx.save();

  let drawn = 0;
  const labelQueue: Array<{
    bar: NonNullable<CompiledSeries['bars']>[number];
    rx: number;
    ry: number;
    rw: number;
    rh: number;
  }> = [];

  for (let i = 0; i < s.bars.length; i++) {
    const bar = s.bars[i];
    if (bar.y0 === bar.y1) continue;
    const slotW = cfg.barWidth
      ? Math.min(cfg.barWidth, bandPx / Math.max(1, bar.groupCount))
      : Math.max(2, (bandPx / Math.max(1, bar.groupCount)) * (1 - pad));
    const groupOffset =
      (bar.groupIndex - (bar.groupCount - 1) / 2) * (bandPx / Math.max(1, bar.groupCount));
    const centerCat = catScale.forward(bar.x) + groupOffset;
    const p0 = valScale.forward(bar.y0);
    const p1 = valScale.forward(bar.y1);

    let rx: number;
    let ry: number;
    let rw: number;
    let rh: number;
    let mode: 'top' | 'bottom' | 'left' | 'right' | 'all';

    if (isHorizontal) {
      const xLeft = snapPixel(Math.min(p0, p1), dpr);
      const xRight = snapPixel(Math.max(p0, p1), dpr);
      const yTop = snapPixel(centerCat - slotW * 0.5, dpr);
      const yBot = snapPixel(centerCat + slotW * 0.5, dpr);
      rx = xLeft;
      rw = Math.max(1 / dpr, xRight - xLeft);
      ry = yTop;
      rh = Math.max(1 / dpr, yBot - yTop);
      mode = cfg.stackGroup ? 'all' : bar.rawValue >= 0 ? 'right' : 'left';
    } else {
      const xLeft = snapPixel(centerCat - slotW * 0.5, dpr);
      const xRight = snapPixel(centerCat + slotW * 0.5, dpr);
      const yTop = snapPixel(Math.min(p0, p1), dpr);
      const yBot = snapPixel(Math.max(p0, p1), dpr);
      rx = xLeft;
      rw = Math.max(1 / dpr, xRight - xLeft);
      ry = yTop;
      rh = Math.max(1 / dpr, yBot - yTop);
      mode = cfg.stackGroup ? 'all' : bar.rawValue >= 0 ? 'top' : 'bottom';
    }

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
    const pos = dlCfg.position ?? (cfg.stackGroup ? 'inside' : 'auto');
    const fontSize = dlCfg.fontSize ?? Math.max(9.5, theme.fontSize - 1);
    const fontWeight = dlCfg.fontWeight ?? 600;
    const offset = dlCfg.offset ?? 5;
    const minSize = dlCfg.minSize ?? 18;
    const mode = resolveCollisionMode(dlCfg, 'hide');
    const plotBounds = { x: plot.x + 2, y: plot.y + 2, width: plot.width - 4, height: plot.height - 4 };

    deferredDataLabels.push(() => {
      ctx.setLineDash([]);
      ctx.font = `${fontWeight} ${fontSize}px ${theme.monoFontFamily}`;
      const th = fontSize + 2;

      for (let i = 0; i < labelQueue.length; i++) {
        const { bar, rx, ry, rw, rh } = labelQueue[i];
        const pct = s.isPercentStacked ? Math.abs(bar.y1 - bar.y0) : undefined;
        const text = formatDataLabelText(s, dlCfg, {
          x: bar.x,
          y: bar.y1,
          value: bar.rawValue,
          index: bar.index,
          seriesId: s.id,
          seriesName: s.name,
          category: bar.category,
          percent: pct,
          meta: bar.meta,
        });
        const tw = ctx.measureText(text).width;
        const isInside = pos === 'inside' || pos === 'center';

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
            withAlpha(dlCfg.color ?? '#ffffff', opacity),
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
              withAlpha(dlCfg.color ?? '#ffffff', opacity),
              theme,
              dpr,
              false
            );
          }
        } else {
          const cx = rx + rw * 0.5;
          const prefY =
            bar.rawValue >= 0
              ? Math.max(plot.y + 2, ry - offset - th)
              : Math.min(plot.y + plot.height - th - 2, ry + rh + offset);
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

function drawHistogramSeries(
  ctx: CanvasRenderingContext2D,
  s: CompiledSeries,
  xScale: Scale,
  yScale: Scale,
  plot: PlotRect,
  theme: ChartTheme,
  opacity: number,
  dpr: number,
  labelPlacer: LabelPlacer,
  deferredDataLabels: Array<() => void>
): number {
  if (!s.bins || s.bins.length === 0) return 0;
  const cfg = s.config as HistogramSeriesConfig;
  const gapPx = cfg.barPadding ?? 1;
  const radius = cfg.borderRadius ?? 0;
  const dlCfg = resolveDataLabelConfig(cfg.dataLabels);
  const baseFill = withAlpha(s.color, opacity);

  ctx.save();

  let drawn = 0;
  const labelQueue: Array<{
    bin: NonNullable<CompiledSeries['bins']>[number];
    left: number;
    top: number;
    w: number;
    h: number;
  }> = [];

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

    const styled = cfg.itemStyler
      ? cfg.itemStyler({
          x: (bin.x0 + bin.x1) * 0.5,
          y: bin.y1,
          value: bin.value,
          index: bin.index,
          seriesId: s.id,
          seriesName: s.name,
          defaultColor: s.color,
          bin,
        })
      : undefined;

    const binOp = (styled?.opacity ?? 1) * opacity;
    ctx.fillStyle = styled?.color ? withAlpha(styled.color, binOp) : baseFill;
    const strokeC = styled?.strokeColor ?? cfg.strokeColor;
    const strokeW = styled?.strokeWidth ?? cfg.strokeWidth ?? 1;

    drawRoundedRect(ctx, left, top, w, h, radius, 'top');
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
    const mode = resolveCollisionMode(dlCfg, 'hide');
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
          bin,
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

function drawBoxPlotSeries(
  ctx: CanvasRenderingContext2D,
  s: CompiledSeries,
  xScale: Scale,
  yScale: Scale,
  plot: PlotRect,
  isHorizontal: boolean,
  theme: ChartTheme,
  opacity: number,
  dpr: number
): number {
  if (!s.boxes || s.boxes.length === 0) return 0;
  const cfg = s.config as BoxPlotSeriesConfig;
  const catScale = isHorizontal ? yScale : xScale;
  const valScale = isHorizontal ? xScale : yScale;
  const bandPx = catScale.bandwidth
    ? catScale.bandwidth()
    : Math.max(20, ((isHorizontal ? plot.height : plot.width) / Math.max(1, s.boxes.length)) * 0.6);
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
      // Whisker stems & end caps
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

      // Box body (notched or rectangular)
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

      // Median line
      ctx.beginPath();
      ctx.strokeStyle = withAlpha(cfg.medianColor ?? theme.text, opacity);
      ctx.lineWidth = strokeW + 0.75;
      const medHalf = showNotch ? halfW * 0.62 : halfW;
      ctx.moveTo(pMed, c - medHalf);
      ctx.lineTo(pMed, c + medHalf);
      ctx.stroke();

      // Mean diamond
      if (showMean) {
        ctx.fillStyle = withAlpha(cfg.meanColor ?? theme.text, opacity);
        drawMarkerShape(ctx, pMean, c, 4, 'diamond');
        ctx.fill();
      }

      // Outliers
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
      // Vertical box plot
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

      // Median line
      ctx.beginPath();
      ctx.strokeStyle = withAlpha(cfg.medianColor ?? theme.text, opacity);
      ctx.lineWidth = strokeW + 0.75;
      const medHalf = showNotch ? halfW * 0.62 : halfW;
      ctx.moveTo(c - medHalf, pMed);
      ctx.lineTo(c + medHalf, pMed);
      ctx.stroke();

      // Mean diamond
      if (showMean) {
        ctx.fillStyle = withAlpha(cfg.meanColor ?? theme.text, opacity);
        drawMarkerShape(ctx, c, pMean, 4, 'diamond');
        ctx.fill();
      }

      // Outliers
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

function renderForegroundAnnotations(
  ctx: CanvasRenderingContext2D,
  annotations: readonly AnnotationConfig[],
  xScale: Scale,
  yScale: Scale,
  yRightScale: Scale | null,
  plot: PlotRect,
  theme: ChartTheme,
  categories: readonly string[],
  isHorizontal: boolean,
  dpr: number,
  labelPlacer: LabelPlacer,
  bandLabels: readonly RegionLabelItem[],
  endLabels: EndLabelItem[],
  topGutterLabels: TopGutterLabelItem[]
): void {
  const hairline = crispLineWidth(1, dpr);
  const plotBounds = { x: plot.x + 3, y: plot.y + 3, width: Math.max(10, plot.width - 6), height: Math.max(10, plot.height - 6) };

  // Pass 1: Draw all ReferenceLine strokes & PointAnnotation markers behind annotation labels
  const lineLabels: Array<{
    text: string;
    prefX: number;
    prefY: number;
    color: string;
  }> = [];
  const pointCallouts: Array<{
    px: number;
    py: number;
    r: number;
    label: string;
    sublabel?: string;
    color: string;
  }> = [];
  const textNotes: Array<{
    px: number;
    py: number;
    text: string;
    color?: string;
    backgroundColor?: string;
    borderColor?: string;
    fontSize: number;
    align: 'left' | 'center' | 'right';
  }> = [];

  for (let i = 0; i < annotations.length; i++) {
    const ann = annotations[i];
    if (ann.type === 'band' || ann.type === 'box') continue;

    ctx.save();
    if (ann.type === 'line') {
      const color = ann.color ?? '#c67d14';
      const lw = ann.lineWidth ?? 1.5;
      ctx.strokeStyle = withAlpha(color, ann.opacity ?? 0.9);
      ctx.lineWidth = crispLineWidth(lw, dpr);
      ctx.setLineDash(ann.lineDash ? [...ann.lineDash] : [5, 3]);

      if (ann.axis === 'x') {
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
          if (ann.labelPlacement === 'outside') {
            if (px >= plot.x - 2 && px <= plot.x + plot.width + 2) {
              topGutterLabels.push({
                anchorX: px,
                text: ann.label,
                accentColor: color,
                opacity: ann.opacity,
              });
            }
          } else {
            ctx.font = `600 10.5px ${theme.fontFamily}`;
            const tw = ctx.measureText(ann.label).width;
            const bw = snapPixel(tw + 13, dpr);
            const ly =
              ann.labelPosition === 'end'
                ? plot.y + plot.height - 23
                : ann.labelPosition === 'center'
                ? plot.y + plot.height * 0.5 - 9
                : plot.y + 6;
            const lx = Math.min(plot.x + plot.width - bw - 4, Math.max(plot.x + 4, px + 4));
            lineLabels.push({ text: ann.label, prefX: lx, prefY: ly, color });
          }
        }
      } else {
        const ys = ann.yAxisId === 'right' && yRightScale ? yRightScale : yScale;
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
          if (ann.labelPlacement === 'outside') {
            if (py >= plot.y - 2 && py <= plot.y + plot.height + 2) {
              endLabels.push({
                anchorX: plot.x + plot.width,
                anchorY: py,
                text: ann.label,
                accentColor: color,
                opacity: ann.opacity,
              });
            }
          } else {
            ctx.font = `600 10.5px ${theme.fontFamily}`;
            const tw = ctx.measureText(ann.label).width;
            const bw = snapPixel(tw + 13, dpr);
            const lx =
              ann.labelPosition === 'start'
                ? plot.x + 6
                : ann.labelPosition === 'center'
                ? plot.x + (plot.width - bw) * 0.5
                : plot.x + plot.width - bw - 6;
            const ly = py - 21 < plot.y + 3 ? py + 4 : py - 21;
            lineLabels.push({ text: ann.label, prefX: lx, prefY: ly, color });
          }
        }
      }
    } else if (ann.type === 'point') {
      const ys = ann.yAxisId === 'right' && yRightScale ? yRightScale : yScale;
      const px = isHorizontal
        ? xScale.forward(ann.y)
        : xScale.forward(resolveScaleValue(ann.x, xScale, categories));
      const py = isHorizontal
        ? ys.forward(resolveScaleValue(ann.x, ys, categories))
        : ys.forward(ann.y);
      if (!Number.isFinite(px) || !Number.isFinite(py)) {
        ctx.restore();
        continue;
      }
      const color = ann.color ?? '#c83e32';
      const r = ann.radius ?? 4;
      const shape = ann.shape ?? 'circle';

      drawMarkerShape(ctx, px, py, r + 3.5, shape);
      ctx.strokeStyle = withAlpha(color, 0.55);
      ctx.lineWidth = hairline;
      ctx.stroke();

      drawMarkerShape(ctx, px, py, r, shape);
      if (shape === 'cross') {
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
    } else if (ann.type === 'text') {
      const ys = ann.yAxisId === 'right' && yRightScale ? yRightScale : yScale;
      const basePx = isHorizontal
        ? xScale.forward(ann.y)
        : xScale.forward(resolveScaleValue(ann.x, xScale, categories));
      const basePy = isHorizontal
        ? ys.forward(resolveScaleValue(ann.x, ys, categories))
        : ys.forward(ann.y);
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
        align: ann.align ?? 'center',
      });
    }
    ctx.restore();
  }

  // Pass 2: Crisp ReferenceBand & ReferenceBox labels drawn ABOVE curves & reference lines (with soft knockout halo)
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
        if (bl.baseline === 'bottom') {
          ctx.font = `400 ${subFs}px ${theme.fontFamily}`;
          drawHaloText(ctx, bl.sublabel, x, y, withAlpha(ink, 0.8), halo, 2.5);
          ctx.font = `600 ${theme.fontSize}px ${theme.fontFamily}`;
          drawHaloText(ctx, bl.text, x, snapPixel(y - subFs - 3, dpr), ink, halo, 2.8);
        } else if (bl.baseline === 'middle') {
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

  // Pass 3: Collision-resolved ReferenceLine editorial badges (high-contrast theme.text ink + accent bar)
  for (let i = 0; i < lineLabels.length; i++) {
    const ll = lineLabels[i];
    ctx.save();
    ctx.font = `600 10.5px ${theme.fontFamily}`;
    const tw = ctx.measureText(ll.text).width;
    const bw = snapPixel(tw + 13, dpr);
    const bh = snapPixel(18, dpr);
    const placed = labelPlacer.place(
      { x: ll.prefX, y: ll.prefY, width: bw, height: bh },
      { mode: 'dodge', bounds: plotBounds, stepY: bh + 3 }
    );
    if (placed.placed) {
      drawEditorialBadge(ctx, ll.text, placed.x, placed.y, bw, bh, ll.color, theme, dpr);
    }
    ctx.restore();
  }

  // Pass 4: Collision-resolved PointAnnotation callouts (with hairline leader line if dodged)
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
      { mode: 'dodge', bounds: plotBounds, stepY: boxH + 4 }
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
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(pc.label, snapPixel(bx + 8, dpr), snapPixel(by + 4, dpr));
      if (pc.sublabel) {
        ctx.fillStyle = theme.textMuted;
        ctx.font = `400 10px ${theme.monoFontFamily}`;
        ctx.fillText(pc.sublabel, snapPixel(bx + 8, dpr), snapPixel(by + 17, dpr));
      }
    }
    ctx.restore();
  }

  // Pass 5: Collision-resolved TextAnnotations (boxed or crisp haloed)
  for (let i = 0; i < textNotes.length; i++) {
    const tn = textNotes[i];
    ctx.save();
    ctx.font = `600 ${tn.fontSize}px ${theme.fontFamily}`;
    const tw = ctx.measureText(tn.text).width;
    const boxW = snapPixel(tw + 12, dpr);
    const boxH = snapPixel(tn.fontSize + 10, dpr);
    const prefX = tn.align === 'left' ? tn.px : tn.align === 'right' ? tn.px - boxW : tn.px - boxW * 0.5;
    const prefY = tn.py - boxH * 0.5;
    const placed = labelPlacer.place(
      { x: prefX, y: prefY, width: boxW, height: boxH },
      { mode: 'dodge', bounds: plotBounds, stepY: boxH + 3 }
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
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(tn.text, snapPixel(bx + 6, dpr), snapPixel(by + boxH * 0.5, dpr));
      } else {
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        drawHaloText(ctx, tn.text, snapPixel(bx + 6, dpr), snapPixel(by + boxH * 0.5, dpr), fill, theme.plotBackground, 3.2);
      }
    }
    ctx.restore();
  }
}

function renderAxes(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  dpr: number,
  plot: PlotRect,
  theme: ChartTheme,
  xScale: Scale,
  yScale: Scale,
  yRightScale: Scale | null,
  xAxis?: AxisConfig,
  yAxis?: AxisConfig,
  yAxisRight?: AxisConfig
): void {
  const hairline = crispLineWidth(1, dpr);
  const formatAxisTitle = (label: string, axis?: AxisConfig) => {
    const mode = axis?.labelTransform ?? (theme.axisLabelUppercase === false ? 'none' : 'uppercase');
    return mode === 'uppercase' ? label.toUpperCase() : label;
  };
  ctx.save();
  ctx.font = `${theme.fontSize}px ${theme.fontFamily}`;
  ctx.strokeStyle = theme.axisLine;
  ctx.fillStyle = theme.textMuted;
  ctx.lineWidth = hairline;

  // ---- Bottom X Axis ----
  if (xAxis?.visible !== false) {
    const xFontSize = xAxis?.fontSize ?? theme.fontSize;
    const xFontFamily = xScale.type === 'band' ? theme.fontFamily : theme.monoFontFamily;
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
    const rot = ((xAxis?.tickRotation ?? 0) * Math.PI) / 180;

    ctx.textBaseline = 'top';
    let lastRightEdge = -Infinity;

    for (let i = 0; i < ticks.length; i++) {
      const tick = ticks[i];
      if (tick.position < plot.x - 1 || tick.position > plot.x + plot.width + 1) continue;
      const x = snapStroke(tick.position, dpr, 1);
      const label = xAxis?.tickFormat
        ? xAxis.tickFormat(xScale.type === 'band' ? tick.label : tick.value, i)
        : tick.label;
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
        ctx.textAlign = rot > 0 ? 'left' : 'right';
        ctx.fillText(label, 0, 0);
        ctx.restore();
      } else {
        ctx.textAlign = 'center';
        ctx.fillText(label, snapPixel(x, dpr), snapPixel(axisY + xTickSize + 3, dpr));
        lastRightEdge = x + w * 0.5;
      }
    }

    if (xAxis?.label) {
      ctx.fillStyle = xAxis.labelColor ?? theme.textMuted;
      ctx.font = `600 10px ${theme.fontFamily}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(
        formatAxisTitle(xAxis.label, xAxis),
        snapPixel(plot.x + plot.width * 0.5, dpr),
        snapPixel(height - 5, dpr)
      );
    }
  }

  // ---- Left Y Axis ----
  if (yAxis?.visible !== false) {
    const axisX = snapStroke(plot.x, dpr, 1);
    const yFontSize = yAxis?.fontSize ?? theme.fontSize;
    const yFontFamily = yScale.type === 'band' ? theme.fontFamily : theme.monoFontFamily;
    const yTickSize = yAxis?.tickSize ?? 4;
    ctx.fillStyle = yAxis?.tickColor ?? theme.textMuted;
    ctx.font = `${yFontSize}px ${yFontFamily}`;
    if (yAxis?.axisLine !== false) {
      ctx.strokeStyle = yAxis?.color ?? (yScale.type === 'band' ? theme.axisLine : theme.gridLine);
      ctx.beginPath();
      ctx.moveTo(axisX, snapPixel(plot.y, dpr));
      ctx.lineTo(axisX, snapPixel(plot.y + plot.height, dpr));
      ctx.stroke();
    }

    const ticks = buildTicksForAxis(
      yScale,
      yAxis,
      Math.max(3, Math.floor(plot.height / (yScale.type === 'band' ? 22 : 52)))
    );
    ctx.strokeStyle = yAxis?.color ?? theme.axisLine;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';

    for (let i = 0; i < ticks.length; i++) {
      const tick = ticks[i];
      if (tick.position < plot.y - 1 || tick.position > plot.y + plot.height + 1) continue;
      const y = snapStroke(tick.position, dpr, 1);
      const label = yAxis?.tickFormat
        ? yAxis.tickFormat(yScale.type === 'band' ? tick.label : tick.value, i)
        : tick.label;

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
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(formatAxisTitle(yAxis.label, yAxis), 0, 0);
      ctx.restore();
    }
  }

  // ---- Right Y Axis ----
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
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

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
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(formatAxisTitle(yAxisRight.label, yAxisRight), 0, 0);
      ctx.restore();
    }
  }

  ctx.restore();
}

/**
 * Layer 3: Ultra-fast Interaction Overlay (crosshairs, hovered series emphasis,
 * hovered point halos, selected points, and brush/marquee zoom box).
 * Redraws in < 0.3ms on mousemove WITHOUT touching the data layer!
 */
export function renderInteractionOverlay(params: InteractionOverlayParams): void {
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
    plugins,
  } = params;

  ctx.clearRect(0, 0, width, height);

  const crossObj = typeof crosshair === 'object' ? crosshair : null;
  const crossLW = crossObj?.lineWidth ?? 1;
  const hairline = crispLineWidth(crossLW, dpr);
  const showCrossX = crosshair === true || (crossObj !== null && crossObj.x !== false);
  const showCrossY = crosshair === true || (crossObj !== null && crossObj.y === true);
  const showCrossLabels = crossObj?.labels === true;
  let crossXPos: number | null = null;
  let crossYPos: number | null = null;

  ctx.save();
  ctx.beginPath();
  ctx.rect(plot.x, plot.y, plot.width, plot.height);
  ctx.clip();

  // ---- 1. Emphasize single hovered/highlighted line series crisp & bold above all 10k lines! ----
  const focusId = highlightedSeriesId ?? (series.length > 30 ? hover.nearest?.seriesId ?? null : null);
  if (focusId) {
    const focusSeries = series.find((s) => s.id === focusId);
    if (focusSeries && focusSeries.visible && focusSeries.type === 'line') {
      const cfg = focusSeries.config as LineSeriesConfig;
      const ysScale = focusSeries.yAxisId === 'right' && yRightScale ? yRightScale : yScale;
      const indices = selectLineIndices(focusSeries, xScale, plot, cfg.decimation ?? 'm4');
      if (indices.length >= 2) {
        const curve = cfg.curve ?? 'linear';
        const tension = cfg.curveTension ?? 0.5;
        const connectNulls = cfg.connectNulls ?? false;
        const baseLW = focusSeries.lineWidthOverride ?? cfg.lineWidth ?? 2;
        const segX = new Float64Array(indices.length);
        const segY = new Float64Array(indices.length);
        let segLen = 0;

        ctx.save();
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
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

  // ---- 2. Crisp DPR-snapped Crosshair Lines ----
  if (hover.active && hover.pointer) {
    const cx =
      !isHorizontal && hover.nearest && hover.nearest.seriesType !== 'scatter'
        ? hover.nearest.pixelX
        : hover.pointer.x;
    const cy =
      isHorizontal && hover.nearest && hover.nearest.seriesType !== 'scatter'
        ? hover.nearest.pixelY
        : hover.pointer.y;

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

  // ---- 3. Hovered Item Markers / Halos (shape-matched to circle/diamond/square/triangle/cross) ----
  if (hover.active && hover.items.length > 0) {
    const limit = Math.min(hover.items.length, 16);
    for (let i = limit - 1; i >= 0; i--) {
      const item = hover.items[i];
      const isPrimary = hover.nearest && item.seriesId === hover.nearest.seriesId && item.index === hover.nearest.index;
      const r = isPrimary ? 5.5 : 4;
      const shape = item.shape ?? 'circle';

      ctx.save();
      drawMarkerShape(ctx, item.pixelX, item.pixelY, r + 3.5, shape);
      if (shape === 'cross') {
        ctx.strokeStyle = withAlpha(item.color, isPrimary ? 0.32 : 0.18);
        ctx.lineWidth = crispLineWidth(5, dpr);
        ctx.stroke();
      } else {
        ctx.fillStyle = withAlpha(item.color, isPrimary ? 0.24 : 0.14);
        ctx.fill();
      }

      drawMarkerShape(ctx, item.pixelX, item.pixelY, r, shape);
      if (shape === 'cross') {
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

  // ---- 4. Persistent Selected Points (shape- & boundary-clamp-matched) ----
  if (selection.points.length > 0) {
    ctx.save();
    for (let i = 0; i < selection.points.length; i++) {
      const pt = selection.points[i];
      const s = series.find((ser) => ser.id === pt.seriesId);
      const ysScale = s?.yAxisId === 'right' && yRightScale ? yRightScale : yScale;
      const rawPx = isHorizontal ? xScale.forward(pt.y) : xScale.forward(pt.x);
      const rawPy = isHorizontal ? ysScale.forward(pt.x) : ysScale.forward(pt.y);
      let px = rawPx;
      let py = rawPy;
      let selShape: ScatterShape = 'circle';

      if (s && s.type === 'scatter') {
        const scCfg = s.config as ScatterSeriesConfig;
        const clampCfg = resolveClampOutliersConfig(scCfg.clampOutliers);
        const proj = projectScatterPoint(rawPx, rawPy, plot, clampCfg);
        px = proj.px;
        py = proj.py;
        const styled = scCfg.itemStyler
          ? scCfg.itemStyler({
              x: pt.x,
              y: pt.y,
              value: pt.y,
              index: pt.index,
              seriesId: s.id,
              seriesName: s.name,
              defaultColor: s.pointColors?.[pt.index] ?? s.color,
              meta: s.metas?.[pt.index],
            })
          : undefined;
        selShape = proj.clamped
          ? styled?.shape ?? clampCfg!.shape
          : styled?.shape ?? s.pointShapes?.[pt.index] ?? scCfg.shape ?? 'circle';
      } else if (s && (s.type === 'line' || s.type === 'area')) {
        const lCfg = s.config as LineSeriesConfig | AreaSeriesConfig;
        selShape = s.pointShapes?.[pt.index] ?? lCfg.pointShape ?? 'circle';
      }

      drawMarkerShape(ctx, px, py, 7, selShape);
      ctx.strokeStyle = theme.selectionStroke;
      ctx.lineWidth = crispLineWidth(2, dpr);
      ctx.stroke();
    }
    ctx.restore();
  }

  // ---- 5. Persistent Brush Range Selection ----
  if (selection.brushRange?.x || selection.brushRange?.y) {
    const xRange = selection.brushRange.x;
    const yRange = selection.brushRange.y;
    const left = xRange
      ? snapPixel(Math.min(xScale.forward(xRange[0]), xScale.forward(xRange[1])), dpr)
      : plot.x;
    const right = xRange
      ? snapPixel(Math.max(xScale.forward(xRange[0]), xScale.forward(xRange[1])), dpr)
      : plot.x + plot.width;
    const top = yRange
      ? snapPixel(Math.min(yScale.forward(yRange[0]), yScale.forward(yRange[1])), dpr)
      : plot.y;
    const bottom = yRange
      ? snapPixel(Math.max(yScale.forward(yRange[0]), yScale.forward(yRange[1])), dpr)
      : plot.y + plot.height;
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

  // ---- 6. Live Drag Brush / Marquee Zoom Rectangle ----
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

  // ---- 7. Plugin Overlay Hooks ----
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
        categories,
      }),
      hover,
      selection,
    };
    for (let p = 0; p < plugins.length; p++) {
      if (plugins[p].afterOverlay) {
        ctx.save();
        plugins[p].afterOverlay!(pCtx);
        ctx.restore();
      }
    }
  }

  ctx.restore();

  // ---- 8. Optional Axis Crosshair Coordinate Badges (unclipped outside plot) ----
  if (showCrossLabels && hover.active && (crossXPos !== null || crossYPos !== null)) {
    const badgeBg = crossObj?.labelBackground ?? theme.text;
    const badgeFg = crossObj?.labelColor ?? theme.background;
    ctx.save();
    ctx.font = `600 10px ${theme.monoFontFamily}`;

    if (crossXPos !== null && xAxis?.visible !== false) {
      const rawValX =
        !isHorizontal && hover.nearest && hover.nearest.seriesType !== 'scatter'
          ? hover.nearest.x
          : xScale.invert(crossXPos);
      const valX =
        xScale.type === 'time' || xScale.type === 'band'
          ? rawValX
          : roundForAxisDomain(rawValX, xScale.domain);
      const rawLabel =
        (!isHorizontal && hover.nearest?.xLabel) ||
        (xAxis?.tooltipFormat
          ? xAxis.tooltipFormat(valX)
          : xAxis?.tickFormat
          ? xAxis.tickFormat(valX, 0)
          : xScale.format(valX));
      const tw = ctx.measureText(rawLabel).width;
      const bw = snapPixel(tw + 12, dpr);
      const bh = snapPixel(17, dpr);
      const bx = snapPixel(Math.max(2, Math.min(width - bw - 2, crossXPos - bw * 0.5)), dpr);
      const by = snapPixel(plot.y + plot.height + 2, dpr);
      ctx.fillStyle = badgeBg;
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = badgeFg;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(rawLabel, snapPixel(bx + bw * 0.5, dpr), snapPixel(by + bh * 0.5, dpr));
    }

    if (crossYPos !== null && yAxis?.visible !== false) {
      const rawValY = yScale.invert(crossYPos);
      const valY =
        yScale.type === 'time' || yScale.type === 'band'
          ? rawValY
          : roundForAxisDomain(rawValY, yScale.domain);
      const rawLabel = yAxis?.tooltipFormat
        ? yAxis.tooltipFormat(valY)
        : yAxis?.tickFormat
        ? yAxis.tickFormat(valY, 0)
        : yScale.format(valY);
      const tw = ctx.measureText(rawLabel).width;
      const bw = snapPixel(tw + 10, dpr);
      const bh = snapPixel(17, dpr);
      const bx = snapPixel(Math.max(2, plot.x - bw - 4), dpr);
      const by = snapPixel(Math.max(2, Math.min(height - bh - 2, crossYPos - bh * 0.5)), dpr);
      ctx.fillStyle = badgeBg;
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = badgeFg;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(rawLabel, snapPixel(bx + bw * 0.5, dpr), snapPixel(by + bh * 0.5, dpr));
    }

    if (crossYPos !== null && yRightScale && yAxisRight?.visible !== false) {
      const rawValYR = yRightScale.invert(crossYPos);
      const valYR =
        yRightScale.type === 'time' || yRightScale.type === 'band'
          ? rawValYR
          : roundForAxisDomain(rawValYR, yRightScale.domain);
      const rawLabel = yAxisRight?.tooltipFormat
        ? yAxisRight.tooltipFormat(valYR)
        : yAxisRight?.tickFormat
        ? yAxisRight.tickFormat(valYR, 0)
        : yRightScale.format(valYR);
      const tw = ctx.measureText(rawLabel).width;
      const bw = snapPixel(tw + 10, dpr);
      const bh = snapPixel(17, dpr);
      const bx = snapPixel(Math.min(width - bw - 2, plot.x + plot.width + 4), dpr);
      const by = snapPixel(Math.max(2, Math.min(height - bh - 2, crossYPos - bh * 0.5)), dpr);
      ctx.fillStyle = badgeBg;
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = badgeFg;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(rawLabel, snapPixel(bx + bw * 0.5, dpr), snapPixel(by + bh * 0.5, dpr));
    }

    ctx.restore();
  }
}
