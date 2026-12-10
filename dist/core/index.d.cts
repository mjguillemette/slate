import { t as ChartTheme, o as BuiltinThemeName, aB as ThemeInput, n as BoxPlotWhiskerMode, R as HistogramBinMethod, S as HistogramNormalization, P as HistogramBin, ar as StackNormalize, a2 as NumericArray, h as BoxPlotComputed, E as CurveType, ap as SmoothConfig, z as CompiledSeries, af as Scale, a7 as PlotRect, aD as TooltipMode, U as HoverItem, e as AxisConfig, O as GridConfig, b as AnnotationConfig, q as ChartPlugin, V as HoverState, ak as SelectionState, D as CrosshairConfig, aj as ScatterShape, u as ClampOutliersConfig, aG as XValue, v as ColumnarData } from '../engine-hbsb8GJm.cjs';
export { A as A11yConfig, a as ActiveRenderer, c as AreaGradientConfig, d as AreaSeriesConfig, B as BandScale, f as BarSeriesConfig, g as BaseSeriesConfig, i as BoxPlotDatumInput, j as BoxPlotOutlier, k as BoxPlotPrecomputedGroup, l as BoxPlotRawGroup, m as BoxPlotSeriesConfig, C as ChartConfig, p as ChartEngine, r as ChartSavedState, s as ChartSyncGroup, w as CompileOptions, x as CompiledBarRect, y as CompiledDataset, F as DataLabelConfig, G as DataLabelContext, H as DataPointObject, I as DataPointTuple, J as EndLabelItem, K as ExportImageOptions, L as ExportLayersSource, M as ExportLayout, N as ExportSVGOptions, Q as HistogramBinInput, T as HistogramSeriesConfig, W as ImageExportResult, X as InteractionMode, Y as ItemStyleOverride, Z as ItemStylerContext, _ as LegendSnapshot, $ as LineSeriesConfig, a0 as LinearScale, a1 as LogScale, a3 as Orientation, a4 as Padding, a5 as PlotClickEvent, a6 as PlotContextMenuEvent, a8 as PluginDrawContext, a9 as PointAnnotationConfig, aa as ReferenceBandAnnotation, ab as ReferenceBoxAnnotation, ac as ReferenceLineAnnotation, ad as RenderMetrics, ae as RendererMode, ag as ScaleTick, ah as ScaleType, ai as ScatterSeriesConfig, al as SeriesConfig, am as SeriesDataInput, an as SeriesStyleOverride, ao as SeriesType, aq as SmoothMethod, as as StateHistorySnapshot, at as StoreTopic, au as SymLogScale, av as SyncBrushPayload, aw as SyncGroupOptions, ax as SyncHoverPayload, ay as SyncParticipant, az as SyncViewportPayload, aA as TextAnnotationConfig, aC as TimeScale, aE as ViewportDomain, aF as ViewportSnapshot, aH as ZoomAxes, aI as ZoomPanConfig, aJ as coerceXValue, aK as compileDataset, aL as createScale, aM as createSyncGroup, aN as exportChartCSV, aO as exportChartImage, aP as exportChartSVG, aQ as formatNumericValue, aR as formatTimeAdaptive, aS as formatTimestampFull, aT as generateIntervalTicks, aU as niceDomain, aV as niceStep, aW as roundForAxisDomain, aX as triggerBrowserDownload } from '../engine-hbsb8GJm.cjs';

