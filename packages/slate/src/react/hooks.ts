import { useCallback, useEffect, useSyncExternalStore } from 'react';
import type {
  ChartEngine,
  LegendSnapshot,
  PlotClickEvent,
  StateHistorySnapshot,
  ViewportSnapshot,
} from '../core/engine.js';
import type { ChartSyncGroup } from '../core/sync.js';
import type {
  AnnotationConfig,
  ChartPlugin,
  ChartSavedState,
  ChartTheme,
  ExportImageOptions,
  ExportSVGOptions,
  HoverState,
  InteractionMode,
  RenderMetrics,
  SelectionState,
  SeriesStyleOverride,
  ViewportDomain,
  XValue,
} from '../core/types.js';
import { useChartEngine } from './context.js';

export function useChartTheme(): ChartTheme {
  const engine = useChartEngine();
  const subscribe = useCallback((cb: () => void) => engine.subscribe('theme', cb), [engine]);
  return useSyncExternalStore(subscribe, engine.getTheme, engine.getTheme);
}

export function useChart() {
  const engine = useChartEngine();
  const theme = useChartTheme();
  const dataToPixel = useCallback(
    (x: XValue, y: number, yAxisId: 'left' | 'right' = 'left') => engine.dataToPixel(x, y, yAxisId),
    [engine]
  );
  const pixelToData = useCallback(
    (px: number, py: number) => engine.pixelToData(px, py),
    [engine]
  );
  const getScales = useCallback(() => engine.getScales(), [engine]);
  const getVisibleData = useCallback(
    (seriesId: string) => engine.getVisibleData(seriesId),
    [engine]
  );
  const onPlotClick = useCallback(
    (handler: (event: PlotClickEvent) => void) => engine.onPlotClick(handler),
    [engine]
  );

  return {
    engine,
    theme,
    dataToPixel,
    pixelToData,
    getScales,
    getVisibleData,
    onPlotClick,
  };
}

export function useViewport(): ViewportSnapshot & {
  zoomIn: (factor?: number) => void;
  zoomOut: (factor?: number) => void;
  zoomTo: (domain: Partial<ViewportDomain>) => void;
  zoomToSeries: (seriesId: string, padRatio?: number) => void;
  panByPixels: (dx: number, dy: number) => void;
  resetZoom: () => void;
  setInteractionMode: (mode: InteractionMode) => void;
} {
  const engine = useChartEngine();
  const subscribe = useCallback(
    (cb: () => void) => {
      const u1 = engine.subscribe('viewport', cb);
      const u2 = engine.subscribe('layout', cb);
      return () => {
        u1();
        u2();
      };
    },
    [engine]
  );
  const snap = useSyncExternalStore(subscribe, engine.getViewportSnapshot, engine.getViewportSnapshot);

  return {
    ...snap,
    zoomIn: useCallback((f?: number) => engine.zoomIn(f), [engine]),
    zoomOut: useCallback((f?: number) => engine.zoomOut(f), [engine]),
    zoomTo: useCallback((d: Partial<ViewportDomain>) => engine.zoomTo(d, true), [engine]),
    zoomToSeries: useCallback(
      (seriesId: string, padRatio?: number) => engine.zoomToSeries(seriesId, padRatio),
      [engine]
    ),
    panByPixels: useCallback((dx: number, dy: number) => engine.panByPixels(dx, dy, true), [engine]),
    resetZoom: useCallback(() => engine.resetZoom(true), [engine]),
    setInteractionMode: useCallback((m: InteractionMode) => engine.setInteractionMode(m), [engine]),
  };
}

export function useHover(): HoverState & {
  pin: () => void;
  unpin: () => void;
  togglePin: () => void;
  clear: () => void;
} {
  const engine = useChartEngine();
  const subscribe = useCallback((cb: () => void) => engine.subscribe('hover', cb), [engine]);
  const snap = useSyncExternalStore(subscribe, engine.getHoverSnapshot, engine.getHoverSnapshot);

  return {
    ...snap,
    pin: useCallback(() => engine.pinTooltip(), [engine]),
    unpin: useCallback(() => engine.unpinTooltip(), [engine]),
    togglePin: useCallback(() => engine.togglePinTooltip(), [engine]),
    clear: useCallback(() => engine.clearHover(), [engine]),
  };
}

export function useSelection(): SelectionState & {
  selectPoint: ChartEngine['selectPoint'];
  selectSeries: ChartEngine['selectSeries'];
  setBrushSelection: (range: { x?: [number, number]; y?: [number, number] } | null) => void;
  clearSelection: () => void;
} {
  const engine = useChartEngine();
  const subscribe = useCallback((cb: () => void) => engine.subscribe('selection', cb), [engine]);
  const snap = useSyncExternalStore(subscribe, engine.getSelectionSnapshot, engine.getSelectionSnapshot);

  return {
    ...snap,
    selectPoint: useCallback((pt, append) => engine.selectPoint(pt, append), [engine]),
    selectSeries: useCallback((id, append) => engine.selectSeries(id, append), [engine]),
    setBrushSelection: useCallback((r) => engine.setBrushSelection(r), [engine]),
    clearSelection: useCallback(() => engine.clearSelection(), [engine]),
  };
}

