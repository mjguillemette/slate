import { compileDataset, type CompiledDataset } from './data/compile.js';
import {
  exportChartCSV,
  exportChartImage,
  exportChartSVG,
  triggerBrowserDownload,
  type ExportLayout,
  type ImageExportResult,
} from './export.js';
import { createScale, type Scale, type SymLogScale } from './math/scales.js';
import { sliceVisibleRange } from './math/stats.js';
import {
  projectScatterPoint,
  renderBackgroundLayer,
  renderCanvasDataAndAxesLayer,
  renderInteractionOverlay,
  resolveClampOutliersConfig,
  resolveScaleValue,
} from './render/canvasRenderer.js';
import { WebGL2Renderer } from './render/webglRenderer.js';
import { performHitTest, SpatialPointGrid } from './spatial/hitTest.js';
import type { ChartSyncGroup, SyncParticipant } from './sync.js';
import { resolveTheme } from './theme.js';
import type {
  A11yConfig,
  ActiveRenderer,
  AnnotationConfig,
  AreaSeriesConfig,
  AxisConfig,
  ChartConfig,
  ChartPlugin,
  ChartSavedState,
  ChartTheme,
  CompiledSeries,
  ExportImageOptions,
  ExportSVGOptions,
  HoverItem,
  HoverState,
  InteractionMode,
  LineSeriesConfig,
  Padding,
  PlotRect,
  RenderMetrics,
  RendererMode,
  ScatterSeriesConfig,
  ScatterShape,
  SelectionState,
  SeriesConfig,
  SeriesDataInput,
  SeriesStyleOverride,
  StoreTopic,
  ViewportDomain,
  ZoomPanConfig,
} from './types.js';

export interface LegendSnapshot {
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

export interface ViewportSnapshot {
  domain: ViewportDomain;
  dataDomain: ViewportDomain;
  isZoomed: boolean;
  plot: PlotRect;
  width: number;
  height: number;
  interactionMode: InteractionMode;
}

export interface StateHistorySnapshot {
  canUndo: boolean;
  canRedo: boolean;
  version: number;
}

export interface PlotClickEvent {
  pointer: { x: number; y: number };
  dataCoords: { x: number; y: number; yRight?: number };
  nearest: HoverState['nearest'];
  items: HoverState['items'];
  shiftKey: boolean;
  altKey: boolean;
}

export interface PlotContextMenuEvent {
  clientX: number;
  clientY: number;
  pointer: { x: number; y: number };
  inPlot: boolean;
  dataCoords: { x: number; y: number; yRight?: number };
  nearest: HoverState['nearest'];
  items: HoverState['items'];
  shiftKey: boolean;
  altKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
}

const DEFAULT_PADDING: Padding = {
  top: 20,
  right: 24,
  bottom: 42,
  left: 56,
};

function shallowBoolRecordEqual(
  a: Readonly<Record<string, boolean>> | undefined,
  b: Readonly<Record<string, boolean>> | undefined
): boolean {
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

const EMPTY_HOVER: HoverState = {
  active: false,
  pointer: null,
  dataCoords: null,
  nearest: null,
  items: [],
  totalMatched: 0,
  pinned: false,
};

const EMPTY_SELECTION: SelectionState = {
  seriesIds: [],
  points: [],
  brushRange: null,
};

let engineCounter = 0;

function nextPow2(n: number): number {
  let p = 1;
  while (p < n) p <<= 1;
  return p;
}

function transformScaleValue(value: number, scale: Scale): number {
  if (scale.type === 'log') {
    const minDom = Math.min(scale.domain[0], scale.domain[1]);
    return Math.log(value > 0 ? value : Math.max(1e-6, minDom * 0.5));
  }
  if (scale.type === 'symlog') {
    const c = (scale as SymLogScale).constant || 1;
    return Math.asinh(value / c);
  }
  return value;
}

function untransformScaleValue(t: number, scale: Scale): number {
  if (scale.type === 'log') {
    return Math.exp(t);
  }
  if (scale.type === 'symlog') {
    const c = (scale as SymLogScale).constant || 1;
    return Math.sinh(t) * c;
  }
  return t;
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
export class ChartEngine {
  readonly id: string;

  private config: ChartConfig;
  private theme: ChartTheme;
  private rendererMode: RendererMode;

  // Declarative React-registered overlays/series merged with config.series
  private declarativeSeries = new Map<string, { order: number; config: SeriesConfig }>();
  private declarativeSeriesCounter = 0;
  private declarativeAxes: { x?: AxisConfig; y?: AxisConfig; yRight?: AxisConfig } = {};
  private declarativeAnnotations = new Map<string, AnnotationConfig>();
  private registeredPlugins = new Map<string, { order: number; plugin: ChartPlugin }>();
  private pluginCounter = 0;

  // Persistent growable buffers for imperative streaming (`appendPoints`) so recompiles never wipe live data
  private streamedBuffers = new Map<
    string,
    { xs: Float64Array; ys: Float64Array; len: number; sourceDataRef: unknown }
  >();

  // Mutable user state (serializable)
  private visibility: Record<string, boolean> = {};
  private soloSeriesId: string | null = null;
  private seriesOverrides: Record<string, SeriesStyleOverride> = {};
  private imperativeAnnotations: AnnotationConfig[] = [];
  private zoomedDomain: ViewportDomain | null = null;
  private interactionMode: InteractionMode = 'pan';

  // Undo / Redo history
  private historyStack: ChartSavedState[] = [];
  private historyIndex = -1;
  private historyVersion = 0;

  // Compiled dataset & spatial index
  private dataset: CompiledDataset;
  private scatterGrid: SpatialPointGrid | null = null;
  private gpuSeriesMask: Uint8Array = new Uint8Array(0);
  private activeRenderer: ActiveRenderer = 'canvas';
  private webglSupported = false;

  // Layout & scales (with exact physical device-pixel backing dimensions)
  private width = 640;
  private height = 360;
  private dpr = 1;
  private deviceWidth = 640;
  private deviceHeight = 360;
  private plot: PlotRect = { x: 56, y: 20, width: 560, height: 298 };
  private xScale: Scale;
  private yScale: Scale;
  private yRightScale: Scale | null = null;

  // Interactive runtime state
  private hover: HoverState = EMPTY_HOVER;
  private selection: SelectionState = EMPTY_SELECTION;
  private highlightedSeriesId: string | null = null;
  private keyboardFocus: { seriesId: string; index: number } | null = null;
  private brushRect: { x0: number; y0: number; x1: number; y1: number } | null = null;

  // Mounted DOM surfaces
  private container: HTMLElement | null = null;
  private bgCanvas: HTMLCanvasElement | null = null;
  private webglCanvas: HTMLCanvasElement | null = null;
  private dataCanvas: HTMLCanvasElement | null = null;
  private overlayCanvas: HTMLCanvasElement | null = null;
  private webglRenderer: WebGL2Renderer | null = null;
  private detachListeners: (() => void) | null = null;

  // Dirty flags & rAF scheduling
  private dirtyBase = true;
  private dirtyData = true;
  private dirtyOverlay = true;
  private rafId: number | null = null;
  private inertiaRafId: number | null = null;
  private wheelCommitTimer: ReturnType<typeof setTimeout> | null = null;
  private pendingCompile: { resetScatter: boolean } | null = null;
  private pendingCompileScheduled = false;
  private disposed = false;

  // Sync group
  private syncUnsubscribe: (() => void) | null = null;
  private syncGroup: ChartSyncGroup | null = null;

  // Telemetry
  private metrics: RenderMetrics = {
    fps: 0,
    lastFrameMs: 0,
    hitTestMs: 0,
    compileMs: 0,
    activeRenderer: 'canvas',
    totalSeries: 0,
    visibleSeries: 0,
    totalPoints: 0,
    drawnPoints: 0,
    webglSupported: false,
  };
  private frameTimestamps: number[] = [];
  private lastMetricsEmitTime = 0;
  private clickListeners = new Set<(event: PlotClickEvent) => void>();
  private contextMenuListeners = new Set<(event: PlotContextMenuEvent) => void>();

  // Fine-grained store listeners & cached snapshots (for useSyncExternalStore referential stability!)
  private listeners = new Map<StoreTopic, Set<() => void>>();
  private cachedViewportSnap: ViewportSnapshot | null = null;
  private cachedLegendSnap: LegendSnapshot | null = null;
  private cachedAnnotationsSnap: readonly AnnotationConfig[] | null = null;
  private cachedHistorySnap: StateHistorySnapshot | null = null;

  constructor(initialConfig: ChartConfig = {}) {
    this.id = `slate-${++engineCounter}`;
    this.config = initialConfig;
    this.theme = resolveTheme(initialConfig.theme);
    this.rendererMode = initialConfig.renderer ?? 'auto';
    this.webglSupported = WebGL2Renderer.isSupported();

    if (initialConfig.annotations) {
      this.imperativeAnnotations = [...initialConfig.annotations];
    }

    if (initialConfig.zoomPan && typeof initialConfig.zoomPan === 'object' && initialConfig.zoomPan.mode) {
      this.interactionMode = initialConfig.zoomPan.mode;
    }

    if (initialConfig.initialState) {
      // Apply pre-compile state (visibility, solo, overrides, annotations, renderer, theme)
      this.applySavedStateInternal(initialConfig.initialState, false);
    }

    // Initial compile, spatial index, GPU routing & scales
    this.dataset = this.runCompile();
    if (initialConfig.initialState) {
      // Hydrate dataset-dependent state (partial viewport bounds & selected point coordinates)
      if (initialConfig.initialState.viewport || initialConfig.initialState.selection) {
        this.applySavedStateInternal(
          {
            viewport: initialConfig.initialState.viewport,
            selection: initialConfig.initialState.selection,
          },
          false
        );
      }
    }
    if (this.dataset.series.some((s) => s.type === 'scatter')) {
      this.scatterGrid = new SpatialPointGrid(this.dataset.series);
    }
    this.computeGpuRouting();

    // Apply initial controlled viewport (if provided) after dataDomain is compiled
    if (
      initialConfig.viewport &&
      (initialConfig.viewport.x || initialConfig.viewport.y || initialConfig.viewport.yRight)
    ) {
      const base = this.dataset.dataDomain;
      this.zoomedDomain = {
        x: initialConfig.viewport.x ?? base.x,
        y: initialConfig.viewport.y ?? base.y,
        yRight: initialConfig.viewport.yRight ?? base.yRight,
      };
    }

    this.xScale = createScale('linear', [0, 10], [0, 100]);
    this.yScale = createScale('linear', [0, 10], [100, 0]);
    this.computeLayout();
    this.rebuildScales();
    this.pushHistorySnapshot();
  }

  // ============================================================================
  // Subscriptions & Snapshots (useSyncExternalStore friendly)
  // ============================================================================

  subscribe(topic: StoreTopic, listener: () => void): () => void {
    let set = this.listeners.get(topic);
    if (!set) {
      set = new Set();
      this.listeners.set(topic, set);
    }
    set.add(listener);
    return () => {
      set?.delete(listener);
    };
  }

  onPlotClick(listener: (event: PlotClickEvent) => void): () => void {
    this.clickListeners.add(listener);
    return () => {
      this.clickListeners.delete(listener);
    };
  }

  onContextMenu(listener: (event: PlotContextMenuEvent) => void): () => void {
    this.contextMenuListeners.add(listener);
    return () => {
      this.contextMenuListeners.delete(listener);
    };
  }

  private emit(topics: StoreTopic[]): void {
    for (let i = 0; i < topics.length; i++) {
      const topic = topics[i];
      if (topic === 'viewport' || topic === 'layout') this.cachedViewportSnap = null;
      if (topic === 'legend' || topic === 'data') this.cachedLegendSnap = null;
      if (topic === 'annotations') this.cachedAnnotationsSnap = null;
      if (topic === 'state') this.cachedHistorySnap = null;
      const set = this.listeners.get(topic);
      if (set) {
        for (const fn of set) fn();
      }
    }
  }

  getViewportSnapshot = (): ViewportSnapshot => {
    this.flushPendingCompile(true);
    if (!this.cachedViewportSnap) {
      this.cachedViewportSnap = {
        domain: this.getActiveDomain(),
        dataDomain: this.dataset.dataDomain,
        isZoomed: this.zoomedDomain !== null,
        plot: { ...this.plot },
        width: this.width,
        height: this.height,
        interactionMode: this.interactionMode,
      };
    }
    return this.cachedViewportSnap;
  };

  getHoverSnapshot = (): HoverState => this.hover;

  getSelectionSnapshot = (): SelectionState => this.selection;

  getMetricsSnapshot = (): RenderMetrics => this.metrics;

  getLegendSnapshot = (): LegendSnapshot => {
    this.flushPendingCompile(true);
    if (!this.cachedLegendSnap) {
      const hiddenIds = new Set<string>();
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
          showInLegend: s.showInLegend,
        };
      });
      this.cachedLegendSnap = {
        items,
        hiddenIds,
        soloSeriesId: this.soloSeriesId,
        highlightedSeriesId: this.highlightedSeriesId,
        totalCount: items.length,
        visibleCount,
      };
    }
    return this.cachedLegendSnap;
  };

