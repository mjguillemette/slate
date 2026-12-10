export type NumericArray = Float64Array | Float32Array | Int32Array | Uint32Array | number[];

export type XValue = number | string | Date;

export type ScaleType = 'linear' | 'log' | 'symlog' | 'time' | 'band';

export type SeriesType =
  | 'line'
  | 'scatter'
  | 'area'
  | 'bar'
  | 'histogram'
  | 'boxplot';

export type CurveType =
  | 'linear'
  | 'monotone'
  | 'natural'
  | 'catmull-rom'
  | 'cardinal'
  | 'basis'
  | 'step-before'
  | 'step-after'
  | 'step-mid';

export type SmoothMethod = 'savitzky-golay' | 'gaussian' | 'loess' | 'sma' | 'ema';

export interface SmoothConfig {
  enabled?: boolean;
  /** Smoothing algorithm (default 'savitzky-golay' for peak-preserving scientific smoothing) */
  method?: SmoothMethod;
  /** Window size in points for Savitzky-Golay (auto-rounded to odd >= 3), SMA, or EMA (default 7) */
  window?: number;
  /** Polynomial degree for Savitzky-Golay filter (2 or 3, default 2) */
  order?: 2 | 3;
  /** Gaussian kernel sigma in X-axis units (auto-derived if omitted), or LOESS fraction in (0, 1] (default 0.25) */
  bandwidth?: number;
  /** Render the original unsmoothed signal as a faint ghost trace behind the smoothed curve */
  showRaw?: boolean;
  /** Opacity of the unsmoothed ghost trace when showRaw is true (default 0.24) */
  rawOpacity?: number;
}

export interface HistogramBinInput {
  x0: number;
  x1: number;
  count: number;
  density?: number;
  probability?: number;
  meta?: unknown;
}

export type ScatterShape = 'circle' | 'square' | 'triangle' | 'diamond' | 'cross';

export type Orientation = 'vertical' | 'horizontal';

export type RendererMode = 'auto' | 'canvas' | 'webgl';

export type ActiveRenderer = 'canvas' | 'webgl2' | 'hybrid';

export type TooltipMode = 'nearest' | 'x' | 'point' | 'none';

export type ZoomAxes = 'x' | 'y' | 'xy' | 'none';

export type InteractionMode = 'pan' | 'brush-zoom' | 'brush-select';

export type StackNormalize = 'none' | 'percent';

export type HistogramBinMethod = 'auto' | 'sturges' | 'scott' | 'fd' | 'count' | 'width' | 'edges';

export type HistogramNormalization = 'count' | 'density' | 'probability';

export type BoxPlotWhiskerMode = 'tukey' | 'minmax' | 'percentile';

export interface DataPointObject {
  x: XValue;
  y: number | null;
  y0?: number;
  size?: number;
  color?: string;
  /** Optional per-point marker shape override (ScatterSeries & LineSeries with showPoints) */
  shape?: ScatterShape;
  label?: string;
  meta?: unknown;
}

export type DataPointTuple = readonly [XValue, number | null];

export interface ColumnarData {
  /** Monotonic or arbitrary numeric / timestamp x values */
  x: NumericArray;
  /** Numeric y values (NaN represents a gap/null) */
  y: NumericArray;
  /** Optional baseline y0 values */
  y0?: NumericArray;
  /** Optional per-point radius / weight */
  size?: NumericArray;
  /** Optional per-point CSS color overrides */
  color?: readonly string[];
  /** Optional per-point marker shape overrides */
  shape?: readonly ScatterShape[];
  /** Optional per-point arbitrary metadata */
  meta?: readonly unknown[];
}

export type SeriesDataInput =
  | readonly DataPointObject[]
  | readonly DataPointTuple[]
  | ColumnarData;

export interface BoxPlotRawGroup {
  /** Category label or numeric x position */
  x: XValue;
  /** Raw sample values to compute quartiles, whiskers, and outliers from */
  values: NumericArray;
  /** Optional per-sample metadata aligned with values */
  meta?: readonly unknown[];
  label?: string;
}

