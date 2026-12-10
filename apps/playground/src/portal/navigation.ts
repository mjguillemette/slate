export type PageId =
  | 'overview'
  | 'getting-started'
  | 'gallery'
  | 'charts/line'
  | 'charts/area'
  | 'charts/scatter'
  | 'charts/bar'
  | 'charts/histogram'
  | 'charts/boxplot'
  | 'charts/time-series'
  | 'charts/dual-axis'
  | 'data/formats-and-scales'
  | 'interactivity/zoom-pan'
  | 'interactivity/tooltips-crosshair'
  | 'interactivity/legends'
  | 'interactivity/annotations'
  | 'interactivity/state-history'
  | 'customization/theming'
  | 'customization/plugins'
  | 'customization/streaming'
  | 'customization/export'
  | 'performance/stress-lab'
  | 'api-reference';

export type NavGroupId =
  | 'Getting Started'
  | 'Chart Types'
  | 'Data & Axes'
  | 'Interactivity'
  | 'Customization'
  | 'Engineering';

export interface TocHeading {
  id: string;
  label: string;
}

export interface PageMeta {
  id: PageId;
  group: NavGroupId;
  title: string;
  shortTitle: string;
  description: string;
  badge?: 'GPU' | 'API';
  keywords: string[];
  headings: TocHeading[];
}

export const NAV_GROUPS: readonly NavGroupId[] = [
  'Getting Started',
  'Chart Types',
  'Data & Axes',
  'Interactivity',
  'Customization',
  'Engineering',
];