type RGBA = readonly [number, number, number, number];
declare const PALETTES: {
    /** Editorial print-calibrated ink palette (light paper) */
    readonly slate: readonly ["#1d5fa7", "#c83e32", "#1b7f5c", "#c67d14", "#6d489c", "#157a8c", "#b54a24", "#4a5568", "#2f855a", "#9b2c5c", "#3c5a99", "#8c6d1f"];
    /** Calibrated luminous inks for dark drafting surfaces */
    readonly 'slate-dark': readonly ["#5c9ce6", "#e86558", "#3fb88b", "#e6a43b", "#a782ec", "#43b8cc", "#e27d4b", "#9aa3b2", "#5cc98f", "#e06c9f", "#7a9be6", "#d6b85a"];
    readonly 'okabe-ito': readonly ["#0072B2", "#E69F00", "#009E73", "#D55E00", "#CC79A7", "#56B4E9", "#F0E442", "#111111"];
    readonly vibrant: readonly ["#1d4ed8", "#dc2626", "#047857", "#6d28d9", "#b45309", "#0e7490", "#be185d", "#4338ca", "#4d7c0f", "#c2410c"];
    readonly monochrome: readonly ["#111111", "#3f3f46", "#71717a", "#a1a1aa", "#d4d4d8", "#27272a"];
    /** Financial terminal high-legibility palette */
    readonly terminal: readonly ["#22d3ee", "#f59e0b", "#10b981", "#f43f5e", "#a78bfa", "#38bdf8", "#fb923c", "#94a3b8"];
    /** Broadsheet / Financial Times warm editorial ink palette */
    readonly broadsheet: readonly ["#990f3d", "#0f5499", "#0d7680", "#c86d1f", "#593380", "#2c7a4b", "#5e544b", "#b8422b"];
    /** Architectural cyanotype blueprint inks */
    readonly blueprint: readonly ["#7dd3fc", "#fde047", "#f8fafc", "#fda4af", "#86efac", "#c4b5fd"];
};
type PaletteName = keyof typeof PALETTES;
declare function hslToRgba(h: number, s: number, l: number, a?: number): RGBA;
declare function rgbaToCss(rgba: RGBA, alphaMultiplier?: number): string;
declare function rgbaToHex(rgba: RGBA): string;
/**
 * Fast, zero-dependency CSS color parser returning normalized [r, g, b, a] in 0..1.
 * Cached so parsing 10,000 series colors does near-zero work.
 */
declare function parseColor(input: string): RGBA;
/**
 * Returns a deterministic color for series index i.
 * Uses the theme palette for the first N series, then golden-angle HSL dispersion
 * tuned for editorial ink restraint across 10,000+ series.
 */
declare function getSeriesColor(index: number, palette?: readonly string[]): string;
declare function withAlpha(color: string, alpha: number): string;

/**
 * Default Swiss / Editorial Paper theme.
 * High data-ink ratio, archival paper ground, stark ink typography, hairline rules.
 */
declare const LIGHT_THEME: ChartTheme;
/**
 * Matte Drafting Charcoal theme.
 * Low-glare architectural charcoal ground, bone ink typography, subtle hairline rules.
 */
declare const DARK_THEME: ChartTheme;
/**
 * Financial Terminal theme.
 * Obsidian analytical surface with distinct plot ground and high-signal telemetry palette.
 */
declare const FINANCIAL_THEME: ChartTheme;
/**
 * Architectural Blueprint theme.
 * Deep Prussian drafting sheet with crisp technical cyan and chalk ink readouts.
 */
declare const BLUEPRINT_THEME: ChartTheme;
/**
 * Broadsheet / Editorial Newsprint theme.
 * Warm archival salmon-ivory stock with claret, Oxford blue, and pine ink.
 */
declare const WARM_THEME: ChartTheme;
/**
 * WCAG AAA High-Contrast Accessibility theme paired with Okabe-Ito colorblind-safe palette.
 */
declare const HIGH_CONTRAST_THEME: ChartTheme;
declare const THEMES: Record<BuiltinThemeName, ChartTheme>;
/**
 * Compose a custom Slate ChartTheme starting from any built-in preset or existing theme object.
 */
declare function createTheme(base: BuiltinThemeName | ChartTheme, overrides: Partial<ChartTheme>): ChartTheme;
declare function resolveTheme(input?: ThemeInput): ChartTheme;

/**
 * Find first index i in [0, len) where arr[i] >= target.
 */
declare function lowerBound(arr: NumericArray, target: number, len?: number): number;
/**
 * Find first index i in [0, len) where arr[i] > target.
 */
declare function upperBound(arr: NumericArray, target: number, len?: number): number;
/**
 * Slice a monotonic X array to the exact index range [start, end] (inclusive)
 * overlapping [minX, maxX], including 1 neighbor on each side so clipped line
 * segments connect cleanly across viewport edges.
 */
declare function sliceVisibleRange(xs: NumericArray, minX: number, maxX: number, len?: number): [number, number];
/**
 * M4 Pixel-Exact Decimation for monotonic X series.
 * Emits up to 4 points per pixel column (first, min, max, last) in sorted index order.
 * Guaranteed mathematically pixel-identical rendering on integer pixel grids while
 * collapsing millions of points into <= 4 * pixelWidth points!
 *
 * Accepts an optional `xTransform` for nonlinear X scales (`log` / `symlog`) so pixel
 * columns match transformed coordinates rather than linear data space.
 */