export interface BoxPlotPrecomputedGroup {
  x: XValue;
  min: number;
  q1: number;
  median: number;
  q3: number;
  max: number;
  mean?: number;
  whiskerLow?: number;
  whiskerHigh?: number;
  outliers?: ReadonlyArray<number | { value: number; meta?: unknown }>;
  count?: number;
  label?: string;
}

export type BoxPlotDatumInput = BoxPlotRawGroup | BoxPlotPrecomputedGroup;

export type BuiltinThemeName =
  | 'light'
  | 'dark'
  | 'financial'
  | 'blueprint'
  | 'warm'
  | 'high-contrast';

export interface DataLabelContext {
  x: number;
  y: number;
  value: number;
  index: number;
  seriesId: string;
  seriesName: string;
  category?: string;
  percent?: number;
  bin?: HistogramBin;
  meta?: unknown;
}

export interface DataLabelConfig {
  enabled?: boolean;
  formatter?: (ctx: DataLabelContext) => string;
  position?: 'auto' | 'top' | 'bottom' | 'inside' | 'center' | 'end';
  color?: string;
  fontSize?: number;
  fontWeight?: number | string;
  offset?: number;
  /** Minimum bar dimension in px required to draw an inside label (default 18) */
  minSize?: number;
  /** Overlap handling strategy: 'auto' dodges end labels & hides overlapping dense labels */
  collision?: 'auto' | 'dodge' | 'hide' | 'none';
  /** Draw a background knockout halo behind glyphs so grid/reference lines never slice through text (default true) */
  halo?: boolean | string;
  /** Render a bordered editorial pill backing behind the label (default true for 'end' labels) */
  background?: boolean | string;
}

export interface ItemStylerContext {
  x: number;
  y: number;
  value: number;
  index: number;
  seriesId: string;
  seriesName: string;
  category?: string;
  defaultColor: string;
  meta?: unknown;
  bin?: HistogramBin;
}

export interface ItemStyleOverride {
  color?: string;
  opacity?: number;
  strokeColor?: string;
  strokeWidth?: number;
  pointRadius?: number;
  /** Optional per-point marker shape override (circle, square, triangle, diamond, cross) */
  shape?: ScatterShape;
}

export interface AreaGradientConfig {
  fromOpacity?: number;
  toOpacity?: number;
  fromColor?: string;
  toColor?: string;
}

export interface CrosshairConfig {
  x?: boolean;
  y?: boolean;
  color?: string;
  lineWidth?: number;
  lineDash?: readonly number[];
  /** Render live coordinate readout pills on the X/Y axis spines */
  labels?: boolean;
  labelBackground?: string;
  labelColor?: string;
}

export interface BaseSeriesConfig {
  id: string;
  name?: string;
  type: SeriesType;
  color?: string;
  opacity?: number;
  visible?: boolean;
  yAxisId?: 'left' | 'right';
  zIndex?: number;
  /** Optional metadata attached to the series */
  meta?: unknown;
  /** Whether to show in legend (defaults to true) */
  showInLegend?: boolean;
  /** Custom value formatter used by default tooltips, legends, and data labels */
  valueFormatter?: (value: number, item?: HoverItem) => string;
  /** Render direct value labels on bars, points, bins, or line endpoints */
  dataLabels?: boolean | DataLabelConfig;
  /** Dynamic per-datum style callback (bars, scatter points, markers, histogram bins) */
  itemStyler?: (ctx: ItemStylerContext) => ItemStyleOverride | void;
}

export interface LineSeriesConfig extends BaseSeriesConfig {
  type: 'line';
  data: SeriesDataInput;
  lineWidth?: number;
  lineDash?: readonly number[];
  curve?: CurveType;
  /** Spline tension for 'cardinal' (0..1, default 0.5) or alpha for 'catmull-rom' (0..1, default 0.5 centripetal) */
  curveTension?: number;
  /** Optional signal smoothing filter applied before rendering (Savitzky-Golay, Gaussian, LOESS, SMA, EMA) */
  smooth?: boolean | SmoothConfig;
  connectNulls?: boolean;
  showPoints?: boolean;
  pointRadius?: number;
  pointShape?: ScatterShape;
  /** Optional marker fill color (set to theme background for hollow rings) */
  pointFillColor?: string;
  /** Optional marker stroke color */
  pointStrokeColor?: string;
  /** Marker stroke width in px (default 1.5 when pointStrokeColor is set) */
  pointStrokeWidth?: number;
  /** Enable M4 / LTTB level-of-detail decimation (defaults to 'm4') */
  decimation?: 'm4' | 'lttb' | 'none';
}

