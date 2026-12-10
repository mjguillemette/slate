import { useMemo, useState } from 'react';
import { ApiTable, DocPage, type ApiRow } from '../components';
import type { PageId } from '../navigation';

const COMPONENT_ROWS: readonly ApiRow[] = [
  { name: '<Chart>', type: 'ChartProps (ChartConfig + width, height, aspectRatio, syncGroup, onPlotClick, onContextMenu, engineRef)', defaultValue: 'height: 380', description: 'All-in-one wrapper combining ChartProvider + ChartCanvas (supports aspectRatio proportional sizing, a11y keyboard navigation, live title/subtitle, and controlled visibility).' },
  { name: '<ChartProvider>', type: 'ChartProviderProps (ChartConfig + engine?, syncGroup?)', defaultValue: '—', description: 'Provides ChartEngine via React context for custom layouts, a11y config, controlled visibility, and live canvas headers.' },
  { name: '<ChartCanvas>', type: '{ width?, height?, aspectRatio?, className?, style?, ariaLabel?, onPlotClick?, onContextMenu?, children? }', defaultValue: '100% × 380 (or auto w/ aspectRatio)', description: 'Renders the 4 layered canvases with ResizeObserver devicePixelContentBox crispness, proportional aspectRatio, ARIA live region, and optional per-point Tab buttons.' },
  { name: '<LineSeries>', type: 'LineSeriesProps', defaultValue: 'curve: linear', description: 'Line chart with monotone/natural/catmull-rom/cardinal/basis/step splines, Savitzky-Golay/Gaussian/LOESS smoothing, per-point marker shapes, dataLabels & M4/LTTB.' },
  { name: '<AreaSeries>', type: 'AreaSeriesProps', defaultValue: 'fillOpacity: 0.25', description: 'Filled area, stacked/100% composition, and zero-boilerplate y0 range-area envelope bands (strokeEdge).' },
  { name: '<ScatterSeries>', type: 'ScatterSeriesProps', defaultValue: 'shape: circle', description: 'Multi-shape scatter & bubble chart with per-point shapes (data.shape / itemStyler.shape), dynamic clampOutliers boundary diamonds, and CSR spatial index.' },
  { name: '<BarSeries>', type: 'BarSeriesProps', defaultValue: 'vertical', description: 'Grouped, stacked, 100%, horizontal, and diverging +/- bars with dataLabels & itemStyler.' },
  { name: '<HistogramSeries>', type: 'HistogramSeriesProps', defaultValue: 'binMethod: auto', description: 'Raw auto-binned OR pre-aggregated server bins ({ x0, x1, count }) with stacking, density, probability & tooltips.' },
  { name: '<BoxPlotSeries>', type: 'BoxPlotSeriesProps', defaultValue: 'tukey 1.5×IQR', description: 'Tukey, percentile, and min–max box plots with notches, mean diamond & outlier hit-test.' },
  { name: '<XAxis> / <YAxis>', type: 'AxisConfig (+ position?: left | right on YAxis)', defaultValue: 'auto', description: 'Linear, Log, SymLog, Time, and Band scales with tickStep intervals, invert, clamp (default true), autoScaleOnZoom & styling.' },
  { name: '<Tooltip>', type: 'TooltipProps (render, interactive, pinnable, placement, showTotal, valueFormatter, xFormatter)', defaultValue: 'auto', description: 'Collision-aware, pinnable interactive React tooltip honoring axis & series formatters.' },
  { name: '<ContextMenu>', type: 'ContextMenuProps (items, getItems, showDefaults, allowAnnotations, allowExport, allowSeriesActions)', defaultValue: 'defaults enabled', description: 'Declarative right-click context menu with point copy, series solo/hide, cursor reference lines, zoom/mode, and PNG/SVG/CSV export.' },
  { name: '<Legend>', type: 'LegendProps (orientation, showHoverValues, swatchShape, columns, searchable, renderItem)', defaultValue: 'horizontal', description: 'Toggle, solo, dim, controlled visibility sync, live hover values, and automatic 10k-series virtualization.' },
  { name: '<ColorScaleLegend>', type: '{ title?, minLabel, midLabel?, maxLabel, colors, width? }', defaultValue: 'width: 200', description: 'Editorial continuous color gradient ramp legend.' },
  { name: '<ChartToolbar>', type: '{ showModeToggle?, showHistory?, showExport?, exportFilename?, exportOptions?, extraActions? }', defaultValue: 'all true', description: 'Swiss-style pan/box-zoom/brush, zoom +/-/reset, undo/redo & PNG/SVG/CSV toolbar.' },
  { name: '<ReferenceLine> / <ReferenceBand>', type: 'AnnotationProps (+ labelPlacement?, includeInDomain?, showLabel?)', defaultValue: '—', description: 'Declarative threshold rules (with inside or outside top/right gutter badges) and 1D shaded envelopes with optional axis domain expansion.' },
  { name: '<ReferenceBox>', type: 'ReferenceBoxProps (xMin?, xMax?, yMin?, yMax?, color?, opacity?, label?, sublabel?, labelAlign?, includeInDomain?)', defaultValue: 'opacity: 0.14', description: '2D quadrant / box region rendered strictly behind gridlines (supports opaque pastel fills) with corner/center foreground labels.' },
  { name: '<PointAnnotation> / <TextAnnotation>', type: 'AnnotationProps (+ shape? on PointAnnotation)', defaultValue: '—', description: 'Canvas-rendered shape-matched point callouts (circle/diamond/square/triangle/cross) and data-space text badges (exported in PNG/SVG).' },
  { name: '<CustomAnnotation>', type: '{ x, y, anchor?, clipToPlot?, draggable?, onDrag?, onDragEnd?, children }', defaultValue: '—', description: 'Data-space anchored interactive React JSX overlay with drag repositioning.' },
  { name: '<CustomLayer>', type: "{ id?, zOrder?: 'before-grid' | 'before-data' | 'after-data' | 'overlay', render }", defaultValue: 'after-data', description: 'Declarative Canvas 2D drawing hook bridging into ChartPlugin (before-grid renders strictly behind gridlines).' },
];

