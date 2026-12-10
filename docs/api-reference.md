# Complete API Reference

---

## React Components (`slate` / `slate/react`)

### Layout & Providers

| Component | Key Props | Description |
| --- | --- | --- |
| `<Chart>` | All `ChartConfig` props + `width`, `height`, `className`, `style`, `ariaLabel`, `syncGroup`, `onPlotClick`, `engineRef`, `children` | All-in-one chart combining `<ChartProvider>` and `<ChartCanvas>`. |
| `<ChartProvider>` | All `ChartConfig` props + `engine?`, `syncGroup?`, `children` | Context provider allowing `<Legend>`, `<ChartToolbar>`, and hook-driven controls to live anywhere outside the canvas. |
| `<ChartCanvas>` | `width?`, `height?`, `className?`, `style?`, `ariaLabel?`, `onPlotClick?`, `children?` | Mounts the 4 physical-pixel-exact Canvas 2D / WebGL2 layers, `ResizeObserver` (`device-pixel-content-box`), DPR `matchMedia` watcher, and DOM overlay container. |

### Series & Axes

| Component | Key Props |
| --- | --- |
| `<LineSeries>` | `id?`, `name?`, `data`, `color?`, `opacity?`, `lineWidth?`, `lineDash?`, `curve?`, `connectNulls?`, `showPoints?`, `pointRadius?`, `pointShape?`, `decimation?`, `yAxisId?`, `zIndex?`, `visible?`, `showInLegend?`, `meta?` |
| `<AreaSeries>` | `id?`, `name?`, `data`, `color?`, `opacity?`, `fillOpacity?`, `gradient?`, `lineWidth?`, `lineDash?`, `curve?`, `connectNulls?`, `baseline?`, `stackGroup?`, `stackNormalize?`, `showPoints?`, `pointRadius?`, `decimation?`, `yAxisId?`, `zIndex?`, `visible?`, `showInLegend?`, `meta?` |
| `<ScatterSeries>` | `id?`, `name?`, `data`, `color?`, `opacity?`, `pointRadius?`, `shape?`, `strokeColor?`, `strokeWidth?`, `sizeRange?`, `yAxisId?`, `zIndex?`, `visible?`, `showInLegend?`, `meta?` |
| `<BarSeries>` | `id?`, `name?`, `data`, `color?`, `opacity?`, `orientation?`, `stackGroup?`, `stackNormalize?`, `barWidth?`, `barPadding?`, `borderRadius?`, `strokeColor?`, `strokeWidth?`, `yAxisId?`, `zIndex?`, `visible?`, `showInLegend?`, `meta?` |
| `<HistogramSeries>` | `id?`, `name?`, `values`, `binMethod?`, `binCount?`, `binWidth?`, `binEdges?`, `normalization?`, `stackGroup?`, `stackNormalize?`, `barPadding?`, `borderRadius?`, `strokeColor?`, `strokeWidth?`, `valueRange?`, `yAxisId?`, `zIndex?`, `visible?`, `showInLegend?`, `meta?` |
| `<BoxPlotSeries>` | `id?`, `name?`, `data`, `orientation?`, `whiskerMode?`, `whiskerMultiplier?`, `whiskerPercentiles?`, `showOutliers?`, `showMean?`, `showNotch?`, `jitterOutliers?`, `boxWidth?`, `outlierRadius?`, `outlierColor?`, `medianColor?`, `meanColor?`, `fillOpacity?`, `strokeWidth?`, `yAxisId?`, `zIndex?`, `visible?`, `showInLegend?`, `meta?` |
| `<XAxis>` | `type?`, `label?`, `min?`, `max?`, `nice?`, `tickCount?`, `tickValues?`, `tickFormat?`, `grid?`, `visible?`, `axisLine?`, `tickLine?`, `invert?`, `domainClamp?`, `timezone?`, `logBase?`, `symlogConstant?`, `paddingInner?`, `paddingOuter?`, `categories?`, `tickRotation?`, `domainPadding?` |
| `<YAxis>` | Same as `<XAxis>` plus `position?: 'left' \| 'right'` and `autoScaleOnZoom?: boolean` |

### Overlays, Chrome & Custom Drawing

| Component | Key Props |
| --- | --- |
| `<Tooltip>` | `render?`, `interactive?`, `pinnable?`, `offset?`, `maxItems?`, `className?`, `style?` |
| `<Legend>` | `orientation?`, `searchable?`, `virtualizeThreshold?`, `maxHeight?`, `itemHeight?`, `showActions?`, `showCounts?`, `renderItem?`, `className?`, `style?` |
| `<ColorScaleLegend>` | `title?`, `minLabel`, `maxLabel`, `midLabel?`, `colors`, `width?`, `className?`, `style?` |
| `<ReferenceLine>` | `id?`, `axis: 'x' \| 'y'`, `value`, `yAxisId?`, `label?`, `labelPosition?`, `color?`, `lineWidth?`, `lineDash?`, `opacity?` |
| `<ReferenceBand>` | `id?`, `axis: 'x' \| 'y'`, `from`, `to`, `yAxisId?`, `label?`, `color?`, `opacity?`, `borderColor?`, `borderWidth?` |
| `<PointAnnotation>` | `id?`, `x`, `y`, `yAxisId?`, `label?`, `sublabel?`, `color?`, `radius?` |
| `<TextAnnotation>` | `id?`, `x`, `y`, `text`, `yAxisId?`, `color?`, `backgroundColor?`, `borderColor?`, `fontSize?`, `align?`, `offsetX?`, `offsetY?` |
| `<CustomAnnotation>` | `x`, `y`, `yAxisId?`, `offsetX?`, `offsetY?`, `anchor?`, `clipToPlot?`, `draggable?`, `onDrag?`, `onDragEnd?`, `children` |
| `<CustomLayer>` | `id?`, `zOrder?: 'before-data' \| 'after-data' \| 'overlay'`, `render: (ctx) => void` |
| `<ChartToolbar>` | `showModeToggle?`, `showHistory?`, `showExport?`, `exportFilename?`, `className?`, `style?` |