export const DOC_PAGES: readonly PageMeta[] = [
  {
    id: 'overview',
    group: 'Getting Started',
    title: 'Slate Documentation',
    shortTitle: 'Overview',
    description:
      'Zero-dependency React charting engineered for editorial clarity and 10,000+ series WebGL2 throughput.',
    keywords: ['slate', 'home', 'intro', 'overview', 'architecture', 'quick start', 'editorial'],
    headings: [
      { id: 'quick-demo', label: 'Live Interactive Showcase' },
      { id: 'pillars', label: 'Core Engineering Pillars' },
      { id: 'chart-matrix', label: 'Chart Types & Capabilities' },
      { id: 'whats-new', label: 'Customization Highlights' },
    ],
  },
  {
    id: 'getting-started',
    group: 'Getting Started',
    title: 'Installation & Dual API',
    shortTitle: 'Installation & Dual API',
    description:
      'Package entrypoints, JSX declarative composition vs. high-throughput columnar props, SSR, and React 19 StrictMode.',
    keywords: ['install', 'npm', 'pnpm', 'jsx', 'columnar', 'dual api', 'ssr', 'strictmode', 'entrypoints'],
    headings: [
      { id: 'install', label: 'Installation & Entrypoints' },
      { id: 'declarative', label: 'Declarative JSX Composition' },
      { id: 'direct-prop', label: 'Direct Series Prop (Zero Fibers)' },
      { id: 'provider-split', label: 'ChartProvider Layout Composition' },
      { id: 'ssr', label: 'SSR, StrictMode & Lifecycle' },
    ],
  },
  {
    id: 'gallery',
    group: 'Getting Started',
    title: 'Chart & Feature Gallery',
    shortTitle: 'Chart Gallery',
    description:
      'Visual interactive directory of every Slate chart type, statistical plot, custom overlay, and visual theme.',
    keywords: ['gallery', 'examples', 'demos', 'catalog', 'showcase', 'samples'],
    headings: [
      { id: 'gallery-core', label: 'Core Cartesian Charts' },
      { id: 'gallery-stats', label: 'Statistical & Distribution Plots' },
      { id: 'gallery-advanced', label: 'Time Series, Plugins & Themes' },
    ],
  },
  {
    id: 'charts/line',
    group: 'Chart Types',
    title: 'Line Charts',
    shortTitle: 'Line',
    description:
      'Monotone cubic, linear, and step curves with gap handling, dashed styles, hollow/shaped markers, data labels, and M4/LTTB decimation.',
    keywords: ['line', 'LineSeries', 'curve', 'monotone', 'step-before', 'step-after', 'step-mid', 'connectNulls', 'lineDash', 'markers', 'dataLabels', 'decimation', 'm4', 'lttb'],
    headings: [
      { id: 'line-interactive', label: 'Interactive Line Workbench' },
      { id: 'line-markers', label: 'Hollow Markers & Direct End Labels' },
      { id: 'line-gaps', label: 'Missing Values & Step Interpolation' },
      { id: 'line-api', label: 'LineSeries API Reference' },
    ],
  },
  {
    id: 'charts/area',
    group: 'Chart Types',
    title: 'Area & Stacked Area Charts',
    shortTitle: 'Area & Stacked Area',
    description:
      'Gradient fills, custom baselines, stacked volume composition, and 100% proportional share with dynamic legend re-stacking.',
    keywords: ['area', 'AreaSeries', 'stacked', 'percent', '100%', 'gradient', 'baseline', 'fillOpacity', 'stackGroup', 'stackNormalize'],
    headings: [
      { id: 'area-stacked', label: 'Stacked & 100% Normalized Area' },
      { id: 'area-gradient', label: 'Custom Gradients, Baselines & Markers' },
      { id: 'area-api', label: 'AreaSeries API Reference' },
    ],
  },
  {
    id: 'charts/scatter',
    group: 'Chart Types',
    title: 'Scatter & Bubble Charts',
    shortTitle: 'Scatter & Bubble',
    description:
      'Five geometric marker shapes with per-point shape overrides, dynamic boundary outlier clamping, 2D quadrant annotations, bubble sizing, and CSR 2D spatial hit-testing.',
    keywords: ['scatter', 'bubble', 'ScatterSeries', 'shape', 'circle', 'square', 'triangle', 'diamond', 'cross', 'sizeRange', 'itemStyler', 'spatial', 'clampOutliers', 'ReferenceBox', 'quadrant', 'spc', 'ppk', 'a11y', 'aspectRatio'],
    headings: [
      { id: 'scatter-quadrant', label: 'Process Performance Quadrant SPC' },
      { id: 'scatter-cohorts', label: 'Multi-Shape Bubble Clusters' },
      { id: 'scatter-styler', label: 'Conditional itemStyler & Data Labels' },
      { id: 'scatter-api', label: 'ScatterSeries API Reference' },
    ],
  },
  {
    id: 'charts/bar',
    group: 'Chart Types',
    title: 'Bar & Column Charts',
    shortTitle: 'Bar & Column',
    description:
      'Vertical and horizontal grouped bars, stacked & 100% normalized bars, diverging positive/negative cashflow stacks, data labels, and per-bar itemStyler.',
    keywords: ['bar', 'column', 'BarSeries', 'horizontal', 'vertical', 'grouped', 'stacked', 'diverging', 'borderRadius', 'dataLabels', 'itemStyler', 'pointColors'],
    headings: [
      { id: 'bar-grouped', label: 'Grouped Columns & Horizontal Bars' },
      { id: 'bar-stacked', label: 'Stacked & 100% Proportional Bars' },
      { id: 'bar-diverging', label: 'Diverging Positive / Negative Stacks' },
      { id: 'bar-custom', label: 'Dynamic itemStyler & Direct Data Labels' },
      { id: 'bar-api', label: 'BarSeries API Reference' },
    ],
  },
  {
    id: 'charts/histogram',
    group: 'Chart Types',
    title: 'Histograms & Stacked Histograms',
    shortTitle: 'Histogram',
    description:
      'Automatic Freedman-Diaconis, Scott, Sturges, fixed-count, fixed-width, and custom-edge binning with count, probability, PDF density, and aligned multi-cohort stacks.',
    keywords: ['histogram', 'HistogramSeries', 'binMethod', 'fd', 'scott', 'sturges', 'density', 'probability', 'stacked histogram', 'distribution'],
    headings: [
      { id: 'hist-single', label: 'Binning Rules & Normalization' },
      { id: 'hist-stacked', label: 'Aligned Stacked Histograms & 100% Share' },
      { id: 'hist-api', label: 'HistogramSeries API Reference' },
    ],
  },
  {
    id: 'charts/boxplot',
    group: 'Chart Types',
    title: 'Box Plots & Outlier Inspection',
    shortTitle: 'Box Plot',
    description:
      'Exact R-7 quartiles, Tukey 1.5×IQR / percentile / min-max whiskers, confidence notches, mean diamonds, deterministic outlier jitter, and individual outlier hit-testing.',
    keywords: ['boxplot', 'BoxPlotSeries', 'whisker', 'tukey', 'iqr', 'notch', 'outliers', 'quartiles', 'precomputed', 'median', 'mean'],
    headings: [
      { id: 'box-interactive', label: 'Interactive Tukey Box Plot' },
      { id: 'box-precomputed', label: 'Precomputed Five-Number Summaries' },
      { id: 'box-api', label: 'BoxPlotSeries API Reference' },
    ],
  },
  {
    id: 'charts/time-series',
    group: 'Chart Types',
    title: 'Time Series & Linked Sync',
    shortTitle: 'Time Series & Sync',
    description:
      'Calendar-aware UTC and local time scales adapting smoothly from years to milliseconds, plus multi-chart hover, zoom, and brush synchronization.',
    keywords: ['time', 'timeseries', 'calendar', 'utc', 'local', 'sync', 'createSyncGroup', 'syncGroup', 'linked charts'],
    headings: [
      { id: 'ts-linked', label: 'Linked Multi-Chart Sync Group' },
      { id: 'ts-calendar', label: 'Calendar Ticks & Timezone Switching' },
      { id: 'ts-api', label: 'Time Scale & ChartSyncGroup API' },
    ],
  },
  {
    id: 'charts/dual-axis',
    group: 'Chart Types',
    title: 'Dual-Axis & Composite Charts',
    shortTitle: 'Dual-Axis Composite',
    description:
      'Combine bars, lines, areas, and reference thresholds across independent left and right Y axes with unified tooltips and synchronized zoom.',
    keywords: ['dual axis', 'combo', 'composite', 'yAxisId', 'right', 'YAxis', 'secondary axis', 'bar and line'],
    headings: [
      { id: 'dual-combo', label: 'Revenue Columns + Margin Line' },
      { id: 'dual-log', label: 'Multi-Scale Composite with Annotations' },
      { id: 'dual-api', label: 'Dual-Axis Configuration Reference' },
    ],
  },
  {
    id: 'data/formats-and-scales',
    group: 'Data & Axes',
    title: 'Data Formats, Scales & Axes',
    shortTitle: 'Data & Scales',
    description:
      'Object arrays, tuples, zero-copy Float64Array columnar buffers, Linear/Log/SymLog/Time/Band scales, inverted axes, domain clamping, autoScaleOnZoom, and custom grids.',
    keywords: ['data', 'columnar', 'Float64Array', 'scale', 'linear', 'log', 'symlog', 'time', 'band', 'invert', 'domainClamp', 'autoScaleOnZoom', 'grid', 'tickFormat', 'tickValues'],
    headings: [
      { id: 'data-formats', label: 'Supported Data Inputs' },
      { id: 'scales-interactive', label: 'Linear, Log, SymLog & Inverted Axes' },
      { id: 'axis-grid-styling', label: 'Custom Axis Styling, Grids & Plot Borders' },
      { id: 'axis-api', label: 'XAxis, YAxis & GridConfig API' },
    ],
  },
  {
    id: 'interactivity/zoom-pan',
    group: 'Interactivity',
    title: 'Zoom, Pan & Brush Selection',
    shortTitle: 'Zoom, Pan & Brush',
    description:
      'Wheel zoom, inertial drag pan, marquee box-zoom, persistent brush ranges, touch pinch-zoom, keyboard navigation, and controlled viewports.',
    keywords: ['zoom', 'pan', 'inertia', 'brush', 'marquee', 'zoomPan', 'useViewport', 'useSelection', 'ChartToolbar', 'keyboard', 'controlled'],
    headings: [
      { id: 'zp-workbench', label: 'Interactive Zoom, Pan & Brush Lab' },
      { id: 'zp-controlled', label: 'Controlled Viewport & Programmatic Zoom' },
      { id: 'zp-keyboard', label: 'Keyboard & Touch Controls' },
      { id: 'zp-api', label: 'ZoomPanConfig & useViewport API' },
    ],
  },
  {
    id: 'interactivity/tooltips-crosshair',
    group: 'Interactivity',
    title: 'Tooltips & Crosshairs',
    shortTitle: 'Tooltips & Crosshairs',
    description:
      'Nearest, crosshair-x, and exact-point hit modes, live axis crosshair readout badges, series value formatters, stack totals, and pinnable interactive React tooltips.',
    keywords: ['tooltip', 'Tooltip', 'crosshair', 'labels', 'pinnable', 'interactive', 'valueFormatter', 'showTotal', 'placement', 'useHover'],
    headings: [
      { id: 'tip-modes', label: 'Crosshair Axis Badges & Tooltip Modes' },
      { id: 'tip-custom', label: 'Pinnable Interactive Custom React Tooltip' },
      { id: 'tip-api', label: 'Tooltip & CrosshairConfig API' },
    ],
  },
  {
    id: 'interactivity/legends',
    group: 'Interactivity',
    title: 'Legends & Series Isolation',
    shortTitle: 'Legends',
    description:
      'Click-to-toggle, Alt/double-click solo isolation, hover dimming, live hover value readouts, multi-column layouts, virtualized 10k-series search, and custom renderItem.',
    keywords: ['legend', 'Legend', 'ColorScaleLegend', 'solo', 'toggle', 'highlight', 'dimOpacity', 'showHoverValues', 'virtualized', 'renderItem', 'useLegend'],
    headings: [
      { id: 'leg-interactive', label: 'Live Hover Values, Swatches & Grid Columns' },
      { id: 'leg-custom', label: 'Custom Legend Item Renderer & ColorScaleLegend' },
      { id: 'leg-api', label: 'Legend & useLegend API' },
    ],
  },
  {
    id: 'interactivity/annotations',
    group: 'Interactivity',
    title: 'Annotations & Data-Space Callouts',
    shortTitle: 'Annotations',
    description:
      'Declarative ReferenceLine, ReferenceBand, PointAnnotation, TextAnnotation, draggable React CustomAnnotation markers, and imperative click-to-annotate.',
    keywords: ['annotation', 'ReferenceLine', 'ReferenceBand', 'PointAnnotation', 'TextAnnotation', 'CustomAnnotation', 'draggable', 'useAnnotations', 'onPlotClick'],
    headings: [
      { id: 'ann-interactive', label: 'All Annotation Types & Draggable React Callouts' },
      { id: 'ann-click', label: 'Click-to-Annotate & Imperative CRUD' },
      { id: 'ann-api', label: 'Annotation Components & useAnnotations API' },
    ],
  },
  {
    id: 'interactivity/state-history',
    group: 'Interactivity',
    title: 'Saved State, Undo/Redo & Serialization',
    shortTitle: 'State & Undo/Redo',
    description:
      'Serialize viewport zoom, series visibility, solo mode, style overrides, annotations, and selections to ChartSavedState v1 JSON with built-in 50-step Undo/Redo.',
    keywords: ['state', 'json', 'serialize', 'ChartSavedState', 'undo', 'redo', 'history', 'useChartState', 'initialState', 'onStateChange'],
    headings: [
      { id: 'state-live', label: 'Live JSON State Serializer & History Stack' },
      { id: 'state-schema', label: 'ChartSavedState v1 Schema' },
      { id: 'state-api', label: 'useChartState API' },
    ],
  },
  {
    id: 'customization/theming',
    group: 'Customization',
    title: 'Theming, Palettes & Visual Styling',
    shortTitle: 'Theming & Styling',
    description:
      'Six built-in publication themes, createTheme() token builder, curated ink palettes, dynamic itemStyler callbacks, direct dataLabels, and plot borders.',
    keywords: ['theme', 'THEMES', 'createTheme', 'palette', 'PALETTES', 'financial', 'blueprint', 'warm', 'high-contrast', 'light', 'dark', 'itemStyler', 'dataLabels', 'plotBorder'],
    headings: [
      { id: 'theme-presets', label: 'Interactive Built-In Theme Explorer (6 Themes)' },
      { id: 'theme-builder', label: 'Custom Theme Builder via createTheme()' },
      { id: 'theme-palettes', label: 'Curated Ink & Accessibility Palettes' },
      { id: 'theme-api', label: 'ChartTheme Token Reference' },
    ],
  },
  {
    id: 'customization/plugins',
    group: 'Customization',
    title: 'Plugins, CustomLayer & Analytics',
    shortTitle: 'Plugins & CustomLayer',
    description:
      'Built-in OLS regression, SMA/EMA moving average, threshold excursion highlight, error bars, and confidence ribbons — plus custom Canvas 2D plugins and headless slate/core.',
    keywords: ['plugin', 'CustomLayer', 'ChartPlugin', 'beforeData', 'afterData', 'afterOverlay', 'regression', 'ols', 'ema', 'sma', 'movingAverage', 'threshold', 'errorBars', 'confidenceBand', 'rollingStats', 'headless'],
    headings: [
      { id: 'plug-live', label: 'Interactive Analytics Plugin Studio' },
      { id: 'plug-threshold', label: 'Threshold Excursion Highlight & Rolling Bands' },
      { id: 'plug-customlayer', label: 'Writing Custom <CustomLayer> & Plugins' },
      { id: 'plug-headless', label: 'Headless Engine (slate/core)' },
      { id: 'plug-api', label: 'Built-In Plugins & Math Helpers API' },
    ],
  },
  {
    id: 'customization/streaming',
    group: 'Customization',
    title: 'Real-Time Streaming & Telemetry',
    shortTitle: 'Real-Time Streaming',
    description:
      'Zero-re-render 60 Hz ingestion via engine.appendPoints() with growable Float64Array buffers, rolling window eviction, and smooth autoFollow scrolling.',
    keywords: ['streaming', 'realtime', 'appendPoints', 'maxPoints', 'autoFollow', 'websocket', 'telemetry', 'live', 'worker'],
    headings: [
      { id: 'stream-live', label: 'Live 12.5–60 Hz Telemetry Stream' },
      { id: 'stream-patterns', label: 'Batching, WebSockets & Server Zoom Loading' },
      { id: 'stream-api', label: 'Streaming Methods API' },
    ],
  },
  {
    id: 'customization/export',
    group: 'Customization',
    title: 'High-DPI PNG, Vector SVG & CSV Export',
    shortTitle: 'Export (PNG / SVG / CSV)',
    description:
      'Native print-resolution PNG/JPEG/WebP rasterization at arbitrary CSS dimensions and 1×–4× DPR, crisp vector SVG generation, and RFC-4180 CSV export.',
    keywords: ['export', 'png', 'jpeg', 'webp', 'svg', 'csv', 'useChartExport', 'pixelRatio', 'watermark', 'footer', 'print', 'retina'],
    headings: [
      { id: 'exp-live', label: 'Live Print-Resolution Export Workbench' },
      { id: 'exp-svg-csv', label: 'Vector SVG & Tabular CSV Export' },
      { id: 'exp-api', label: 'ExportImageOptions & ExportSVGOptions API' },
    ],
  },
  {
    id: 'performance/stress-lab',
    group: 'Engineering',
    title: 'Architecture & 10k+ GPU Stress Lab',
    shortTitle: 'Stress Lab (10k+ GPU)',
    badge: 'GPU',
    description:
      'Interactive WebGL2 vs. Canvas 2D benchmark supporting 10,000–25,000 series (1.25M+ vertices), 250k SDF scatter, and 500k M4 time series at 60 FPS.',
    keywords: ['stress', 'performance', 'webgl2', 'canvas', '10k', '25k', 'benchmark', 'fps', 'm4', 'lttb', 'csr', 'gpu', 'useChartMetrics'],
    headings: [
      { id: 'perf-lab', label: 'Live 10k–25k Series GPU Benchmark Lab' },
      { id: 'perf-pipeline', label: '4-Layer Hybrid Pipeline & Routing' },
      { id: 'perf-checklist', label: 'High-Scale Optimization Checklist' },
    ],
  },
  {
    id: 'api-reference',
    group: 'Engineering',
    title: 'Complete API Reference',
    shortTitle: 'API Reference',
    badge: 'API',
    description:
      'Searchable, filterable reference of every Slate React component, hook, ChartEngine method, built-in plugin, theme preset, and utility.',
    keywords: ['api', 'reference', 'components', 'hooks', 'methods', 'types', 'ChartEngine', 'exports'],
    headings: [
      { id: 'api-components', label: 'React Components' },
      { id: 'api-hooks', label: 'React Hooks' },
      { id: 'api-engine', label: 'ChartEngine Methods' },
      { id: 'api-plugins', label: 'Plugins, Themes & Utilities' },
    ],
  },
];