const HOOK_ROWS: readonly ApiRow[] = [
  { name: 'useChart()', type: '{ engine, theme, dataToPixel, pixelToData, getScales, getVisibleData, onPlotClick }', defaultValue: '—', description: 'Primary imperative bridge to the ChartEngine and coordinate projectors.' },
  { name: 'useChartEngine()', type: 'ChartEngine', defaultValue: '—', description: 'Returns the underlying ChartEngine instance directly without subscribing to topics.' },
  { name: 'useChartTheme()', type: 'ChartTheme', defaultValue: '—', description: 'Subscribes exclusively to theme updates.' },
  { name: 'useViewport()', type: 'ViewportSnapshot + { zoomIn, zoomOut, zoomTo, zoomToSeries, panByPixels, resetZoom, setInteractionMode }', defaultValue: '—', description: 'Subscribes to viewport and layout changes.' },
  { name: 'useHover()', type: 'HoverState + { pin, unpin, togglePin, clear }', defaultValue: '—', description: 'Subscribes exclusively to hover/pointer hit-test state.' },
  { name: 'useSelection()', type: 'SelectionState + { selectPoint, selectSeries, setBrushSelection, clearSelection }', defaultValue: '—', description: 'Subscribes exclusively to point, series, and brush range selections.' },
  { name: 'useLegend()', type: 'LegendSnapshot + { toggle, setVisible, solo, showAll, hideAll, highlight, setOverride }', defaultValue: '—', description: 'Subscribes to legend visibility, solo, highlight, and series override state.' },
  { name: 'useAnnotations()', type: '{ annotations, addAnnotation, updateAnnotation, removeAnnotation, setAnnotations, clearAnnotations }', defaultValue: '—', description: 'Subscribes to canvas annotations list and exposes CRUD actions.' },
  { name: 'useChartState()', type: '{ canUndo, canRedo, version, exportState, exportJSON, importState, importJSON, resetState, undo, redo }', defaultValue: '—', description: 'Serializable v1 state round-trip and 50-step history controls.' },
  { name: 'useChartExport()', type: '{ exportImage, downloadImage, exportSVG, downloadSVG, exportCSV, downloadCSV }', defaultValue: '—', description: 'Triggers high-DPI raster, vector SVG, and CSV export pipelines.' },
  { name: 'useChartMetrics()', type: 'RenderMetrics', defaultValue: '—', description: 'Live FPS, frame ms, hit-test ms, compile ms, activeRenderer, and vertex counts.' },
  { name: 'useChartSync(group)', type: 'void', defaultValue: '—', description: 'Attaches the chart to a ChartSyncGroup for linked hover, zoom/pan, and brush.' },
  { name: 'useChartPlugin(plugin)', type: 'void', defaultValue: '—', description: 'Imperatively registers a custom ChartPlugin with automatic cleanup on unmount.' },
];