export interface AreaSeriesConfig extends BaseSeriesConfig {
  type: 'area';
  data: SeriesDataInput;
  lineWidth?: number;
  lineDash?: readonly number[];
  fillOpacity?: number;
  gradient?: boolean | AreaGradientConfig;
  /** Which contour edges to stroke when lineWidth > 0: 'top' (default for area), 'both' (upper & lower range band), or 'none' (default for y0 range bands) */
  strokeEdge?: 'top' | 'both' | 'none';
  curve?: CurveType;
  /** Spline tension for 'cardinal' (0..1, default 0.5) or alpha for 'catmull-rom' (0..1, default 0.5) */
  curveTension?: number;
  /** Optional signal smoothing filter applied to upper (and lower y0) contours */
  smooth?: boolean | SmoothConfig;
  connectNulls?: boolean;
  baseline?: 'zero' | 'min' | number;
  stackGroup?: string;
  stackNormalize?: StackNormalize;
  showPoints?: boolean;
  pointRadius?: number;
  pointShape?: ScatterShape;
  pointFillColor?: string;
  pointStrokeColor?: string;
  pointStrokeWidth?: number;
  decimation?: 'm4' | 'lttb' | 'none';
}

export interface ClampOutliersConfig {
  enabled?: boolean;
  /** Marker shape used for points dynamically clamped to the visible plot boundary (default 'diamond') */
  shape?: ScatterShape;
  /** Optional fill color override for boundary-clamped outliers */
  color?: string;
  /** Optional stroke color override for boundary-clamped outliers */
  strokeColor?: string;
  /** Optional stroke width override for boundary-clamped outliers */
  strokeWidth?: number;
  /** Optional marker radius override for boundary-clamped outliers */
  pointRadius?: number;
  /** Pixel inset inside the plot edge where clamped markers sit (default 6) */
  inset?: number;
}

export interface ScatterSeriesConfig extends BaseSeriesConfig {
  type: 'scatter';
  data: SeriesDataInput;
  pointRadius?: number;
  shape?: ScatterShape;
  strokeColor?: string;
  strokeWidth?: number;
  /** Map point size field to pixel radius range [minR, maxR] */
  sizeRange?: readonly [number, number];
  /**
   * Dynamically clamp off-scale points to the visible plot edge (defaulting to diamond markers)
   * while preserving true unclamped coordinates for tooltips, CSV export, and zoom/pan reveal!
   */
  clampOutliers?: boolean | ClampOutliersConfig;
}

export interface BarSeriesConfig extends BaseSeriesConfig {
  type: 'bar';
  data: SeriesDataInput;
  orientation?: Orientation;
  stackGroup?: string;
  stackNormalize?: StackNormalize;
  barWidth?: number;
  barPadding?: number;
  borderRadius?: number;
  strokeColor?: string;
  strokeWidth?: number;
}

export interface HistogramSeriesConfig extends BaseSeriesConfig {
  type: 'histogram';
  /** Raw numeric sample values (omit when supplying pre-aggregated `bins`) */
  values?: NumericArray;
  /** Pre-aggregated histogram bins from a server or ETL pipeline (skips browser binning while keeping tooltips & exports) */
  bins?: readonly HistogramBinInput[];
  binMethod?: HistogramBinMethod;
  binCount?: number;
  binWidth?: number;
  binEdges?: readonly number[];
  normalization?: HistogramNormalization;
  stackGroup?: string;
  stackNormalize?: StackNormalize;
  barPadding?: number;
  borderRadius?: number;
  strokeColor?: string;
  strokeWidth?: number;
  /** Optional explicit value domain [min, max] for binning */
  valueRange?: readonly [number, number];
}