export interface SearchSymbol {
  name: string;
  kind: 'Component' | 'Hook' | 'Plugin' | 'Theme' | 'Prop' | 'Method';
  summary: string;
  pageId: PageId;
}

export const API_SEARCH_SYMBOLS: readonly SearchSymbol[] = [
  { name: '<Chart>', kind: 'Component', summary: 'All-in-one chart wrapper combining ChartProvider + ChartCanvas', pageId: 'getting-started' },
  { name: '<ChartProvider>', kind: 'Component', summary: 'Engine context provider for flexible external layouts', pageId: 'getting-started' },
  { name: '<ChartCanvas>', kind: 'Component', summary: '4-layer Canvas 2D + WebGL2 responsive chart viewport', pageId: 'getting-started' },
  { name: '<LineSeries>', kind: 'Component', summary: 'Monotone, linear, or step line with markers, dashes & dataLabels', pageId: 'charts/line' },
  { name: '<AreaSeries>', kind: 'Component', summary: 'Gradient, baseline, stacked, and 100% normalized area series', pageId: 'charts/area' },
  { name: '<ScatterSeries>', kind: 'Component', summary: 'Multi-shape scatter & bubble plots with CSR grid & itemStyler', pageId: 'charts/scatter' },
  { name: '<BarSeries>', kind: 'Component', summary: 'Vertical/horizontal grouped, stacked, 100%, and diverging bars', pageId: 'charts/bar' },
  { name: '<HistogramSeries>', kind: 'Component', summary: 'Auto-binned or stacked histograms (FD/Scott/Sturges/density)', pageId: 'charts/histogram' },
  { name: '<BoxPlotSeries>', kind: 'Component', summary: 'Tukey/percentile/minmax box plots with notches & jittered outliers', pageId: 'charts/boxplot' },
  { name: '<XAxis> / <YAxis>', kind: 'Component', summary: 'Linear, log, symlog, time, band axes with invert, clamp & styling', pageId: 'data/formats-and-scales' },
  { name: '<Tooltip>', kind: 'Component', summary: 'Collision-aware, pinnable, interactive React tooltip with stack totals', pageId: 'interactivity/tooltips-crosshair' },
  { name: '<Legend>', kind: 'Component', summary: 'Interactive toggle/solo/dimming legend with live hover values & 10k virtualization', pageId: 'interactivity/legends' },
  { name: '<ColorScaleLegend>', kind: 'Component', summary: 'Continuous gradient ramp legend with tabular min/mid/max labels', pageId: 'interactivity/legends' },
  { name: '<ChartToolbar>', kind: 'Component', summary: 'Swiss-style pan/box-zoom/brush, zoom, undo/redo, and export toolbar', pageId: 'interactivity/zoom-pan' },
  { name: '<ReferenceLine>', kind: 'Component', summary: 'Data-space horizontal or vertical threshold rule with badge', pageId: 'interactivity/annotations' },
  { name: '<ReferenceBand>', kind: 'Component', summary: 'Shaded background interval region across X or Y ranges', pageId: 'interactivity/annotations' },
  { name: '<PointAnnotation>', kind: 'Component', summary: 'Haloed point marker with two-line title/sublabel callout box', pageId: 'interactivity/annotations' },
  { name: '<TextAnnotation>', kind: 'Component', summary: 'Canvas-rendered text badge anchored in data coordinates', pageId: 'interactivity/annotations' },
  { name: '<CustomAnnotation>', kind: 'Component', summary: 'Draggable data-space React JSX overlay tracking pan & zoom', pageId: 'interactivity/annotations' },
  { name: '<CustomLayer>', kind: 'Component', summary: 'Declarative Canvas 2D drawing hook (before-data, after-data, overlay)', pageId: 'customization/plugins' },
  { name: 'useChart()', kind: 'Hook', summary: 'Access ChartEngine, theme, dataToPixel, pixelToData, getVisibleData', pageId: 'api-reference' },
  { name: 'useViewport()', kind: 'Hook', summary: 'Viewport domain, plot rect, zoomIn/Out/To/ToSeries, pan, resetZoom', pageId: 'interactivity/zoom-pan' },
  { name: 'useHover()', kind: 'Hook', summary: 'Live cursor data coordinates, nearest item, pin/unpin controls', pageId: 'interactivity/tooltips-crosshair' },
  { name: 'useSelection()', kind: 'Hook', summary: 'Selected points, series IDs, and active brushRange', pageId: 'interactivity/zoom-pan' },
  { name: 'useLegend()', kind: 'Hook', summary: 'Toggle, solo, highlight, showAll, hideAll, and setOverride', pageId: 'interactivity/legends' },
  { name: 'useAnnotations()', kind: 'Hook', summary: 'Imperative add, update, remove, set, and clear annotations', pageId: 'interactivity/annotations' },
  { name: 'useChartState()', kind: 'Hook', summary: 'Export/import ChartSavedState v1 JSON plus undo/redo stack', pageId: 'interactivity/state-history' },
  { name: 'useChartExport()', kind: 'Hook', summary: 'Export/download high-DPI PNG/JPEG/WebP, SVG, and CSV', pageId: 'customization/export' },
  { name: 'useChartMetrics()', kind: 'Hook', summary: 'Live FPS, frame ms, hit-test ms, activeRenderer, drawn vertices', pageId: 'performance/stress-lab' },
  { name: 'useChartSync()', kind: 'Hook', summary: 'Attach chart to a ChartSyncGroup for linked hover/zoom/brush', pageId: 'charts/time-series' },
  { name: 'useChartPlugin()', kind: 'Hook', summary: 'Register a custom ChartPlugin imperatively inside a component', pageId: 'customization/plugins' },
  { name: 'dataLabels', kind: 'Prop', summary: 'Render formatted value labels directly on bars, points, bins, or line ends', pageId: 'charts/bar' },
  { name: 'itemStyler', kind: 'Prop', summary: 'Dynamic per-datum style callback for bars, scatter, markers & bins', pageId: 'charts/bar' },
  { name: 'crosshair.labels', kind: 'Prop', summary: 'Render live coordinate readout pills directly on X and Y axis spines', pageId: 'interactivity/tooltips-crosshair' },
  { name: 'plotBorder', kind: 'Prop', summary: 'Draw a crisp DPR-snapped frame border around the plot area', pageId: 'data/formats-and-scales' },
  { name: 'createTheme()', kind: 'Theme', summary: 'Compose custom ChartTheme from any of the 6 built-in themes', pageId: 'customization/theming' },
  { name: 'THEMES', kind: 'Theme', summary: 'light, dark, financial, blueprint, warm, high-contrast theme registry', pageId: 'customization/theming' },
  { name: 'createLinearRegressionPlugin()', kind: 'Plugin', summary: 'OLS trendline with R² badge and ±1 residual error band', pageId: 'customization/plugins' },
  { name: 'createMovingAveragePlugin()', kind: 'Plugin', summary: 'Automatic SMA or EMA trendline overlay with optional end label', pageId: 'customization/plugins' },
  { name: 'createThresholdHighlightPlugin()', kind: 'Plugin', summary: 'Shade excursions above or below a numeric SLA threshold', pageId: 'customization/plugins' },
  { name: 'createErrorBarsPlugin()', kind: 'Plugin', summary: 'Crisp DPR-snapped scientific error bars with horizontal end caps', pageId: 'customization/plugins' },
  { name: 'createConfidenceBandPlugin()', kind: 'Plugin', summary: 'Shaded lower/upper confidence interval ribbon behind data marks', pageId: 'customization/plugins' },
  { name: 'computeEMA() / computeRollingStats()', kind: 'Plugin', summary: 'Zero-dep exponential moving average & rolling ±σ envelope helpers', pageId: 'customization/plugins' },
  { name: 'engine.appendPoints()', kind: 'Method', summary: '60 Hz zero-React-render streaming append with rolling maxPoints & autoFollow', pageId: 'customization/streaming' },
  { name: 'createSyncGroup()', kind: 'Method', summary: 'Link multiple charts for synchronized hover, zoom/pan, and brush', pageId: 'charts/time-series' },
];

export function getPageMeta(id: PageId): PageMeta {
  return DOC_PAGES.find((p) => p.id === id) ?? DOC_PAGES[0];
}

export function isValidPageId(raw: string): raw is PageId {
  return DOC_PAGES.some((p) => p.id === raw);
}