const ENGINE_ROWS: readonly ApiRow[] = [
  { name: 'new ChartEngine(config)', type: 'ChartEngine', defaultValue: '—', description: 'Headless pure-TS engine constructor usable in React, Vue, Svelte, or Node.js.' },
  { name: 'engine.mount(container, canvases)', type: '() => void', defaultValue: '—', description: 'Mounts 4 canvas layers and attaches pointer, wheel, touch, and keyboard listeners.' },
  { name: 'engine.updateConfig(config)', type: 'void', defaultValue: '—', description: 'Diffs config & theme tokens, triggers selective recompilation or redraw.' },
  { name: 'engine.appendPoints(id, x, y, opts?)', type: 'void', defaultValue: '—', description: 'Zero-React-render high-frequency streaming append with rolling maxPoints & autoFollow.' },
  { name: 'engine.updateSeriesData(id, nextData)', type: 'void', defaultValue: '—', description: 'Imperatively swaps a series dataset (e.g. server-fetched zoom slice).' },
  { name: 'engine.getVisibleData(id)', type: '{ x, y, startIndex, endIndex } | null', defaultValue: '—', description: 'Zero-copy visible Float64Array slice for a monotonic series.' },
  { name: 'engine.getAxesConfig()', type: '{ x?, y?, yRight? }', defaultValue: '—', description: 'Returns merged declarative + config axis definitions.' },
  { name: 'engine.zoomTo / zoomIn / zoomOut / zoomToSeries / resetZoom', type: 'void', defaultValue: '—', description: 'Programmatic viewport camera manipulation with history & sync emission.' },
  { name: 'engine.toggleSeries / soloSeries / highlightSeries / setSeriesOverride', type: 'void', defaultValue: '—', description: 'Fast-path visibility and GPU style-texture emphasis controls.' },
  { name: 'engine.exportImage / exportSVG / exportCSV', type: 'Promise<ImageExportResult> | string', defaultValue: '—', description: 'Native print-resolution raster, vector SVG, and CSV generators.' },
  { name: 'engine.exportState / importState / undo / redo', type: 'ChartSavedState | boolean', defaultValue: '—', description: 'ChartSavedState v1 serialization and 50-step history management.' },
  { name: 'engine.use(plugin)', type: '() => void', defaultValue: '—', description: 'Registers a ChartPlugin (beforeGrid, beforeData, afterData, afterOverlay) and returns an unregister cleanup function.' },
  { name: 'engine.focusPoint / stepKeyboardFocus / activateFocusedPoint / getA11yPoints', type: 'A11y navigation API', defaultValue: '—', description: 'Programmatic WAI-ARIA keyboard point stepping, selection activation, and reading-order accessible point extraction.' },
];