declare function decimateM4(xs: Float64Array, ys: Float64Array, startIdx: number, endIdx: number, pixelWidth: number, domainMinX: number, domainMaxX: number, xTransform?: (x: number) => number): Int32Array;
/**
 * Largest-Triangle-Three-Buckets (LTTB) downsampling for smooth perceptual preservation.
 * Preserves NaN/null gaps by segmenting finite runs and allocating budget proportionally.
 */
declare function decimateLTTB(xs: Float64Array, ys: Float64Array, startIdx: number, endIdx: number, threshold: number): Int32Array;
/**
 * R-7 linear interpolation quantile on a pre-sorted finite numeric array.
 */
declare function quantileSorted(sorted: Float64Array, p: number): number;
interface ComputeBoxPlotOptions {
    whiskerMode?: BoxPlotWhiskerMode;
    whiskerMultiplier?: number;
    whiskerPercentiles?: readonly [number, number];
    jitterOutliers?: boolean;
}
/**
 * Deterministic low-discrepancy jitter in [-1, 1] so outlier points never jump on re-render.
 */
declare function deterministicJitter(seed: number): number;
declare function computeBoxPlotStats(values: NumericArray, meta: readonly unknown[] | undefined, index: number, x: number, options?: ComputeBoxPlotOptions, category?: string, label?: string): BoxPlotComputed;
interface ComputeHistogramOptions {
    binMethod?: HistogramBinMethod;
    binCount?: number;
    binWidth?: number;
    binEdges?: readonly number[];
    normalization?: HistogramNormalization;
    valueRange?: readonly [number, number];
}
declare function computeHistogramEdges(samples: NumericArray, options?: ComputeHistogramOptions): number[];
declare function computeHistogramBinsFromEdges(values: NumericArray, edges: readonly number[], normalization?: HistogramNormalization): HistogramBin[];
/**
 * Compute stacked histogram bins sharing identical bin edges across a group of series,
 * supporting both absolute stacking and 100% normalized stacking.
 */
declare function applyStackedHistogramBins(groupBins: HistogramBin[][], stackNormalize?: StackNormalize): void;

interface PathSink {
    moveTo(x: number, y: number): void;
    lineTo(x: number, y: number): void;
    bezierCurveTo(cp1x: number, cp1y: number, cp2x: number, cp2y: number, x: number, y: number): void;
}
/**
 * Invert step curves when tracing the reversed lower boundary of a stacked/range area
 * so upper and lower step seams align identically.
 */
declare function reverseCurveType(curve: CurveType): CurveType;
/**
 * Shared publication-grade curve & spline generator driving BOTH Canvas 2D and SVG vector exports.
 * Supports:
 * - 'linear': exact polyline segments
 * - 'step-before' | 'step-after' | 'step-mid': discrete step interpolators
 * - 'monotone': Fritsch-Carlson overshoot-free monotone cubic Hermite spline
 * - 'natural': exact O(n) C² natural cubic spline (non-uniform X-aware Thomas solver)
 * - 'catmull-rom': centripetal Catmull-Rom spline (alpha=0.5 default, zero cusps/loops)
 * - 'cardinal': cardinal cubic Hermite spline with configurable tension [0..1]
 * - 'basis': endpoint-clamped uniform cubic B-spline (C² smooth, convex-hull bounded, zero overshoot)
 */
declare function traceCurvePath(sink: PathSink, pxs: Float64Array, pys: Float64Array, count: number, curve: CurveType, moveToFirst?: boolean, tension?: number): void;

/**
 * Zero-dependency Savitzky-Golay smoothing filter.
 * Fits a local polynomial of degree 2 or 3 over each sliding window — dramatically preserving
 * peak heights, peak widths, and inflection points compared to simple moving averages.
 * Handles NaN gaps cleanly and uses exact asymmetric polynomial fits at boundaries (no edge loss).
 */
declare function computeSavitzkyGolay(xs: NumericArray, ys: NumericArray, window?: number, polyOrder?: 2 | 3): {
    x: Float64Array;
    y: Float64Array;
};
/**
 * X-distance-aware Gaussian kernel regression smoother (Nadaraya-Watson estimator).
 * Respects uneven X spacing cleanly and preserves NaN gaps.
 */