---

## React Hooks (`slate` / `slate/react`)

- `useChart()` → `{ engine, theme, dataToPixel, pixelToData, getScales, onPlotClick }`
- `useChartTheme()` → reactive resolved `ChartTheme`
- `useChartEngine()` → raw `ChartEngine` instance from context
- `useViewport()` → `{ domain, dataDomain, isZoomed, plot, width, height, interactionMode, zoomIn, zoomOut, zoomTo, panByPixels, resetZoom, setInteractionMode }`
- `useHover()` → `{ active, pointer, dataCoords, nearest, items, totalMatched, pinned, pin, unpin, togglePin, clear }`
- `useSelection()` → `{ seriesIds, points, brushRange, selectPoint, selectSeries, setBrushSelection, clearSelection }`
- `useLegend()` → `{ items, hiddenIds, soloSeriesId, highlightedSeriesId, totalCount, visibleCount, toggle, setVisible, solo, showAll, hideAll, highlight, setOverride }`
- `useAnnotations()` → `{ annotations, addAnnotation, updateAnnotation, removeAnnotation, setAnnotations, clearAnnotations }`
- `useChartState()` → `{ canUndo, canRedo, version, exportState, exportJSON, importState, importJSON, resetState, undo, redo }`
- `useChartExport()` → `{ exportImage, downloadImage, exportSVG, downloadSVG, exportCSV, downloadCSV }`
- `useChartMetrics()` → `{ fps, lastFrameMs, hitTestMs, compileMs, activeRenderer, totalSeries, visibleSeries, totalPoints, drawnPoints, webglSupported }`
- `useChartSync(group)` → attaches/detaches `ChartSyncGroup`
- `useChartPlugin(plugin)` → registers/unregisters `ChartPlugin`

---

## `ChartEngine` Imperative Methods (`slate/core`)

### Lifecycle & Layout
- `mount(container, { bg, webgl, data, overlay }): () => void`
- `unmount(): void` / `revive(): void` / `dispose(): void`
- `resize(width, height, dpr?, exactDeviceSize?): void`
- `renderNow(): void`
- `updateConfig(nextConfig): void`

### Data, Streaming & Plugins
- `appendPoints(seriesId, xValues, yValues, { maxPoints?, autoFollow? }?): void`
- `updateSeriesData(seriesId, nextData): void`
- `getVisibleData(seriesId): { x, y, startIndex, endIndex } | null`
- `use(plugin: ChartPlugin): () => void`

### Viewport & Projection
- `zoomIn(factor?)`, `zoomOut(factor?)`, `zoomBy(factor, anchorPx?)`, `zoomTo(domain)`, `zoomToSeries(seriesId, padRatio?)`, `panByPixels(dx, dy)`, `resetZoom()`
- `setInteractionMode('pan' | 'brush-zoom' | 'brush-select')`
- `dataToPixel(x, y, yAxisId?)` / `pixelToData(px, py)`

### Legend, Hover, Selection & Annotations
- `toggleSeries(id)`, `setSeriesVisible(id, visible)`, `soloSeries(id | null)`, `showAllSeries()`, `hideAllSeries()`, `highlightSeries(id | null)`, `setSeriesOverride(id, override | null)`
- `pinTooltip()`, `unpinTooltip()`, `togglePinTooltip()`, `clearHover()`
- `selectPoint(pt, append?)`, `selectSeries(seriesId, append?)`, `setBrushSelection(range | null)`, `clearSelection()`
- `addAnnotation(ann)`, `updateAnnotation(id, patch)`, `removeAnnotation(id)`, `setAnnotations(list)`, `clearAnnotations()`

### State, Sync & Export
- `exportState()`, `exportStateJSON(pretty?)`, `importState(state)`, `importStateJSON(json)`, `resetState()`, `undo()`, `redo()`
- `attachSyncGroup(group)`, `detachSyncGroup()`
- `exportImage(opts?)`, `downloadImage(filename?, opts?)`, `exportSVG(opts?)`, `downloadSVG(filename?, opts?)`, `exportCSV()`, `downloadCSV(filename?)`

---

## Pure Utilities & Built-In Plugins (`slate/core`)

- **Scales**: `LinearScale`, `LogScale`, `SymLogScale`, `TimeScale`, `BandScale`, `createScale`, `niceStep`, `niceDomain`, `formatNumericValue`, `formatTimestampFull`
- **Statistics & LOD**: `decimateM4`, `decimateLTTB`, `sliceVisibleRange`, `lowerBound`, `upperBound`, `computeBoxPlotStats`, `computeHistogramEdges`, `computeHistogramBinsFromEdges`, `applyStackedHistogramBins`, `computeLinearRegression`, `computeMovingAverage`
- **Plugins**: `createLinearRegressionPlugin`, `createErrorBarsPlugin`, `createConfidenceBandPlugin`
- **Pixel Snapping Helpers**: `snapPixel(pos, dpr)`, `snapStroke(pos, dpr, lineWidth)`, `crispLineWidth(cssWidth, dpr)`
- **Color & Theme**: `PALETTES`, `LIGHT_THEME`, `DARK_THEME`, `resolveTheme`, `parseColor`, `withAlpha`, `getSeriesColor`
- **Sync**: `ChartSyncGroup`, `createSyncGroup`