export function useLegend(): LegendSnapshot & {
  toggle: (seriesId: string) => void;
  setVisible: (seriesId: string, visible: boolean) => void;
  solo: (seriesId: string | null) => void;
  showAll: () => void;
  hideAll: () => void;
  highlight: (seriesId: string | null) => void;
  setOverride: (seriesId: string, override: SeriesStyleOverride | null) => void;
} {
  const engine = useChartEngine();
  const subscribe = useCallback(
    (cb: () => void) => {
      const u1 = engine.subscribe('legend', cb);
      const u2 = engine.subscribe('data', cb);
      return () => {
        u1();
        u2();
      };
    },
    [engine]
  );
  const snap = useSyncExternalStore(subscribe, engine.getLegendSnapshot, engine.getLegendSnapshot);

  return {
    ...snap,
    toggle: useCallback((id: string) => engine.toggleSeries(id), [engine]),
    setVisible: useCallback((id: string, vis: boolean) => engine.setSeriesVisible(id, vis), [engine]),
    solo: useCallback((id: string | null) => engine.soloSeries(id), [engine]),
    showAll: useCallback(() => engine.showAllSeries(), [engine]),
    hideAll: useCallback(() => engine.hideAllSeries(), [engine]),
    highlight: useCallback((id: string | null) => engine.highlightSeries(id), [engine]),
    setOverride: useCallback(
      (id: string, ov: SeriesStyleOverride | null) => engine.setSeriesOverride(id, ov),
      [engine]
    ),
  };
}

export function useAnnotations() {
  const engine = useChartEngine();
  const subscribe = useCallback((cb: () => void) => engine.subscribe('annotations', cb), [engine]);
  const annotations = useSyncExternalStore(
    subscribe,
    engine.getAnnotationsSnapshot,
    engine.getAnnotationsSnapshot
  );

  return {
    annotations,
    addAnnotation: useCallback((a: AnnotationConfig) => engine.addAnnotation(a), [engine]),
    updateAnnotation: useCallback(
      (id: string, patch: Partial<AnnotationConfig>) => engine.updateAnnotation(id, patch),
      [engine]
    ),
    removeAnnotation: useCallback((id: string) => engine.removeAnnotation(id), [engine]),
    setAnnotations: useCallback((list: readonly AnnotationConfig[]) => engine.setAnnotations(list), [engine]),
    clearAnnotations: useCallback(() => engine.clearAnnotations(), [engine]),
  };
}

export function useChartState(): StateHistorySnapshot & {
  exportState: () => ChartSavedState;
  exportJSON: (pretty?: boolean) => string;
  importState: (state: Partial<ChartSavedState>) => void;
  importJSON: (json: string) => boolean;
  resetState: () => void;
  undo: () => boolean;
  redo: () => boolean;
} {
  const engine = useChartEngine();
  const subscribe = useCallback((cb: () => void) => engine.subscribe('state', cb), [engine]);
  const snap = useSyncExternalStore(subscribe, engine.getHistorySnapshot, engine.getHistorySnapshot);

  return {
    ...snap,
    exportState: useCallback(() => engine.exportState(), [engine]),
    exportJSON: useCallback((pretty = true) => engine.exportStateJSON(pretty), [engine]),
    importState: useCallback((s: Partial<ChartSavedState>) => engine.importState(s), [engine]),
    importJSON: useCallback((j: string) => engine.importStateJSON(j), [engine]),
    resetState: useCallback(() => engine.resetState(), [engine]),
    undo: useCallback(() => engine.undo(), [engine]),
    redo: useCallback(() => engine.redo(), [engine]),
  };
}

export function useChartExport() {
  const engine = useChartEngine();
  return {
    exportImage: useCallback((opts?: ExportImageOptions) => engine.exportImage(opts), [engine]),
    downloadImage: useCallback(
      (filename?: string, opts?: ExportImageOptions) => engine.downloadImage(filename, opts),
      [engine]
    ),
    exportSVG: useCallback((opts?: ExportSVGOptions) => engine.exportSVG(opts), [engine]),
    downloadSVG: useCallback(
      (filename?: string, opts?: ExportSVGOptions) => engine.downloadSVG(filename, opts),
      [engine]
    ),
    exportCSV: useCallback(() => engine.exportCSV(), [engine]),
    downloadCSV: useCallback((filename?: string) => engine.downloadCSV(filename), [engine]),
  };
}

export function useChartMetrics(): RenderMetrics {
  const engine = useChartEngine();
  const subscribe = useCallback((cb: () => void) => engine.subscribe('metrics', cb), [engine]);
  return useSyncExternalStore(subscribe, engine.getMetricsSnapshot, engine.getMetricsSnapshot);
}

export function useChartSync(group: ChartSyncGroup | null | undefined): void {
  const engine = useChartEngine();
  useEffect(() => {
    if (!group) return;
    return engine.attachSyncGroup(group);
  }, [engine, group]);
}

/**
 * Register a custom Canvas 2D drawing plugin (runs live and in high-DPI exports).
 */
export function useChartPlugin(plugin: ChartPlugin | null | undefined): void {
  const engine = useChartEngine();
  useEffect(() => {
    if (!plugin) return;
    return engine.use(plugin);
  }, [engine, plugin]);
}