declare function computeGaussianSmooth(xs: NumericArray, ys: NumericArray, bandwidth?: number): {
    x: Float64Array;
    y: Float64Array;
};
/**
 * Cleveland LOESS (Locally Estimated Scatterplot Smoothing) using tricube-weighted local linear regression.
 * Eliminates boundary bias common in kernel smoothers while tracking curved trends cleanly.
 * `bandwidth` is the neighborhood fraction in (0, 1] (default 0.25).
 */
declare function computeLoess(xs: NumericArray, ys: NumericArray, bandwidth?: number): {
    x: Float64Array;
    y: Float64Array;
};
/**
 * Resolve boolean | SmoothConfig and apply the configured smoothing filter to columnar (xs, ys).
 */
declare function resolveSmoothConfig(raw: boolean | SmoothConfig | undefined): SmoothConfig | null;
declare function applySeriesSmoothing(xs: Float64Array, ys: Float64Array, rawConfig: boolean | SmoothConfig | undefined): Float64Array | null;

/**
 * Compact CSR (Compressed Sparse Row) 2D Uniform Spatial Grid over typed arrays.
 * Partitions left and right Y-axis scatter clouds independently so dual-axis scales
 * never crush a narrow-range axis into a single grid row.
 */
declare class SpatialPointGrid {
    private readonly left;
    private readonly right;
    readonly count: number;
    constructor(seriesList: readonly CompiledSeries[], cols?: number, rows?: number);
    queryRect(minX: number, maxX: number, minY: number, maxY: number, visitor: (seriesIdx: number, pointIdx: number) => void, yAxisId?: 'left' | 'right'): void;
}
interface HitTestContext {
    series: readonly CompiledSeries[];
    xScale: Scale;
    yScale: Scale;
    yRightScale: Scale | null;
    plot: PlotRect;
    isHorizontal: boolean;
    categories: readonly string[];
    mode: TooltipMode;
    maxItems: number;
    maxRadiusPx?: number;
    scatterGrid: SpatialPointGrid | null;
}
interface HitTestResult {
    nearest: HoverItem | null;
    items: HoverItem[];
    totalMatched: number;
    elapsedMs: number;
}
declare function performHitTest(pointerX: number, pointerY: number, ctx: HitTestContext): HitTestResult;

interface LabelBox {
    x: number;
    y: number;
    width: number;
    height: number;
}
interface LabelPlaceOptions {
    /** 'dodge' nudges vertically to nearest open slot; 'hide' skips on collision; 'none' always places */
    mode?: 'dodge' | 'hide' | 'none';
    /** Constraining bounding box (typically plot rect or full chart canvas) */
    bounds?: LabelBox;
    /** Vertical nudge step in CSS px when dodging (defaults to box.height + 3) */
    stepY?: number;
    /** Maximum dodge offset attempts in each direction (default 8) */
    maxSteps?: number;
    /** Extra horizontal breathing clearance in CSS px (default 3) */
    padX?: number;
    /** Extra vertical breathing clearance in CSS px (default 2) */
    padY?: number;
}
interface LabelPlaceResult {
    x: number;
    y: number;
    placed: boolean;
    shifted: boolean;
}
/**
 * Per-frame zero-dependency AABB label collision solver shared across
 * series data labels, built-in/custom plugins, and foreground annotations.
 */
declare class LabelPlacer {
    private readonly placed;
    clear(): void;
    get boxes(): readonly LabelBox[];
    overlaps(box: LabelBox, padX?: number, padY?: number): boolean;
    /** Unconditionally reserve a bounding box (e.g. an axis title or pinned callout). */
    reserve(box: LabelBox): void;
    /**
     * Attempt to place a label box without overlapping any previously placed labels.
     * Supports 'dodge' (vertical relaxation within bounds), 'hide' (graceful omission), and 'none'.
     */
    place(box: LabelBox, options?: LabelPlaceOptions): LabelPlaceResult;
}
/**
 * Draws crisp text with a clean knockout halo in the surface ground color so gridlines,
 * dashed reference lines, and series strokes never slice through glyphs.
 */
declare function drawHaloText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, fillColor: string, haloColor: string, haloWidth?: number): void;
/**
 * Draws a crisp Swiss-editorial high-contrast label badge with a solid tooltip surface,
 * hairline border, left series accent bar, and maximum-contrast `theme.text` ink.
 */