  getAnnotationsSnapshot = (): readonly AnnotationConfig[] => {
    if (!this.cachedAnnotationsSnap) {
      const merged: AnnotationConfig[] = [];
      for (const ann of this.declarativeAnnotations.values()) merged.push(ann);
      for (const ann of this.imperativeAnnotations) merged.push(ann);
      this.cachedAnnotationsSnap = merged;
    }
    return this.cachedAnnotationsSnap;
  };

  getHistorySnapshot = (): StateHistorySnapshot => {
    if (!this.cachedHistorySnap) {
      this.cachedHistorySnap = {
        canUndo: this.historyIndex > 0,
        canRedo: this.historyIndex < this.historyStack.length - 1,
        version: this.historyVersion,
      };
    }
    return this.cachedHistorySnap;
  };

  getTheme = (): ChartTheme => this.theme;

  getConfig(): ChartConfig {
    return this.config;
  }

  getCompiledDataset(): CompiledDataset {
    this.flushPendingCompile(true);
    return this.dataset;
  }

  getScales(): { x: Scale; y: Scale; yRight: Scale | null } {
    this.flushPendingCompile(true);
    return { x: this.xScale, y: this.yScale, yRight: this.yRightScale };
  }

  getAxesConfig(): { x?: AxisConfig; y?: AxisConfig; yRight?: AxisConfig } {
    return {
      x: this.getEffectiveAxis('x'),
      y: this.getEffectiveAxis('y'),
      yRight: this.getEffectiveAxis('yRight'),
    };
  }

  getPlotRect(): PlotRect {
    return this.plot;
  }

  dataToPixel(x: number | string | Date, y: number, yAxisId: 'left' | 'right' = 'left'): { x: number; y: number } {
    this.flushPendingCompile(true);
    const ys = yAxisId === 'right' && this.yRightScale ? this.yRightScale : this.yScale;
    if (this.dataset.isHorizontal) {
      const numCat = resolveScaleValue(x, ys, this.dataset.categories);
      return {
        x: this.xScale.forward(y),
        y: ys.forward(numCat),
      };
    }
    const numX = resolveScaleValue(x, this.xScale, this.dataset.categories);
    return {
      x: this.xScale.forward(numX),
      y: ys.forward(y),
    };
  }

  pixelToData(px: number, py: number): { x: number; y: number; yRight?: number } {
    this.flushPendingCompile(true);
    return {
      x: this.xScale.invert(px),
      y: this.yScale.invert(py),
      yRight: this.yRightScale ? this.yRightScale.invert(py) : undefined,
    };
  }

  // ============================================================================
  // Configuration & Declarative Registration
  // ============================================================================