const UTILITY_ROWS: readonly ApiRow[] = [
  { name: 'THEMES / createTheme(base, overrides)', type: 'Record<BuiltinThemeName, ChartTheme>', defaultValue: '—', description: '6 built-in themes (light, dark, financial, blueprint, warm, high-contrast) + composable builder.' },
  { name: 'PALETTES / getSeriesColor / parseColor / withAlpha', type: 'Color utilities', defaultValue: '—', description: 'Curated palettes (slate, slate-dark, okabe-ito, vibrant, monochrome, terminal, broadsheet, blueprint) + CSS color parser.' },
  { name: 'createLinearRegressionPlugin / computeLinearRegression', type: 'Plugin + OLS helper', defaultValue: '—', description: 'OLS regression fit with slope, intercept, R², stdError, and canvas trendline plugin.' },
  { name: 'createMovingAveragePlugin / computeMovingAverage / computeEMA', type: 'Plugin + MA helpers', defaultValue: '—', description: 'O(N) SMA & EMA trendline computation and automatic canvas overlay plugin.' },
  { name: 'computeRollingStats', type: '(xs, ys, window, sigma?) => RollingStatsResult', defaultValue: 'sigma: 1.96', description: 'Computes rolling mean, std, upper, and lower confidence envelope arrays.' },
  { name: 'createThresholdHighlightPlugin', type: '(opts) => ChartPlugin', defaultValue: '—', description: 'Shades excursions above or below a numeric threshold with an optional dashed line.' },
  { name: 'createErrorBarsPlugin / createConfidenceBandPlugin', type: 'ChartPlugin', defaultValue: '—', description: 'Scientific DPR-snapped error bars and shaded confidence interval ribbons.' },
  { name: 'createSyncGroup(opts)', type: 'ChartSyncGroup', defaultValue: '—', description: 'Links multiple charts for synchronized hover, zoom/pan, and brush selection.' },
  { name: 'snapPixel / snapStroke / crispLineWidth', type: 'DPR utilities', defaultValue: '—', description: 'Exact physical-pixel snapping primitives used inside CustomLayer and ChartPlugins.' },
  { name: 'LabelPlacer / drawHaloText / drawEditorialBadge', type: 'Legibility utilities', defaultValue: '—', description: 'Shared AABB label collision solver, knockout-halo glyph renderer, and editorial badge primitive.' },
  { name: 'computeSavitzkyGolay / computeGaussianSmooth / computeLoess', type: 'Smoothing filters', defaultValue: '—', description: 'Zero-dependency Savitzky-Golay polynomial filter, X-aware Gaussian kernel regression, and tricube LOESS smoothers.' },
  { name: 'traceCurvePath / generateIntervalTicks', type: 'Curve & tick utilities', defaultValue: '—', description: 'Shared Canvas/SVG spline path generator (natural, catmull-rom, cardinal, basis, monotone) and safety-capped tick interval builder.' },
  { name: 'decimateM4 / decimateLTTB / computeHistogramEdges / computeBoxPlotStats', type: 'Math utilities', defaultValue: '—', description: 'Zero-dependency statistical and level-of-detail decimation algorithms.' },
];

export function ApiReferencePage({
  onNavigate,
}: {
  theme: 'light' | 'dark';
  onNavigate: (id: PageId) => void;
}) {
  const [globalQuery, setGlobalQuery] = useState('');

  const filterRows = (rows: readonly ApiRow[]) => {
    const q = globalQuery.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.type.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q)
    );
  };

  const cRows = useMemo(() => filterRows(COMPONENT_ROWS), [globalQuery]);
  const hRows = useMemo(() => filterRows(HOOK_ROWS), [globalQuery]);
  const eRows = useMemo(() => filterRows(ENGINE_ROWS), [globalQuery]);
  const uRows = useMemo(() => filterRows(UTILITY_ROWS), [globalQuery]);

  return (
    <DocPage pageId="api-reference" onNavigate={onNavigate}>
      <div className="controls-row" style={{ justifyContent: 'space-between' }}>
        <input
          type="text"
          className="api-filter-input"
          style={{ flex: 1, maxWidth: 460, padding: '8px 12px', fontSize: 12.5 }}
          value={globalQuery}
          onChange={(e) => setGlobalQuery(e.target.value)}
          placeholder="Filter entire API reference (components, hooks, methods, plugins, themes)…"
        />
        <span className="mono" style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
          {cRows.length + hRows.length + eRows.length + uRows.length} SYMBOLS SHOWN
        </span>
      </div>

      <section id="api-components" className="doc-section">
        <ApiTable title="React Components (slate / slate/react)" rows={cRows} searchable={false} />
      </section>

      <section id="api-hooks" className="doc-section">
        <ApiTable title="Fine-Grained React Hooks (useSyncExternalStore)" rows={hRows} searchable={false} />
      </section>

      <section id="api-engine" className="doc-section">
        <ApiTable title="ChartEngine Core Methods (slate/core)" rows={eRows} searchable={false} />
      </section>

      <section id="api-plugins" className="doc-section">
        <ApiTable title="Built-In Plugins, Themes & Utilities" rows={uRows} searchable={false} />
      </section>
    </DocPage>
  );
}