declare function drawEditorialBadge(ctx: CanvasRenderingContext2D, text: string, bx: number, by: number, bw: number, bh: number, accentColor: string, theme: ChartTheme, dpr: number, textColor?: string): void;

interface CanvasBaseRenderParams {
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
    plotBorder?: boolean | {
        color?: string;
        width?: number;
    };
    annotations: readonly AnnotationConfig[];
    categories: readonly string[];
    series?: readonly CompiledSeries[];
    isHorizontal?: boolean;
    plugins?: readonly ChartPlugin[];
    title?: string;
    subtitle?: string;
    titleAlign?: 'left' | 'center' | 'right';
}
interface CanvasDataRenderParams extends CanvasBaseRenderParams {
    series: readonly CompiledSeries[];
    gpuSeriesMask: Uint8Array | null;
    isHorizontal: boolean;
    highlightedSeriesId: string | null;
    dimOpacity: number;
    plugins?: readonly ChartPlugin[];
}
interface InteractionOverlayParams {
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
    brushRect: {
        x0: number;
        y0: number;
        x1: number;
        y1: number;
    } | null;
    plugins?: readonly ChartPlugin[];
}
/**
 * Snap a coordinate to an exact physical device pixel boundary (for crisp rects/bars/text).
 */
declare function snapPixel(pos: number, dpr: number): number;
/**
 * Compute an exact integer device-pixel stroke width in CSS coordinates.
 */
declare function crispLineWidth(cssWidth: number, dpr: number): number;
/**
 * Snap a horizontal/vertical line center so odd device-pixel widths land on half-pixels
 * and even device-pixel widths land on integer pixels — razor sharp at 1x, 1.25x, 1.5x, 2x, 3x!
 */