export interface BoxPlotSeriesConfig extends BaseSeriesConfig {
  type: 'boxplot';
  data: readonly BoxPlotDatumInput[];
  orientation?: Orientation;
  whiskerMode?: BoxPlotWhiskerMode;
  /** Tukey IQR multiplier (default 1.5) */
  whiskerMultiplier?: number;
  /** Percentile whisker bounds when whiskerMode === 'percentile' (default [5, 95]) */
  whiskerPercentiles?: readonly [number, number];
  showOutliers?: boolean;
  showMean?: boolean;
  showNotch?: boolean;
  jitterOutliers?: boolean;
  boxWidth?: number;
  outlierRadius?: number;
  outlierColor?: string;
  medianColor?: string;
  meanColor?: string;
  fillOpacity?: number;
  strokeWidth?: number;
}

export type SeriesConfig =
  | LineSeriesConfig
  | AreaSeriesConfig
  | ScatterSeriesConfig
  | BarSeriesConfig
  | HistogramSeriesConfig
  | BoxPlotSeriesConfig;

export interface AxisConfig {
  type?: ScaleType;
  label?: string;
  min?: number | 'auto' | 'dataMin';
  max?: number | 'auto' | 'dataMax';
  nice?: boolean;
  tickCount?: number;
  /** Fixed numeric interval between ticks (automatically safety-capped by maxTicks on very small steps) */
  tickStep?: number;
  /** Safety ceiling on tick count when tickStep is used (default 150) */
  maxTicks?: number;
  /** Explicit numeric tick values overriding automatic tick generation */
  tickValues?: readonly number[];
  tickFormat?: (value: number | string, index: number) => string;
  grid?: boolean;
  visible?: boolean;
  /** Show/hide the axis spine line */
  axisLine?: boolean;
  /** Show/hide tick dashes */
  tickLine?: boolean;
  /** Invert axis direction (e.g. top-to-bottom depth charts or rankings) */
  invert?: boolean;
  /** Clamp pan/zoom domain to data bounds (default true), explicit [min, max] limits, or false to disable */
  domainClamp?: boolean | readonly [number, number];
  /** For Y axes: automatically re-fit Y range to visible X window when zooming/panning */
  autoScaleOnZoom?: boolean;
  /** For time axes */
  timezone?: 'utc' | 'local';
  /** For log/symlog axes */
  logBase?: number;
  symlogConstant?: number;
  /** For band axes */
  paddingInner?: number;
  paddingOuter?: number;
  /** Padding ratio added to auto domain (default 0.05 for y, 0 for x) */
  domainPadding?: number;
  /** Explicit ordered categories for band axes */
  categories?: readonly string[];
  /** Rotate tick labels in degrees */
  tickRotation?: number;
  /** Override axis spine & tick mark stroke color */
  color?: string;
  /** Override tick label text color */
  tickColor?: string;
  /** Override axis title text color */
  labelColor?: string;
  /** Length of tick dash marks in px (default 4) */
  tickSize?: number;
  /** Override tick label font size in px */
  fontSize?: number;
  /** Control axis title casing (defaults to theme.axisLabelUppercase ?? true) */
  labelTransform?: 'uppercase' | 'none';
  /** Optional formatter dedicated to tooltips & crosshair readouts */
  tooltipFormat?: (value: number | string) => string;
}

export interface GridConfig {
  x?: boolean;
  y?: boolean;
  dashed?: boolean;
  /** Custom dash pattern for gridlines (e.g. [2, 4]) */
  lineDash?: readonly number[];
  /** Custom gridline color override */
  color?: string;
  /** Gridline stroke width in CSS px (default 1) */
  lineWidth?: number;
  /** Optional opacity multiplier applied to gridlines */
  opacity?: number;
}

