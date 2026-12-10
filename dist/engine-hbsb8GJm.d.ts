type NumericArray = Float64Array | Float32Array | Int32Array | Uint32Array | number[];
type XValue = number | string | Date;
type ScaleType = 'linear' | 'log' | 'symlog' | 'time' | 'band';
type SeriesType = 'line' | 'scatter' | 'area' | 'bar' | 'histogram' | 'boxplot';
type CurveType = 'linear' | 'monotone' | 'natural' | 'catmull-rom' | 'cardinal' | 'basis' | 'step-before' | 'step-after' | 'step-mid';
type SmoothMethod = 'savitzky-golay' | 'gaussian' | 'loess' | 'sma' | 'ema';
interface SmoothConfig {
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
interface HistogramBinInput {
    x0: number;
    x1: number;
    count: number;
    density?: number;
    probability?: number;
    meta?: unknown;
}
type ScatterShape = 'circle' | 'square' | 'triangle' | 'diamond' | 'cross';
type Orientation = 'vertical' | 'horizontal';
type RendererMode = 'auto' | 'canvas' | 'webgl';
type ActiveRenderer = 'canvas' | 'webgl2' | 'hybrid';
type TooltipMode = 'nearest' | 'x' | 'point' | 'none';
type ZoomAxes = 'x' | 'y' | 'xy' | 'none';
type InteractionMode = 'pan' | 'brush-zoom' | 'brush-select';
type StackNormalize = 'none' | 'percent';
type HistogramBinMethod = 'auto' | 'sturges' | 'scott' | 'fd' | 'count' | 'width' | 'edges';
type HistogramNormalization = 'count' | 'density' | 'probability';
type BoxPlotWhiskerMode = 'tukey' | 'minmax' | 'percentile';
interface DataPointObject {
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
type DataPointTuple = readonly [XValue, number | null];
interface ColumnarData {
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
type SeriesDataInput = readonly DataPointObject[] | readonly DataPointTuple[] | ColumnarData;
interface BoxPlotRawGroup {
    /** Category label or numeric x position */
    x: XValue;
    /** Raw sample values to compute quartiles, whiskers, and outliers from */
    values: NumericArray;
    /** Optional per-sample metadata aligned with values */
    meta?: readonly unknown[];
    label?: string;
}
interface BoxPlotPrecomputedGroup {
    x: XValue;
    min: number;
    q1: number;
    median: number;
    q3: number;
    max: number;
    mean?: number;
    whiskerLow?: number;
    whiskerHigh?: number;
    outliers?: ReadonlyArray<number | {
        value: number;
        meta?: unknown;
    }>;
    count?: number;
    label?: string;
}
type BoxPlotDatumInput = BoxPlotRawGroup | BoxPlotPrecomputedGroup;
type BuiltinThemeName = 'light' | 'dark' | 'financial' | 'blueprint' | 'warm' | 'high-contrast';
interface DataLabelContext {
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
interface DataLabelConfig {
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
interface ItemStylerContext {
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
interface ItemStyleOverride {
    color?: string;
    opacity?: number;
    strokeColor?: string;
    strokeWidth?: number;
    pointRadius?: number;
    /** Optional per-point marker shape override (circle, square, triangle, diamond, cross) */
    shape?: ScatterShape;
}
interface AreaGradientConfig {
    fromOpacity?: number;
    toOpacity?: number;
    fromColor?: string;
    toColor?: string;
}
interface CrosshairConfig {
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
interface BaseSeriesConfig {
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
interface LineSeriesConfig extends BaseSeriesConfig {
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
interface AreaSeriesConfig extends BaseSeriesConfig {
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
interface ClampOutliersConfig {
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
interface ScatterSeriesConfig extends BaseSeriesConfig {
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
interface BarSeriesConfig extends BaseSeriesConfig {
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
interface HistogramSeriesConfig extends BaseSeriesConfig {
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
interface BoxPlotSeriesConfig extends BaseSeriesConfig {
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
type SeriesConfig = LineSeriesConfig | AreaSeriesConfig | ScatterSeriesConfig | BarSeriesConfig | HistogramSeriesConfig | BoxPlotSeriesConfig;
interface AxisConfig {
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
interface GridConfig {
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
interface Padding {
    top: number;
    right: number;
    bottom: number;
    left: number;
}
interface PlotRect {
    x: number;
    y: number;
    width: number;
    height: number;
}
interface ZoomPanConfig {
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
interface ReferenceLineAnnotation {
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
interface ReferenceBandAnnotation {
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
interface ReferenceBoxAnnotation {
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
interface PointAnnotationConfig {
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
interface TextAnnotationConfig {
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
type AnnotationConfig = ReferenceLineAnnotation | ReferenceBandAnnotation | ReferenceBoxAnnotation | PointAnnotationConfig | TextAnnotationConfig;
interface ChartTheme {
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
type ThemeInput = BuiltinThemeName | Partial<ChartTheme>;
interface ViewportDomain {
    x: [number, number];
    y: [number, number];
    yRight?: [number, number];
}
interface HistogramBin {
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
interface BoxPlotOutlier {
    value: number;
    index: number;
    jitterOffset: number;
    meta?: unknown;
}
interface BoxPlotComputed {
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
interface CompiledBarRect {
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
interface CompiledSeries {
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
interface HoverItem {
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
    bar?: {
        y0: number;
        y1: number;
        value: number;
        percent?: number;
    };
    bin?: HistogramBin;
    box?: BoxPlotComputed;
    outlier?: BoxPlotOutlier;
}
interface HoverState {
    active: boolean;
    pointer: {
        x: number;
        y: number;
    } | null;
    dataCoords: {
        x: number;
        y: number;
        yRight?: number;
    } | null;
    nearest: HoverItem | null;
    items: HoverItem[];
    totalMatched: number;
    pinned: boolean;
}
interface SelectionState {
    seriesIds: string[];
    points: Array<{
        seriesId: string;
        index: number;
        x: number;
        y: number;
        meta?: unknown;
    }>;
    brushRange: {
        x?: [number, number];
        y?: [number, number];
    } | null;
}
interface RenderMetrics {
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
interface SeriesStyleOverride {
    color?: string;
    opacity?: number;
    lineWidth?: number;
    name?: string;
}
interface ChartSavedState {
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
        points: Array<{
            seriesId: string;
            index: number;
        }>;
        brushRange?: {
            x?: [number, number];
            y?: [number, number];
        } | null;
    };
    options?: {
        renderer?: RendererMode;
        theme?: string;
    };
}
interface ExportImageOptions {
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
interface ExportSVGOptions {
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
interface EndLabelItem {
    anchorX: number;
    anchorY: number;
    text: string;
    accentColor: string;
    textColor?: string;
    fontSize?: number;
    fontWeight?: number | string;
    opacity?: number;
}
interface PluginDrawContext {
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
    dataToPixel(x: XValue, y: number, yAxisId?: 'left' | 'right'): {
        x: number;
        y: number;
    };
    pixelToData(px: number, py: number): {
        x: number;
        y: number;
        yRight?: number;
    };
    /** Place/register a label box in the shared per-frame collision solver */
    placeLabel(box: {
        x: number;
        y: number;
        width: number;
        height: number;
    }, options?: {
        mode?: 'dodge' | 'hide' | 'none';
        bounds?: {
            x: number;
            y: number;
            width: number;
            height: number;
        };
        stepY?: number;
    }): {
        x: number;
        y: number;
        placed: boolean;
        shifted: boolean;
    };
    /** Queue a direct right-edge endpoint label rendered unclipped with automatic vertical anti-overlap */
    queueEndLabel(item: EndLabelItem): void;
}
interface ChartPlugin {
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
    afterOverlay?(context: PluginDrawContext & {
        hover: HoverState;
        selection: SelectionState;
    }): void;
}
interface A11yConfig {
    /** Enable keyboard point cycling & ARIA live-region announcements (default true) */
    enabled?: boolean;
    /** Allow ArrowLeft/ArrowRight/PageUp/PageDown/Enter keyboard cycling through data points (default true) */
    keyboardNavigation?: boolean;
    /** Render individual Tab-focusable button elements for each visible datum (up to maxFocusablePoints; default false — uses WAI-ARIA roving navigation instead) */
    tabThroughPoints?: boolean;
    /** Maximum number of individual DOM focus buttons rendered when tabThroughPoints is true (default 200) */
    maxFocusablePoints?: number;
    /** Custom screen-reader label builder for each focused/tabbed data point */
    pointLabel?: (item: HoverItem, helpers: {
        formatX: (v: number) => string;
        formatY: (v: number) => string;
    }) => string;
}
interface ChartConfig {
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
    plotBorder?: boolean | {
        color?: string;
        width?: number;
    };
    /** High-performance dimming opacity for non-hovered series on legend/chart emphasis */
    dimOpacity?: number;
    /** Show crosshair line & optional axis coordinate badges on hover */
    crosshair?: boolean | CrosshairConfig;
    /** Keyboard point navigation & screen-reader accessibility options (enabled by default) */
    a11y?: boolean | A11yConfig;
}
type StoreTopic = 'data' | 'viewport' | 'hover' | 'selection' | 'legend' | 'annotations' | 'layout' | 'metrics' | 'state' | 'theme';

interface ScaleTick {
    value: number;
    label: string;
    position: number;
    major?: boolean;
}
interface Scale {
    readonly type: ScaleType;
    readonly domain: readonly [number, number];
    readonly range: readonly [number, number];
    /** Convert data value to pixel position */
    forward(value: number): number;
    /** Convert pixel position back to data value */
    invert(pixel: number): number;
    /** Generate nicely spaced ticks inside current domain */
    ticks(count?: number): ScaleTick[];
    /** Format a single value with the scale's default formatter */
    format(value: number): string;
    /** Return a new scale with updated domain */
    withDomain(domain: readonly [number, number]): Scale;
    /** Return a new scale with updated range */
    withRange(range: readonly [number, number]): Scale;
    /** Category label lookup for band scales */
    readonly categories?: readonly string[];
    /** Bandwidth in pixels for band scales */
    bandwidth?: () => number;
}
/**
 * Compute Heckbert / Wilkinson nice step size for human-readable ticks.
 */
declare function niceStep(span: number, targetCount: number): number;
declare function generateIntervalTicks(scale: Scale, step: number, maxTicks?: number): ScaleTick[];
declare function niceDomain(d0: number, d1: number, count?: number): [number, number];
declare function roundForAxisDomain(value: number, domain: readonly [number, number]): number;
declare function formatNumericValue(value: number, step?: number): string;
declare class LinearScale implements Scale {
    readonly type: ScaleType;
    readonly domain: readonly [number, number];
    readonly range: readonly [number, number];
    private readonly dSpan;
    private readonly rSpan;
    constructor(domain: readonly [number, number], range: readonly [number, number]);
    forward(value: number): number;
    invert(pixel: number): number;
    ticks(count?: number): ScaleTick[];
    format(value: number): string;
    withDomain(domain: readonly [number, number]): LinearScale;
    withRange(range: readonly [number, number]): LinearScale;
}
declare class LogScale implements Scale {
    readonly type: ScaleType;
    readonly domain: readonly [number, number];
    readonly range: readonly [number, number];
    readonly base: number;
    private readonly logBase;
    private readonly l0;
    private readonly lSpan;
    private readonly rSpan;
    constructor(domain: readonly [number, number], range: readonly [number, number], base?: number);
    forward(value: number): number;
    invert(pixel: number): number;
    ticks(count?: number): ScaleTick[];
    format(value: number): string;
    withDomain(domain: readonly [number, number]): LogScale;
    withRange(range: readonly [number, number]): LogScale;
}
declare class SymLogScale implements Scale {
    readonly type: ScaleType;
    readonly domain: readonly [number, number];
    readonly range: readonly [number, number];
    readonly constant: number;
    private readonly t0;
    private readonly tSpan;
    private readonly rSpan;
    constructor(domain: readonly [number, number], range: readonly [number, number], constant?: number);
    private transform;
    private untransform;
    forward(value: number): number;
    invert(pixel: number): number;
    ticks(count?: number): ScaleTick[];
    format(value: number): string;
    withDomain(domain: readonly [number, number]): SymLogScale;
    withRange(range: readonly [number, number]): SymLogScale;
}
type TimeUnit = 'ms' | 'sec' | 'min' | 'hour' | 'day' | 'week' | 'month' | 'year';
declare function formatTimeAdaptive(ts: number, unit: TimeUnit, utc: boolean): string;
declare function formatTimestampFull(ts: number, utc?: boolean): string;
declare class TimeScale implements Scale {
    readonly type: ScaleType;
    readonly domain: readonly [number, number];
    readonly range: readonly [number, number];
    readonly timezone: 'utc' | 'local';
    private readonly dSpan;
    private readonly rSpan;
    constructor(domain: readonly [number, number], range: readonly [number, number], timezone?: 'utc' | 'local');
    forward(value: number): number;
    invert(pixel: number): number;
    ticks(count?: number): ScaleTick[];
    format(value: number): string;
    withDomain(domain: readonly [number, number]): TimeScale;
    withRange(range: readonly [number, number]): TimeScale;
}
/**
 * Continuous-indexed BandScale so categorical bar charts and box plots
 * seamlessly support smooth zooming and panning across categories!
 * Category i sits centered at numeric coordinate i, spanning [i - 0.5, i + 0.5].
 */
declare class BandScale implements Scale {
    readonly type: ScaleType;
    readonly domain: readonly [number, number];
    readonly range: readonly [number, number];
    readonly categories: readonly string[];
    readonly paddingInner: number;
    private readonly dSpan;
    private readonly rSpan;
    constructor(categories: readonly string[], range: readonly [number, number], options?: {
        domain?: readonly [number, number];
        paddingInner?: number;
        paddingOuter?: number;
    });
    forward(value: number): number;
    invert(pixel: number): number;
    bandwidth(): number;
    ticks(count?: number): ScaleTick[];
    format(value: number): string;
    withDomain(domain: readonly [number, number]): BandScale;
    withRange(range: readonly [number, number]): BandScale;
}
declare function createScale(type: ScaleType, domain: readonly [number, number], range: readonly [number, number], options?: {
    timezone?: 'utc' | 'local';
    logBase?: number;
    symlogConstant?: number;
    categories?: readonly string[];
    paddingInner?: number;
    paddingOuter?: number;
}): Scale;

interface CompiledDataset {
    series: CompiledSeries[];
    categories: string[];
    xScaleType: ScaleType;
    yScaleType: ScaleType;
    yRightScaleType: ScaleType;
    hasRightAxis: boolean;
    isHorizontal: boolean;
    dataDomain: ViewportDomain;
    totalPoints: number;
    compileMs: number;
}
declare function coerceXValue(x: XValue, categoryMap: Map<string, number>, categories: string[], treatAsTime: boolean): {
    numeric: number;
    category?: string;
};
interface CompileOptions {
    series: readonly SeriesConfig[];
    theme: ChartTheme;
    xAxis?: AxisConfig;
    yAxis?: AxisConfig;
    yAxisRight?: AxisConfig;
    annotations?: readonly AnnotationConfig[];
    visibility?: Readonly<Record<string, boolean>>;
    soloSeriesId?: string | null;
    seriesOverrides?: Record<string, SeriesStyleOverride>;
}
/**
 * Compile all raw SeriesConfig definitions into normalized, columnar CompiledSeries,
 * executing histogram binning, stacked histograms, box plot statistics, bar grouping/stacking,
 * area stacking, and domain computation in a single clean pass.
 */
declare function compileDataset(options: CompileOptions): CompiledDataset;

interface ImageExportResult {
    dataUrl: string;
    blob: Blob | null;
    width: number;
    height: number;
    pixelWidth: number;
    pixelHeight: number;
    pixelRatio: number;
}
interface ExportLayout {
    width: number;
    height: number;
    plot: PlotRect;
    xScale: Scale;
    yScale: Scale;
    yRightScale: Scale | null;
}
interface ExportLayersSource {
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
    plotBorder?: boolean | {
        color?: string;
        width?: number;
    };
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
    renderWebGLAtResolution(layout: ExportLayout, dpr: number): {
        canvas: HTMLCanvasElement;
        restore: () => void;
    } | null;
}
declare function triggerBrowserDownload(blobOrUrl: Blob | string, filename: string): void;
/**
 * Native high-DPI raster export (`png`, `jpeg`, `webp`).
 * Renders ALL vector marks, gridlines, axes, typography, annotations, plugins,
 * and WebGL2 GPU geometry natively at exact `exportWidth * pixelRatio` x `exportHeight * pixelRatio`
 * — ZERO screen-bitmap upscaling blur even for giant 3x/4x print-resolution exports!
 */
declare function exportChartImage(source: ExportLayersSource, options?: ExportImageOptions): Promise<ImageExportResult>;
/**
 * Generates publication-grade crisp vector SVG with shape-rendering="crispEdges" on hairlines & bars,
 * geometricPrecision text, zIndex ordering, curves, dashes, dual Y-axes, all annotation types,
 * stacked areas, scatter shapes/sizes/colors, notched box plots with outliers, masthead, legend, and footer.
 */
declare function exportChartSVG(source: ExportLayersSource, options?: ExportSVGOptions): string;
/**
 * Exports visible series (or computed histogram bins / box plot stats) to CSV text.
 * Uses specialized schemas for pure BoxPlot / Histogram charts and a unified XY schema
 * for mixed-type charts so no visible series is ever silently dropped.
 */
declare function exportChartCSV(series: readonly CompiledSeries[], categories: readonly string[]): string;

interface SyncHoverPayload {
    sourceId: string;
    active: boolean;
    dataX: number | null;
    dataY: number | null;
}
interface SyncViewportPayload {
    sourceId: string;
    domain: Partial<ViewportDomain>;
    isZoomed: boolean;
}
interface SyncBrushPayload {
    sourceId: string;
    range: {
        x?: [number, number];
        y?: [number, number];
    } | null;
}
interface SyncParticipant {
    readonly id: string;
    onSyncHover(payload: SyncHoverPayload): void;
    onSyncViewport(payload: SyncViewportPayload): void;
    onSyncBrush(payload: SyncBrushPayload): void;
}
interface SyncGroupOptions {
    syncHover?: boolean;
    syncZoomPan?: 'x' | 'y' | 'xy' | false;
    syncBrush?: boolean;
}
/**
 * Links multiple Slate charts for synchronized crosshairs/tooltips,
 * synchronized zoom & pan viewports, and synchronized brush selections.
 */
declare class ChartSyncGroup {
    readonly options: Required<SyncGroupOptions>;
    private readonly participants;
    private broadcasting;
    constructor(options?: SyncGroupOptions);
    join(participant: SyncParticipant): () => void;
    emitHover(payload: SyncHoverPayload): void;
    emitViewport(payload: SyncViewportPayload): void;
    emitBrush(payload: SyncBrushPayload): void;
}
declare function createSyncGroup(options?: SyncGroupOptions): ChartSyncGroup;

interface LegendSnapshot {
    items: ReadonlyArray<{
        id: string;
        name: string;
        color: string;
        type: CompiledSeries['type'];
        visible: boolean;
        solo: boolean;
        highlighted: boolean;
        pointCount: number;
        showInLegend: boolean;
    }>;
    hiddenIds: ReadonlySet<string>;
    soloSeriesId: string | null;
    highlightedSeriesId: string | null;
    totalCount: number;
    visibleCount: number;
}
interface ViewportSnapshot {
    domain: ViewportDomain;
    dataDomain: ViewportDomain;
    isZoomed: boolean;
    plot: PlotRect;
    width: number;
    height: number;
    interactionMode: InteractionMode;
}
interface StateHistorySnapshot {
    canUndo: boolean;
    canRedo: boolean;
    version: number;
}
interface PlotClickEvent {
    pointer: {
        x: number;
        y: number;
    };
    dataCoords: {
        x: number;
        y: number;
        yRight?: number;
    };
    nearest: HoverState['nearest'];
    items: HoverState['items'];
    shiftKey: boolean;
    altKey: boolean;
}
interface PlotContextMenuEvent {
    clientX: number;
    clientY: number;
    pointer: {
        x: number;
        y: number;
    };
    inPlot: boolean;
    dataCoords: {
        x: number;
        y: number;
        yRight?: number;
    };
    nearest: HoverState['nearest'];
    items: HoverState['items'];
    shiftKey: boolean;
    altKey: boolean;
    ctrlKey: boolean;
    metaKey: boolean;
}
/**
 * Pure TypeScript, zero-dependency core engine for Slate charts.
 *
 * Manages:
 * - Columnar data compilation & caching
 * - Multi-layer Canvas 2D + WebGL2 hybrid rendering
 * - Sub-millisecond spatial hit-testing (CSR grid + bbox/binary search)
 * - Zoom, pan (with inertia), marquee zoom, brush selection, touch & keyboard controls
 * - Fine-grained topic subscriptions for zero-waste React reactivity (useSyncExternalStore)
 * - Serializable saved state & Undo/Redo history
 * - High-DPI PNG/JPEG/WebP, SVG, and CSV export
 * - Cross-chart synchronization groups
 */
declare class ChartEngine {
    readonly id: string;
    private config;
    private theme;
    private rendererMode;
    private declarativeSeries;
    private declarativeSeriesCounter;
    private declarativeAxes;
    private declarativeAnnotations;
    private registeredPlugins;
    private pluginCounter;
    private streamedBuffers;
    private visibility;
    private soloSeriesId;
    private seriesOverrides;
    private imperativeAnnotations;
    private zoomedDomain;
    private interactionMode;
    private historyStack;
    private historyIndex;
    private historyVersion;
    private dataset;
    private scatterGrid;
    private gpuSeriesMask;
    private activeRenderer;
    private webglSupported;
    private width;
    private height;
    private dpr;
    private deviceWidth;
    private deviceHeight;
    private plot;
    private xScale;
    private yScale;
    private yRightScale;
    private hover;
    private selection;
    private highlightedSeriesId;
    private keyboardFocus;
    private brushRect;
    private container;
    private bgCanvas;
    private webglCanvas;
    private dataCanvas;
    private overlayCanvas;
    private webglRenderer;
    private detachListeners;
    private dirtyBase;
    private dirtyData;
    private dirtyOverlay;
    private rafId;
    private inertiaRafId;
    private wheelCommitTimer;
    private pendingCompile;
    private pendingCompileScheduled;
    private disposed;
    private syncUnsubscribe;
    private syncGroup;
    private metrics;
    private frameTimestamps;
    private lastMetricsEmitTime;
    private clickListeners;
    private contextMenuListeners;
    private listeners;
    private cachedViewportSnap;
    private cachedLegendSnap;
    private cachedAnnotationsSnap;
    private cachedHistorySnap;
    constructor(initialConfig?: ChartConfig);
    subscribe(topic: StoreTopic, listener: () => void): () => void;
    onPlotClick(listener: (event: PlotClickEvent) => void): () => void;
    onContextMenu(listener: (event: PlotContextMenuEvent) => void): () => void;
    private emit;
    getViewportSnapshot: () => ViewportSnapshot;
    getHoverSnapshot: () => HoverState;
    getSelectionSnapshot: () => SelectionState;
    getMetricsSnapshot: () => RenderMetrics;
    getLegendSnapshot: () => LegendSnapshot;
    getAnnotationsSnapshot: () => readonly AnnotationConfig[];
    getHistorySnapshot: () => StateHistorySnapshot;
    getTheme: () => ChartTheme;
    getConfig(): ChartConfig;
    getCompiledDataset(): CompiledDataset;
    getScales(): {
        x: Scale;
        y: Scale;
        yRight: Scale | null;
    };
    getAxesConfig(): {
        x?: AxisConfig;
        y?: AxisConfig;
        yRight?: AxisConfig;
    };
    getPlotRect(): PlotRect;
    dataToPixel(x: number | string | Date, y: number, yAxisId?: 'left' | 'right'): {
        x: number;
        y: number;
    };
    pixelToData(px: number, py: number): {
        x: number;
        y: number;
        yRight?: number;
    };
    updateConfig(nextConfig: ChartConfig): void;
    /**
     * Register a custom Canvas 2D plugin (runs in live render AND high-DPI image export).
     */
    use(plugin: ChartPlugin): () => void;
    private getEffectivePlugins;
    /**
     * High-frequency incremental streaming API.
     * Appends 1 or N points directly into growable columnar Float64Array buffers
     * with optional rolling window (`maxPoints`) and smooth live `autoFollow` scrolling —
     * zero React reconciliations per tick, and streamed points survive subsequent legend/theme recompiles!
     */
    appendPoints(seriesId: string, xValues: number | readonly number[] | Float64Array, yValues: number | readonly number[] | Float64Array, options?: {
        maxPoints?: number;
        autoFollow?: boolean;
    }): void;
    /**
     * Imperatively replace data for a single series without recreating React props.
     */
    updateSeriesData(seriesId: string, nextData: SeriesDataInput): void;
    /**
     * Zoom smoothly to the bounding extent of a single series.
     */
    zoomToSeries(seriesId: string, padRatio?: number): void;
    /**
     * Return the visible data slice (x, y) for a series within the current viewport.
     */
    getVisibleData(seriesId: string): {
        x: Float64Array;
        y: Float64Array;
        startIndex: number;
        endIndex: number;
    } | null;
    private scheduleDeclarativeCompile;
    private flushPendingCompile;
    upsertDeclarativeSeries(id: string, cfg: SeriesConfig): void;
    removeDeclarativeSeries(id: string): void;
    registerDeclarativeSeries(id: string, cfg: SeriesConfig): () => void;
    registerDeclarativeAxis(slot: 'x' | 'y' | 'yRight', cfg: AxisConfig | undefined): void;
    private isDomainAnnotation;
    private hasDomainAnnotations;
    private isOutsideGutterAnnotation;
    private hasOutsideGutterAnnotations;
    private getRawAnnotations;
    private getEffectiveVisibilityMap;
    private buildCompleteVisibilityMap;
    upsertDeclarativeAnnotation(id: string, ann: AnnotationConfig): void;
    removeDeclarativeAnnotation(id: string): void;
    registerDeclarativeAnnotation(id: string, ann: AnnotationConfig): () => void;
    private getMergedSeriesConfigs;
    private getEffectiveAxis;
    private runCompile;
    private computeGpuRouting;
    private isWebGLEligibleSeries;
    private recomputeDataDomainFromSeries;
    private recompileAndRender;
    private shouldDrawCanvasTitle;
    private getCanvasTitleHeight;
    private computePlotRectForSize;
    private computeLayout;
    private getActiveDomain;
    private buildScalesForPlot;
    private rebuildScales;
    resize(width: number, height: number, dpr?: number, exactDeviceSize?: {
        width: number;
        height: number;
    }): void;
    mount(container: HTMLElement, canvases: {
        bg: HTMLCanvasElement;
        webgl: HTMLCanvasElement;
        data: HTMLCanvasElement;
        overlay: HTMLCanvasElement;
    }): () => void;
    revive(): void;
    unmount(): void;
    dispose(): void;
    private scheduleRender;
    private prepareCanvas2D;
    renderNow(): void;
    private recordFrameMetrics;
    private getZoomConfig;
    setInteractionMode(mode: InteractionMode): void;
    private scheduleWheelHistoryCommit;
    zoomBy(factor: number, anchorPx?: {
        x: number;
        y: number;
    }, commitHistory?: boolean): void;
    zoomIn(factor?: number): void;
    zoomOut(factor?: number): void;
    zoomTo(domain: Partial<ViewportDomain>, commitHistory?: boolean): void;
    panByPixels(dxPx: number, dyPx: number, commitHistory?: boolean): void;
    resetZoom(commitHistory?: boolean): void;
    private clampDomainRange;
    private autoFitYForXWindow;
    private setViewportDomain;
    private stopInertia;
    private attachInputListeners;
    getA11yConfig(): {
        enabled: boolean;
        keyboardNavigation: boolean;
        tabThroughPoints: boolean;
        maxFocusablePoints: number;
        pointLabel?: A11yConfig['pointLabel'];
    };
    private getNavigableSeries;
    private buildHoverItemForPoint;
    private getOrderedNavIndices;
    /** Programmatically focus/hover a specific data point (used by keyboard navigation & a11y DOM buttons). */
    focusPoint(seriesId: string, pointIndex: number): HoverItem | null;
    /** Step roving keyboard focus by `deltaPoint` within the active series or `deltaSeries` across visible series. */
    stepKeyboardFocus(deltaPoint: number, deltaSeries?: number): HoverItem | null;
    /** Jump keyboard focus to the first or last point in the active (or first visible) series. */
    focusEdgePoint(edge: 'first' | 'last'): HoverItem | null;
    /** Select the currently keyboard-focused/hovered point and emit `onPlotClick`. */
    activateFocusedPoint(shiftKey?: boolean): void;
    /** Returns up to `maxPoints` focusable points in reading order for optional DOM Tab-navigation (`a11y.tabThroughPoints`). */
    getA11yPoints(maxPoints?: number): HoverItem[];
    /** Formats a screen-reader label for a hovered or focused datum. */
    formatA11yPointLabel(item: HoverItem): string;
    updateHoverAtPixel(px: number, py: number, fromSync?: boolean): void;
    clearHover(fromSync?: boolean): void;
    pinTooltip(): void;
    unpinTooltip(): void;
    togglePinTooltip(): void;
    selectPoint(point: {
        seriesId: string;
        index: number;
        x: number;
        y: number;
        meta?: unknown;
    }, append?: boolean): void;
    selectSeries(seriesId: string, append?: boolean): void;
    setBrushSelection(range: {
        x?: [number, number];
        y?: [number, number];
    } | null, fromSync?: boolean): void;
    clearSelection(): void;
    /**
     * Fast-path visibility update: when no series requires stack/group recomputation,
     * updates `CompiledSeries.visible` in place and lets WebGL2 refresh ONLY its
     * 40 KB style texture (< 0.05 ms) without touching vertex buffers or recompiling!
     */
    private applyVisibilityUpdate;
    toggleSeries(seriesId: string): void;
    setSeriesVisible(seriesId: string, visible: boolean): void;
    soloSeries(seriesId: string | null): void;
    showAllSeries(): void;
    hideAllSeries(): void;
    highlightSeries(seriesId: string | null): void;
    setSeriesOverride(seriesId: string, override: SeriesStyleOverride | null): void;
    private finishAnnotationMutation;
    addAnnotation(annotation: AnnotationConfig): void;
    updateAnnotation(id: string, patch: Partial<AnnotationConfig>): void;
    removeAnnotation(id: string): void;
    setAnnotations(annotations: readonly AnnotationConfig[]): void;
    clearAnnotations(): void;
    exportState(): ChartSavedState;
    exportStateJSON(pretty?: boolean): string;
    importState(state: Partial<ChartSavedState>, recordHistory?: boolean): void;
    importStateJSON(json: string): boolean;
    resetState(): void;
    private applySavedStateInternal;
    private pushHistorySnapshot;
    undo(): boolean;
    redo(): boolean;
    attachSyncGroup(group: ChartSyncGroup): () => void;
    detachSyncGroup(): void;
    private getExportSource;
    exportImage(options?: ExportImageOptions): Promise<ImageExportResult>;
    downloadImage(filename?: string, options?: ExportImageOptions): Promise<void>;
    exportSVG(options?: ExportSVGOptions): string;
    downloadSVG(filename?: string, options?: ExportSVGOptions): void;
    exportCSV(): string;
    downloadCSV(filename?: string): void;
    getContainerElement(): HTMLElement | null;
}

export { type LineSeriesConfig as $, type A11yConfig as A, BandScale as B, type ChartConfig as C, type CrosshairConfig as D, type CurveType as E, type DataLabelConfig as F, type DataLabelContext as G, type DataPointObject as H, type DataPointTuple as I, type EndLabelItem as J, type ExportImageOptions as K, type ExportLayersSource as L, type ExportLayout as M, type ExportSVGOptions as N, type GridConfig as O, type HistogramBin as P, type HistogramBinInput as Q, type HistogramBinMethod as R, type HistogramNormalization as S, type HistogramSeriesConfig as T, type HoverItem as U, type HoverState as V, type ImageExportResult as W, type InteractionMode as X, type ItemStyleOverride as Y, type ItemStylerContext as Z, type LegendSnapshot as _, type ActiveRenderer as a, LinearScale as a0, LogScale as a1, type NumericArray as a2, type Orientation as a3, type Padding as a4, type PlotClickEvent as a5, type PlotContextMenuEvent as a6, type PlotRect as a7, type PluginDrawContext as a8, type PointAnnotationConfig as a9, type TextAnnotationConfig as aA, type ThemeInput as aB, TimeScale as aC, type TooltipMode as aD, type ViewportDomain as aE, type ViewportSnapshot as aF, type XValue as aG, type ZoomAxes as aH, type ZoomPanConfig as aI, coerceXValue as aJ, compileDataset as aK, createScale as aL, createSyncGroup as aM, exportChartCSV as aN, exportChartImage as aO, exportChartSVG as aP, formatNumericValue as aQ, formatTimeAdaptive as aR, formatTimestampFull as aS, generateIntervalTicks as aT, niceDomain as aU, niceStep as aV, roundForAxisDomain as aW, triggerBrowserDownload as aX, type ReferenceBandAnnotation as aa, type ReferenceBoxAnnotation as ab, type ReferenceLineAnnotation as ac, type RenderMetrics as ad, type RendererMode as ae, type Scale as af, type ScaleTick as ag, type ScaleType as ah, type ScatterSeriesConfig as ai, type ScatterShape as aj, type SelectionState as ak, type SeriesConfig as al, type SeriesDataInput as am, type SeriesStyleOverride as an, type SeriesType as ao, type SmoothConfig as ap, type SmoothMethod as aq, type StackNormalize as ar, type StateHistorySnapshot as as, type StoreTopic as at, SymLogScale as au, type SyncBrushPayload as av, type SyncGroupOptions as aw, type SyncHoverPayload as ax, type SyncParticipant as ay, type SyncViewportPayload as az, type AnnotationConfig as b, type AreaGradientConfig as c, type AreaSeriesConfig as d, type AxisConfig as e, type BarSeriesConfig as f, type BaseSeriesConfig as g, type BoxPlotComputed as h, type BoxPlotDatumInput as i, type BoxPlotOutlier as j, type BoxPlotPrecomputedGroup as k, type BoxPlotRawGroup as l, type BoxPlotSeriesConfig as m, type BoxPlotWhiskerMode as n, type BuiltinThemeName as o, ChartEngine as p, type ChartPlugin as q, type ChartSavedState as r, ChartSyncGroup as s, type ChartTheme as t, type ClampOutliersConfig as u, type ColumnarData as v, type CompileOptions as w, type CompiledBarRect as x, type CompiledDataset as y, type CompiledSeries as z };