declare function snapStroke(pos: number, dpr: number, cssLineWidth?: number): number;
declare function resolveScaleValue(value: XValue, scale: Scale, categories: readonly string[]): number;
declare function drawMarkerShape(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, shape?: ScatterShape): void;
interface ResolvedClampOutliersConfig {
    shape: ScatterShape;
    color?: string;
    strokeColor?: string;
    strokeWidth?: number;
    pointRadius?: number;
    inset: number;
}
declare function resolveClampOutliersConfig(raw: boolean | ClampOutliersConfig | undefined): ResolvedClampOutliersConfig | null;
interface ProjectedScatterPoint {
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
declare function projectScatterPoint(rawPx: number, rawPy: number, plot: PlotRect, clampCfg: ResolvedClampOutliersConfig | null): ProjectedScatterPoint;
/**
 * Layer 0: Background, Plot Fill, Behind-Data Reference Bands, Gridlines,
 * and `beforeData` Plugins (rendered behind both WebGL2 Layer 1 and Canvas 2D Layer 2).
 */
declare function renderBackgroundLayer(params: CanvasBaseRenderParams): void;
/**
 * Layer 2: Canvas 2D Data Series (all non-GPU series), Axes, Ticks, and Foreground Annotations.
 * Returns number of points/primitives drawn for telemetry.
 */
declare function renderCanvasDataAndAxesLayer(params: CanvasDataRenderParams): number;
/**
 * Layer 3: Ultra-fast Interaction Overlay (crosshairs, hovered series emphasis,
 * hovered point halos, selected points, and brush/marquee zoom box).
 * Redraws in < 0.3ms on mousemove WITHOUT touching the data layer!
 */
declare function renderInteractionOverlay(params: InteractionOverlayParams): void;

interface WebGLRenderParams {
    series: readonly CompiledSeries[];
    xScale: Scale;
    yScale: Scale;
    yRightScale: Scale | null;
    plot: PlotRect;
    width: number;
    height: number;
    dpr: number;
    deviceWidth?: number;
    deviceHeight?: number;
    highlightedSeriesId: string | null;
    dimOpacity: number;
    gpuSeriesMask: Uint8Array;
}
/**
 * Zero-dependency WebGL2 GPU renderer for tens of thousands of line series
 * and hundreds of thousands of scatter points at locked 60+ FPS.
 *
 * Key engineering techniques:
 * - Camera-relative Float64 -> Float32 normalization prevents jitter on 2026+ Unix ms timestamps
 * - WebGL2 primitive restart (0xFFFFFFFF) draws 10,000+ line series in ONE drawElements call
 * - 2D 1024xN Series Style Texture updates visibility/hover/dimming in <0.05ms without touching VBOs
 * - Instanced SDF scatter shader renders crisp anti-aliased shapes in ONE drawArraysInstanced call
 */
declare class WebGL2Renderer {
    readonly canvas: HTMLCanvasElement;
    readonly gl: WebGL2RenderingContext;
    private readonly lineProgram;
    private readonly scatterProgram;
    private readonly quadVbo;
    private readonly styleTex;
    private styleTexHeight;
    private styleData;
    private readonly lineUniforms;
    private readonly scatterUniforms;
    private baseOriginX;
    private baseSpanX;
    private baseOriginYL;
    private baseSpanYL;
    private baseOriginYR;
    private baseSpanYR;
    private uploadedScaleSignature;
    private lineLeft;
    private lineRight;
    private scatterLeft;
    private scatterRight;
    private geometryDirty;
    private lastUploadedSeriesRef;
    private lastDpr;
    private disposed;
    private contextLost;
    private readonly handleContextLost;
    private readonly handleContextRestored;
    static isSupported(): boolean;
    constructor(canvas: HTMLCanvasElement, onContextLost?: () => void);
    markGeometryDirty(): void;
    private uploadStyleTexture;
    private uploadGeometry;
    private buildLineGroup;
    private buildScatterGroup;
    render(params: WebGLRenderParams): number;
    dispose(): void;
}

interface LinearRegressionResult {
    slope: number;
    intercept: number;
    r: number;
    rSquared: number;
    stdError: number;
    n: number;
    predict(x: number): number;
}
/**
 * Ordinary Least Squares (OLS) linear regression over finite (x, y) pairs.
 */
declare function computeLinearRegression(xs: NumericArray, ys: NumericArray): LinearRegressionResult;
/**
 * Compute trailing or centered simple moving average in O(N) time using a sliding window,
 * returning columnar Float64Arrays ready to pass directly into `<LineSeries data={...} />`.
 */
declare function computeMovingAverage(xs: NumericArray, ys: NumericArray, windowSize: number, mode?: 'trailing' | 'centered'): ColumnarData;
interface LinearRegressionPluginOptions {
    id?: string;
    seriesId: string;
    color?: string;
    lineWidth?: number;
    lineDash?: readonly number[];
    /** Draw shaded +/- 1 residual standard error band */
    showErrorBand?: boolean;
    /** Render crisp OLS equation & R^2 badge in the top-right corner of the plot */
    showLabel?: boolean;
}
/**
 * Built-in ChartPlugin that fits an OLS regression trendline to a target series
 * and draws it cleanly on canvas (and inside high-DPI exports).
 * Memoizes the regression fit across pan/zoom frames when input buffers are unchanged.
 */
declare function createLinearRegressionPlugin(options: LinearRegressionPluginOptions): ChartPlugin;
interface ErrorBarDatum {
    x: number;
    yLow: number;
    yHigh: number;
}
interface ErrorBarsPluginOptions {
    id?: string;
    bars: readonly ErrorBarDatum[];
    yAxisId?: 'left' | 'right';
    color?: string;
    lineWidth?: number;
    capWidth?: number;
    opacity?: number;
}
/**
 * Built-in ChartPlugin drawing crisp DPR-snapped scientific error bars with horizontal end caps.
 */
declare function createErrorBarsPlugin(options: ErrorBarsPluginOptions): ChartPlugin;
interface ConfidenceBandPluginOptions {
    id?: string;
    x: NumericArray;
    lower: NumericArray;
    upper: NumericArray;
    yAxisId?: 'left' | 'right';
    color?: string;
    opacity?: number;
    strokeColor?: string;
}
/**
 * Built-in ChartPlugin rendering a shaded lower/upper confidence interval ribbon behind data marks.
 * Splits cleanly into separate ribbons across NaN/non-finite gaps.
 */
declare function createConfidenceBandPlugin(options: ConfidenceBandPluginOptions): ChartPlugin;
/**
 * Compute Exponential Moving Average (EMA) in O(N) time, returning columnar Float64Arrays.
 * Passing `span >= 1` computes standard smoothing factor `alpha = 2 / (span + 1)`;
 * passing `0 < span < 1` treats the parameter directly as `alpha`.
 */
declare function computeEMA(xs: NumericArray, ys: NumericArray, spanOrAlpha: number): ColumnarData;
interface RollingStatsResult {
    x: Float64Array;
    mean: Float64Array;
    std: Float64Array;
    lower: Float64Array;
    upper: Float64Array;
}
/**
 * Compute trailing rolling mean, standard deviation, and +/- sigma envelope bands
 * ready to pass into `<LineSeries />` and `createConfidenceBandPlugin()`.
 */
declare function computeRollingStats(xs: NumericArray, ys: NumericArray, windowSize: number, sigmaMultiplier?: number): RollingStatsResult;
interface MovingAveragePluginOptions {
    id?: string;
    seriesId: string;
    window: number;
    method?: 'sma' | 'ema';
    mode?: 'trailing' | 'centered';
    color?: string;
    lineWidth?: number;
    lineDash?: readonly number[];
    /** Optional direct end-of-line label (e.g. "EMA(12)") */
    label?: string;
}
/**
 * Built-in ChartPlugin that automatically computes and overlays an SMA or EMA trendline
 * for a target series (memoized across pan/zoom frames and rendered in high-DPI exports).
 */
declare function createMovingAveragePlugin(options: MovingAveragePluginOptions): ChartPlugin;
interface ThresholdHighlightPluginOptions {
    id?: string;
    seriesId: string;
    threshold: number;
    /** Shade excursions 'above' or 'below' the threshold (default 'above') */
    direction?: 'above' | 'below';
    color?: string;
    opacity?: number;
    showThresholdLine?: boolean;
    label?: string;
}
/**
 * Built-in ChartPlugin that fills excursions where a series crosses above or below a threshold
 * (ideal for SLA ceiling breaches, drawdown zones, or thermal excursions).
 */
declare function createThresholdHighlightPlugin(options: ThresholdHighlightPluginOptions): ChartPlugin;

export { AnnotationConfig, AxisConfig, BLUEPRINT_THEME, BoxPlotComputed, BoxPlotWhiskerMode, BuiltinThemeName, type CanvasBaseRenderParams, type CanvasDataRenderParams, ChartPlugin, ChartTheme, ClampOutliersConfig, ColumnarData, CompiledSeries, type ComputeBoxPlotOptions, type ComputeHistogramOptions, type ConfidenceBandPluginOptions, CrosshairConfig, CurveType, DARK_THEME, type ErrorBarDatum, type ErrorBarsPluginOptions, FINANCIAL_THEME, GridConfig, HIGH_CONTRAST_THEME, HistogramBin, HistogramBinMethod, HistogramNormalization, type HitTestContext, type HitTestResult, HoverItem, HoverState, type InteractionOverlayParams, LIGHT_THEME, type LabelBox, type LabelPlaceOptions, type LabelPlaceResult, LabelPlacer, type LinearRegressionPluginOptions, type LinearRegressionResult, type MovingAveragePluginOptions, NumericArray, PALETTES, type PaletteName, type PathSink, PlotRect, type ProjectedScatterPoint, type RGBA, type ResolvedClampOutliersConfig, type RollingStatsResult, Scale, ScatterShape, SelectionState, SmoothConfig, SpatialPointGrid, StackNormalize, THEMES, ThemeInput, type ThresholdHighlightPluginOptions, TooltipMode, WARM_THEME, WebGL2Renderer, type WebGLRenderParams, XValue, applySeriesSmoothing, applyStackedHistogramBins, computeBoxPlotStats, computeEMA, computeGaussianSmooth, computeHistogramBinsFromEdges, computeHistogramEdges, computeLinearRegression, computeLoess, computeMovingAverage, computeRollingStats, computeSavitzkyGolay, createConfidenceBandPlugin, createErrorBarsPlugin, createLinearRegressionPlugin, createMovingAveragePlugin, createTheme, createThresholdHighlightPlugin, crispLineWidth, decimateLTTB, decimateM4, deterministicJitter, drawEditorialBadge, drawHaloText, drawMarkerShape, getSeriesColor, hslToRgba, lowerBound, parseColor, performHitTest, projectScatterPoint, quantileSorted, renderBackgroundLayer, renderCanvasDataAndAxesLayer, renderInteractionOverlay, resolveClampOutliersConfig, resolveScaleValue, resolveSmoothConfig, resolveTheme, reverseCurveType, rgbaToCss, rgbaToHex, sliceVisibleRange, snapPixel, snapStroke, traceCurvePath, upperBound, withAlpha };