export interface Padding {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface PlotRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ZoomPanConfig {
  enabled?: boolean;
  axes?: ZoomAxes;
  wheelZoom?: boolean;
  dragPan?: boolean;
  pinchZoom?: boolean;
  shiftBrushZoom?: boolean;
  doubleClickReset?: boolean;
  inertia?: boolean;
  minZoom?: number;
  maxZoom?: number;
  mode?: InteractionMode;
}

export interface ReferenceLineAnnotation {
  id: string;
  type: 'line';
  axis: 'x' | 'y';
  yAxisId?: 'left' | 'right';
  value: XValue;
  label?: string;
  /** Explicitly show or hide the label badge (defaults to true when label is provided) */
  showLabel?: boolean;
  labelPosition?: 'start' | 'center' | 'end';
  /** Render badge inside the plot rect ('inside', default) or in the outer top/right axis gutter ('outside') */
  labelPlacement?: 'inside' | 'outside';
  /** Expand the corresponding axis auto-domain to include this reference line value */
  includeInDomain?: boolean;
  color?: string;
  lineWidth?: number;
  lineDash?: readonly number[];
  opacity?: number;
  meta?: unknown;
}

export interface ReferenceBandAnnotation {
  id: string;
  type: 'band';
  axis: 'x' | 'y';
  yAxisId?: 'left' | 'right';
  from: XValue;
  to: XValue;
  label?: string;
  /** Explicitly show or hide the band label (defaults to true when label is provided) */
  showLabel?: boolean;
  /** Expand the corresponding axis auto-domain to include [from, to] */
  includeInDomain?: boolean;
  color?: string;
  opacity?: number;
  borderColor?: string;
  borderWidth?: number;
  meta?: unknown;
}

export interface ReferenceBoxAnnotation {
  id: string;
  type: 'box';
  /** Left X bound in data units (omit to extend seamlessly to the left plot edge) */
  xMin?: XValue;
  /** Right X bound in data units (omit to extend seamlessly to the right plot edge) */
  xMax?: XValue;
  /** Lower Y bound in data units (omit to extend seamlessly to the bottom plot edge) */
  yMin?: number;
  /** Upper Y bound in data units (omit to extend seamlessly to the top plot edge) */
  yMax?: number;
  yAxisId?: 'left' | 'right';
  color?: string;
  /** Fill opacity (defaults to 0.14; set 1 for opaque pastel quadrants rendered cleanly BEHIND gridlines) */
  opacity?: number;
  borderColor?: string;
  borderWidth?: number;
  borderDash?: readonly number[];
  label?: string;
  sublabel?: string;
  showLabel?: boolean;
  /** Corner or center alignment for the label inside the 2D box (default 'top-left') */
  labelAlign?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'center';
  labelColor?: string;
  /** Expand X and/or Y auto-domains to include finite box bounds */
  includeInDomain?: boolean;
  meta?: unknown;
}

export interface PointAnnotationConfig {
  id: string;
  type: 'point';
  x: XValue;
  y: number;
  yAxisId?: 'left' | 'right';
  label?: string;
  sublabel?: string;
  /** Explicitly show or hide the callout box (defaults to true when label is provided) */
  showLabel?: boolean;
  /** Marker & focal ring silhouette shape (default 'circle'; e.g. 'diamond' for selected boundary outliers) */
  shape?: ScatterShape;
  color?: string;
  radius?: number;
  meta?: unknown;
}

export interface TextAnnotationConfig {
  id: string;
  type: 'text';
  x: XValue;
  y: number;
  yAxisId?: 'left' | 'right';
  text: string;
  color?: string;
  backgroundColor?: string;
  borderColor?: string;
  fontSize?: number;
  align?: 'left' | 'center' | 'right';
  offsetX?: number;
  offsetY?: number;
  meta?: unknown;
}

export type AnnotationConfig =
  | ReferenceLineAnnotation
  | ReferenceBandAnnotation
  | ReferenceBoxAnnotation
  | PointAnnotationConfig
  | TextAnnotationConfig;

export interface ChartTheme {
  name: string;
  background: string;
  plotBackground: string;
  text: string;
  textMuted: string;
  axisLine: string;
  gridLine: string;
  crosshair: string;
  selectionFill: string;
  selectionStroke: string;
  tooltipBackground: string;
  tooltipBorder: string;
  tooltipText: string;
  tooltipShadow: string;
  fontFamily: string;
  monoFontFamily: string;
  fontSize: number;
  palette: readonly string[];
  /** Optional subtle border around the plot frame */
  plotBorder?: string;
  /** Uppercase axis titles by default (Swiss editorial convention) */
  axisLabelUppercase?: boolean;
  /** Corner radius in px for default tooltips (0 for sharp architectural geometry) */
  tooltipRadius?: number;
}

export type ThemeInput = BuiltinThemeName | Partial<ChartTheme>;

export interface ViewportDomain {
  x: [number, number];
  y: [number, number];
  yRight?: [number, number];
}

export interface HistogramBin {
  index: number;
  x0: number;
  x1: number;
  count: number;
  density: number;
  probability: number;
  value: number;
  y0: number;
  y1: number;
  meta?: unknown;
}

export interface BoxPlotOutlier {
  value: number;
  index: number;
  jitterOffset: number;
  meta?: unknown;
}

export interface BoxPlotComputed {
  index: number;
  x: number;
  category?: string;
  label?: string;
  min: number;
  q1: number;
  median: number;
  q3: number;
  max: number;
  mean: number;
  iqr: number;
  whiskerLow: number;
  whiskerHigh: number;
  notchLow: number;
  notchHigh: number;
  count: number;
  outliers: BoxPlotOutlier[];
}

export interface CompiledBarRect {
  index: number;
  x: number;
  category?: string;
  y0: number;
  y1: number;
  rawValue: number;
  /** Fraction offset within category band for grouped bars */
  groupIndex: number;
  groupCount: number;
  meta?: unknown;
}

export interface CompiledSeries {
  id: string;
  name: string;
  type: SeriesType;
  config: SeriesConfig;
  color: string;
  rgba: readonly [number, number, number, number];
  opacity: number;
  /** Effective lineWidth override from SeriesStyleOverride (if set) */
  lineWidthOverride?: number;
  /** Whether this series belongs to a 100%-normalized stack group */
  isPercentStacked?: boolean;
  /** True when an AreaSeries carries an explicit lower contour (y0) rather than stacking to baseline */
  isRangeArea?: boolean;
  /** Preserved raw (unsmoothed) Y buffer when `smooth` is enabled on line/area series */
  rawYs?: Float64Array | null;
  visible: boolean;
  yAxisId: 'left' | 'right';
  zIndex: number;
  showInLegend: boolean;
  /** Compact columnar numeric buffers */
  xs: Float64Array;
  ys: Float64Array;
  y0s: Float64Array | null;
  sizes: Float32Array | null;
  pointColors: readonly string[] | null;
  pointShapes?: readonly ScatterShape[] | null;
  metas: readonly unknown[] | null;
  pointCount: number;
  isMonotonicX: boolean;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  /** Populated for histogram series */
  bins?: HistogramBin[];
  /** Populated for bar series */
  bars?: CompiledBarRect[];
  /** Populated for boxplot series */
  boxes?: BoxPlotComputed[];
  /** Series index in current compiled array */
  seriesIndex: number;
}

export interface HoverItem {
  seriesId: string;
  seriesName: string;
  seriesType: SeriesType;
  color: string;
  index: number;
  x: number;
  y: number;
  xLabel?: string;
  pixelX: number;
  pixelY: number;
  distance: number;
  /** Effective marker shape of the hovered point (e.g. 'diamond' for outliers) */
  shape?: ScatterShape;
  /** True when the hovered scatter point is dynamically clamped to the plot boundary */
  clamped?: boolean;
  meta?: unknown;
  /** Extra info for stacked bars / histograms / boxplots */
  bar?: { y0: number; y1: number; value: number; percent?: number };
  bin?: HistogramBin;
  box?: BoxPlotComputed;
  outlier?: BoxPlotOutlier;
}

export interface HoverState {
  active: boolean;
  pointer: { x: number; y: number } | null;
  dataCoords: { x: number; y: number; yRight?: number } | null;
  nearest: HoverItem | null;
  items: HoverItem[];
  totalMatched: number;
  pinned: boolean;
}

export interface SelectionState {
  seriesIds: string[];
  points: Array<{ seriesId: string; index: number; x: number; y: number; meta?: unknown }>;
  brushRange: { x?: [number, number]; y?: [number, number] } | null;
}

export interface RenderMetrics {
  fps: number;
  lastFrameMs: number;
  hitTestMs: number;
  compileMs: number;
  activeRenderer: ActiveRenderer;
  totalSeries: number;
  visibleSeries: number;
  totalPoints: number;
  drawnPoints: number;
  webglSupported: boolean;
}

export interface SeriesStyleOverride {
  color?: string;
  opacity?: number;
  lineWidth?: number;
  name?: string;
}

export interface ChartSavedState {
  version: 1;
  viewport: {
    x?: [number, number];
    y?: [number, number];
    yRight?: [number, number];
    isZoomed: boolean;
  };
  visibility: Record<string, boolean>;
  soloSeriesId: string | null;
  seriesOverrides: Record<string, SeriesStyleOverride>;
  annotations: AnnotationConfig[];
  selection: {
    seriesIds: string[];
    points: Array<{ seriesId: string; index: number }>;
    brushRange?: { x?: [number, number]; y?: [number, number] } | null;
  };
  options?: {
    renderer?: RendererMode;
    theme?: string;
  };
}

export interface ExportImageOptions {
  format?: 'png' | 'jpeg' | 'webp';
  quality?: number;
  /** Target pixel density multiplier (default 2; rendered natively without upscaling) */
  pixelRatio?: number;
  /** Optional custom CSS width in px for print/report exports */
  width?: number;
  /** Optional custom CSS height in px for print/report exports */
  height?: number;
  backgroundColor?: string;
  title?: string;
  subtitle?: string;
  /** Editorial source / caption line rendered along the bottom edge */
  footer?: string;
  /** Subtle diagonal or corner watermark text */
  watermark?: string;
  includeLegend?: boolean;
  filename?: string;
}

export interface ExportSVGOptions {
  /** Optional custom width in px */
  width?: number;
  /** Optional custom height in px */
  height?: number;
  title?: string;
  subtitle?: string;
  footer?: string;
  backgroundColor?: string;
  includeLegend?: boolean;
  filename?: string;
}

export interface EndLabelItem {
  anchorX: number;
  anchorY: number;
  text: string;
  accentColor: string;
  textColor?: string;
  fontSize?: number;
  fontWeight?: number | string;
  opacity?: number;
}

export interface PluginDrawContext {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  plot: PlotRect;
  dpr: number;
  theme: ChartTheme;
  series: readonly CompiledSeries[];
  xScale: {
    readonly type: ScaleType;
    readonly domain: readonly [number, number];
    readonly range: readonly [number, number];
    forward(value: number): number;
    invert(pixel: number): number;
    format(value: number): string;
  };
  yScale: {
    readonly type: ScaleType;
    readonly domain: readonly [number, number];
    readonly range: readonly [number, number];
    forward(value: number): number;
    invert(pixel: number): number;
    format(value: number): string;
  };
  yRightScale: {
    readonly type: ScaleType;
    readonly domain: readonly [number, number];
    readonly range: readonly [number, number];
    forward(value: number): number;
    invert(pixel: number): number;
    format(value: number): string;
  } | null;
  isHorizontal: boolean;
  categories: readonly string[];
  dataToPixel(x: XValue, y: number, yAxisId?: 'left' | 'right'): { x: number; y: number };
  pixelToData(px: number, py: number): { x: number; y: number; yRight?: number };
  /** Place/register a label box in the shared per-frame collision solver */
  placeLabel(
    box: { x: number; y: number; width: number; height: number },
    options?: {
      mode?: 'dodge' | 'hide' | 'none';
      bounds?: { x: number; y: number; width: number; height: number };
      stepY?: number;
    }
  ): { x: number; y: number; placed: boolean; shifted: boolean };
  /** Queue a direct right-edge endpoint label rendered unclipped with automatic vertical anti-overlap */
  queueEndLabel(item: EndLabelItem): void;
}

export interface ChartPlugin {
  readonly id: string;
  /** Optional hint telling layout to reserve right gutter space for direct endpoint labels */
  readonly hasEndLabel?: boolean;
  /** Draw inside clipped plot rect strictly BEHIND gridlines & data (ideal for opaque quadrant/zone fills) */
  beforeGrid?(context: PluginDrawContext): void;
  /** Draw inside clipped plot rect ABOVE gridlines and BEFORE series marks (e.g., confidence bands) */
  beforeData?(context: PluginDrawContext): void;
  /** Draw inside clipped plot rect AFTER series marks (e.g., regression lines, error bars, labels) */
  afterData?(context: PluginDrawContext): void;
  /** Draw on the fast interaction overlay canvas (e.g., custom cursors, measure tools) */
  afterOverlay?(context: PluginDrawContext & { hover: HoverState; selection: SelectionState }): void;
}

export interface A11yConfig {
  /** Enable keyboard point cycling & ARIA live-region announcements (default true) */
  enabled?: boolean;
  /** Allow ArrowLeft/ArrowRight/PageUp/PageDown/Enter keyboard cycling through data points (default true) */
  keyboardNavigation?: boolean;
  /** Render individual Tab-focusable button elements for each visible datum (up to maxFocusablePoints; default false — uses WAI-ARIA roving navigation instead) */
  tabThroughPoints?: boolean;
  /** Maximum number of individual DOM focus buttons rendered when tabThroughPoints is true (default 200) */
  maxFocusablePoints?: number;
  /** Custom screen-reader label builder for each focused/tabbed data point */
  pointLabel?: (
    item: HoverItem,
    helpers: { formatX: (v: number) => string; formatY: (v: number) => string }
  ) => string;
}

export interface ChartConfig {
  series?: readonly SeriesConfig[];
  xAxis?: AxisConfig;
  yAxis?: AxisConfig;
  yAxisRight?: AxisConfig;
  grid?: GridConfig | boolean;
  theme?: ThemeInput;
  renderer?: RendererMode;
  /** Optional explicit device pixel ratio override (defaults to exact window.devicePixelRatio) */
  pixelRatio?: number;
  /** Auto-engage WebGL2 above this total vertex or series threshold */
  webglThreshold?: {
    vertices?: number;
    series?: number;
  };
  tooltipMode?: TooltipMode;
  /** Max items returned in crosshair 'x' mode */
  tooltipMaxItems?: number;
  zoomPan?: ZoomPanConfig | boolean;
  padding?: Partial<Padding>;
  annotations?: readonly AnnotationConfig[];
  /** Custom Canvas 2D drawing & analysis plugins */
  plugins?: readonly ChartPlugin[];
  initialState?: Partial<ChartSavedState>;
  /** Controlled viewport domain override */
  viewport?: Partial<ViewportDomain>;
  /** Controlled series visibility map (keyed by series id) — takes precedence over internal legend toggles */
  visibility?: Readonly<Record<string, boolean>>;
  /** Callback fired whenever series visibility changes via Legend, API, or ContextMenu */
  onVisibilityChange?: (visibility: Record<string, boolean>, changedSeriesId?: string) => void;
  /** Callbacks for controlled state & external store synchronization */
  onViewportChange?: (domain: ViewportDomain, isZoomed: boolean) => void;
  onHoverChange?: (hover: HoverState) => void;
  onSelectionChange?: (selection: SelectionState) => void;
  onAnnotationsChange?: (annotations: readonly AnnotationConfig[]) => void;
  onStateChange?: (state: ChartSavedState) => void;
  /** Title rendered live on ChartCanvas (unless showTitle === false) and on PNG/SVG exports */
  title?: string;
  /** Optional subtitle rendered live on ChartCanvas (unless showTitle === false) and on exports */
  subtitle?: string;
  /** Show/hide title & subtitle directly on the interactive ChartCanvas (defaults to true when title or subtitle is set) */
  showTitle?: boolean;
  /** Horizontal alignment of the live canvas title & subtitle (default 'left') */
  titleAlign?: 'left' | 'center' | 'right';
  /** Draw a crisp DPR-snapped frame border around the plot area */
  plotBorder?: boolean | { color?: string; width?: number };
  /** High-performance dimming opacity for non-hovered series on legend/chart emphasis */
  dimOpacity?: number;
  /** Show crosshair line & optional axis coordinate badges on hover */
  crosshair?: boolean | CrosshairConfig;
  /** Keyboard point navigation & screen-reader accessibility options (enabled by default) */
  a11y?: boolean | A11yConfig;
}

export type StoreTopic =
  | 'data'
  | 'viewport'
  | 'hover'
  | 'selection'
  | 'legend'
  | 'annotations'
  | 'layout'
  | 'metrics'
  | 'state'
  | 'theme';