  updateConfig(nextConfig: ChartConfig): void {
    const prev = this.config;
    const prevTheme = this.theme;
    this.config = nextConfig;
    this.theme = resolveTheme(nextConfig.theme);
    const themeChanged =
      prevTheme !== this.theme &&
      (prevTheme.name !== this.theme.name ||
        prevTheme.background !== this.theme.background ||
        prevTheme.plotBackground !== this.theme.plotBackground ||
        prevTheme.palette !== this.theme.palette ||
        prevTheme.text !== this.theme.text ||
        prevTheme.textMuted !== this.theme.textMuted ||
        prevTheme.axisLine !== this.theme.axisLine ||
        prevTheme.gridLine !== this.theme.gridLine ||
        prevTheme.crosshair !== this.theme.crosshair ||
        prevTheme.tooltipBackground !== this.theme.tooltipBackground ||
        prevTheme.tooltipBorder !== this.theme.tooltipBorder ||
        prevTheme.fontFamily !== this.theme.fontFamily ||
        prevTheme.monoFontFamily !== this.theme.monoFontFamily ||
        prevTheme.fontSize !== this.theme.fontSize ||
        prevTheme.plotBorder !== this.theme.plotBorder ||
        prevTheme.axisLabelUppercase !== this.theme.axisLabelUppercase ||
        prevTheme.tooltipRadius !== this.theme.tooltipRadius);

    const prevRenderer = this.rendererMode;
    this.rendererMode = nextConfig.renderer ?? 'auto';

    let annotationsDomainChanged = false;
    let annotationsGutterChanged = false;
    if (nextConfig.annotations !== prev.annotations && nextConfig.annotations !== undefined) {
      const hadDomainAnn = this.hasDomainAnnotations(this.imperativeAnnotations);
      const hadGutterAnn = this.hasOutsideGutterAnnotations(this.imperativeAnnotations);
      this.imperativeAnnotations = [...nextConfig.annotations];
      annotationsDomainChanged = hadDomainAnn || this.hasDomainAnnotations(this.imperativeAnnotations);
      annotationsGutterChanged = hadGutterAnn || this.hasOutsideGutterAnnotations(this.imperativeAnnotations);
      this.emit(['annotations']);
    }

    if (nextConfig.zoomPan && typeof nextConfig.zoomPan === 'object' && nextConfig.zoomPan.mode) {
      this.interactionMode = nextConfig.zoomPan.mode;
    }

    let viewportChanged = false;
    if (
      nextConfig.viewport &&
      (nextConfig.viewport.x || nextConfig.viewport.y || nextConfig.viewport.yRight)
    ) {
      const cur = this.getActiveDomain();
      this.zoomedDomain = {
        x: nextConfig.viewport.x ?? cur.x,
        y: nextConfig.viewport.y ?? cur.y,
        yRight: nextConfig.viewport.yRight ?? cur.yRight,
      };
      viewportChanged = true;
    } else if (prev.viewport && !nextConfig.viewport) {
      this.zoomedDomain = null;
      viewportChanged = true;
    }

    const visibilityChanged = !shallowBoolRecordEqual(prev.visibility, nextConfig.visibility);
    const titleLayoutChanged =
      prev.title !== nextConfig.title ||
      prev.subtitle !== nextConfig.subtitle ||
      prev.showTitle !== nextConfig.showTitle ||
      prev.titleAlign !== nextConfig.titleAlign;

    const seriesChanged = prev.series !== nextConfig.series;
    const axesChanged =
      prev.xAxis !== nextConfig.xAxis ||
      prev.yAxis !== nextConfig.yAxis ||
      prev.yAxisRight !== nextConfig.yAxisRight;
    const needsCompile =
      seriesChanged || axesChanged || prevTheme.palette !== this.theme.palette || annotationsDomainChanged;

    if (themeChanged) {
      this.emit(['theme']);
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
    if (
      prev.padding !== nextConfig.padding ||
      prev.plugins !== nextConfig.plugins ||
      prev.a11y !== nextConfig.a11y ||
      titleLayoutChanged ||
      annotationsGutterChanged ||
      viewportChanged
    ) {
      this.computeLayout();
      this.rebuildScales();
      this.emit(['viewport', 'layout']);
    }
    this.dirtyBase = true;
    this.dirtyData = true;
    this.dirtyOverlay = true;
    this.scheduleRender();
  }

  /**
   * Register a custom Canvas 2D plugin (runs in live render AND high-DPI image export).
   */
  use(plugin: ChartPlugin): () => void {
    const existing = this.registeredPlugins.get(plugin.id);
    const order = existing ? existing.order : ++this.pluginCounter;
    this.registeredPlugins.set(plugin.id, { order, plugin });
    if (plugin.hasEndLabel) {
      this.computeLayout();
      this.rebuildScales();
      this.emit(['layout', 'viewport']);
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
          this.emit(['layout', 'viewport']);
        }
        this.dirtyBase = true;
        this.dirtyData = true;
        this.dirtyOverlay = true;
        this.scheduleRender();
      }
    };
  }

  private getEffectivePlugins(): ChartPlugin[] {
    const out: ChartPlugin[] = [];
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
  appendPoints(
    seriesId: string,
    xValues: number | readonly number[] | Float64Array,
    yValues: number | readonly number[] | Float64Array,
    options?: { maxPoints?: number; autoFollow?: boolean }
  ): void {
    this.flushPendingCompile();
    const s = this.dataset.series.find((item) => item.id === seriesId);
    if (!s || (s.type !== 'line' && s.type !== 'area' && s.type !== 'scatter')) return;

    const addX = typeof xValues === 'number' ? [xValues] : xValues;
    const addY = typeof yValues === 'number' ? [yValues] : yValues;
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
      const sourceDataRef = (s.config as { data?: unknown }).data;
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

    // Update series bounds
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
    // Clear stale parallel metadata/size buffers if point indices shifted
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
        x: [maxX - span, maxX],
      };
      viewportMoved = true;
    }

    if (s.type === 'scatter') {
      this.scatterGrid = new SpatialPointGrid(this.dataset.series);
    }

    this.computeGpuRouting();
    this.rebuildScales();
    this.webglRenderer?.markGeometryDirty();
    this.dirtyBase = true;
    this.dirtyData = true;
    this.dirtyOverlay = true;
    this.emit(['viewport', 'data']);
    if (viewportMoved && this.zoomedDomain) {
      this.config.onViewportChange?.(this.zoomedDomain, true);
      this.syncGroup?.emitViewport({
        sourceId: this.id,
        domain: this.zoomedDomain,
        isZoomed: true,
      });
    }
    this.scheduleRender();
  }

  /**
   * Imperatively replace data for a single series without recreating React props.
   */
  updateSeriesData(seriesId: string, nextData: SeriesDataInput): void {
    this.streamedBuffers.delete(seriesId);
    const existing = this.declarativeSeries.get(seriesId);
    if (existing && (existing.config.type === 'line' || existing.config.type === 'area' || existing.config.type === 'scatter' || existing.config.type === 'bar')) {
      existing.config = { ...existing.config, data: nextData } as SeriesConfig;
      this.recompileAndRender(true);
      return;
    }
    if (this.config.series) {
      const nextList = this.config.series.map((s) =>
        s.id === seriesId && (s.type === 'line' || s.type === 'area' || s.type === 'scatter' || s.type === 'bar')
          ? ({ ...s, data: nextData } as SeriesConfig)
          : s
      );
      this.config = { ...this.config, series: nextList };
      this.recompileAndRender(true);
    }
  }

  /**
   * Zoom smoothly to the bounding extent of a single series.
   */
  zoomToSeries(seriesId: string, padRatio = 0.06): void {
    this.flushPendingCompile();
    const s = this.dataset.series.find((item) => item.id === seriesId);
    if (!s || !Number.isFinite(s.minX) || !Number.isFinite(s.minY)) return;
    if (this.dataset.isHorizontal) {
      const dx = (s.maxY - s.minY || 1) * padRatio;
      const dy = (s.maxX - s.minX || 1) * padRatio;
      this.zoomTo({ x: [s.minY - dx, s.maxY + dx], y: [s.minX - dy, s.maxX + dy] }, true);
      return;
    }
    const dx = (s.maxX - s.minX || 1) * padRatio;
    const dy = (s.maxY - s.minY || 1) * padRatio;
    if (s.yAxisId === 'right' && this.dataset.hasRightAxis) {
      this.zoomTo({ x: [s.minX - dx, s.maxX + dx], yRight: [s.minY - dy, s.maxY + dy] }, true);
    } else {
      this.zoomTo({ x: [s.minX - dx, s.maxX + dx], y: [s.minY - dy, s.maxY + dy] }, true);
    }
  }

  /**
   * Return the visible data slice (x, y) for a series within the current viewport.
   */
  getVisibleData(seriesId: string): { x: Float64Array; y: Float64Array; startIndex: number; endIndex: number } | null {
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
        endIndex: end,
      };
    }
    return { x: s.xs, y: s.ys, startIndex: 0, endIndex: s.pointCount - 1 };
  }

  private scheduleDeclarativeCompile(resetScatter: boolean): void {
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

  private flushPendingCompile(deferEmit = false): void {
    if (!this.pendingCompile) return;
    const { resetScatter } = this.pendingCompile;
    this.pendingCompile = null;
    this.recompileAndRender(resetScatter, deferEmit);
  }

  upsertDeclarativeSeries(id: string, cfg: SeriesConfig): void {
    const existing = this.declarativeSeries.get(id);
    // If caller explicitly changed the JSX `visible` prop (uncontrolled mode), clear stale legend override
    if (
      existing &&
      this.config.visibility === undefined &&
      existing.config.visible !== cfg.visible
    ) {
      delete this.visibility[id];
    }
    const order = existing ? existing.order : ++this.declarativeSeriesCounter;
    this.declarativeSeries.set(id, { order, config: cfg });
    this.scheduleDeclarativeCompile(true);
  }

  removeDeclarativeSeries(id: string): void {
    if (this.declarativeSeries.delete(id)) {
      this.streamedBuffers.delete(id);
      this.scheduleDeclarativeCompile(true);
    }
  }

  registerDeclarativeSeries(id: string, cfg: SeriesConfig): () => void {
    this.upsertDeclarativeSeries(id, cfg);
    return () => this.removeDeclarativeSeries(id);
  }

  registerDeclarativeAxis(slot: 'x' | 'y' | 'yRight', cfg: AxisConfig | undefined): void {
    this.declarativeAxes[slot] = cfg;
    this.scheduleDeclarativeCompile(false);
  }

  private isDomainAnnotation(a: AnnotationConfig | undefined): boolean {
    return (
      a !== undefined &&
      (a.type === 'line' || a.type === 'band' || a.type === 'box') &&
      Boolean(a.includeInDomain)
    );
  }

  private hasDomainAnnotations(list: readonly AnnotationConfig[]): boolean {
    for (let i = 0; i < list.length; i++) {
      if (this.isDomainAnnotation(list[i])) return true;
    }
    return false;
  }

  private isOutsideGutterAnnotation(a: AnnotationConfig | undefined): boolean {
    return (
      a !== undefined &&
      a.type === 'line' &&
      a.labelPlacement === 'outside' &&
      Boolean(a.label) &&
      a.showLabel !== false
    );
  }

  private hasOutsideGutterAnnotations(list: readonly AnnotationConfig[]): boolean {
    for (let i = 0; i < list.length; i++) {
      if (this.isOutsideGutterAnnotation(list[i])) return true;
    }
    return false;
  }

  private getRawAnnotations(): AnnotationConfig[] {
    const merged: AnnotationConfig[] = [];
    for (const ann of this.declarativeAnnotations.values()) merged.push(ann);
    for (const ann of this.imperativeAnnotations) merged.push(ann);
    return merged;
  }

  private getEffectiveVisibilityMap(): Readonly<Record<string, boolean>> {
    return this.config.visibility ?? this.visibility;
  }

  private buildCompleteVisibilityMap(
    overrides: Readonly<Record<string, boolean>>,
    soloId: string | null = this.soloSeriesId
  ): Record<string, boolean> {
    const map: Record<string, boolean> = {};
    for (let i = 0; i < this.dataset.series.length; i++) {
      const s = this.dataset.series[i];
      const base = overrides[s.id] !== undefined ? overrides[s.id] : s.config.visible ?? true;
      map[s.id] = soloId !== null ? s.id === soloId : base;
    }
    return map;
  }

  upsertDeclarativeAnnotation(id: string, ann: AnnotationConfig): void {
    const prev = this.declarativeAnnotations.get(id);
    const affectsDomain = this.isDomainAnnotation(ann) || this.isDomainAnnotation(prev);
    const affectsGutter = this.isOutsideGutterAnnotation(ann) || this.isOutsideGutterAnnotation(prev);
    this.declarativeAnnotations.set(id, ann);
    this.dirtyBase = true;
    this.dirtyData = true;
    this.emit(['annotations']);
    if (affectsDomain) {
      this.scheduleDeclarativeCompile(false);
    } else {
      if (affectsGutter) {
        this.computeLayout();
        this.rebuildScales();
        this.emit(['layout', 'viewport']);
      }
      this.scheduleRender();
    }
  }

  removeDeclarativeAnnotation(id: string): void {
    const prev = this.declarativeAnnotations.get(id);
    if (this.declarativeAnnotations.delete(id)) {
      const affectsDomain = this.isDomainAnnotation(prev);
      const affectsGutter = this.isOutsideGutterAnnotation(prev);
      this.dirtyBase = true;
      this.dirtyData = true;
      this.emit(['annotations']);
      if (affectsDomain) {
        this.scheduleDeclarativeCompile(false);
      } else {
        if (affectsGutter) {
          this.computeLayout();
          this.rebuildScales();
          this.emit(['layout', 'viewport']);
        }
        this.scheduleRender();
      }
    }
  }

  registerDeclarativeAnnotation(id: string, ann: AnnotationConfig): () => void {
    this.upsertDeclarativeAnnotation(id, ann);
    return () => this.removeDeclarativeAnnotation(id);
  }

  private getMergedSeriesConfigs(): SeriesConfig[] {
    const applyStream = (cfg: SeriesConfig): SeriesConfig => {
      if (cfg.type !== 'line' && cfg.type !== 'area' && cfg.type !== 'scatter') return cfg;
      const streamed = this.streamedBuffers.get(cfg.id);
      if (!streamed) return cfg;
      if (cfg.data === streamed.sourceDataRef) {
        return {
          ...cfg,
          data: {
            x: streamed.xs.subarray(0, streamed.len),
            y: streamed.ys.subarray(0, streamed.len),
          },
        } as SeriesConfig;
      }
      // Caller supplied brand-new data reference — drop old streamed buffer
      this.streamedBuffers.delete(cfg.id);
      return cfg;
    };

    const out: SeriesConfig[] = [];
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

  private getEffectiveAxis(slot: 'x' | 'y' | 'yRight'): AxisConfig | undefined {
    const fromCfg =
      slot === 'x'
        ? this.config.xAxis
        : slot === 'y'
        ? this.config.yAxis
        : this.config.yAxisRight;
    const fromDec = this.declarativeAxes[slot];
    if (!fromCfg && !fromDec) return undefined;
    return { ...fromCfg, ...fromDec };
  }

  private runCompile(): CompiledDataset {
    const allSeries = this.getMergedSeriesConfigs();
    return compileDataset({
      series: allSeries,
      theme: this.theme,
      xAxis: this.getEffectiveAxis('x'),
      yAxis: this.getEffectiveAxis('y'),
      yAxisRight: this.getEffectiveAxis('yRight'),
      annotations: this.getRawAnnotations(),
      visibility: this.getEffectiveVisibilityMap(),
      soloSeriesId: this.config.visibility !== undefined ? null : this.soloSeriesId,
      seriesOverrides: this.seriesOverrides,
    });
  }

  private computeGpuRouting(): void {
    const series = this.dataset.series;
    const mask = new Uint8Array(series.length);

    const canUseWebGL = this.webglSupported && this.rendererMode !== 'canvas';
    if (!canUseWebGL || series.length === 0) {
      this.gpuSeriesMask = mask;
      this.activeRenderer = 'canvas';
      return;
    }

    const vertThreshold = this.config.webglThreshold?.vertices ?? 15000;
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

    const engageWebGL =
      this.rendererMode === 'webgl' ||
      eligibleVertices >= vertThreshold ||
      eligibleSeries >= seriesThreshold;

    if (!engageWebGL || eligibleSeries === 0) {
      this.gpuSeriesMask = mask;
      this.activeRenderer = 'canvas';
      return;
    }

    for (let i = 0; i < series.length; i++) {
      if (this.isWebGLEligibleSeries(series[i])) {
        mask[i] = 1;
      }
    }
    this.gpuSeriesMask = mask;
    this.activeRenderer = hasCanvasOnlySeries ? 'hybrid' : 'webgl2';
  }

  private isWebGLEligibleSeries(s: CompiledSeries): boolean {
    if (s.type === 'line') {
      const cfg = s.config as LineSeriesConfig;
      // Dashed lines, smooth Bezier curves, signal smoothing, step lines, point markers, stylers, and data labels stay on Canvas 2D
      if (cfg.lineDash && cfg.lineDash.length > 0) return false;
      if (cfg.curve && cfg.curve !== 'linear') return false;
      if (cfg.smooth && (cfg.smooth === true || cfg.smooth.enabled !== false)) return false;
      if (cfg.showPoints) return false;
      if (cfg.itemStyler || cfg.dataLabels) return false;
      return true;
    }
    if (s.type === 'scatter') {
      const cfg = s.config as ScatterSeriesConfig;
      // Per-point colors/shapes, boundary outlier clamping, stroked markers, dynamic itemStylers, and data labels stay on Canvas 2D
      if (
        s.pointColors ||
        s.pointShapes ||
        resolveClampOutliersConfig(cfg.clampOutliers) ||
        cfg.strokeColor ||
        cfg.itemStyler ||
        cfg.dataLabels
      ) {
        return false;
      }
      return true;
    }
    return false;
  }

  private recomputeDataDomainFromSeries(): void {
    const series = this.dataset.series;
    let dMinX = Infinity;
    let dMaxX = -Infinity;
    let dMinY = Infinity;
    let dMaxY = -Infinity;
    let dMinYR = Infinity;
    let dMaxYR = -Infinity;

    const includeBounds = (ser: CompiledSeries) => {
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
          if (ser.yAxisId === 'right') {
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
      if (ann.type === 'box') {
        if (ann.xMin !== undefined) {
          const v = resolveScaleValue(ann.xMin, this.xScale, this.dataset.categories);
          if (Number.isFinite(v)) {
            if (v < dMinX) dMinX = v;
            if (v > dMaxX) dMaxX = v;
          }
        }
        if (ann.xMax !== undefined) {
          const v = resolveScaleValue(ann.xMax, this.xScale, this.dataset.categories);
          if (Number.isFinite(v)) {
            if (v < dMinX) dMinX = v;
            if (v > dMaxX) dMaxX = v;
          }
        }
        if (ann.yMin !== undefined && Number.isFinite(ann.yMin)) {
          if (ann.yAxisId === 'right') {
            if (ann.yMin < dMinYR) dMinYR = ann.yMin;
            if (ann.yMin > dMaxYR) dMaxYR = ann.yMin;
          } else {
            if (ann.yMin < dMinY) dMinY = ann.yMin;
            if (ann.yMin > dMaxY) dMaxY = ann.yMin;
          }
        }
        if (ann.yMax !== undefined && Number.isFinite(ann.yMax)) {
          if (ann.yAxisId === 'right') {
            if (ann.yMax < dMinYR) dMinYR = ann.yMax;
            if (ann.yMax > dMaxYR) dMaxYR = ann.yMax;
          } else {
            if (ann.yMax < dMinY) dMinY = ann.yMax;
            if (ann.yMax > dMaxY) dMaxY = ann.yMax;
          }
        }
        continue;
      }
      if (ann.type !== 'line' && ann.type !== 'band') continue;
      const expandVal = (raw: number | string | Date) => {
        const scale =
          ann.axis === 'x'
            ? this.xScale
            : ann.yAxisId === 'right' && this.yRightScale
            ? this.yRightScale
            : this.yScale;
        const v = resolveScaleValue(raw, scale, this.dataset.categories);
        if (!Number.isFinite(v)) return;
        if (ann.axis === 'x') {
          if (v < dMinX) dMinX = v;
          if (v > dMaxX) dMaxX = v;
        } else if (ann.yAxisId === 'right') {
          if (v < dMinYR) dMinYR = v;
          if (v > dMaxYR) dMaxYR = v;
        } else {
          if (v < dMinY) dMinY = v;
          if (v > dMaxY) dMaxY = v;
        }
      };
      if (ann.type === 'line') {
        expandVal(ann.value);
      } else {
        expandVal(ann.from);
        expandVal(ann.to);
      }
    }

    const xAxis = this.getEffectiveAxis('x');
    const yAxis = this.getEffectiveAxis('y');
    const yAxisRight = this.getEffectiveAxis('yRight');

    const padAxis = (
      lo: number,
      hi: number,
      scaleType: Scale['type'],
      axisCfg: AxisConfig | undefined,
      defaultPad: number
    ): [number, number] => {
      if (!Number.isFinite(lo) || !Number.isFinite(hi)) return [0, 10];
      let min = lo;
      let max = hi;
      if (min === max) {
        const d = min === 0 ? 1 : Math.abs(min) * 0.1;
        min -= d;
        max += d;
      }
      const padRatio = axisCfg?.domainPadding ?? defaultPad;
      if (padRatio > 0 && scaleType !== 'log') {
        const span = max - min;
        if (axisCfg?.min !== 'dataMin') min -= span * padRatio;
        if (axisCfg?.max !== 'dataMax') max += span * padRatio;
      }
      if (typeof axisCfg?.min === 'number') min = axisCfg.min;
      if (typeof axisCfg?.max === 'number') max = axisCfg.max;
      if (scaleType === 'log') {
        min = Math.max(1e-6, min);
        max = Math.max(min * 10, max);
      }
      return [min, max];
    };

    const nextX =
      this.dataset.xScaleType === 'band'
        ? this.dataset.dataDomain.x
        : padAxis(dMinX, dMaxX, this.dataset.xScaleType, xAxis, this.dataset.isHorizontal ? 0.06 : 0);
    const nextY =
      this.dataset.yScaleType === 'band'
        ? this.dataset.dataDomain.y
        : padAxis(dMinY, dMaxY, this.dataset.yScaleType, yAxis, this.dataset.isHorizontal ? 0 : 0.06);
    const nextYR =
      this.dataset.hasRightAxis && Number.isFinite(dMinYR) && Number.isFinite(dMaxYR)
        ? padAxis(dMinYR, dMaxYR, this.dataset.yRightScaleType, yAxisRight, 0.06)
        : this.dataset.dataDomain.yRight;

    this.dataset.dataDomain = { x: nextX, y: nextY, yRight: nextYR };
  }

  private recompileAndRender(resetScatterIndex = true, deferEmit = false): void {
    this.dataset = this.runCompile();
    if (resetScatterIndex) {
      const hasScatter = this.dataset.series.some((s) => s.type === 'scatter');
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
          this.emit(['data', 'legend', 'viewport']);
        }
      });
    } else {
      this.emit(['data', 'legend', 'viewport']);
    }
    this.scheduleRender();
  }

  // ============================================================================
  // Layout & Scales
  // ============================================================================

  private shouldDrawCanvasTitle(): boolean {
    return this.config.showTitle !== false && Boolean(this.config.title || this.config.subtitle);
  }

  private getCanvasTitleHeight(): number {
    if (!this.shouldDrawCanvasTitle()) return 0;
    if (this.config.title && this.config.subtitle) return 44;
    if (this.config.title) return 28;
    return 22;
  }

  private computePlotRectForSize(targetW: number, targetH: number, includeTitleHeader = true): PlotRect {
    const xAxis = this.getEffectiveAxis('x');
    const yAxis = this.getEffectiveAxis('y');
    const yAxisRight = this.getEffectiveAxis('yRight');
    const p = this.config.padding;

    let autoLeft = yAxis?.visible === false ? 14 : yAxis?.label ? 68 : 56;
    if (yAxis?.visible !== false && this.dataset.yScaleType === 'band' && this.dataset.categories.length > 0) {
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
      if (a.type === 'line' && a.labelPlacement === 'outside' && a.label && a.showLabel !== false) {
        if (a.axis === 'x') {
          hasOutsideXLabel = true;
        } else {
          if (a.label.length > maxOutsideYChars) maxOutsideYChars = a.label.length;
        }
      }
    }
    const hasOutsideYLabel = maxOutsideYChars > 0;

    const hasEndLabels =
      hasOutsideYLabel ||
      this.dataset.series.some((s) => {
        if (!s.visible || (s.type !== 'line' && s.type !== 'area')) return false;
        const dl = s.config.dataLabels;
        if (!dl) return false;
        if (typeof dl === 'object' && dl.enabled === false) return false;
        if (typeof dl === 'object' && dl.position === 'end') return true;
        if (dl === true && s.pointCount > 24) return true;
        return false;
      }) ||
      this.getEffectivePlugins().some((pl) => pl.hasEndLabel === true);

    const autoRightForLabels =
      maxOutsideYChars > 0 ? Math.min(124, Math.max(78, Math.ceil(maxOutsideYChars * 6.8) + 26)) : 78;

    const padLeft = p?.left ?? autoLeft;
    const padRight =
      p?.right ??
      (this.dataset.hasRightAxis ? (yAxisRight?.label ? 68 : 54) : hasEndLabels ? autoRightForLabels : 20);
    const titleH = includeTitleHeader ? this.getCanvasTitleHeight() : 0;
    const extraTop = hasOutsideXLabel ? 16 : 0;
    const padTop = (p?.top ?? DEFAULT_PADDING.top) + titleH + extraTop;
    const padBottom = p?.bottom ?? (xAxis?.visible === false ? 14 : xAxis?.label ? 52 : 36);

    return {
      x: padLeft,
      y: padTop,
      width: Math.max(10, targetW - padLeft - padRight),
      height: Math.max(10, targetH - padTop - padBottom),
    };
  }

  private computeLayout(): void {
    this.plot = this.computePlotRectForSize(this.width, this.height);
  }

  private getActiveDomain(): ViewportDomain {
    return this.zoomedDomain ?? this.dataset.dataDomain;
  }

  private buildScalesForPlot(plot: PlotRect, dom: ViewportDomain): { x: Scale; y: Scale; yRight: Scale | null } {
    const xAxis = this.getEffectiveAxis('x');
    const yAxis = this.getEffectiveAxis('y');
    const yAxisRight = this.getEffectiveAxis('yRight');

    const xRange: [number, number] = xAxis?.invert
      ? [plot.x + plot.width, plot.x]
      : [plot.x, plot.x + plot.width];
    const yRange: [number, number] = yAxis?.invert
      ? [plot.y, plot.y + plot.height]
      : [plot.y + plot.height, plot.y];
    const yRightRange: [number, number] = yAxisRight?.invert
      ? [plot.y, plot.y + plot.height]
      : [plot.y + plot.height, plot.y];

    const x = createScale(this.dataset.xScaleType, dom.x, xRange, {
      timezone: xAxis?.timezone,
      logBase: xAxis?.logBase,
      symlogConstant: xAxis?.symlogConstant,
      categories: this.dataset.categories,
      paddingInner: xAxis?.paddingInner,
      paddingOuter: xAxis?.paddingOuter,
    });

    const y = createScale(this.dataset.yScaleType, dom.y, yRange, {
      timezone: yAxis?.timezone,
      logBase: yAxis?.logBase,
      symlogConstant: yAxis?.symlogConstant,
      categories: this.dataset.categories,
      paddingInner: yAxis?.paddingInner,
      paddingOuter: yAxis?.paddingOuter,
    });

    const yRight =
      this.dataset.hasRightAxis && dom.yRight
        ? createScale(this.dataset.yRightScaleType, dom.yRight, yRightRange, {
            logBase: yAxisRight?.logBase,
            symlogConstant: yAxisRight?.symlogConstant,
          })
        : null;

    return { x, y, yRight };
  }

  private rebuildScales(): void {
    const scales = this.buildScalesForPlot(this.plot, this.getActiveDomain());
    this.xScale = scales.x;
    this.yScale = scales.y;
    this.yRightScale = scales.yRight;
  }

  resize(
    width: number,
    height: number,
    dpr?: number,
    exactDeviceSize?: { width: number; height: number }
  ): void {
    const nextW = Math.max(1, width);
    const nextH = Math.max(1, height);
    const nativeDpr =
      this.config.pixelRatio ??
      dpr ??
      (typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 4) : 1);
    const nextDevW = exactDeviceSize
      ? Math.max(1, Math.round(exactDeviceSize.width))
      : Math.max(1, Math.round(nextW * nativeDpr));
    const nextDevH = exactDeviceSize
      ? Math.max(1, Math.round(exactDeviceSize.height))
      : Math.max(1, Math.round(nextH * nativeDpr));
    const effectiveDpr = exactDeviceSize ? nextDevW / nextW : nativeDpr;

    if (
      Math.abs(nextW - this.width) < 0.05 &&
      Math.abs(nextH - this.height) < 0.05 &&
      nextDevW === this.deviceWidth &&
      nextDevH === this.deviceHeight
    ) {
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
    this.emit(['layout', 'viewport']);
    this.scheduleRender();
  }

  // ============================================================================
  // DOM Mounting & Rendering Pipeline
  // ============================================================================

  mount(
    container: HTMLElement,
    canvases: {
      bg: HTMLCanvasElement;
      webgl: HTMLCanvasElement;
      data: HTMLCanvasElement;
      overlay: HTMLCanvasElement;
    }
  ): () => void {
    this.unmount();
    // Allow clean re-mounting under React 18/19 StrictMode double-effect lifecycle
    this.disposed = false;
    this.container = container;
    this.bgCanvas = canvases.bg;
    this.webglCanvas = canvases.webgl;
    this.dataCanvas = canvases.data;
    this.overlayCanvas = canvases.overlay;

    if (this.webglSupported && !this.webglRenderer) {
      try {
        this.webglRenderer = new WebGL2Renderer(canvases.webgl, () => {
          // Transparently fall back to Canvas 2D if the browser evicts the WebGL context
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
      const nativeDpr =
        this.config.pixelRatio ??
        (typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 4) : 1);
      this.width = Math.max(1, rect.width);
      this.height = Math.max(1, rect.height);
      this.dpr = nativeDpr;
      this.deviceWidth = Math.max(1, Math.round(this.width * nativeDpr));
      this.deviceHeight = Math.max(1, Math.round(this.height * nativeDpr));
      this.computeLayout();
      this.rebuildScales();
      this.emit(['layout', 'viewport']);
    }

    this.dirtyBase = true;
    this.dirtyData = true;
    this.dirtyOverlay = true;
    // Render synchronously on mount so frame 0 has crisp canvas dimensions & pixels immediately
    this.renderNow();

    return () => this.unmount();
  }

  revive(): void {
    this.disposed = false;
    if (this.bgCanvas) {
      this.dirtyBase = true;
      this.dirtyData = true;
      this.dirtyOverlay = true;
      this.scheduleRender();
    }
  }

  unmount(): void {
    if (this.detachListeners) {
      this.detachListeners();
      this.detachListeners = null;
    }
    if (this.rafId !== null && typeof cancelAnimationFrame !== 'undefined') {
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

  dispose(): void {
    this.disposed = true;
    this.unmount();
    this.detachSyncGroup();
  }

  private scheduleRender(): void {
    if (this.disposed || !this.bgCanvas || this.rafId !== null) return;
    if (typeof requestAnimationFrame === 'undefined') {
      this.renderNow();
      return;
    }
    this.rafId = requestAnimationFrame(() => {
      this.rafId = null;
      this.renderNow();
    });
  }

  private prepareCanvas2D(canvas: HTMLCanvasElement): CanvasRenderingContext2D | null {
    const devW = Math.max(1, this.deviceWidth);
    const devH = Math.max(1, this.deviceHeight);
    if (canvas.width !== devW || canvas.height !== devH) {
      canvas.width = devW;
      canvas.height = devH;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.setTransform(devW / this.width, 0, 0, devH / this.height, 0, 0);
    return ctx;
  }

  renderNow(): void {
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
          xAxis: this.getEffectiveAxis('x'),
          yAxis: this.getEffectiveAxis('y'),
          yAxisRight: this.getEffectiveAxis('yRight'),
          grid: this.config.grid,
          plotBorder: this.config.plotBorder,
          annotations,
          categories: this.dataset.categories,
          series: this.dataset.series,
          isHorizontal: this.dataset.isHorizontal,
          plugins,
          title: this.shouldDrawCanvasTitle() ? this.config.title : undefined,
          subtitle: this.shouldDrawCanvasTitle() ? this.config.subtitle : undefined,
          titleAlign: this.config.titleAlign,
        });
      }
      this.dirtyBase = false;
    }

    if (this.dirtyData) {
      let gpuDrawn = 0;
      if (this.activeRenderer !== 'canvas' && this.webglRenderer) {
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
          gpuSeriesMask: this.gpuSeriesMask,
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
          gpuSeriesMask: this.activeRenderer !== 'canvas' ? this.gpuSeriesMask : null,
          xScale: this.xScale,
          yScale: this.yScale,
          yRightScale: this.yRightScale,
          xAxis: this.getEffectiveAxis('x'),
          yAxis: this.getEffectiveAxis('y'),
          yAxisRight: this.getEffectiveAxis('yRight'),
          grid: this.config.grid,
          plotBorder: this.config.plotBorder,
          annotations,
          categories: this.dataset.categories,
          isHorizontal: this.dataset.isHorizontal,
          highlightedSeriesId: this.highlightedSeriesId,
          dimOpacity,
          plugins,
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
          xAxis: this.getEffectiveAxis('x'),
          yAxis: this.getEffectiveAxis('y'),
          yAxisRight: this.getEffectiveAxis('yRight'),
          isHorizontal: this.dataset.isHorizontal,
          categories: this.dataset.categories,
          hover: this.hover,
          selection: this.selection,
          highlightedSeriesId: this.highlightedSeriesId,
          crosshair: this.config.crosshair ?? true,
          brushRect: this.brushRect,
          plugins,
        });
      }
      this.dirtyOverlay = false;
    }

    const t1 = performance.now();
    this.recordFrameMetrics(t1 - t0, drawnPoints);
  }

  private recordFrameMetrics(frameMs: number, drawnPoints: number): void {
    const now = performance.now();
    this.frameTimestamps.push(now);
    while (this.frameTimestamps.length > 0 && now - this.frameTimestamps[0] > 1000) {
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
      webglSupported: this.webglSupported,
    };

    const structuralChange =
      prevRenderer !== this.metrics.activeRenderer ||
      prevSeries !== this.metrics.totalSeries ||
      prevPoints !== this.metrics.totalPoints;

    if (structuralChange || now - this.lastMetricsEmitTime >= 100) {
      this.lastMetricsEmitTime = now;
      this.emit(['metrics']);
    }
  }

  // ============================================================================
  // Zoom, Pan, Brush, Touch & Keyboard Interactions
  // ============================================================================

  private getZoomConfig(): Required<ZoomPanConfig> {
    const zp = this.config.zoomPan;
    if (zp === false) {
      return {
        enabled: false,
        axes: 'none',
        wheelZoom: false,
        dragPan: false,
        pinchZoom: false,
        shiftBrushZoom: false,
        doubleClickReset: false,
        inertia: false,
        minZoom: 0.25,
        maxZoom: 1e6,
        mode: this.interactionMode,
      };
    }
    const obj = typeof zp === 'object' ? zp : {};
    return {
      enabled: obj.enabled ?? true,
      axes: obj.axes ?? 'xy',
      wheelZoom: obj.wheelZoom ?? true,
      dragPan: obj.dragPan ?? true,
      pinchZoom: obj.pinchZoom ?? true,
      shiftBrushZoom: obj.shiftBrushZoom ?? true,
      doubleClickReset: obj.doubleClickReset ?? true,
      inertia: obj.inertia ?? true,
      minZoom: obj.minZoom ?? 0.25,
      maxZoom: obj.maxZoom ?? 1e6,
      mode: this.interactionMode,
    };
  }

  setInteractionMode(mode: InteractionMode): void {
    if (this.interactionMode === mode) return;
    this.interactionMode = mode;
    this.emit(['viewport']);
  }

  private scheduleWheelHistoryCommit(): void {
    if (this.wheelCommitTimer !== null) {
      clearTimeout(this.wheelCommitTimer);
    }
    this.wheelCommitTimer = setTimeout(() => {
      this.wheelCommitTimer = null;
      if (this.disposed) return;
      this.pushHistorySnapshot();
      this.emit(['state']);
      this.config.onStateChange?.(this.exportState());
    }, 300);
  }

  zoomBy(factor: number, anchorPx?: { x: number; y: number }, commitHistory = false): void {
    this.flushPendingCompile();
    const zcfg = this.getZoomConfig();
    if (!zcfg.enabled || zcfg.axes === 'none') return;
    const cur = this.getActiveDomain();
    const base = this.dataset.dataDomain;
    const ax = anchorPx?.x ?? this.plot.x + this.plot.width * 0.5;
    const ay = anchorPx?.y ?? this.plot.y + this.plot.height * 0.5;

    // Scale-aware pixel-space zoom works identically across linear, time, band, log, symlog, and inverted axes!
    const zoomAxis = (
      scale: Scale,
      curDom: [number, number],
      baseDom: [number, number],
      anchorPixel: number
    ): [number, number] => {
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
        return [...curDom] as [number, number];
      }
      return [d0, d1];
    };

    const nextX =
      zcfg.axes === 'x' || zcfg.axes === 'xy'
        ? zoomAxis(this.xScale, cur.x, base.x, ax)
        : ([...cur.x] as [number, number]);
    const nextY =
      zcfg.axes === 'y' || zcfg.axes === 'xy'
        ? zoomAxis(this.yScale, cur.y, base.y, ay)
        : ([...cur.y] as [number, number]);
    const nextYR =
      cur.yRight && base.yRight && this.yRightScale
        ? zcfg.axes === 'y' || zcfg.axes === 'xy'
          ? zoomAxis(this.yRightScale, cur.yRight, base.yRight, ay)
          : ([...cur.yRight] as [number, number])
        : cur.yRight;

    this.setViewportDomain({ x: nextX, y: nextY, yRight: nextYR }, commitHistory);
  }

  zoomIn(factor = 0.72): void {
    this.zoomBy(factor, undefined, true);
  }

  zoomOut(factor = 1.38): void {
    this.zoomBy(factor, undefined, true);
  }

  zoomTo(domain: Partial<ViewportDomain>, commitHistory = true): void {
    this.flushPendingCompile();
    const cur = this.getActiveDomain();
    this.setViewportDomain(
      {
        x: domain.x ?? cur.x,
        y: domain.y ?? cur.y,
        yRight: domain.yRight ?? cur.yRight,
      },
      commitHistory
    );
  }

  panByPixels(dxPx: number, dyPx: number, commitHistory = false): void {
    this.flushPendingCompile();
    const zcfg = this.getZoomConfig();
    if (!zcfg.enabled || zcfg.axes === 'none') return;
    const cur = this.getActiveDomain();

    let nextX: [number, number] = [...cur.x];
    let nextY: [number, number] = [...cur.y];
    let nextYR: [number, number] | undefined = cur.yRight ? [...cur.yRight] : undefined;

    if ((zcfg.axes === 'x' || zcfg.axes === 'xy') && dxPx !== 0) {
      const x0 = this.xScale.invert(this.xScale.range[0] - dxPx);
      const x1 = this.xScale.invert(this.xScale.range[1] - dxPx);
      if (Number.isFinite(x0) && Number.isFinite(x1) && x0 !== x1) {
        nextX = [x0, x1];
      }
    }
    if ((zcfg.axes === 'y' || zcfg.axes === 'xy') && dyPx !== 0) {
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

  resetZoom(commitHistory = true): void {
    this.stopInertia();
    this.zoomedDomain = null;
    this.rebuildScales();
    this.dirtyBase = true;
    this.dirtyData = true;
    this.dirtyOverlay = true;
    if (commitHistory) this.pushHistorySnapshot();
    this.emit(['viewport', 'state']);
    this.config.onViewportChange?.(this.dataset.dataDomain, false);
    if (commitHistory) this.config.onStateChange?.(this.exportState());
    this.syncGroup?.emitViewport({
      sourceId: this.id,
      domain: this.dataset.dataDomain,
      isZoomed: false,
    });
    this.scheduleRender();
  }

  private clampDomainRange(
    dom: [number, number],
    clampSpec: AxisConfig['domainClamp'],
    dataBounds: [number, number],
    scale: Scale
  ): [number, number] {
    if (clampSpec === false) return dom;
    const rawBounds = Array.isArray(clampSpec) ? clampSpec : dataBounds;
    const bMin = Math.min(rawBounds[0], rawBounds[1]);
    const bMax = Math.max(rawBounds[0], rawBounds[1]);
    if (!Number.isFinite(bMin) || !Number.isFinite(bMax) || bMin === bMax) return dom;
    if (scale.type === 'log' || scale.type === 'symlog') {
      const tbMin = transformScaleValue(bMin, scale);
      const tbMax = transformScaleValue(bMax, scale);
      let tLo = transformScaleValue(dom[0], scale);
      let tHi = transformScaleValue(dom[1], scale);
      const span = tHi - tLo;
      const maxSpan = tbMax - tbMin;
      if (Math.abs(span) >= Math.abs(maxSpan)) return [bMin, bMax];
      if (tLo < tbMin) {
        tLo = tbMin;
        tHi = tbMin + span;
      } else if (tHi > tbMax) {
        tHi = tbMax;
        tLo = tbMax - span;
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

  private autoFitYForXWindow(xDom: [number, number], yAxisId: 'left' | 'right'): [number, number] | null {
    const xLo = Math.min(xDom[0], xDom[1]);
    const xHi = Math.max(xDom[0], xDom[1]);
    let minY = Infinity;
    let maxY = -Infinity;
    const includeY = (v: number) => {
      if (Number.isFinite(v)) {
        if (v < minY) minY = v;
        if (v > maxY) maxY = v;
      }
    };

    for (let sIdx = 0; sIdx < this.dataset.series.length; sIdx++) {
      const s = this.dataset.series[sIdx];
      if (!s.visible || s.yAxisId !== yAxisId) continue;

      if (s.type === 'bar' && s.bars) {
        for (let b = 0; b < s.bars.length; b++) {
          const bar = s.bars[b];
          if (bar.x >= xLo && bar.x <= xHi) {
            includeY(bar.y0);
            includeY(bar.y1);
          }
        }
        continue;
      }
      if (s.type === 'histogram' && s.bins) {
        for (let b = 0; b < s.bins.length; b++) {
          const bin = s.bins[b];
          if (bin.x1 >= xLo && bin.x0 <= xHi) {
            includeY(bin.y0);
            includeY(bin.y1);
          }
        }
        continue;
      }
      if (s.type === 'boxplot' && s.boxes) {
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
    const scaleType = yAxisId === 'right' ? this.dataset.yRightScaleType : this.dataset.yScaleType;
    if (scaleType === 'log') {
      const safeMin = Math.max(1e-6, minY);
      const safeMax = Math.max(safeMin * 10, maxY);
      return [safeMin, safeMax];
    }
    const span = maxY - minY || Math.max(1, Math.abs(minY) * 0.1);
    const pad = span * 0.06;
    return [minY - pad, maxY + pad];
  }

  private setViewportDomain(domain: ViewportDomain, commitHistory: boolean, fromSync = false): void {
    const xAxis = this.getEffectiveAxis('x');
    const yAxis = this.getEffectiveAxis('y');
    const yAxisRight = this.getEffectiveAxis('yRight');

    const clampedX = this.clampDomainRange(domain.x, xAxis?.domainClamp, this.dataset.dataDomain.x, this.xScale);
    let nextY = this.clampDomainRange(domain.y, yAxis?.domainClamp, this.dataset.dataDomain.y, this.yScale);
    let nextYR =
      domain.yRight && this.yRightScale && this.dataset.dataDomain.yRight
        ? this.clampDomainRange(
            domain.yRight,
            yAxisRight?.domainClamp,
            this.dataset.dataDomain.yRight,
            this.yRightScale
          )
        : domain.yRight;

    if (yAxis?.autoScaleOnZoom) {
      const fitted = this.autoFitYForXWindow(clampedX, 'left');
      if (fitted) nextY = fitted;
    }
    if (yAxisRight?.autoScaleOnZoom && this.dataset.hasRightAxis) {
      const fittedR = this.autoFitYForXWindow(clampedX, 'right');
      if (fittedR) nextYR = fittedR;
    }

    const finalDomain: ViewportDomain = { x: clampedX, y: nextY, yRight: nextYR };
    this.zoomedDomain = finalDomain;
    this.rebuildScales();
    this.dirtyBase = true;
    this.dirtyData = true;
    this.dirtyOverlay = true;
    if (commitHistory) this.pushHistorySnapshot();
    this.emit(['viewport', ...(commitHistory ? (['state'] as StoreTopic[]) : [])]);
    this.config.onViewportChange?.(finalDomain, true);
    if (commitHistory) this.config.onStateChange?.(this.exportState());
    if (!fromSync) {
      this.syncGroup?.emitViewport({
        sourceId: this.id,
        domain: finalDomain,
        isZoomed: true,
      });
    }
    this.scheduleRender();
  }

  private stopInertia(): void {
    if (this.inertiaRafId !== null && typeof cancelAnimationFrame !== 'undefined') {
      cancelAnimationFrame(this.inertiaRafId);
      this.inertiaRafId = null;
    }
  }

  private attachInputListeners(el: HTMLElement): () => void {
    let dragging = false;
    let dragMode: 'pan' | 'brush-zoom' | 'brush-select' = 'pan';
    let downX = 0;
    let downY = 0;
    let lastX = 0;
    let lastY = 0;
    let vx = 0;
    let vy = 0;
    let lastMoveTime = 0;
    let didMove = false;
    let activePinchDist = 0;

    const getLocalPoint = (clientX: number, clientY: number) => {
      const rect = el.getBoundingClientRect();
      return { x: clientX - rect.left, y: clientY - rect.top };
    };

    const isInsidePlot = (pt: { x: number; y: number }) =>
      pt.x >= this.plot.x &&
      pt.x <= this.plot.x + this.plot.width &&
      pt.y >= this.plot.y &&
      pt.y <= this.plot.y + this.plot.height;

    const isInteractiveOverlayTarget = (target: EventTarget | null) => {
      return (
        typeof HTMLElement !== 'undefined' &&
        target instanceof HTMLElement &&
        target.closest('[data-slate-interactive="true"]') !== null
      );
    };

    const onWheel = (e: WheelEvent) => {
      if (isInteractiveOverlayTarget(e.target)) return;
      const zcfg = this.getZoomConfig();
      if (!zcfg.enabled || !zcfg.wheelZoom) return;
      const pt = getLocalPoint(e.clientX, e.clientY);
      if (!isInsidePlot(pt)) return;
      e.preventDefault();
      this.stopInertia();
      const intensity = e.ctrlKey ? 0.008 : 0.0018;
      const factor = Math.exp(e.deltaY * intensity);
      this.zoomBy(factor, pt, false);
      this.scheduleWheelHistoryCommit();
    };

    const onPointerDown = (e: PointerEvent) => {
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

      if ((e.shiftKey && zcfg.shiftBrushZoom) || this.interactionMode === 'brush-zoom') {
        dragMode = 'brush-zoom';
        this.brushRect = { x0: pt.x, y0: pt.y, x1: pt.x, y1: pt.y };
      } else if (this.interactionMode === 'brush-select') {
        dragMode = 'brush-select';
        this.brushRect = { x0: pt.x, y0: pt.y, x1: pt.x, y1: pt.y };
      } else if (zcfg.enabled && zcfg.dragPan) {
        dragMode = 'pan';
      } else {
        dragging = false;
      }

      if (dragging) {
        try {
          el.setPointerCapture(e.pointerId);
        } catch {
          // ignore
        }
      }
    };

    const onWindowPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const pt = getLocalPoint(e.clientX, e.clientY);
      const dx = pt.x - lastX;
      const dy = pt.y - lastY;
      if (Math.hypot(pt.x - downX, pt.y - downY) > 3) didMove = true;

      if (dragMode === 'pan') {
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
          y1: Math.max(this.plot.y, Math.min(this.plot.y + this.plot.height, pt.y)),
        };
        this.dirtyOverlay = true;
        this.scheduleRender();
      }
      lastX = pt.x;
      lastY = pt.y;
    };

    const onLocalPointerMove = (e: PointerEvent) => {
      if (dragging || isInteractiveOverlayTarget(e.target)) return;
      const pt = getLocalPoint(e.clientX, e.clientY);
      // Hover hit-testing scoped strictly to this chart element (prevents cross-chart sync interference!)
      if (!this.hover.pinned) {
        if (isInsidePlot(pt)) {
          this.updateHoverAtPixel(pt.x, pt.y);
        } else if (this.hover.active) {
          this.clearHover();
        }
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const pt = getLocalPoint(e.clientX, e.clientY);
      const wasDragging = dragging;
      dragging = false;

      if (wasDragging) {
        try {
          el.releasePointerCapture(e.pointerId);
        } catch {
          // ignore
        }
      }

      if (wasDragging && dragMode === 'brush-zoom' && this.brushRect) {
        const r = this.brushRect;
        this.brushRect = null;
        const zcfg = this.getZoomConfig();
        const zoomX = zcfg.axes === 'x' || zcfg.axes === 'xy';
        const zoomY = zcfg.axes === 'y' || zcfg.axes === 'xy';
        const hasSpanX = Math.abs(r.x1 - r.x0) > 8;
        const hasSpanY = Math.abs(r.y1 - r.y0) > 8;
        const validBrush =
          zoomX && zoomY ? hasSpanX && hasSpanY : zoomX ? hasSpanX : zoomY ? hasSpanY : false;

        if (validBrush) {
          const nextDom: Partial<ViewportDomain> = {};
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

      if (wasDragging && dragMode === 'brush-select' && this.brushRect) {
        const r = this.brushRect;
        this.brushRect = null;
        const zcfg = this.getZoomConfig();
        const dx = Math.abs(r.x1 - r.x0);
        const dy = Math.abs(r.y1 - r.y0);
        if (dx > 6 || dy > 6) {
          const range: { x?: [number, number]; y?: [number, number] } = {};
          if ((zcfg.axes === 'x' || zcfg.axes === 'xy') && dx > 6) {
            const x0 = this.xScale.invert(Math.min(r.x0, r.x1));
            const x1 = this.xScale.invert(Math.max(r.x0, r.x1));
            range.x = [Math.min(x0, x1), Math.max(x0, x1)];
          }
          if (zcfg.axes === 'y' && dy > 6) {
            const y0 = this.yScale.invert(Math.max(r.y0, r.y1));
            const y1 = this.yScale.invert(Math.min(r.y0, r.y1));
            range.y = [Math.min(y0, y1), Math.max(y0, y1)];
          } else if (
            zcfg.axes === 'xy' &&
            dy > 6 &&
            this.dataset.series.some((s) => s.visible && s.type === 'scatter')
          ) {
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

      if (wasDragging && dragMode === 'pan' && didMove) {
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
              this.emit(['state']);
              this.config.onStateChange?.(this.exportState());
              return;
            }
            this.panByPixels(curVx, curVy, false);
            this.inertiaRafId = requestAnimationFrame(step);
          };
          this.inertiaRafId = requestAnimationFrame(step);
        } else {
          this.pushHistorySnapshot();
          this.emit(['state']);
          this.config.onStateChange?.(this.exportState());
        }
        return;
      }

      // Clean click inside plot (no drag)
      if (
        !didMove &&
        e.button === 0 &&
        !isInteractiveOverlayTarget(e.target) &&
        el.contains(e.target as Node) &&
        isInsidePlot(pt) &&
        this.clickListeners.size > 0
      ) {
        const hit = performHitTest(pt.x, pt.y, {
          series: this.dataset.series,
          xScale: this.xScale,
          yScale: this.yScale,
          yRightScale: this.yRightScale,
          plot: this.plot,
          isHorizontal: this.dataset.isHorizontal,
          categories: this.dataset.categories,
          mode: this.config.tooltipMode ?? 'nearest',
          maxItems: this.config.tooltipMaxItems ?? 12,
          scatterGrid: this.scatterGrid,
        });
        const evt: PlotClickEvent = {
          pointer: pt,
          dataCoords: this.pixelToData(pt.x, pt.y),
          nearest: hit.nearest,
          items: hit.items,
          shiftKey: e.shiftKey,
          altKey: e.altKey,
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

    const onDoubleClick = (e: MouseEvent) => {
      if (isInteractiveOverlayTarget(e.target)) return;
      const zcfg = this.getZoomConfig();
      if (!zcfg.enabled || !zcfg.doubleClickReset) return;
      const pt = getLocalPoint(e.clientX, e.clientY);
      if (isInsidePlot(pt)) {
        this.resetZoom(true);
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      const zcfg = this.getZoomConfig();
      if (e.touches.length === 2 && zcfg.enabled && zcfg.pinchZoom) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        activePinchDist = Math.hypot(dx, dy);
      }
    };

    const onTouchMove = (e: TouchEvent) => {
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

    const onKeyDown = (e: KeyboardEvent) => {
      const targetIsButton =
        typeof HTMLButtonElement !== 'undefined' && e.target instanceof HTMLButtonElement;

      if (e.key === 'Escape') {
        this.keyboardFocus = null;
        if (this.hover.pinned) this.unpinTooltip();
        else if (this.hover.active) this.clearHover();
        if (this.selection.points.length > 0 || this.selection.brushRange) this.clearSelection();
        return;
      }

      const zcfg = this.getZoomConfig();
      const kbPointNav = this.getA11yConfig().keyboardNavigation;

      if (zcfg.enabled && (e.key === '+' || e.key === '=')) {
        e.preventDefault();
        this.zoomIn();
        return;
      }
      if (zcfg.enabled && (e.key === '-' || e.key === '_')) {
        e.preventDefault();
        this.zoomOut();
        return;
      }
      if (zcfg.enabled && e.key === '0') {
        e.preventDefault();
        this.resetZoom();
        return;
      }

      // Shift+Arrow pans the viewport (or plain Arrows pan when keyboard point nav is disabled)
      if (zcfg.enabled && (e.shiftKey || !kbPointNav)) {
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          this.panByPixels(this.plot.width * 0.12, 0, true);
          return;
        }
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          this.panByPixels(-this.plot.width * 0.12, 0, true);
          return;
        }
        if (e.key === 'ArrowUp') {
          e.preventDefault();
          this.panByPixels(0, this.plot.height * 0.12, true);
          return;
        }
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          this.panByPixels(0, -this.plot.height * 0.12, true);
          return;
        }
      }

      // Built-in WAI-ARIA keyboard point navigation
      if (kbPointNav) {
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          this.stepKeyboardFocus(1, 0);
          return;
        }
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          this.stepKeyboardFocus(-1, 0);
          return;
        }
        if (e.key === 'PageDown') {
          e.preventDefault();
          this.stepKeyboardFocus(0, 1);
          return;
        }
        if (e.key === 'PageUp') {
          e.preventDefault();
          this.stepKeyboardFocus(0, -1);
          return;
        }
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          const visSeriesCount = this.getNavigableSeries().length;
          this.stepKeyboardFocus(visSeriesCount > 1 ? 0 : 1, visSeriesCount > 1 ? 1 : 0);
          return;
        }
        if (e.key === 'ArrowUp') {
          e.preventDefault();
          const visSeriesCount = this.getNavigableSeries().length;
          this.stepKeyboardFocus(visSeriesCount > 1 ? 0 : -1, visSeriesCount > 1 ? -1 : 0);
          return;
        }
        if (e.key === 'Home') {
          e.preventDefault();
          this.focusEdgePoint('first');
          return;
        }
        if (e.key === 'End') {
          e.preventDefault();
          this.focusEdgePoint('last');
          return;
        }
        if (!targetIsButton && (e.key === 'Enter' || e.key === ' ')) {
          if (this.hover.active && this.hover.nearest) {
            e.preventDefault();
            this.activateFocusedPoint(e.shiftKey);
          }
        }
      }
    };

    const onContextMenu = (e: MouseEvent) => {
      if (this.contextMenuListeners.size === 0) return;
      if (isInteractiveOverlayTarget(e.target)) return;
      const pt = getLocalPoint(e.clientX, e.clientY);
      e.preventDefault();
      const inPlot = isInsidePlot(pt);
      const hit = inPlot
        ? performHitTest(pt.x, pt.y, {
            series: this.dataset.series,
            xScale: this.xScale,
            yScale: this.yScale,
            yRightScale: this.yRightScale,
            plot: this.plot,
            isHorizontal: this.dataset.isHorizontal,
            categories: this.dataset.categories,
            mode: this.config.tooltipMode ?? 'nearest',
            maxItems: this.config.tooltipMaxItems ?? 12,
            scatterGrid: this.scatterGrid,
          })
        : { nearest: null, items: [], totalMatched: 0, elapsedMs: 0 };

      const evt: PlotContextMenuEvent = {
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
        metaKey: e.metaKey,
      };
      for (const fn of this.contextMenuListeners) fn(evt);
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('pointerdown', onPointerDown);
    el.addEventListener('pointermove', onLocalPointerMove);
    window.addEventListener('pointermove', onWindowPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);
    el.addEventListener('pointerleave', onPointerLeave);
    el.addEventListener('dblclick', onDoubleClick);
    el.addEventListener('contextmenu', onContextMenu);
    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', onTouchEnd);
    el.addEventListener('keydown', onKeyDown);

    return () => {
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('pointerdown', onPointerDown);
      el.removeEventListener('pointermove', onLocalPointerMove);
      window.removeEventListener('pointermove', onWindowPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerCancel);
      el.removeEventListener('pointerleave', onPointerLeave);
      el.removeEventListener('dblclick', onDoubleClick);
      el.removeEventListener('contextmenu', onContextMenu);
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('keydown', onKeyDown);
    };
  }

  // ============================================================================
  // Keyboard Accessibility & Screen-Reader Point Navigation
  // ============================================================================

  getA11yConfig(): {
    enabled: boolean;
    keyboardNavigation: boolean;
    tabThroughPoints: boolean;
    maxFocusablePoints: number;
    pointLabel?: A11yConfig['pointLabel'];
  } {
    const raw = this.config.a11y;
    if (raw === false) {
      return {
        enabled: false,
        keyboardNavigation: false,
        tabThroughPoints: false,
        maxFocusablePoints: 0,
      };
    }
    if (!raw || raw === true) {
      return {
        enabled: true,
        keyboardNavigation: true,
        tabThroughPoints: false,
        maxFocusablePoints: 200,
      };
    }
    const enabled = raw.enabled !== false;
    return {
      enabled,
      keyboardNavigation: enabled && raw.keyboardNavigation !== false,
      tabThroughPoints: enabled && raw.tabThroughPoints === true,
      maxFocusablePoints: Math.max(1, raw.maxFocusablePoints ?? 200),
      pointLabel: raw.pointLabel,
    };
  }

  private getNavigableSeries(): CompiledSeries[] {
    this.flushPendingCompile(true);
    const out: CompiledSeries[] = [];
    for (let i = 0; i < this.dataset.series.length; i++) {
      const s = this.dataset.series[i];
      if (!s.visible) continue;
      const count =
        s.type === 'histogram'
          ? s.bins?.length ?? 0
          : s.type === 'boxplot'
          ? s.boxes?.length ?? 0
          : s.pointCount;
      if (count > 0) out.push(s);
    }
    return out;
  }

  private buildHoverItemForPoint(s: CompiledSeries, pIdx: number): HoverItem | null {
    const ys = s.yAxisId === 'right' && this.yRightScale ? this.yRightScale : this.yScale;
    if (s.type === 'histogram') {
      const bin = s.bins?.[pIdx];
      if (!bin) return null;
      const midX = (bin.x0 + bin.x1) * 0.5;
      const px = this.xScale.forward(midX);
      const py = ys.forward(bin.value);
      return {
        seriesId: s.id,
        seriesName: s.name,
        seriesType: s.type,
        color: s.color,
        index: pIdx,
        x: midX,
        y: bin.value,
        xLabel: `[${this.xScale.format(bin.x0)}, ${this.xScale.format(bin.x1)})`,
        pixelX: px,
        pixelY: py,
        distance: 0,
        bin,
        meta: bin.meta,
      };
    }
    if (s.type === 'boxplot') {
      const box = s.boxes?.[pIdx];
      if (!box) return null;
      const px = this.dataset.isHorizontal ? this.xScale.forward(box.median) : this.xScale.forward(box.x);
      const py = this.dataset.isHorizontal ? ys.forward(box.x) : ys.forward(box.median);
      return {
        seriesId: s.id,
        seriesName: s.name,
        seriesType: s.type,
        color: s.color,
        index: pIdx,
        x: box.x,
        y: box.median,
        xLabel: box.category ?? this.xScale.format(box.x),
        pixelX: px,
        pixelY: py,
        distance: 0,
        box,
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
    let shape: ScatterShape | undefined;

    if (s.type === 'scatter') {
      const scCfg = s.config as ScatterSeriesConfig;
      const clampCfg = resolveClampOutliersConfig(scCfg.clampOutliers);
      const proj = projectScatterPoint(rawPx, rawPy, this.plot, clampCfg);
      px = proj.px;
      py = proj.py;
      clamped = proj.clamped;
      const styled = scCfg.itemStyler
        ? scCfg.itemStyler({
            x,
            y,
            value: y,
            index: pIdx,
            seriesId: s.id,
            seriesName: s.name,
            defaultColor: color,
            meta: s.metas?.[pIdx],
          })
        : undefined;
      shape = clamped
        ? styled?.shape ?? clampCfg!.shape
        : styled?.shape ?? s.pointShapes?.[pIdx] ?? scCfg.shape ?? 'circle';
      color = styled?.color ?? (clamped && clampCfg!.color ? clampCfg!.color : color);
    } else if (s.type === 'line' || s.type === 'area') {
      const laCfg = s.config as LineSeriesConfig | AreaSeriesConfig;
      shape = s.pointShapes?.[pIdx] ?? laCfg.pointShape;
    }

    const cat =
      this.dataset.categories.length > 0 && x >= 0 && x < this.dataset.categories.length
        ? this.dataset.categories[Math.round(x)]
        : undefined;

    return {
      seriesId: s.id,
      seriesName: s.name,
      seriesType: s.type,
      color,
      shape,
      clamped: clamped || undefined,
      index: pIdx,
      x,
      y,
      xLabel: cat ?? this.xScale.format(x),
      pixelX: px,
      pixelY: py,
      distance: 0,
      meta: s.metas?.[pIdx],
    };
  }

  private getOrderedNavIndices(s: CompiledSeries): number[] {
    if (s.type === 'histogram') {
      const len = s.bins?.length ?? 0;
      const out: number[] = [];
      for (let i = 0; i < len; i++) out.push(i);
      return out;
    }
    if (s.type === 'boxplot') {
      const len = s.boxes?.length ?? 0;
      const out: number[] = [];
      for (let i = 0; i < len; i++) out.push(i);
      return out;
    }

    const n = s.pointCount;
    const finite: number[] = [];
    for (let i = 0; i < n; i++) {
      if (Number.isFinite(s.xs[i]) && Number.isFinite(s.ys[i])) finite.push(i);
    }
    if (s.isMonotonicX || finite.length > 2000) return finite;

    // Sort spatially left-to-right (then top-to-bottom) so ArrowRight / Tab feels spatially natural
    const ys = s.yAxisId === 'right' && this.yRightScale ? this.yRightScale : this.yScale;
    const clampCfg =
      s.type === 'scatter' ? resolveClampOutliersConfig((s.config as ScatterSeriesConfig).clampOutliers) : null;
    const coords = new Map<number, [number, number]>();
    for (let k = 0; k < finite.length; k++) {
      const i = finite[k];
      const rx = this.dataset.isHorizontal ? this.xScale.forward(s.ys[i]) : this.xScale.forward(s.xs[i]);
      const ry = this.dataset.isHorizontal ? ys.forward(s.xs[i]) : ys.forward(s.ys[i]);
      const proj = clampCfg ? projectScatterPoint(rx, ry, this.plot, clampCfg) : { px: rx, py: ry };
      coords.set(i, [proj.px, proj.py]);
    }
    finite.sort((a, b) => {
      const ca = coords.get(a)!;
      const cb = coords.get(b)!;
      return Math.abs(ca[0] - cb[0]) > 0.5 ? ca[0] - cb[0] : ca[1] - cb[1];
    });
    return finite;
  }

  /** Programmatically focus/hover a specific data point (used by keyboard navigation & a11y DOM buttons). */
  focusPoint(seriesId: string, pointIndex: number): HoverItem | null {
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
      pinned: false,
    };
    this.dirtyOverlay = true;
    this.emit(['hover']);
    this.config.onHoverChange?.(this.hover);
    this.scheduleRender();
    return item;
  }

  /** Step roving keyboard focus by `deltaPoint` within the active series or `deltaSeries` across visible series. */
  stepKeyboardFocus(deltaPoint: number, deltaSeries = 0): HoverItem | null {
    const navSeries = this.getNavigableSeries();
    if (navSeries.length === 0) return null;

    let sIdx = this.keyboardFocus
      ? navSeries.findIndex((s) => s.id === this.keyboardFocus!.seriesId)
      : -1;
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
      } else if (prevX !== undefined && Number.isFinite(prevX) && s.pointCount > 0) {
        // When jumping between series, land on the point closest to the previous X value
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
    const nextPos =
      curPos === -1
        ? deltaPoint >= 0
          ? 0
          : order.length - 1
        : (curPos + deltaPoint + order.length) % order.length;
    return this.focusPoint(s.id, order[nextPos]);
  }

  /** Jump keyboard focus to the first or last point in the active (or first visible) series. */
  focusEdgePoint(edge: 'first' | 'last'): HoverItem | null {
    const navSeries = this.getNavigableSeries();
    if (navSeries.length === 0) return null;
    const s =
      (this.keyboardFocus && navSeries.find((ser) => ser.id === this.keyboardFocus!.seriesId)) ||
      navSeries[0];
    const order = this.getOrderedNavIndices(s);
    if (order.length === 0) return null;
    return this.focusPoint(s.id, edge === 'first' ? order[0] : order[order.length - 1]);
  }

  /** Select the currently keyboard-focused/hovered point and emit `onPlotClick`. */
  activateFocusedPoint(shiftKey = false): void {
    const item = this.hover.nearest;
    if (!item) return;
    this.selectPoint(
      {
        seriesId: item.seriesId,
        index: item.index,
        x: item.x,
        y: item.y,
        meta: item.meta,
      },
      shiftKey
    );
    if (this.clickListeners.size > 0) {
      const evt: PlotClickEvent = {
        pointer: { x: item.pixelX, y: item.pixelY },
        dataCoords: { x: item.x, y: item.y },
        nearest: item,
        items: this.hover.items,
        shiftKey,
        altKey: false,
      };
      for (const fn of this.clickListeners) fn(evt);
    }
  }

  /** Returns up to `maxPoints` focusable points in reading order for optional DOM Tab-navigation (`a11y.tabThroughPoints`). */
  getA11yPoints(maxPoints?: number): HoverItem[] {
    this.flushPendingCompile(true);
    const limit = Math.max(1, maxPoints ?? this.getA11yConfig().maxFocusablePoints);
    const navSeries = this.getNavigableSeries();
    const out: HoverItem[] = [];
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
  formatA11yPointLabel(item: HoverItem): string {
    const s = this.dataset.series.find((ser) => ser.id === item.seriesId);
    const ys = s?.yAxisId === 'right' && this.yRightScale ? this.yRightScale : this.yScale;
    const a11y = this.getA11yConfig();
    if (a11y.pointLabel) {
      return a11y.pointLabel(item, {
        formatX: (v: number) => this.xScale.format(v),
        formatY: (v: number) => ys.format(v),
      });
    }
    const yStr = s?.config.valueFormatter ? s.config.valueFormatter(item.y, item) : ys.format(item.y);
    const xStr = item.xLabel ?? this.xScale.format(item.x);
    const clampedTag = item.clamped ? ' (clamped off-scale)' : '';
    return `${item.seriesName}, ${xStr}, ${yStr}${clampedTag}`;
  }

  // ============================================================================
  // Hover, Pinning & Selection
  // ============================================================================

  updateHoverAtPixel(px: number, py: number, fromSync = false): void {
    const mode = this.config.tooltipMode ?? 'nearest';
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
      scatterGrid: this.scatterGrid,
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
      pinned: false,
    };

    this.dirtyOverlay = true;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now - this.lastMetricsEmitTime >= 100) {
      this.lastMetricsEmitTime = now;
      this.emit(['hover', 'metrics']);
    } else {
      this.emit(['hover']);
    }
    this.config.onHoverChange?.(this.hover);
    this.scheduleRender();

    if (!fromSync) {
      this.syncGroup?.emitHover({
        sourceId: this.id,
        active: true,
        dataX: hit.nearest ? hit.nearest.x : dataCoords.x,
        dataY: hit.nearest ? hit.nearest.y : dataCoords.y,
      });
    }
  }

  clearHover(fromSync = false): void {
    if (!this.hover.active && !this.hover.pinned) return;
    this.hover = EMPTY_HOVER;
    this.dirtyOverlay = true;
    this.emit(['hover']);
    this.config.onHoverChange?.(this.hover);
    this.scheduleRender();
    if (!fromSync) {
      this.syncGroup?.emitHover({
        sourceId: this.id,
        active: false,
        dataX: null,
        dataY: null,
      });
    }
  }

  pinTooltip(): void {
    if (!this.hover.active) return;
    this.hover = { ...this.hover, pinned: true };
    this.emit(['hover']);
  }

  unpinTooltip(): void {
    if (!this.hover.pinned) return;
    this.hover = EMPTY_HOVER;
    this.dirtyOverlay = true;
    this.emit(['hover']);
    this.scheduleRender();
  }

  togglePinTooltip(): void {
    if (this.hover.pinned) this.unpinTooltip();
    else if (this.hover.active && this.hover.nearest) this.pinTooltip();
  }

  selectPoint(point: { seriesId: string; index: number; x: number; y: number; meta?: unknown }, append = false): void {
    const exists = this.selection.points.some(
      (p) => p.seriesId === point.seriesId && p.index === point.index
    );
    const nextPoints = append
      ? exists
        ? this.selection.points.filter((p) => !(p.seriesId === point.seriesId && p.index === point.index))
        : [...this.selection.points, point]
      : exists && this.selection.points.length === 1
      ? []
      : [point];

    this.selection = { ...this.selection, points: nextPoints };
    this.dirtyOverlay = true;
    this.emit(['selection']);
    this.config.onSelectionChange?.(this.selection);
    this.scheduleRender();
  }

  selectSeries(seriesId: string, append = false): void {
    const exists = this.selection.seriesIds.includes(seriesId);
    const nextIds = append
      ? exists
        ? this.selection.seriesIds.filter((id) => id !== seriesId)
        : [...this.selection.seriesIds, seriesId]
      : exists && this.selection.seriesIds.length === 1
      ? []
      : [seriesId];

    this.selection = { ...this.selection, seriesIds: nextIds };
    this.dirtyOverlay = true;
    this.emit(['selection']);
    this.config.onSelectionChange?.(this.selection);
    this.scheduleRender();
  }

  setBrushSelection(range: { x?: [number, number]; y?: [number, number] } | null, fromSync = false): void {
    this.selection = { ...this.selection, brushRange: range };
    this.dirtyOverlay = true;
    this.emit(['selection']);
    this.config.onSelectionChange?.(this.selection);
    this.scheduleRender();
    if (!fromSync) {
      this.syncGroup?.emitBrush({ sourceId: this.id, range });
    }
  }

  clearSelection(): void {
    this.selection = EMPTY_SELECTION;
    this.dirtyOverlay = true;
    this.emit(['selection']);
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
  private applyVisibilityUpdate(recordHistory = true): void {
    this.flushPendingCompile();
    const needsStructuralRecompile = this.dataset.series.some((s) => {
      if (s.type === 'bar') return true;
      const cfg = s.config as { stackGroup?: string };
      return Boolean(cfg.stackGroup);
    });
    const effVis = this.getEffectiveVisibilityMap();
    const effSolo = this.config.visibility !== undefined ? null : this.soloSeriesId;

    if (needsStructuralRecompile) {
      this.recompileAndRender(false);
    } else {
      for (let i = 0; i < this.dataset.series.length; i++) {
        const s = this.dataset.series[i];
        const baseVisible = effVis[s.id] !== undefined ? effVis[s.id] : s.config.visible ?? true;
        s.visible = effSolo !== null ? s.id === effSolo : baseVisible;
      }
      this.recomputeDataDomainFromSeries();
      this.computeLayout();
      this.rebuildScales();
      this.dirtyBase = true;
      this.dirtyData = true;
      this.dirtyOverlay = true;
      this.emit(['legend', 'viewport']);
      this.scheduleRender();
    }

    if (recordHistory) {
      this.pushHistorySnapshot();
      this.emit(['state']);
      this.config.onStateChange?.(this.exportState());
    }
  }

  toggleSeries(seriesId: string): void {
    this.flushPendingCompile();
    if (this.config.visibility !== undefined) {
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

  setSeriesVisible(seriesId: string, visible: boolean): void {
    this.flushPendingCompile();
    if (this.config.visibility !== undefined) {
      const next = this.buildCompleteVisibilityMap(this.config.visibility, null);
      next[seriesId] = visible;
      this.config.onVisibilityChange?.(next, seriesId);
      return;
    }
    this.visibility[seriesId] = visible;
    this.applyVisibilityUpdate(true);
    this.config.onVisibilityChange?.(this.buildCompleteVisibilityMap(this.visibility), seriesId);
  }

  soloSeries(seriesId: string | null): void {
    this.flushPendingCompile();
    if (this.config.visibility !== undefined) {
      const cur = this.buildCompleteVisibilityMap(this.config.visibility, null);
      const visibleIds = Object.keys(cur).filter((id) => cur[id]);
      const alreadySolo = seriesId !== null && visibleIds.length === 1 && visibleIds[0] === seriesId;
      const next: Record<string, boolean> = {};
      for (let i = 0; i < this.dataset.series.length; i++) {
        const id = this.dataset.series[i].id;
        next[id] = seriesId === null || alreadySolo ? true : id === seriesId;
      }
      this.config.onVisibilityChange?.(next, seriesId ?? undefined);
      return;
    }
    this.soloSeriesId = this.soloSeriesId === seriesId ? null : seriesId;
    this.applyVisibilityUpdate(true);
    this.config.onVisibilityChange?.(this.buildCompleteVisibilityMap(this.visibility), seriesId ?? undefined);
  }

  showAllSeries(): void {
    this.flushPendingCompile();
    if (this.config.visibility !== undefined) {
      const next: Record<string, boolean> = {};
      for (let i = 0; i < this.dataset.series.length; i++) next[this.dataset.series[i].id] = true;
      this.config.onVisibilityChange?.(next);
      return;
    }
    this.soloSeriesId = null;
    this.visibility = {};
    this.applyVisibilityUpdate(true);
    this.config.onVisibilityChange?.(this.buildCompleteVisibilityMap(this.visibility));
  }

  hideAllSeries(): void {
    this.flushPendingCompile();
    const next: Record<string, boolean> = {};
    for (let i = 0; i < this.dataset.series.length; i++) {
      next[this.dataset.series[i].id] = false;
    }
    if (this.config.visibility !== undefined) {
      this.config.onVisibilityChange?.(next);
      return;
    }
    this.soloSeriesId = null;
    this.visibility = next;
    this.applyVisibilityUpdate(true);
    this.config.onVisibilityChange?.(this.buildCompleteVisibilityMap(this.visibility));
  }

  highlightSeries(seriesId: string | null): void {
    if (this.highlightedSeriesId === seriesId) return;
    this.highlightedSeriesId = seriesId;
    // Fast path: in WebGL2 mode, updating style texture takes < 0.05ms!
    this.dirtyData = true;
    this.dirtyOverlay = true;
    this.emit(['legend']);
    this.scheduleRender();
  }

  setSeriesOverride(seriesId: string, override: SeriesStyleOverride | null): void {
    if (override === null) {
      delete this.seriesOverrides[seriesId];
    } else {
      this.seriesOverrides[seriesId] = { ...this.seriesOverrides[seriesId], ...override };
    }
    this.recompileAndRender(false);
    this.pushHistorySnapshot();
    this.emit(['state']);
    this.config.onStateChange?.(this.exportState());
  }

  // ============================================================================
  // Annotations CRUD
  // ============================================================================

  private finishAnnotationMutation(affectsDomain: boolean, affectsGutter = false): void {
    this.dirtyBase = true;
    this.dirtyData = true;
    this.emit(['annotations']);
    if (affectsDomain) {
      this.recompileAndRender(false);
    } else if (affectsGutter) {
      this.computeLayout();
      this.rebuildScales();
      this.emit(['layout', 'viewport']);
    }
    this.pushHistorySnapshot();
    this.emit(['state']);
    this.config.onAnnotationsChange?.(this.getAnnotationsSnapshot());
    this.config.onStateChange?.(this.exportState());
    if (!affectsDomain) {
      this.scheduleRender();
    }
  }

  addAnnotation(annotation: AnnotationConfig): void {
    const affectsDomain = this.isDomainAnnotation(annotation);
    const affectsGutter = this.isOutsideGutterAnnotation(annotation);
    this.imperativeAnnotations = [...this.imperativeAnnotations, annotation];
    this.finishAnnotationMutation(affectsDomain, affectsGutter);
  }

  updateAnnotation(id: string, patch: Partial<AnnotationConfig>): void {
    const had = this.hasDomainAnnotations(this.imperativeAnnotations);
    const hadGutter = this.hasOutsideGutterAnnotations(this.imperativeAnnotations);
    this.imperativeAnnotations = this.imperativeAnnotations.map((a) =>
      a.id === id ? ({ ...a, ...patch } as AnnotationConfig) : a
    );
    const has = this.hasDomainAnnotations(this.imperativeAnnotations);
    const hasGutter = this.hasOutsideGutterAnnotations(this.imperativeAnnotations);
    this.finishAnnotationMutation(had || has, hadGutter || hasGutter);
  }

  removeAnnotation(id: string): void {
    const prev = this.imperativeAnnotations.find((a) => a.id === id);
    const affectsDomain = this.isDomainAnnotation(prev);
    const affectsGutter = this.isOutsideGutterAnnotation(prev);
    this.imperativeAnnotations = this.imperativeAnnotations.filter((a) => a.id !== id);
    this.finishAnnotationMutation(affectsDomain, affectsGutter);
  }

  setAnnotations(annotations: readonly AnnotationConfig[]): void {
    const had = this.hasDomainAnnotations(this.imperativeAnnotations);
    const hadGutter = this.hasOutsideGutterAnnotations(this.imperativeAnnotations);
    this.imperativeAnnotations = [...annotations];
    const has = this.hasDomainAnnotations(this.imperativeAnnotations);
    const hasGutter = this.hasOutsideGutterAnnotations(this.imperativeAnnotations);
    this.finishAnnotationMutation(had || has, hadGutter || hasGutter);
  }

  clearAnnotations(): void {
    const had = this.hasDomainAnnotations(this.imperativeAnnotations);
    const hadGutter = this.hasOutsideGutterAnnotations(this.imperativeAnnotations);
    this.imperativeAnnotations = [];
    this.finishAnnotationMutation(had, hadGutter);
  }

  // ============================================================================
  // Saved State Serialization & Undo/Redo
  // ============================================================================

  exportState(): ChartSavedState {
    this.flushPendingCompile();
    const dom = this.zoomedDomain;
    return {
      version: 1,
      viewport: {
        x: dom ? [dom.x[0], dom.x[1]] : undefined,
        y: dom ? [dom.y[0], dom.y[1]] : undefined,
        yRight: dom?.yRight ? [dom.yRight[0], dom.yRight[1]] : undefined,
        isZoomed: dom !== null,
      },
      visibility: { ...this.visibility },
      soloSeriesId: this.soloSeriesId,
      seriesOverrides: JSON.parse(JSON.stringify(this.seriesOverrides)),
      annotations: JSON.parse(JSON.stringify(this.imperativeAnnotations)),
      selection: {
        seriesIds: [...this.selection.seriesIds],
        points: this.selection.points.map((p) => ({ seriesId: p.seriesId, index: p.index })),
        brushRange: this.selection.brushRange
          ? JSON.parse(JSON.stringify(this.selection.brushRange))
          : null,
      },
      options: {
        renderer: this.rendererMode,
        theme: this.theme.name,
      },
    };
  }

  exportStateJSON(pretty = true): string {
    return JSON.stringify(this.exportState(), null, pretty ? 2 : 0);
  }

  importState(state: Partial<ChartSavedState>, recordHistory = true): void {
    this.applySavedStateInternal(state, true);
    if (recordHistory) this.pushHistorySnapshot();
    this.emit(['data', 'legend', 'viewport', 'annotations', 'selection', 'state', 'theme']);
    if (recordHistory) this.config.onStateChange?.(this.exportState());
  }

  importStateJSON(json: string): boolean {
    try {
      const parsed = JSON.parse(json) as Partial<ChartSavedState>;
      if (!parsed || typeof parsed !== 'object') return false;
      this.importState(parsed, true);
      return true;
    } catch {
      return false;
    }
  }

  resetState(): void {
    this.visibility = {};
    this.soloSeriesId = null;
    this.seriesOverrides = {};
    this.imperativeAnnotations = this.config.annotations ? [...this.config.annotations] : [];
    this.zoomedDomain = null;
    this.selection = EMPTY_SELECTION;
    this.highlightedSeriesId = null;
    this.recompileAndRender(false);
    this.pushHistorySnapshot();
    this.emit(['annotations', 'selection', 'state']);
    this.config.onStateChange?.(this.exportState());
  }

  private applySavedStateInternal(state: Partial<ChartSavedState>, recompile: boolean): void {
    if (state.visibility) {
      this.visibility = { ...state.visibility };
    }
    if (state.soloSeriesId !== undefined) {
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
    if (state.options?.theme === 'light' || state.options?.theme === 'dark') {
      this.theme = resolveTheme(state.options.theme);
    }
    if (state.viewport) {
      if (state.viewport.isZoomed && (state.viewport.x || state.viewport.y || state.viewport.yRight)) {
        const base = this.dataset?.dataDomain ?? { x: [0, 10] as [number, number], y: [0, 10] as [number, number] };
        const vx = state.viewport.x;
        const vy = state.viewport.y;
        const vyr = state.viewport.yRight;
        this.zoomedDomain = {
          x: vx && Number.isFinite(vx[0]) && Number.isFinite(vx[1]) ? [vx[0], vx[1]] : [...base.x],
          y: vy && Number.isFinite(vy[0]) && Number.isFinite(vy[1]) ? [vy[0], vy[1]] : [...base.y],
          yRight:
            vyr && Number.isFinite(vyr[0]) && Number.isFinite(vyr[1])
              ? [vyr[0], vyr[1]]
              : base.yRight
              ? [...base.yRight]
              : undefined,
        };
      } else {
        this.zoomedDomain = null;
      }
    }
    if (recompile) {
      this.recompileAndRender(false);
    }
    if (state.selection) {
      const restoredPoints: SelectionState['points'] = [];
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
              meta: ser.metas ? ser.metas[ref.index] : undefined,
            });
          }
        }
      }
      this.selection = {
        seriesIds: [...(state.selection.seriesIds ?? [])],
        points: restoredPoints,
        brushRange: state.selection.brushRange ?? null,
      };
    }
  }

  private pushHistorySnapshot(): void {
    const snap = this.exportState();
    // Truncate redo tail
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

  undo(): boolean {
    if (this.historyIndex <= 0) return false;
    this.historyIndex--;
    this.historyVersion++;
    this.applySavedStateInternal(this.historyStack[this.historyIndex], true);
    this.emit(['data', 'legend', 'viewport', 'annotations', 'selection', 'state', 'theme']);
    this.config.onStateChange?.(this.exportState());
    return true;
  }

  redo(): boolean {
    if (this.historyIndex >= this.historyStack.length - 1) return false;
    this.historyIndex++;
    this.historyVersion++;
    this.applySavedStateInternal(this.historyStack[this.historyIndex], true);
    this.emit(['data', 'legend', 'viewport', 'annotations', 'selection', 'state', 'theme']);
    this.config.onStateChange?.(this.exportState());
    return true;
  }

  // ============================================================================
  // Synchronization Across Charts
  // ============================================================================

  attachSyncGroup(group: ChartSyncGroup): () => void {
    this.detachSyncGroup();
    this.syncGroup = group;
    const participant: SyncParticipant = {
      id: this.id,
      onSyncHover: (payload) => {
        if (this.hover.pinned) return;
        if (!payload.active || payload.dataX === null) {
          this.clearHover(true);
          return;
        }
        const px = this.xScale.forward(payload.dataX);
        const py =
          payload.dataY !== null
            ? Math.max(this.plot.y, Math.min(this.plot.y + this.plot.height, this.yScale.forward(payload.dataY)))
            : this.plot.y + this.plot.height * 0.5;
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
          this.emit(['viewport']);
          this.scheduleRender();
          return;
        }
        const cur = this.getActiveDomain();
        this.setViewportDomain(
          {
            x: payload.domain.x ?? cur.x,
            y: payload.domain.y ?? cur.y,
            yRight: payload.domain.yRight ?? cur.yRight,
          },
          false,
          true
        );
      },
      onSyncBrush: (payload) => {
        this.setBrushSelection(payload.range, true);
      },
    };
    this.syncUnsubscribe = group.join(participant);
    return () => this.detachSyncGroup();
  }

  detachSyncGroup(): void {
    if (this.syncUnsubscribe) {
      this.syncUnsubscribe();
      this.syncUnsubscribe = null;
    }
    this.syncGroup = null;
  }

  // ============================================================================
  // Export (PNG / JPEG / WebP, SVG, CSV)
  // ============================================================================

  private getExportSource() {
    this.flushPendingCompile();
    const activeDom = this.getActiveDomain();
    const hasGpuSeries = this.activeRenderer !== 'canvas' && this.webglRenderer !== null;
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
      xAxis: this.getEffectiveAxis('x'),
      yAxis: this.getEffectiveAxis('y'),
      yAxisRight: this.getEffectiveAxis('yRight'),
      grid: this.config.grid,
      plotBorder: this.config.plotBorder,
      annotations: this.getAnnotationsSnapshot(),
      plugins: this.getEffectivePlugins(),
      categories: this.dataset.categories,
      isHorizontal: this.dataset.isHorizontal,
      dimOpacity: this.config.dimOpacity ?? 0.16,
      buildExportLayout: (targetW: number, targetH: number, includeTitleHeader = false): ExportLayout => {
        const plot = this.computePlotRectForSize(targetW, targetH, includeTitleHeader);
        const scales = this.buildScalesForPlot(plot, activeDom);
        return {
          width: targetW,
          height: targetH,
          plot,
          xScale: scales.x,
          yScale: scales.y,
          yRightScale: scales.yRight,
        };
      },
      renderWebGLAtResolution: (layout: ExportLayout, exportDpr: number) => {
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
          gpuSeriesMask: this.gpuSeriesMask,
        });
        return {
          canvas: this.webglCanvas,
          restore: () => {
            // Restore live screen WebGL dimensions and redraw immediately
            this.dirtyData = true;
            this.renderNow();
          },
        };
      },
    };
  }

  async exportImage(options?: ExportImageOptions): Promise<ImageExportResult> {
    return exportChartImage(this.getExportSource(), {
      title: this.config.title,
      subtitle: this.config.subtitle,
      ...options,
    });
  }

  async downloadImage(filename?: string, options?: ExportImageOptions): Promise<void> {
    const format = options?.format ?? 'png';
    const res = await this.exportImage(options);
    const name = filename ?? options?.filename ?? `slate-chart.${format}`;
    triggerBrowserDownload(res.blob ?? res.dataUrl, name);
  }

  exportSVG(options?: ExportSVGOptions): string {
    return exportChartSVG(this.getExportSource(), {
      title: this.config.title,
      subtitle: this.config.subtitle,
      ...options,
    });
  }

  downloadSVG(filename = 'slate-chart.svg', options?: ExportSVGOptions): void {
    const svg = this.exportSVG(options);
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    triggerBrowserDownload(blob, filename);
  }

  exportCSV(): string {
    this.flushPendingCompile();
    return exportChartCSV(this.dataset.series, this.dataset.categories);
  }

  downloadCSV(filename = 'slate-data.csv'): void {
    const csv = this.exportCSV();
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    triggerBrowserDownload(blob, filename);
  }

  getContainerElement(): HTMLElement | null {
    return this.container;
  }
}
