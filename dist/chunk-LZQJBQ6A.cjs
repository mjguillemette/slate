'use strict';

var chunkEZDKYNQE_cjs = require('./chunk-EZDKYNQE.cjs');
var React4 = require('react');
var jsxRuntime = require('react/jsx-runtime');
var reactDom = require('react-dom');

function _interopDefault (e) { return e && e.__esModule ? e : { default: e }; }

var React4__default = /*#__PURE__*/_interopDefault(React4);

var ChartEngineContext = React4.createContext(null);
function isPlainObject(v) {
  if (typeof v !== "object" || v === null || Array.isArray(v)) return false;
  const proto = Object.getPrototypeOf(v);
  return proto === Object.prototype || proto === null;
}
function shallowEqualRecords(a, b, depth = 1) {
  const ka = Object.keys(a);
  const kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  for (let i = 0; i < ka.length; i++) {
    const k = ka[i];
    const va = a[k];
    const vb = b[k];
    if (Object.is(va, vb)) continue;
    if (depth > 0 && isPlainObject(va) && isPlainObject(vb)) {
      if (!shallowEqualRecords(va, vb, depth - 1)) return false;
      continue;
    }
    return false;
  }
  return true;
}
function ChartProvider({
  engine: externalEngine,
  syncGroup,
  children,
  ...config
}) {
  const internalRef = React4.useRef(null);
  if (!externalEngine && !internalRef.current) {
    internalRef.current = new chunkEZDKYNQE_cjs.ChartEngine(config);
  }
  const engine = externalEngine ?? internalRef.current;
  const prevConfigRef = React4.useRef(config);
  React4.useEffect(() => {
    if (!shallowEqualRecords(
      prevConfigRef.current,
      config
    )) {
      prevConfigRef.current = config;
      engine.updateConfig(config);
    }
  });
  React4.useEffect(() => {
    if (!syncGroup) return;
    return engine.attachSyncGroup(syncGroup);
  }, [engine, syncGroup]);
  React4.useEffect(() => {
    if (!externalEngine) {
      engine.revive();
    }
    return () => {
      if (!externalEngine) {
        engine.dispose();
      }
    };
  }, [engine, externalEngine]);
  return /* @__PURE__ */ jsxRuntime.jsx(ChartEngineContext.Provider, { value: engine, children });
}
function useChartEngine() {
  const engine = React4.useContext(ChartEngineContext);
  if (!engine) {
    throw new Error("Slate hooks and components must be used inside a <Chart> or <ChartProvider>.");
  }
  return engine;
}
function useChartTheme() {
  const engine = useChartEngine();
  const subscribe = React4.useCallback((cb) => engine.subscribe("theme", cb), [engine]);
  return React4.useSyncExternalStore(subscribe, engine.getTheme, engine.getTheme);
}
function useChart() {
  const engine = useChartEngine();
  const theme = useChartTheme();
  const dataToPixel = React4.useCallback(
    (x, y, yAxisId = "left") => engine.dataToPixel(x, y, yAxisId),
    [engine]
  );
  const pixelToData = React4.useCallback(
    (px, py) => engine.pixelToData(px, py),
    [engine]
  );
  const getScales = React4.useCallback(() => engine.getScales(), [engine]);
  const getVisibleData = React4.useCallback(
    (seriesId) => engine.getVisibleData(seriesId),
    [engine]
  );
  const onPlotClick = React4.useCallback(
    (handler) => engine.onPlotClick(handler),
    [engine]
  );
  return {
    engine,
    theme,
    dataToPixel,
    pixelToData,
    getScales,
    getVisibleData,
    onPlotClick
  };
}
function useViewport() {
  const engine = useChartEngine();
  const subscribe = React4.useCallback(
    (cb) => {
      const u1 = engine.subscribe("viewport", cb);
      const u2 = engine.subscribe("layout", cb);
      return () => {
        u1();
        u2();
      };
    },
    [engine]
  );
  const snap = React4.useSyncExternalStore(subscribe, engine.getViewportSnapshot, engine.getViewportSnapshot);
  return {
    ...snap,
    zoomIn: React4.useCallback((f) => engine.zoomIn(f), [engine]),
    zoomOut: React4.useCallback((f) => engine.zoomOut(f), [engine]),
    zoomTo: React4.useCallback((d) => engine.zoomTo(d, true), [engine]),
    zoomToSeries: React4.useCallback(
      (seriesId, padRatio) => engine.zoomToSeries(seriesId, padRatio),
      [engine]
    ),
    panByPixels: React4.useCallback((dx, dy) => engine.panByPixels(dx, dy, true), [engine]),
    resetZoom: React4.useCallback(() => engine.resetZoom(true), [engine]),
    setInteractionMode: React4.useCallback((m) => engine.setInteractionMode(m), [engine])
  };
}
function useHover() {
  const engine = useChartEngine();
  const subscribe = React4.useCallback((cb) => engine.subscribe("hover", cb), [engine]);
  const snap = React4.useSyncExternalStore(subscribe, engine.getHoverSnapshot, engine.getHoverSnapshot);
  return {
    ...snap,
    pin: React4.useCallback(() => engine.pinTooltip(), [engine]),
    unpin: React4.useCallback(() => engine.unpinTooltip(), [engine]),
    togglePin: React4.useCallback(() => engine.togglePinTooltip(), [engine]),
    clear: React4.useCallback(() => engine.clearHover(), [engine])
  };
}
function useSelection() {
  const engine = useChartEngine();
  const subscribe = React4.useCallback((cb) => engine.subscribe("selection", cb), [engine]);
  const snap = React4.useSyncExternalStore(subscribe, engine.getSelectionSnapshot, engine.getSelectionSnapshot);
  return {
    ...snap,
    selectPoint: React4.useCallback((pt, append) => engine.selectPoint(pt, append), [engine]),
    selectSeries: React4.useCallback((id, append) => engine.selectSeries(id, append), [engine]),
    setBrushSelection: React4.useCallback((r) => engine.setBrushSelection(r), [engine]),
    clearSelection: React4.useCallback(() => engine.clearSelection(), [engine])
  };
}
function useLegend() {
  const engine = useChartEngine();
  const subscribe = React4.useCallback(
    (cb) => {
      const u1 = engine.subscribe("legend", cb);
      const u2 = engine.subscribe("data", cb);
      return () => {
        u1();
        u2();
      };
    },
    [engine]
  );
  const snap = React4.useSyncExternalStore(subscribe, engine.getLegendSnapshot, engine.getLegendSnapshot);
  return {
    ...snap,
    toggle: React4.useCallback((id) => engine.toggleSeries(id), [engine]),
    setVisible: React4.useCallback((id, vis) => engine.setSeriesVisible(id, vis), [engine]),
    solo: React4.useCallback((id) => engine.soloSeries(id), [engine]),
    showAll: React4.useCallback(() => engine.showAllSeries(), [engine]),
    hideAll: React4.useCallback(() => engine.hideAllSeries(), [engine]),
    highlight: React4.useCallback((id) => engine.highlightSeries(id), [engine]),
    setOverride: React4.useCallback(
      (id, ov) => engine.setSeriesOverride(id, ov),
      [engine]
    )
  };
}
function useAnnotations() {
  const engine = useChartEngine();
  const subscribe = React4.useCallback((cb) => engine.subscribe("annotations", cb), [engine]);
  const annotations = React4.useSyncExternalStore(
    subscribe,
    engine.getAnnotationsSnapshot,
    engine.getAnnotationsSnapshot
  );
  return {
    annotations,
    addAnnotation: React4.useCallback((a) => engine.addAnnotation(a), [engine]),
    updateAnnotation: React4.useCallback(
      (id, patch) => engine.updateAnnotation(id, patch),
      [engine]
    ),
    removeAnnotation: React4.useCallback((id) => engine.removeAnnotation(id), [engine]),
    setAnnotations: React4.useCallback((list) => engine.setAnnotations(list), [engine]),
    clearAnnotations: React4.useCallback(() => engine.clearAnnotations(), [engine])
  };
}
function useChartState() {
  const engine = useChartEngine();
  const subscribe = React4.useCallback((cb) => engine.subscribe("state", cb), [engine]);
  const snap = React4.useSyncExternalStore(subscribe, engine.getHistorySnapshot, engine.getHistorySnapshot);
  return {
    ...snap,
    exportState: React4.useCallback(() => engine.exportState(), [engine]),
    exportJSON: React4.useCallback((pretty = true) => engine.exportStateJSON(pretty), [engine]),
    importState: React4.useCallback((s) => engine.importState(s), [engine]),
    importJSON: React4.useCallback((j) => engine.importStateJSON(j), [engine]),
    resetState: React4.useCallback(() => engine.resetState(), [engine]),
    undo: React4.useCallback(() => engine.undo(), [engine]),
    redo: React4.useCallback(() => engine.redo(), [engine])
  };
}
function useChartExport() {
  const engine = useChartEngine();
  return {
    exportImage: React4.useCallback((opts) => engine.exportImage(opts), [engine]),
    downloadImage: React4.useCallback(
      (filename, opts) => engine.downloadImage(filename, opts),
      [engine]
    ),
    exportSVG: React4.useCallback((opts) => engine.exportSVG(opts), [engine]),
    downloadSVG: React4.useCallback(
      (filename, opts) => engine.downloadSVG(filename, opts),
      [engine]
    ),
    exportCSV: React4.useCallback(() => engine.exportCSV(), [engine]),
    downloadCSV: React4.useCallback((filename) => engine.downloadCSV(filename), [engine])
  };
}
function useChartMetrics() {
  const engine = useChartEngine();
  const subscribe = React4.useCallback((cb) => engine.subscribe("metrics", cb), [engine]);
  return React4.useSyncExternalStore(subscribe, engine.getMetricsSnapshot, engine.getMetricsSnapshot);
}
function useChartSync(group) {
  const engine = useChartEngine();
  React4.useEffect(() => {
    if (!group) return;
    return engine.attachSyncGroup(group);
  }, [engine, group]);
}
function useChartPlugin(plugin) {
  const engine = useChartEngine();
  React4.useEffect(() => {
    if (!plugin) return;
    return engine.use(plugin);
  }, [engine, plugin]);
}
var LAYER_STYLE = {
  position: "absolute",
  inset: 0,
  width: "100%",
  height: "100%",
  display: "block",
  pointerEvents: "none"
};
var SR_ONLY_STYLE = {
  position: "absolute",
  width: 1,
  height: 1,
  padding: 0,
  margin: -1,
  overflow: "hidden",
  clip: "rect(0, 0, 0, 0)",
  whiteSpace: "nowrap",
  border: 0
};
function A11yLiveAnnouncer() {
  const engine = useChartEngine();
  const hover = useHover();
  if (!engine.getA11yConfig().enabled) return null;
  const announcement = hover.active && hover.nearest ? engine.formatA11yPointLabel(hover.nearest) : "";
  return /* @__PURE__ */ jsxRuntime.jsx("div", { "aria-live": "polite", "aria-atomic": "true", style: SR_ONLY_STYLE, children: announcement });
}
function A11yPointOverlay() {
  const engine = useChartEngine();
  useViewport();
  useLegend();
  if (!engine.getA11yConfig().tabThroughPoints) return null;
  const points = engine.getA11yPoints();
  if (points.length === 0) return null;
  return /* @__PURE__ */ jsxRuntime.jsx(
    "div",
    {
      role: "group",
      "aria-label": "Chart data points",
      style: {
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        overflow: "hidden"
      },
      children: points.map((pt) => /* @__PURE__ */ jsxRuntime.jsx(
        "button",
        {
          type: "button",
          "data-slate-a11y-point": "true",
          "aria-label": engine.formatA11yPointLabel(pt),
          onFocus: () => engine.focusPoint(pt.seriesId, pt.index),
          onBlur: () => {
            if (!engine.getHoverSnapshot().pinned) engine.clearHover();
          },
          onClick: (e) => {
            engine.focusPoint(pt.seriesId, pt.index);
            engine.activateFocusedPoint(e.shiftKey);
          },
          style: {
            position: "absolute",
            left: pt.pixelX - 8,
            top: pt.pixelY - 8,
            width: 16,
            height: 16,
            padding: 0,
            margin: 0,
            border: "none",
            borderRadius: pt.shape === "diamond" ? 0 : "50%",
            background: "transparent",
            pointerEvents: "none",
            cursor: "pointer"
          }
        },
        `${pt.seriesId}-${pt.index}`
      ))
    }
  );
}
function ChartCanvas({
  width = "100%",
  height,
  aspectRatio,
  className,
  style,
  ariaLabel,
  onPlotClick,
  onContextMenu,
  children
}) {
  const engine = useChartEngine();
  const containerRef = React4.useRef(null);
  const bgRef = React4.useRef(null);
  const webglRef = React4.useRef(null);
  const dataRef = React4.useRef(null);
  const overlayRef = React4.useRef(null);
  React4.useEffect(() => {
    const container = containerRef.current;
    const bg = bgRef.current;
    const webgl = webglRef.current;
    const data = dataRef.current;
    const overlay = overlayRef.current;
    if (!container || !bg || !webgl || !data || !overlay) return;
    const unmount = engine.mount(container, { bg, webgl, data, overlay });
    let ro = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const rect = entry.target.getBoundingClientRect();
          const cssW = rect.width || entry.contentRect.width;
          const cssH = rect.height || entry.contentRect.height;
          if (cssW <= 0 || cssH <= 0) continue;
          const dpBox = entry.devicePixelContentBoxSize;
          if (dpBox && dpBox.length > 0 && dpBox[0].inlineSize > 0 && dpBox[0].blockSize > 0) {
            engine.resize(cssW, cssH, void 0, {
              width: dpBox[0].inlineSize,
              height: dpBox[0].blockSize
            });
          } else {
            engine.resize(cssW, cssH);
          }
        }
      });
      try {
        ro.observe(container, { box: "device-pixel-content-box" });
      } catch {
        ro.observe(container);
      }
    }
    let dprMql = null;
    let onDprChange = null;
    const watchDpr = () => {
      if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
      if (dprMql && onDprChange) {
        dprMql.removeEventListener("change", onDprChange);
      }
      dprMql = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
      onDprChange = () => {
        const rect = container.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          engine.resize(rect.width, rect.height, Math.min(window.devicePixelRatio || 1, 4));
        }
        watchDpr();
      };
      dprMql.addEventListener("change", onDprChange);
    };
    watchDpr();
    return () => {
      if (dprMql && onDprChange) {
        dprMql.removeEventListener("change", onDprChange);
      }
      ro?.disconnect();
      unmount();
    };
  }, [engine]);
  React4.useEffect(() => {
    if (!onPlotClick) return;
    return engine.onPlotClick(onPlotClick);
  }, [engine, onPlotClick]);
  React4.useEffect(() => {
    if (!onContextMenu) return;
    return engine.onContextMenu(onContextMenu);
  }, [engine, onContextMenu]);
  const theme = useChartTheme();
  const cfg = engine.getConfig();
  const resolvedHeight = height !== void 0 ? height : aspectRatio !== void 0 ? "auto" : 380;
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "div",
    {
      ref: containerRef,
      role: "figure",
      tabIndex: 0,
      "aria-label": ariaLabel ?? cfg.title ?? "Interactive data visualization",
      "aria-roledescription": "interactive chart",
      className,
      style: {
        position: "relative",
        width,
        height: resolvedHeight,
        ...aspectRatio !== void 0 ? { aspectRatio } : {},
        overflow: "hidden",
        userSelect: "none",
        touchAction: "none",
        outlineOffset: 2,
        background: theme.background,
        fontFamily: theme.fontFamily,
        ...style
      },
      children: [
        /* @__PURE__ */ jsxRuntime.jsx("canvas", { ref: bgRef, style: LAYER_STYLE }),
        /* @__PURE__ */ jsxRuntime.jsx("canvas", { ref: webglRef, style: LAYER_STYLE }),
        /* @__PURE__ */ jsxRuntime.jsx("canvas", { ref: dataRef, style: LAYER_STYLE }),
        /* @__PURE__ */ jsxRuntime.jsx("canvas", { ref: overlayRef, style: LAYER_STYLE }),
        /* @__PURE__ */ jsxRuntime.jsx(A11yLiveAnnouncer, {}),
        /* @__PURE__ */ jsxRuntime.jsx(A11yPointOverlay, {}),
        /* @__PURE__ */ jsxRuntime.jsx(
          "div",
          {
            style: {
              position: "absolute",
              inset: 0,
              pointerEvents: "none",
              overflow: "hidden"
            },
            children
          }
        )
      ]
    }
  );
}
function EngineRefBridge({ engineRef }) {
  const engine = useChartEngine();
  React4.useImperativeHandle(engineRef, () => engine, [engine]);
  return null;
}
function Chart({
  width = "100%",
  height,
  aspectRatio,
  className,
  style,
  ariaLabel,
  syncGroup,
  onPlotClick,
  onContextMenu,
  engineRef,
  children,
  ...config
}) {
  return /* @__PURE__ */ jsxRuntime.jsxs(ChartProvider, { syncGroup, ...config, children: [
    engineRef && /* @__PURE__ */ jsxRuntime.jsx(EngineRefBridge, { engineRef }),
    /* @__PURE__ */ jsxRuntime.jsx(
      ChartCanvas,
      {
        width,
        height,
        aspectRatio,
        className,
        style,
        ariaLabel,
        onPlotClick,
        onContextMenu,
        children
      }
    )
  ] });
}
function isColumnarLike(v) {
  return typeof v === "object" && v !== null && !Array.isArray(v) && "x" in v && "y" in v;
}
function valuesEqual(a, b) {
  if (Object.is(a, b)) return true;
  if (Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.length <= 8) {
    for (let i = 0; i < a.length; i++) {
      if (!Object.is(a[i], b[i])) return false;
    }
    return true;
  }
  if (isColumnarLike(a) && isColumnarLike(b)) {
    return Object.is(a.x, b.x) && Object.is(a.y, b.y) && Object.is(a.y0, b.y0) && Object.is(a.size, b.size) && Object.is(a.color, b.color) && Object.is(a.meta, b.meta);
  }
  if (typeof a === "object" && a !== null && typeof b === "object" && b !== null && !Array.isArray(a) && !Array.isArray(b) && Object.getPrototypeOf(a) === Object.prototype && Object.getPrototypeOf(b) === Object.prototype) {
    const ka = Object.keys(a);
    const kb = Object.keys(b);
    if (ka.length === kb.length && ka.length <= 12) {
      for (let i = 0; i < ka.length; i++) {
        const k = ka[i];
        if (!Object.is(a[k], b[k])) return false;
      }
      return true;
    }
  }
  return false;
}
function shallowEqual(a, b) {
  if (!a) return false;
  const ka = Object.keys(a);
  const kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  for (let i = 0; i < ka.length; i++) {
    const k = ka[i];
    if (!valuesEqual(a[k], b[k])) return false;
  }
  return true;
}
function useRegisterSeries(config) {
  const engine = useChartEngine();
  const fallbackId = React4.useId();
  const id = config.id || fallbackId;
  const prevRef = React4.useRef(null);
  React4.useEffect(() => {
    const normalized = { ...config, id };
    if (!shallowEqual(prevRef.current, normalized)) {
      prevRef.current = normalized;
      engine.upsertDeclarativeSeries(id, normalized);
    }
  });
  React4.useEffect(() => {
    return () => {
      prevRef.current = null;
      engine.removeDeclarativeSeries(id);
    };
  }, [engine, id]);
}
function LineSeries(props) {
  useRegisterSeries({ ...props, type: "line" });
  return null;
}
function AreaSeries(props) {
  useRegisterSeries({ ...props, type: "area" });
  return null;
}
function ScatterSeries(props) {
  useRegisterSeries({ ...props, type: "scatter" });
  return null;
}
function BarSeries(props) {
  useRegisterSeries({ ...props, type: "bar" });
  return null;
}
function HistogramSeries(props) {
  useRegisterSeries({ ...props, type: "histogram" });
  return null;
}
function BoxPlotSeries(props) {
  useRegisterSeries({ ...props, type: "boxplot" });
  return null;
}
function XAxis(props) {
  const engine = useChartEngine();
  const prevRef = React4.useRef(null);
  React4.useEffect(() => {
    if (!shallowEqual(prevRef.current, props)) {
      prevRef.current = props;
      engine.registerDeclarativeAxis("x", props);
    }
  });
  React4.useEffect(() => {
    return () => {
      prevRef.current = null;
      engine.registerDeclarativeAxis("x", void 0);
    };
  }, [engine]);
  return null;
}
function YAxis({ position = "left", ...props }) {
  const engine = useChartEngine();
  const slot = position === "right" ? "yRight" : "y";
  const prevRef = React4.useRef(null);
  React4.useEffect(() => {
    if (!shallowEqual(prevRef.current, props)) {
      prevRef.current = props;
      engine.registerDeclarativeAxis(slot, props);
    }
  });
  React4.useEffect(() => {
    return () => {
      prevRef.current = null;
      engine.registerDeclarativeAxis(slot, void 0);
    };
  }, [engine, slot]);
  return null;
}
function SeriesSwatch({
  color,
  type,
  shape
}) {
  if (shape === "diamond") {
    return /* @__PURE__ */ jsxRuntime.jsx(
      "span",
      {
        style: {
          width: 7,
          height: 7,
          background: color,
          transform: "rotate(45deg)",
          display: "inline-block",
          flexShrink: 0
        }
      }
    );
  }
  if (shape === "circle" || type === "scatter" && !shape) {
    return /* @__PURE__ */ jsxRuntime.jsx(
      "span",
      {
        style: {
          width: 7,
          height: 7,
          borderRadius: "50%",
          background: color,
          display: "inline-block",
          flexShrink: 0
        }
      }
    );
  }
  if (type === "line") {
    return /* @__PURE__ */ jsxRuntime.jsx(
      "span",
      {
        style: {
          width: 11,
          height: 2,
          background: color,
          display: "inline-block",
          flexShrink: 0
        }
      }
    );
  }
  return /* @__PURE__ */ jsxRuntime.jsx(
    "span",
    {
      style: {
        width: 7,
        height: 7,
        background: color,
        display: "inline-block",
        flexShrink: 0
      }
    }
  );
}
function DefaultTooltipContent({
  ctx,
  maxItems,
  theme,
  formatItemValue,
  formatHeaderX,
  showTotal
}) {
  const primary = ctx.nearest;
  if (!primary) return null;
  const numStyle = {
    textAlign: "right",
    fontFamily: theme.monoFontFamily,
    fontVariantNumeric: "tabular-nums"
  };
  if (primary.seriesType === "boxplot" && primary.box) {
    const b = primary.box;
    return /* @__PURE__ */ jsxRuntime.jsxs("div", { style: { minWidth: 192 }, children: [
      /* @__PURE__ */ jsxRuntime.jsxs(
        "div",
        {
          style: {
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
            marginBottom: 6,
            paddingBottom: 5,
            borderBottom: `1px solid ${theme.gridLine}`
          },
          children: [
            /* @__PURE__ */ jsxRuntime.jsxs("div", { style: { display: "flex", alignItems: "center", gap: 7, fontWeight: 600, fontSize: 12 }, children: [
              /* @__PURE__ */ jsxRuntime.jsx(SeriesSwatch, { color: primary.color, type: primary.seriesType }),
              /* @__PURE__ */ jsxRuntime.jsx("span", { children: primary.xLabel ?? primary.seriesName })
            ] }),
            /* @__PURE__ */ jsxRuntime.jsxs("div", { style: { display: "flex", alignItems: "center", gap: 6 }, children: [
              primary.outlier && /* @__PURE__ */ jsxRuntime.jsx(
                "span",
                {
                  style: {
                    fontSize: 9.5,
                    letterSpacing: "0.08em",
                    textTransform: "uppercase",
                    padding: "1px 5px",
                    border: "1px solid #c83e32",
                    color: "#c83e32",
                    fontWeight: 700
                  },
                  children: "Outlier"
                }
              ),
              ctx.pinned && /* @__PURE__ */ jsxRuntime.jsx(
                "button",
                {
                  type: "button",
                  "aria-label": "Unpin tooltip",
                  onClick: ctx.unpin,
                  style: {
                    border: "none",
                    background: "transparent",
                    color: theme.textMuted,
                    cursor: "pointer",
                    fontSize: 11,
                    padding: 0
                  },
                  children: "\u2715"
                }
              )
            ] })
          ]
        }
      ),
      primary.outlier ? /* @__PURE__ */ jsxRuntime.jsxs("div", { style: { display: "grid", gridTemplateColumns: "auto 1fr", gap: "3px 14px", fontSize: 11 }, children: [
        /* @__PURE__ */ jsxRuntime.jsx("span", { style: { color: theme.textMuted }, children: "Value" }),
        /* @__PURE__ */ jsxRuntime.jsx("strong", { style: numStyle, children: chunkEZDKYNQE_cjs.formatNumericValue(primary.outlier.value) }),
        /* @__PURE__ */ jsxRuntime.jsx("span", { style: { color: theme.textMuted }, children: "Sample #" }),
        /* @__PURE__ */ jsxRuntime.jsx("span", { style: numStyle, children: primary.outlier.index }),
        /* @__PURE__ */ jsxRuntime.jsx("span", { style: { color: theme.textMuted }, children: "Group Median" }),
        /* @__PURE__ */ jsxRuntime.jsx("span", { style: numStyle, children: chunkEZDKYNQE_cjs.formatNumericValue(b.median) }),
        /* @__PURE__ */ jsxRuntime.jsx("span", { style: { color: theme.textMuted }, children: "IQR" }),
        /* @__PURE__ */ jsxRuntime.jsx("span", { style: numStyle, children: chunkEZDKYNQE_cjs.formatNumericValue(b.iqr) })
      ] }) : /* @__PURE__ */ jsxRuntime.jsxs("div", { style: { display: "grid", gridTemplateColumns: "auto 1fr", gap: "3px 16px", fontSize: 11 }, children: [
        /* @__PURE__ */ jsxRuntime.jsx("span", { style: { color: theme.textMuted }, children: "Max / Whisker Hi" }),
        /* @__PURE__ */ jsxRuntime.jsxs("span", { style: numStyle, children: [
          chunkEZDKYNQE_cjs.formatNumericValue(b.max),
          " / ",
          chunkEZDKYNQE_cjs.formatNumericValue(b.whiskerHigh)
        ] }),
        /* @__PURE__ */ jsxRuntime.jsx("span", { style: { color: theme.textMuted }, children: "Q3 (75%)" }),
        /* @__PURE__ */ jsxRuntime.jsx("span", { style: numStyle, children: chunkEZDKYNQE_cjs.formatNumericValue(b.q3) }),
        /* @__PURE__ */ jsxRuntime.jsx("span", { style: { color: theme.textMuted }, children: "Median" }),
        /* @__PURE__ */ jsxRuntime.jsx("strong", { style: numStyle, children: chunkEZDKYNQE_cjs.formatNumericValue(b.median) }),
        /* @__PURE__ */ jsxRuntime.jsx("span", { style: { color: theme.textMuted }, children: "Mean" }),
        /* @__PURE__ */ jsxRuntime.jsx("span", { style: numStyle, children: chunkEZDKYNQE_cjs.formatNumericValue(b.mean) }),
        /* @__PURE__ */ jsxRuntime.jsx("span", { style: { color: theme.textMuted }, children: "Q1 (25%)" }),
        /* @__PURE__ */ jsxRuntime.jsx("span", { style: numStyle, children: chunkEZDKYNQE_cjs.formatNumericValue(b.q1) }),
        /* @__PURE__ */ jsxRuntime.jsx("span", { style: { color: theme.textMuted }, children: "Min / Whisker Lo" }),
        /* @__PURE__ */ jsxRuntime.jsxs("span", { style: numStyle, children: [
          chunkEZDKYNQE_cjs.formatNumericValue(b.min),
          " / ",
          chunkEZDKYNQE_cjs.formatNumericValue(b.whiskerLow)
        ] }),
        /* @__PURE__ */ jsxRuntime.jsx("span", { style: { color: theme.textMuted }, children: "N / Outliers" }),
        /* @__PURE__ */ jsxRuntime.jsxs("span", { style: numStyle, children: [
          b.count,
          " / ",
          b.outliers.length
        ] })
      ] })
    ] });
  }
  if (primary.seriesType === "histogram" && primary.bin) {
    const shown2 = ctx.items.slice(0, maxItems);
    return /* @__PURE__ */ jsxRuntime.jsxs("div", { style: { minWidth: 192 }, children: [
      /* @__PURE__ */ jsxRuntime.jsxs(
        "div",
        {
          style: {
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
            fontWeight: 600,
            marginBottom: 6,
            paddingBottom: 5,
            borderBottom: `1px solid ${theme.gridLine}`,
            fontSize: 10.5,
            letterSpacing: "0.04em",
            textTransform: "uppercase",
            color: theme.textMuted,
            fontFamily: theme.monoFontFamily
          },
          children: [
            /* @__PURE__ */ jsxRuntime.jsxs("span", { children: [
              "Bin ",
              primary.xLabel
            ] }),
            ctx.pinned && /* @__PURE__ */ jsxRuntime.jsx(
              "button",
              {
                type: "button",
                "aria-label": "Unpin tooltip",
                onClick: ctx.unpin,
                style: {
                  border: "none",
                  background: "transparent",
                  color: theme.textMuted,
                  cursor: "pointer",
                  fontSize: 11,
                  padding: 0
                },
                children: "\u2715"
              }
            )
          ]
        }
      ),
      /* @__PURE__ */ jsxRuntime.jsx("div", { style: { display: "flex", flexDirection: "column", gap: 4 }, children: shown2.map((item) => /* @__PURE__ */ jsxRuntime.jsxs(
        "div",
        {
          style: {
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 14,
            fontSize: 11.5
          },
          children: [
            /* @__PURE__ */ jsxRuntime.jsxs("span", { style: { display: "flex", alignItems: "center", gap: 7 }, children: [
              /* @__PURE__ */ jsxRuntime.jsx(SeriesSwatch, { color: item.color, type: item.seriesType }),
              /* @__PURE__ */ jsxRuntime.jsx("span", { children: item.seriesName })
            ] }),
            /* @__PURE__ */ jsxRuntime.jsx("span", { style: { ...numStyle, fontWeight: 600 }, children: item.bin ? `${item.bin.count} (${(item.bin.probability * 100).toFixed(1)}%)` : chunkEZDKYNQE_cjs.formatNumericValue(item.y) })
          ]
        },
        `${item.seriesId}-${item.index}`
      )) })
    ] });
  }
  const shown = ctx.items.length > 0 ? ctx.items.slice(0, maxItems) : [primary];
  const header = formatHeaderX(primary);
  const totalValue = showTotal && shown.length > 1 ? shown.reduce((acc, it) => acc + (it.bar ? it.bar.value : Number.isFinite(it.y) ? it.y : 0), 0) : null;
  return /* @__PURE__ */ jsxRuntime.jsxs("div", { style: { minWidth: 170 }, children: [
    /* @__PURE__ */ jsxRuntime.jsxs(
      "div",
      {
        style: {
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
          marginBottom: 6,
          paddingBottom: 5,
          borderBottom: `1px solid ${theme.gridLine}`,
          fontSize: 10.5,
          letterSpacing: "0.03em",
          color: theme.textMuted
        },
        children: [
          /* @__PURE__ */ jsxRuntime.jsx("span", { style: { fontFamily: theme.monoFontFamily, fontWeight: 600 }, children: header }),
          /* @__PURE__ */ jsxRuntime.jsxs("span", { style: { display: "flex", alignItems: "center", gap: 6 }, children: [
            primary.clamped && /* @__PURE__ */ jsxRuntime.jsx(
              "span",
              {
                style: {
                  fontSize: 9,
                  letterSpacing: "0.07em",
                  textTransform: "uppercase",
                  padding: "1px 5px",
                  border: `1px solid ${primary.color}`,
                  color: primary.color,
                  fontFamily: theme.monoFontFamily,
                  fontWeight: 700
                },
                children: "\u2197 Off-scale"
              }
            ),
            ctx.pinned && /* @__PURE__ */ jsxRuntime.jsx(
              "button",
              {
                type: "button",
                onClick: ctx.unpin,
                style: {
                  border: "none",
                  background: "transparent",
                  color: theme.textMuted,
                  cursor: "pointer",
                  fontSize: 11,
                  padding: 0
                },
                children: "\u2715"
              }
            )
          ] })
        ]
      }
    ),
    /* @__PURE__ */ jsxRuntime.jsxs("div", { style: { display: "flex", flexDirection: "column", gap: 4 }, children: [
      shown.map((item) => /* @__PURE__ */ jsxRuntime.jsxs(
        "div",
        {
          style: {
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 16,
            fontSize: 11.5
          },
          children: [
            /* @__PURE__ */ jsxRuntime.jsxs(
              "span",
              {
                style: {
                  display: "flex",
                  alignItems: "center",
                  gap: 7,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                  maxWidth: 185
                },
                children: [
                  /* @__PURE__ */ jsxRuntime.jsx(SeriesSwatch, { color: item.color, type: item.seriesType, shape: item.shape }),
                  /* @__PURE__ */ jsxRuntime.jsx("span", { style: { overflow: "hidden", textOverflow: "ellipsis" }, children: item.seriesName })
                ]
              }
            ),
            /* @__PURE__ */ jsxRuntime.jsx("span", { style: { ...numStyle, fontWeight: 600, flexShrink: 0 }, children: formatItemValue(item) })
          ]
        },
        `${item.seriesId}-${item.index}`
      )),
      totalValue !== null && /* @__PURE__ */ jsxRuntime.jsxs(
        "div",
        {
          style: {
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 16,
            marginTop: 3,
            paddingTop: 5,
            borderTop: `1px solid ${theme.gridLine}`,
            fontSize: 11.5,
            fontWeight: 700
          },
          children: [
            /* @__PURE__ */ jsxRuntime.jsx("span", { style: { color: theme.textMuted, textTransform: "uppercase", fontSize: 10, letterSpacing: "0.06em" }, children: "Total" }),
            /* @__PURE__ */ jsxRuntime.jsx("span", { style: numStyle, children: chunkEZDKYNQE_cjs.formatNumericValue(totalValue) })
          ]
        }
      ),
      ctx.totalMatched > shown.length && /* @__PURE__ */ jsxRuntime.jsxs(
        "div",
        {
          style: {
            fontSize: 10,
            color: theme.textMuted,
            marginTop: 3,
            paddingTop: 4,
            borderTop: `1px solid ${theme.gridLine}`,
            fontFamily: theme.monoFontFamily
          },
          children: [
            "+",
            (ctx.totalMatched - shown.length).toLocaleString(),
            " additional series"
          ]
        }
      )
    ] })
  ] });
}
function Tooltip({
  render,
  interactive = false,
  pinnable = false,
  offset = 14,
  maxItems = 8,
  placement = "auto",
  valueFormatter,
  xFormatter,
  showTotal = false,
  className,
  style
}) {
  const engine = useChartEngine();
  const theme = useChartTheme();
  const hover = useHover();
  const tipRef = React4.useRef(null);
  const [size, setSize] = React4.useState({ w: 200, h: 80 });
  const subscribeLayoutWhenActive = React4.useCallback(
    (cb) => {
      if (!hover.active) return () => {
      };
      const u1 = engine.subscribe("layout", cb);
      const u2 = engine.subscribe("viewport", cb);
      return () => {
        u1();
        u2();
      };
    },
    [engine, hover.active]
  );
  const viewport = React4.useSyncExternalStore(
    subscribeLayoutWhenActive,
    engine.getViewportSnapshot,
    engine.getViewportSnapshot
  );
  React4.useEffect(() => {
    if (!pinnable) return;
    return engine.onPlotClick((evt) => {
      if (hover.pinned) {
        engine.unpinTooltip();
      } else if (evt.nearest) {
        engine.updateHoverAtPixel(evt.pointer.x, evt.pointer.y);
        engine.pinTooltip();
      }
    });
  }, [engine, pinnable, hover.pinned]);
  React4.useLayoutEffect(() => {
    if (!tipRef.current || !hover.active) return;
    const rect = tipRef.current.getBoundingClientRect();
    if (Math.abs(rect.width - size.w) > 2 || Math.abs(rect.height - size.h) > 2) {
      setSize({ w: rect.width, h: rect.height });
    }
  }, [hover.active, hover.nearest, hover.items, hover.pinned, size.w, size.h]);
  if (!hover.active || !hover.nearest && !render) {
    return null;
  }
  const anchorX = hover.nearest ? hover.nearest.pixelX : hover.pointer?.x ?? 0;
  const anchorY = hover.nearest ? hover.nearest.pixelY : hover.pointer?.y ?? 0;
  const pad = 8;
  let left = anchorX + offset;
  let top = anchorY - size.h * 0.5;
  if (placement === "top") {
    left = anchorX - size.w * 0.5;
    top = anchorY - size.h - offset;
    if (top < pad) top = anchorY + offset;
  } else if (placement === "bottom") {
    left = anchorX - size.w * 0.5;
    top = anchorY + offset;
    if (top + size.h > viewport.height - pad) top = anchorY - size.h - offset;
  } else if (placement === "left") {
    left = anchorX - size.w - offset;
    if (left < pad) left = anchorX + offset;
  } else if (placement === "right" || placement === "auto") {
    left = anchorX + offset;
    if (left + size.w > viewport.width - pad) {
      left = anchorX - size.w - offset;
    }
  }
  left = Math.max(pad, Math.min(viewport.width - size.w - pad, left));
  top = Math.max(pad, Math.min(viewport.height - size.h - pad, top));
  const scales = engine.getScales();
  const axesCfg = engine.getAxesConfig();
  const compiledSeries = engine.getCompiledDataset().series;
  const formatX = (v) => axesCfg.x?.tooltipFormat ? axesCfg.x.tooltipFormat(v) : axesCfg.x?.tickFormat ? axesCfg.x.tickFormat(v, 0) : scales.x.format(v);
  const formatY = (v) => axesCfg.y?.tooltipFormat ? axesCfg.y.tooltipFormat(v) : axesCfg.y?.tickFormat ? axesCfg.y.tickFormat(v, 0) : scales.y.format(v);
  const formatYRight = (v) => axesCfg.yRight?.tooltipFormat ? axesCfg.yRight.tooltipFormat(v) : axesCfg.yRight?.tickFormat ? axesCfg.yRight.tickFormat(v, 0) : scales.yRight ? scales.yRight.format(v) : chunkEZDKYNQE_cjs.formatNumericValue(v);
  const formatHeaderX = (item) => {
    if (xFormatter) return xFormatter(item.x, item);
    return item.xLabel ?? formatX(item.x);
  };
  const formatItemValue = (item) => {
    const rawVal = item.bar ? item.bar.value : item.y;
    if (valueFormatter) {
      const base2 = valueFormatter(rawVal, item);
      return item.bar?.percent !== void 0 ? `${base2} (${item.bar.percent.toFixed(1)}%)` : base2;
    }
    const ser = compiledSeries.find((s) => s.id === item.seriesId);
    if (ser?.config.valueFormatter) {
      const base2 = ser.config.valueFormatter(rawVal, item);
      return item.bar?.percent !== void 0 ? `${base2} (${item.bar.percent.toFixed(1)}%)` : base2;
    }
    const axisCfg = ser?.yAxisId === "right" ? axesCfg.yRight : axesCfg.y;
    const base = axisCfg?.tooltipFormat ? axisCfg.tooltipFormat(rawVal) : axisCfg?.tickFormat && !ser?.isPercentStacked ? axisCfg.tickFormat(rawVal, 0) : chunkEZDKYNQE_cjs.formatNumericValue(rawVal);
    return item.bar?.percent !== void 0 ? `${base} (${item.bar.percent.toFixed(1)}%)` : base;
  };
  const ctx = {
    ...hover,
    formatX,
    formatY,
    formatYRight
  };
  const content = render ? render(ctx) : /* @__PURE__ */ jsxRuntime.jsx(
    DefaultTooltipContent,
    {
      ctx,
      maxItems,
      theme,
      formatItemValue,
      formatHeaderX,
      showTotal
    }
  );
  if (content === null || content === void 0) return null;
  const allowPointer = interactive || hover.pinned;
  return /* @__PURE__ */ jsxRuntime.jsx(
    "div",
    {
      ref: tipRef,
      "data-slate-interactive": allowPointer ? "true" : void 0,
      className,
      style: {
        position: "absolute",
        left: 0,
        top: 0,
        transform: `translate3d(${Math.round(left)}px, ${Math.round(top)}px, 0)`,
        pointerEvents: allowPointer ? "auto" : "none",
        zIndex: 30,
        background: theme.tooltipBackground,
        color: theme.tooltipText,
        border: `1px solid ${hover.pinned ? theme.selectionStroke : theme.tooltipBorder}`,
        borderRadius: theme.tooltipRadius ?? 0,
        padding: "8px 11px",
        boxShadow: theme.tooltipShadow,
        fontFamily: theme.fontFamily,
        fontSize: 12,
        lineHeight: 1.38,
        fontVariantNumeric: "tabular-nums",
        transition: hover.pinned ? "none" : "transform 35ms linear",
        ...style
      },
      children: content
    }
  );
}
function LegendMark({
  color,
  type,
  swatchShape = "auto"
}) {
  const effective = swatchShape === "auto" ? type === "line" ? "line" : type === "scatter" ? "circle" : "square" : swatchShape;
  if (effective === "line") {
    return /* @__PURE__ */ jsxRuntime.jsx(
      "span",
      {
        style: {
          width: 13,
          height: 2,
          background: color,
          display: "inline-block",
          flexShrink: 0
        }
      }
    );
  }
  if (effective === "circle") {
    return /* @__PURE__ */ jsxRuntime.jsx(
      "span",
      {
        style: {
          width: 7,
          height: 7,
          borderRadius: 99,
          background: color,
          display: "inline-block",
          flexShrink: 0
        }
      }
    );
  }
  return /* @__PURE__ */ jsxRuntime.jsx(
    "span",
    {
      style: {
        width: 8,
        height: 8,
        background: color,
        display: "inline-block",
        flexShrink: 0
      }
    }
  );
}
function Legend({
  orientation = "horizontal",
  searchable,
  virtualizeThreshold = 40,
  maxHeight = 260,
  itemHeight = 26,
  showActions = true,
  showCounts = false,
  showHoverValues = false,
  swatchShape = "auto",
  columns,
  renderItem,
  className,
  style
}) {
  const engine = useChartEngine();
  const theme = useChartTheme();
  const legend = useLegend();
  const [query, setQuery] = React4.useState("");
  const [scrollTop, setScrollTop] = React4.useState(0);
  const scrollerRef = React4.useRef(null);
  const clickTimerRef = React4.useRef(null);
  const subscribeHoverIfEnabled = React4.useCallback(
    (cb) => showHoverValues ? engine.subscribe("hover", cb) : () => {
    },
    [engine, showHoverValues]
  );
  const noopHoverRef = React4.useRef({
    active: false,
    pointer: null,
    dataCoords: null,
    nearest: null,
    items: [],
    totalMatched: 0,
    pinned: false
  });
  const getHoverIfEnabled = React4.useCallback(
    () => showHoverValues ? engine.getHoverSnapshot() : noopHoverRef.current,
    [engine, showHoverValues]
  );
  const hoverState = React4.useSyncExternalStore(
    subscribeHoverIfEnabled,
    getHoverIfEnabled,
    getHoverIfEnabled
  );
  const hoverValueBySeries = React4.useMemo(() => {
    if (!showHoverValues || !hoverState.active) return null;
    const map = /* @__PURE__ */ new Map();
    const compiled = engine.getCompiledDataset().series;
    const list = hoverState.items.length > 0 ? hoverState.items : hoverState.nearest ? [hoverState.nearest] : [];
    for (let i = 0; i < list.length; i++) {
      const it = list[i];
      if (map.has(it.seriesId)) continue;
      const val = it.bar ? it.bar.value : it.y;
      const ser = compiled.find((s) => s.id === it.seriesId);
      const formatted = ser?.config.valueFormatter ? ser.config.valueFormatter(val, it) : chunkEZDKYNQE_cjs.formatNumericValue(val);
      map.set(it.seriesId, formatted);
    }
    return map;
  }, [showHoverValues, hoverState, engine]);
  React4.useEffect(() => {
    return () => {
      if (clickTimerRef.current !== null) {
        clearTimeout(clickTimerRef.current);
        clickTimerRef.current = null;
      }
    };
  }, []);
  const legendItems = React4.useMemo(
    () => legend.items.filter((it) => it.showInLegend),
    [legend.items]
  );
  const visibleLegendCount = React4.useMemo(
    () => legendItems.reduce((acc, it) => acc + (it.visible ? 1 : 0), 0),
    [legendItems]
  );
  const isVirtualized = legendItems.length > virtualizeThreshold;
  const showSearch = searchable ?? isVirtualized;
  const filtered = React4.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return legendItems;
    return legendItems.filter(
      (it) => it.name.toLowerCase().includes(q) || it.id.toLowerCase().includes(q)
    );
  }, [legendItems, query]);
  const handleItemClick = (e, id) => {
    if (e.altKey || e.metaKey) {
      if (clickTimerRef.current !== null) {
        clearTimeout(clickTimerRef.current);
        clickTimerRef.current = null;
      }
      legend.solo(id);
      return;
    }
    if (clickTimerRef.current !== null) {
      clearTimeout(clickTimerRef.current);
      clickTimerRef.current = null;
      return;
    }
    clickTimerRef.current = setTimeout(() => {
      clickTimerRef.current = null;
      legend.toggle(id);
    }, 180);
  };
  const handleItemDoubleClick = (id) => {
    if (clickTimerRef.current !== null) {
      clearTimeout(clickTimerRef.current);
      clickTimerRef.current = null;
    }
    legend.solo(id);
  };
  const renderDefaultItem = (item) => {
    const hoverValue = hoverValueBySeries?.get(item.id);
    const ctx = {
      item,
      toggle: () => legend.toggle(item.id),
      solo: () => legend.solo(item.id),
      highlight: (active) => legend.highlight(active ? item.id : null),
      hoverValue
    };
    if (renderItem) return renderItem(ctx);
    return /* @__PURE__ */ jsxRuntime.jsxs(
      "button",
      {
        type: "button",
        "aria-pressed": item.visible,
        onClick: (e) => handleItemClick(e, item.id),
        onDoubleClick: () => handleItemDoubleClick(item.id),
        onMouseEnter: () => legend.highlight(item.id),
        onMouseLeave: () => legend.highlight(null),
        title: `${item.name} \u2014 Click to toggle, Alt+Click or Double-click to isolate`,
        style: {
          display: "inline-flex",
          alignItems: "center",
          gap: 7,
          padding: isVirtualized ? "2px 8px" : "3px 2px",
          marginRight: !isVirtualized && !columns && orientation === "horizontal" ? 12 : 0,
          height: isVirtualized ? itemHeight : void 0,
          width: isVirtualized || orientation === "vertical" || columns ? "100%" : void 0,
          borderRadius: 0,
          border: "none",
          borderBottom: item.solo ? `2px solid ${item.color}` : item.highlighted ? `1px solid ${theme.text}` : "1px solid transparent",
          background: isVirtualized && item.highlighted ? theme.gridLine : "transparent",
          color: item.visible ? theme.text : theme.textMuted,
          opacity: item.visible ? 1 : 0.4,
          cursor: "pointer",
          fontSize: 11.5,
          fontWeight: item.solo || item.highlighted ? 600 : 400,
          fontFamily: theme.fontFamily,
          textAlign: "left",
          textDecoration: item.visible ? "none" : "line-through",
          transition: "opacity 100ms ease"
        },
        children: [
          /* @__PURE__ */ jsxRuntime.jsx(LegendMark, { color: item.color, type: item.type, swatchShape }),
          /* @__PURE__ */ jsxRuntime.jsx(
            "span",
            {
              style: {
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                flex: 1
              },
              children: item.name
            }
          ),
          hoverValue !== void 0 && /* @__PURE__ */ jsxRuntime.jsx(
            "span",
            {
              style: {
                fontSize: 11,
                fontWeight: 600,
                color: theme.text,
                fontFamily: theme.monoFontFamily,
                fontVariantNumeric: "tabular-nums"
              },
              children: hoverValue
            }
          ),
          item.solo && /* @__PURE__ */ jsxRuntime.jsx(
            "span",
            {
              style: {
                fontSize: 9,
                fontWeight: 700,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                padding: "1px 4px",
                border: `1px solid ${item.color}`,
                color: item.color
              },
              children: "Solo"
            }
          ),
          showCounts && /* @__PURE__ */ jsxRuntime.jsx(
            "span",
            {
              style: {
                fontSize: 10.5,
                color: theme.textMuted,
                fontFamily: theme.monoFontFamily,
                fontVariantNumeric: "tabular-nums"
              },
              children: item.pointCount.toLocaleString()
            }
          )
        ]
      }
    );
  };
  if (legendItems.length === 0) return null;
  const overscan = 6;
  const totalHeight = filtered.length * itemHeight;
  const startIdx = isVirtualized ? Math.max(0, Math.floor(scrollTop / itemHeight) - overscan) : 0;
  const visibleRows = isVirtualized ? Math.ceil(maxHeight / itemHeight) + overscan * 2 : filtered.length;
  const endIdx = Math.min(filtered.length, startIdx + visibleRows);
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "div",
    {
      "data-slate-interactive": "true",
      className,
      style: {
        display: "flex",
        flexDirection: "column",
        gap: 6,
        color: theme.text,
        fontFamily: theme.fontFamily,
        pointerEvents: "auto",
        ...style
      },
      children: [
        (showSearch || showActions && (legend.hiddenIds.size > 0 || legend.soloSeriesId !== null || isVirtualized)) && /* @__PURE__ */ jsxRuntime.jsxs("div", { style: { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }, children: [
          showSearch && /* @__PURE__ */ jsxRuntime.jsx(
            "input",
            {
              type: "text",
              value: query,
              onChange: (e) => {
                setQuery(e.target.value);
                setScrollTop(0);
                if (scrollerRef.current) scrollerRef.current.scrollTop = 0;
              },
              placeholder: `Filter ${legendItems.length.toLocaleString()} series\u2026`,
              style: {
                flex: 1,
                minWidth: 140,
                padding: "5px 8px",
                borderRadius: 0,
                border: "none",
                borderBottom: `1px solid ${theme.axisLine}`,
                background: "transparent",
                color: theme.text,
                fontFamily: theme.monoFontFamily,
                fontSize: 11.5,
                outlineOffset: -2
              }
            }
          ),
          showActions && (legend.hiddenIds.size > 0 || legend.soloSeriesId !== null) && /* @__PURE__ */ jsxRuntime.jsxs(
            "button",
            {
              type: "button",
              onClick: legend.showAll,
              style: {
                padding: "3px 8px",
                borderRadius: 0,
                border: `1px solid ${theme.axisLine}`,
                background: "transparent",
                color: theme.text,
                fontSize: 10.5,
                letterSpacing: "0.04em",
                textTransform: "uppercase",
                fontWeight: 600,
                cursor: "pointer"
              },
              children: [
                "Show All (",
                visibleLegendCount,
                "/",
                legendItems.length,
                ")"
              ]
            }
          ),
          isVirtualized && /* @__PURE__ */ jsxRuntime.jsxs(
            "span",
            {
              style: {
                fontSize: 10.5,
                color: theme.textMuted,
                fontFamily: theme.monoFontFamily,
                fontVariantNumeric: "tabular-nums"
              },
              children: [
                filtered.length.toLocaleString(),
                " matched"
              ]
            }
          )
        ] }),
        isVirtualized ? /* @__PURE__ */ jsxRuntime.jsx(
          "div",
          {
            ref: scrollerRef,
            onScroll: (e) => setScrollTop(e.currentTarget.scrollTop),
            style: {
              maxHeight,
              height: Math.min(maxHeight, Math.max(itemHeight * 2, totalHeight)),
              overflowY: "auto",
              position: "relative",
              borderTop: `1px solid ${theme.gridLine}`,
              borderBottom: `1px solid ${theme.gridLine}`,
              background: theme.plotBackground
            },
            children: /* @__PURE__ */ jsxRuntime.jsx("div", { style: { height: totalHeight, position: "relative" }, children: filtered.slice(startIdx, endIdx).map((item, offsetIdx) => {
              const rowIdx = startIdx + offsetIdx;
              return /* @__PURE__ */ jsxRuntime.jsx(
                "div",
                {
                  style: {
                    position: "absolute",
                    left: 0,
                    right: 0,
                    top: rowIdx * itemHeight,
                    height: itemHeight
                  },
                  children: renderDefaultItem(item)
                },
                item.id
              );
            }) })
          }
        ) : /* @__PURE__ */ jsxRuntime.jsx(
          "div",
          {
            style: columns && columns > 1 ? {
              display: "grid",
              gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
              gap: "4px 14px",
              maxHeight: orientation === "vertical" ? maxHeight : void 0,
              overflowY: orientation === "vertical" ? "auto" : void 0
            } : {
              display: "flex",
              flexDirection: orientation === "vertical" ? "column" : "row",
              flexWrap: orientation === "vertical" ? "nowrap" : "wrap",
              gap: orientation === "vertical" ? 2 : 4,
              maxHeight: orientation === "vertical" ? maxHeight : void 0,
              overflowY: orientation === "vertical" ? "auto" : void 0
            },
            children: filtered.map((item) => /* @__PURE__ */ jsxRuntime.jsx(React4__default.default.Fragment, { children: renderDefaultItem(item) }, item.id))
          }
        )
      ]
    }
  );
}
function ColorScaleLegend({
  title,
  minLabel,
  maxLabel,
  midLabel,
  colors,
  width = 200,
  className,
  style
}) {
  const theme = useChartTheme();
  const gradient = `linear-gradient(90deg, ${colors.join(", ")})`;
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "div",
    {
      className,
      style: {
        display: "inline-flex",
        flexDirection: "column",
        gap: 4,
        width,
        color: theme.text,
        fontFamily: theme.fontFamily,
        fontSize: 10.5,
        ...style
      },
      children: [
        title && /* @__PURE__ */ jsxRuntime.jsx(
          "span",
          {
            style: {
              fontWeight: 600,
              letterSpacing: "0.06em",
              textTransform: "uppercase",
              fontSize: 9.5,
              color: theme.textMuted
            },
            children: title
          }
        ),
        /* @__PURE__ */ jsxRuntime.jsx("div", { style: { height: 7, borderRadius: 0, background: gradient } }),
        /* @__PURE__ */ jsxRuntime.jsxs(
          "div",
          {
            style: {
              display: "flex",
              justifyContent: "space-between",
              color: theme.textMuted,
              fontFamily: theme.monoFontFamily,
              fontVariantNumeric: "tabular-nums",
              fontSize: 10
            },
            children: [
              /* @__PURE__ */ jsxRuntime.jsx("span", { children: minLabel }),
              midLabel && /* @__PURE__ */ jsxRuntime.jsx("span", { children: midLabel }),
              /* @__PURE__ */ jsxRuntime.jsx("span", { children: maxLabel })
            ]
          }
        )
      ]
    }
  );
}
function shallowEqualObj(a, b) {
  if (!a) return false;
  const ka = Object.keys(a);
  const kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  for (let i = 0; i < ka.length; i++) {
    const k = ka[i];
    if (!Object.is(a[k], b[k])) return false;
  }
  return true;
}
function useRegisterAnnotation(id, ann) {
  const engine = useChartEngine();
  const prevRef = React4.useRef(null);
  React4.useEffect(() => {
    const rec = ann;
    if (!shallowEqualObj(prevRef.current, rec)) {
      prevRef.current = rec;
      engine.upsertDeclarativeAnnotation(id, ann);
    }
  });
  React4.useEffect(() => {
    return () => {
      prevRef.current = null;
      engine.removeDeclarativeAnnotation(id);
    };
  }, [engine, id]);
}
function ReferenceLine(props) {
  const fallbackId = React4.useId();
  const id = props.id ?? fallbackId;
  useRegisterAnnotation(id, { ...props, id, type: "line" });
  return null;
}
function ReferenceBand(props) {
  const fallbackId = React4.useId();
  const id = props.id ?? fallbackId;
  useRegisterAnnotation(id, { ...props, id, type: "band" });
  return null;
}
function ReferenceBox(props) {
  const fallbackId = React4.useId();
  const id = props.id ?? fallbackId;
  useRegisterAnnotation(id, { ...props, id, type: "box" });
  return null;
}
function PointAnnotation(props) {
  const fallbackId = React4.useId();
  const id = props.id ?? fallbackId;
  useRegisterAnnotation(id, { ...props, id, type: "point" });
  return null;
}
function TextAnnotation(props) {
  const fallbackId = React4.useId();
  const id = props.id ?? fallbackId;
  useRegisterAnnotation(id, { ...props, id, type: "text" });
  return null;
}
function CustomAnnotation({
  x,
  y,
  yAxisId = "left",
  offsetX = 0,
  offsetY = 0,
  anchor = "bottom-center",
  clipToPlot = true,
  draggable = false,
  onDrag,
  onDragEnd,
  className,
  style,
  children
}) {
  const engine = useChartEngine();
  const viewport = useViewport();
  const draggingRef = React4.useRef(false);
  const cleanupDragRef = React4.useRef(null);
  const callbacksRef = React4.useRef({ onDrag, onDragEnd, yAxisId });
  callbacksRef.current = { onDrag, onDragEnd, yAxisId };
  React4.useEffect(() => {
    return () => {
      cleanupDragRef.current?.();
      cleanupDragRef.current = null;
    };
  }, []);
  const pos = engine.dataToPixel(x, y, yAxisId);
  const px = pos.x + offsetX;
  const py = pos.y + offsetY;
  if (!Number.isFinite(px) || !Number.isFinite(py)) return null;
  if (clipToPlot && !draggingRef.current && (pos.x < viewport.plot.x - 4 || pos.x > viewport.plot.x + viewport.plot.width + 4 || pos.y < viewport.plot.y - 4 || pos.y > viewport.plot.y + viewport.plot.height + 4)) {
    return null;
  }
  const anchorTransform = anchor === "center" ? "translate(-50%, -50%)" : anchor === "top-center" ? "translate(-50%, 0%)" : anchor === "bottom-center" ? "translate(-50%, -100%)" : "translate(0%, 0%)";
  const handlePointerDown = (e) => {
    if (!draggable) return;
    e.stopPropagation();
    cleanupDragRef.current?.();
    draggingRef.current = true;
    const container = engine.getContainerElement();
    if (!container) return;
    const projectEvent = (ev) => {
      const rect = container.getBoundingClientRect();
      const plot = engine.getPlotRect();
      const lx = Math.max(plot.x, Math.min(plot.x + plot.width, ev.clientX - rect.left));
      const ly = Math.max(plot.y, Math.min(plot.y + plot.height, ev.clientY - rect.top));
      const data = engine.pixelToData(lx, ly);
      const axisId = callbacksRef.current.yAxisId;
      return { x: data.x, y: axisId === "right" && data.yRight !== void 0 ? data.yRight : data.y };
    };
    const detach = () => {
      draggingRef.current = false;
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      cleanupDragRef.current = null;
    };
    const onMove = (ev) => {
      if (!draggingRef.current) return;
      callbacksRef.current.onDrag?.(projectEvent(ev));
    };
    const onUp = (ev) => {
      detach();
      callbacksRef.current.onDragEnd?.(projectEvent(ev));
    };
    const onCancel = () => {
      detach();
    };
    cleanupDragRef.current = detach;
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
  };
  return /* @__PURE__ */ jsxRuntime.jsx(
    "div",
    {
      "data-slate-interactive": "true",
      onPointerDown: handlePointerDown,
      className,
      style: {
        position: "absolute",
        left: 0,
        top: 0,
        transform: `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) ${anchorTransform}`,
        pointerEvents: "auto",
        cursor: draggable ? "grab" : "default",
        zIndex: 20,
        ...style
      },
      children
    }
  );
}
function CustomLayer({ id, zOrder = "after-data", render }) {
  const engine = useChartEngine();
  const fallbackId = React4.useId();
  const pluginId = id ?? `custom-layer-${fallbackId}`;
  const renderRef = React4.useRef(render);
  renderRef.current = render;
  React4.useEffect(() => {
    const plugin = {
      id: pluginId,
      beforeGrid: zOrder === "before-grid" ? (ctx) => renderRef.current(ctx) : void 0,
      beforeData: zOrder === "before-data" ? (ctx) => renderRef.current(ctx) : void 0,
      afterData: zOrder === "after-data" ? (ctx) => renderRef.current(ctx) : void 0,
      afterOverlay: zOrder === "overlay" ? (ctx) => renderRef.current(ctx) : void 0
    };
    return engine.use(plugin);
  }, [engine, pluginId, zOrder]);
  return null;
}
function ChartToolbar({
  showModeToggle = true,
  showHistory = true,
  showExport = true,
  exportFilename = "slate-chart",
  exportOptions,
  extraActions,
  className,
  style
}) {
  const engine = useChartEngine();
  const theme = useChartTheme();
  const vp = useViewport();
  const state = useChartState();
  const exporter = useChartExport();
  const zp = engine.getConfig().zoomPan;
  const zoomEnabled = zp !== false && (typeof zp !== "object" || zp.enabled !== false && zp.axes !== "none");
  const groupStyle = {
    display: "inline-flex",
    alignItems: "center",
    border: `1px solid ${theme.gridLine}`
  };
  const btnStyle = (active = false, disabled = false, hasRightRule = false) => ({
    padding: "4px 8px",
    borderRadius: 0,
    border: "none",
    borderRight: hasRightRule ? `1px solid ${theme.gridLine}` : "none",
    background: active ? theme.text : "transparent",
    color: active ? theme.background : disabled ? theme.textMuted : theme.text,
    opacity: disabled ? 0.35 : 1,
    fontSize: 10.5,
    fontWeight: active ? 600 : 500,
    letterSpacing: "0.04em",
    textTransform: "uppercase",
    fontFamily: theme.fontFamily,
    cursor: disabled ? "not-allowed" : "pointer",
    lineHeight: 1.25
  });
  const modes = [
    { id: "pan", label: "Pan" },
    { id: "brush-zoom", label: "Zoom Box" },
    { id: "brush-select", label: "Brush" }
  ];
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "div",
    {
      "data-slate-interactive": "true",
      className,
      style: {
        display: "flex",
        alignItems: "center",
        flexWrap: "wrap",
        gap: 8,
        pointerEvents: "auto",
        ...style
      },
      children: [
        showModeToggle && zoomEnabled && /* @__PURE__ */ jsxRuntime.jsx("div", { style: groupStyle, role: "group", "aria-label": "Interaction mode", children: modes.map((m, i) => /* @__PURE__ */ jsxRuntime.jsx(
          "button",
          {
            type: "button",
            "aria-pressed": vp.interactionMode === m.id,
            onClick: () => vp.setInteractionMode(m.id),
            style: btnStyle(vp.interactionMode === m.id, false, i < modes.length - 1),
            children: m.label
          },
          m.id
        )) }),
        zoomEnabled && /* @__PURE__ */ jsxRuntime.jsxs("div", { style: groupStyle, role: "group", "aria-label": "Zoom controls", children: [
          /* @__PURE__ */ jsxRuntime.jsx(
            "button",
            {
              type: "button",
              "aria-label": "Zoom in",
              onClick: () => vp.zoomIn(),
              style: btnStyle(false, false, true),
              title: "Zoom In (+)",
              children: "+"
            }
          ),
          /* @__PURE__ */ jsxRuntime.jsx(
            "button",
            {
              type: "button",
              "aria-label": "Zoom out",
              onClick: () => vp.zoomOut(),
              style: btnStyle(false, false, true),
              title: "Zoom Out (-)",
              children: "\u2212"
            }
          ),
          /* @__PURE__ */ jsxRuntime.jsx(
            "button",
            {
              type: "button",
              onClick: vp.resetZoom,
              disabled: !vp.isZoomed,
              style: btnStyle(false, !vp.isZoomed, false),
              title: "Reset Zoom (0)",
              children: "Reset"
            }
          )
        ] }),
        showHistory && /* @__PURE__ */ jsxRuntime.jsxs("div", { style: groupStyle, children: [
          /* @__PURE__ */ jsxRuntime.jsx(
            "button",
            {
              type: "button",
              onClick: state.undo,
              disabled: !state.canUndo,
              style: btnStyle(false, !state.canUndo, true),
              title: "Undo",
              children: "Undo"
            }
          ),
          /* @__PURE__ */ jsxRuntime.jsx(
            "button",
            {
              type: "button",
              onClick: state.redo,
              disabled: !state.canRedo,
              style: btnStyle(false, !state.canRedo, false),
              title: "Redo",
              children: "Redo"
            }
          )
        ] }),
        showExport && /* @__PURE__ */ jsxRuntime.jsxs("div", { style: groupStyle, children: [
          /* @__PURE__ */ jsxRuntime.jsx(
            "button",
            {
              type: "button",
              onClick: () => exporter.downloadImage(`${exportFilename}.png`, {
                includeLegend: true,
                pixelRatio: 2,
                ...exportOptions
              }),
              style: btnStyle(false, false, true),
              title: "Download 2x Retina PNG",
              children: "PNG"
            }
          ),
          /* @__PURE__ */ jsxRuntime.jsx(
            "button",
            {
              type: "button",
              onClick: () => exporter.downloadSVG(`${exportFilename}.svg`, {
                includeLegend: true,
                title: exportOptions?.title,
                subtitle: exportOptions?.subtitle,
                footer: exportOptions?.footer,
                width: exportOptions?.width,
                height: exportOptions?.height,
                backgroundColor: exportOptions?.backgroundColor
              }),
              style: btnStyle(false, false, true),
              title: "Download Vector SVG",
              children: "SVG"
            }
          ),
          /* @__PURE__ */ jsxRuntime.jsx(
            "button",
            {
              type: "button",
              onClick: () => exporter.downloadCSV(`${exportFilename}.csv`),
              style: btnStyle(false, false, false),
              title: "Export CSV",
              children: "CSV"
            }
          )
        ] }),
        extraActions
      ]
    }
  );
}
function formatAxisReadout(engine, axisSlot, value, xLabel) {
  if (axisSlot === "x" && xLabel) return xLabel;
  const axes = engine.getAxesConfig();
  const scales = engine.getScales();
  const axisCfg = axisSlot === "x" ? axes.x : axes.y;
  const scale = axisSlot === "x" ? scales.x : scales.y;
  const cleanVal = scale.type === "time" || scale.type === "band" ? value : chunkEZDKYNQE_cjs.roundForAxisDomain(value, scale.domain);
  if (axisCfg?.tooltipFormat) return axisCfg.tooltipFormat(cleanVal);
  if (axisCfg?.tickFormat) return axisCfg.tickFormat(cleanVal, 0);
  return scale.format(cleanVal);
}
async function copyTextSafe(text) {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {
    }
  }
  if (typeof document !== "undefined") {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
    } catch {
    }
    document.body.removeChild(ta);
  }
}
function ContextMenu({
  enabled = true,
  items,
  getItems,
  showDefaults = true,
  allowCopyValue = true,
  allowSeriesActions = true,
  allowAnnotations = true,
  allowNavigation = true,
  allowExport = true,
  exportFilename = "slate-chart",
  exportOptions,
  onOpen,
  onClose,
  className,
  style
}) {
  const engine = useChartEngine();
  const theme = useChartTheme();
  const [menuEvent, setMenuEvent] = React4.useState(null);
  const [pos, setPos] = React4.useState({ left: 0, top: 0 });
  const [activeIdx, setActiveIdx] = React4.useState(-1);
  const menuRef = React4.useRef(null);
  const callbacksRef = React4.useRef({ onOpen, onClose, items, getItems });
  callbacksRef.current = { onOpen, onClose, items, getItems };
  const close = React4.useCallback(() => {
    setMenuEvent((prev) => {
      if (prev !== null) callbacksRef.current.onClose?.();
      return null;
    });
    setActiveIdx(-1);
  }, []);
  const buildContext = React4.useCallback(
    (ev) => {
      const vp = engine.getViewportSnapshot();
      const hist = engine.getHistorySnapshot();
      const nearest = ev.nearest;
      const xVal = nearest ? nearest.x : ev.dataCoords.x;
      const yVal = nearest ? nearest.y : ev.dataCoords.y;
      return {
        event: ev,
        engine,
        isZoomed: vp.isZoomed,
        canUndo: hist.canUndo,
        canRedo: hist.canRedo,
        interactionMode: vp.interactionMode,
        formattedX: formatAxisReadout(engine, "x", xVal, nearest?.xLabel),
        formattedY: formatAxisReadout(engine, "y", yVal),
        close
      };
    },
    [engine, close]
  );
  React4.useEffect(() => {
    if (!enabled) {
      close();
      return;
    }
    return engine.onContextMenu((ev) => {
      if (!engine.getHoverSnapshot().pinned) {
        engine.clearHover();
      }
      setPos({ left: ev.clientX, top: ev.clientY });
      setMenuEvent(ev);
      setActiveIdx(-1);
      callbacksRef.current.onOpen?.(buildContext(ev));
    });
  }, [engine, enabled, close, buildContext]);
  React4.useLayoutEffect(() => {
    if (!menuEvent || !menuRef.current) return;
    const rect = menuRef.current.getBoundingClientRect();
    const pad = 8;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let left = menuEvent.clientX;
    let top = menuEvent.clientY;
    if (left + rect.width + pad > vw) {
      left = Math.max(pad, menuEvent.clientX - rect.width);
    }
    if (top + rect.height + pad > vh) {
      top = Math.max(pad, menuEvent.clientY - rect.height);
    }
    setPos({ left, top });
  }, [menuEvent]);
  const menuCtx = menuEvent ? buildContext(menuEvent) : null;
  const resolvedItems = React4__default.default.useMemo(() => {
    if (!menuCtx) return [];
    const defaults = [];
    const { event, isZoomed, canUndo, canRedo, interactionMode, formattedX, formattedY } = menuCtx;
    const nearest = event.nearest;
    const legendSnap = engine.getLegendSnapshot();
    const hasHidden = legendSnap.hiddenIds.size > 0 || legendSnap.soloSeriesId !== null;
    if (showDefaults) {
      if (allowCopyValue && event.inPlot) {
        if (nearest) {
          defaults.push({
            id: "copy-point",
            label: `Copy Point (${formattedX}, ${formattedY})`,
            hint: "COPY",
            swatchColor: nearest.color,
            onSelect: () => {
              const payload = nearest.bin ? `${nearest.seriesName}: [${nearest.bin.x0}, ${nearest.bin.x1}] count=${nearest.bin.count}` : `${nearest.seriesName}: (${formattedX}, ${formattedY})`;
              void copyTextSafe(payload);
            }
          });
        } else {
          defaults.push({
            id: "copy-coords",
            label: `Copy Coordinates (${formattedX}, ${formattedY})`,
            hint: "COPY",
            onSelect: () => {
              void copyTextSafe(`(${formattedX}, ${formattedY})`);
            }
          });
        }
      }
      if (allowSeriesActions && (nearest || hasHidden)) {
        if (defaults.length > 0) defaults.push({ id: "sep-series", separator: true });
        if (nearest) {
          const isSolo = legendSnap.soloSeriesId === nearest.seriesId;
          defaults.push({
            id: "solo-series",
            label: isSolo ? `Unsolo \u201C${nearest.seriesName}\u201D` : `Solo \u201C${nearest.seriesName}\u201D`,
            swatchColor: nearest.color,
            checked: isSolo,
            onSelect: () => engine.soloSeries(nearest.seriesId)
          });
          defaults.push({
            id: "hide-series",
            label: `Hide \u201C${nearest.seriesName}\u201D`,
            onSelect: () => engine.setSeriesVisible(nearest.seriesId, false)
          });
        }
        if (hasHidden) {
          defaults.push({
            id: "show-all",
            label: "Show All Series",
            onSelect: () => engine.showAllSeries()
          });
        }
      }
      if (allowAnnotations && event.inPlot) {
        if (defaults.length > 0) defaults.push({ id: "sep-ann", separator: true });
        const yVal = event.dataCoords.y;
        const xVal = event.dataCoords.x;
        const yLabel = formatAxisReadout(engine, "y", yVal);
        const xLabel = formatAxisReadout(engine, "x", xVal);
        defaults.push({
          id: "add-ref-y",
          label: `Add Horizontal Line at ${yLabel}`,
          onSelect: () => engine.addAnnotation({
            id: `ctx-ref-y-${Date.now()}`,
            type: "line",
            axis: "y",
            value: yVal,
            label: `Y = ${yLabel}`,
            labelPosition: "start"
          })
        });
        defaults.push({
          id: "add-ref-x",
          label: `Add Vertical Line at ${xLabel}`,
          onSelect: () => engine.addAnnotation({
            id: `ctx-ref-x-${Date.now()}`,
            type: "line",
            axis: "x",
            value: xVal,
            label: `X = ${xLabel}`
          })
        });
      }
      if (allowNavigation) {
        if (defaults.length > 0) defaults.push({ id: "sep-nav", separator: true });
        defaults.push({
          id: "zoom-in",
          label: "Zoom In",
          hint: "+",
          onSelect: () => engine.zoomIn()
        });
        defaults.push({
          id: "zoom-out",
          label: "Zoom Out",
          hint: "\u2212",
          onSelect: () => engine.zoomOut()
        });
        defaults.push({
          id: "reset-zoom",
          label: "Reset Zoom",
          hint: "0",
          disabled: !isZoomed,
          onSelect: () => engine.resetZoom()
        });
        defaults.push({ id: "sep-mode", separator: true });
        const modes = [
          { mode: "pan", label: "Mode: Pan" },
          { mode: "brush-zoom", label: "Mode: Zoom Box" },
          { mode: "brush-select", label: "Mode: Brush Select" }
        ];
        for (const m of modes) {
          defaults.push({
            id: `mode-${m.mode}`,
            label: m.label,
            checked: interactionMode === m.mode,
            onSelect: () => engine.setInteractionMode(m.mode)
          });
        }
        if (canUndo || canRedo) {
          defaults.push({ id: "sep-hist", separator: true });
          defaults.push({
            id: "undo",
            label: "Undo",
            disabled: !canUndo,
            onSelect: () => engine.undo()
          });
          defaults.push({
            id: "redo",
            label: "Redo",
            disabled: !canRedo,
            onSelect: () => engine.redo()
          });
        }
      }
      if (allowExport) {
        if (defaults.length > 0) defaults.push({ id: "sep-export", separator: true });
        defaults.push({
          id: "copy-png",
          label: "Copy Chart Image (PNG)",
          hint: "2\xD7",
          onSelect: async () => {
            try {
              const res = await engine.exportImage({
                format: "png",
                pixelRatio: 2,
                includeLegend: true,
                ...exportOptions
              });
              if (res.blob && typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
                await navigator.clipboard.write([new ClipboardItem({ "image/png": res.blob })]);
              } else {
                await engine.downloadImage(`${exportFilename}.png`, {
                  format: "png",
                  pixelRatio: 2,
                  includeLegend: true,
                  ...exportOptions
                });
              }
            } catch {
              await engine.downloadImage(`${exportFilename}.png`, {
                format: "png",
                pixelRatio: 2,
                includeLegend: true,
                ...exportOptions
              });
            }
          }
        });
        defaults.push({
          id: "export-png",
          label: "Download PNG (2\xD7)",
          hint: "PNG",
          onSelect: () => void engine.downloadImage(`${exportFilename}.png`, {
            format: "png",
            pixelRatio: 2,
            includeLegend: true,
            ...exportOptions
          })
        });
        defaults.push({
          id: "export-svg",
          label: "Download Vector SVG",
          hint: "SVG",
          onSelect: () => engine.downloadSVG(`${exportFilename}.svg`, {
            includeLegend: true,
            title: exportOptions?.title,
            subtitle: exportOptions?.subtitle,
            footer: exportOptions?.footer
          })
        });
        defaults.push({
          id: "export-csv",
          label: "Download CSV Data",
          hint: "CSV",
          onSelect: () => engine.downloadCSV(`${exportFilename}.csv`)
        });
      }
    }
    const customList = callbacksRef.current.items ?? [];
    const merged = showDefaults && customList.length > 0 ? [...defaults, { id: "sep-custom", separator: true }, ...customList] : showDefaults ? defaults : [...customList];
    const finalItems = callbacksRef.current.getItems ? callbacksRef.current.getItems(menuCtx, merged) : merged;
    const cleaned = [];
    for (let i = 0; i < finalItems.length; i++) {
      const it = finalItems[i];
      if (it.separator) {
        if (cleaned.length === 0 || cleaned[cleaned.length - 1].separator) continue;
      }
      cleaned.push(it);
    }
    while (cleaned.length > 0 && cleaned[cleaned.length - 1].separator) {
      cleaned.pop();
    }
    return cleaned;
  }, [
    menuCtx,
    engine,
    showDefaults,
    allowCopyValue,
    allowSeriesActions,
    allowAnnotations,
    allowNavigation,
    allowExport,
    exportFilename,
    exportOptions
  ]);
  React4.useEffect(() => {
    if (!menuEvent) return;
    const onPointerDown = (e) => {
      if (menuRef.current && menuRef.current.contains(e.target)) return;
      close();
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
        return;
      }
      const actionable = [];
      for (let i = 0; i < resolvedItems.length; i++) {
        if (!resolvedItems[i].separator && !resolvedItems[i].disabled) actionable.push(i);
      }
      if (actionable.length === 0) return;
      if (e.key === "ArrowDown") {
        e.preventDefault();
        const curPos = actionable.indexOf(activeIdx);
        setActiveIdx(actionable[(curPos + 1) % actionable.length]);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        const curPos = actionable.indexOf(activeIdx);
        setActiveIdx(actionable[curPos <= 0 ? actionable.length - 1 : curPos - 1]);
      } else if (e.key === "Home") {
        e.preventDefault();
        setActiveIdx(actionable[0]);
      } else if (e.key === "End") {
        e.preventDefault();
        setActiveIdx(actionable[actionable.length - 1]);
      } else if ((e.key === "Enter" || e.key === " ") && activeIdx >= 0 && menuCtx) {
        const target = resolvedItems[activeIdx];
        if (target && !target.disabled && !target.separator) {
          e.preventDefault();
          target.onSelect?.(menuCtx);
          close();
        }
      }
    };
    const onWindowChange = () => close();
    window.addEventListener("pointerdown", onPointerDown, true);
    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("resize", onWindowChange);
    window.addEventListener("scroll", onWindowChange, true);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown, true);
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("resize", onWindowChange);
      window.removeEventListener("scroll", onWindowChange, true);
    };
  }, [menuEvent, resolvedItems, activeIdx, menuCtx, close]);
  if (!menuEvent || !menuCtx || resolvedItems.length === 0) return null;
  const isDarkSurface = theme.name === "dark" || theme.name === "financial" || theme.name === "blueprint";
  const hoverBg = isDarkSurface ? "rgba(255, 255, 255, 0.08)" : "rgba(17, 18, 20, 0.06)";
  const dangerColor = isDarkSurface ? "#f87171" : "#c83e32";
  const menuNode = /* @__PURE__ */ jsxRuntime.jsxs(
    "div",
    {
      ref: menuRef,
      role: "menu",
      "aria-label": "Chart context menu",
      "data-slate-interactive": "true",
      onContextMenu: (e) => e.preventDefault(),
      className,
      style: {
        position: "fixed",
        left: pos.left,
        top: pos.top,
        zIndex: 9999,
        minWidth: 224,
        maxWidth: 310,
        background: theme.tooltipBackground,
        color: theme.tooltipText,
        border: `1px solid ${theme.tooltipBorder}`,
        borderRadius: theme.tooltipRadius ?? 0,
        boxShadow: theme.tooltipShadow,
        fontFamily: theme.fontFamily,
        fontSize: 12,
        padding: "4px 0",
        userSelect: "none",
        ...style
      },
      children: [
        menuCtx.event.inPlot && /* @__PURE__ */ jsxRuntime.jsxs(
          "div",
          {
            style: {
              padding: "5px 11px 6px",
              borderBottom: `1px solid ${theme.gridLine}`,
              marginBottom: 3,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
              fontSize: 10.5,
              fontFamily: theme.monoFontFamily,
              color: theme.textMuted
            },
            children: [
              /* @__PURE__ */ jsxRuntime.jsx("span", { style: { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }, children: menuCtx.event.nearest ? menuCtx.event.nearest.seriesName : "PLOT CURSOR" }),
              /* @__PURE__ */ jsxRuntime.jsxs("span", { style: { color: theme.text, fontWeight: 600, flexShrink: 0 }, children: [
                menuCtx.formattedX,
                ", ",
                menuCtx.formattedY
              ] })
            ]
          }
        ),
        resolvedItems.map((item, idx) => {
          if (item.separator) {
            return /* @__PURE__ */ jsxRuntime.jsx(
              "div",
              {
                role: "separator",
                style: {
                  height: 1,
                  background: theme.gridLine,
                  margin: "4px 0"
                }
              },
              item.id
            );
          }
          const isActive = idx === activeIdx && !item.disabled;
          return /* @__PURE__ */ jsxRuntime.jsxs(
            "button",
            {
              type: "button",
              role: "menuitem",
              disabled: item.disabled,
              onMouseEnter: () => setActiveIdx(item.disabled ? -1 : idx),
              onMouseLeave: () => setActiveIdx(-1),
              onClick: (e) => {
                e.stopPropagation();
                if (item.disabled) return;
                item.onSelect?.(menuCtx);
                close();
              },
              style: {
                width: "100%",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 10,
                padding: "6px 11px",
                background: isActive ? hoverBg : "transparent",
                color: item.disabled ? theme.textMuted : item.danger ? dangerColor : theme.tooltipText,
                opacity: item.disabled ? 0.45 : 1,
                border: "none",
                textAlign: "left",
                cursor: item.disabled ? "default" : "pointer",
                fontFamily: theme.fontFamily,
                fontSize: 12,
                fontWeight: item.checked ? 600 : 400,
                lineHeight: 1.25
              },
              children: [
                /* @__PURE__ */ jsxRuntime.jsxs("span", { style: { display: "inline-flex", alignItems: "center", gap: 7, minWidth: 0 }, children: [
                  item.swatchColor ? /* @__PURE__ */ jsxRuntime.jsx(
                    "span",
                    {
                      style: {
                        width: 8,
                        height: 8,
                        background: item.swatchColor,
                        display: "inline-block",
                        flexShrink: 0
                      }
                    }
                  ) : item.checked !== void 0 ? /* @__PURE__ */ jsxRuntime.jsx(
                    "span",
                    {
                      style: {
                        width: 10,
                        display: "inline-block",
                        fontFamily: theme.monoFontFamily,
                        fontSize: 11,
                        color: item.checked ? theme.text : "transparent",
                        flexShrink: 0
                      },
                      children: "\u2713"
                    }
                  ) : null,
                  /* @__PURE__ */ jsxRuntime.jsx("span", { style: { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }, children: item.label })
                ] }),
                item.hint && /* @__PURE__ */ jsxRuntime.jsx(
                  "span",
                  {
                    style: {
                      fontFamily: theme.monoFontFamily,
                      fontSize: 10,
                      color: theme.textMuted,
                      flexShrink: 0
                    },
                    children: item.hint
                  }
                )
              ]
            },
            item.id
          );
        })
      ]
    }
  );
  if (typeof document !== "undefined") {
    return reactDom.createPortal(menuNode, document.body);
  }
  return menuNode;
}

exports.AreaSeries = AreaSeries;
exports.BarSeries = BarSeries;
exports.BoxPlotSeries = BoxPlotSeries;
exports.Chart = Chart;
exports.ChartCanvas = ChartCanvas;
exports.ChartProvider = ChartProvider;
exports.ChartToolbar = ChartToolbar;
exports.ColorScaleLegend = ColorScaleLegend;
exports.ContextMenu = ContextMenu;
exports.CustomAnnotation = CustomAnnotation;
exports.CustomLayer = CustomLayer;
exports.HistogramSeries = HistogramSeries;
exports.Legend = Legend;
exports.LineSeries = LineSeries;
exports.PointAnnotation = PointAnnotation;
exports.ReferenceBand = ReferenceBand;
exports.ReferenceBox = ReferenceBox;
exports.ReferenceLine = ReferenceLine;
exports.ScatterSeries = ScatterSeries;
exports.TextAnnotation = TextAnnotation;
exports.Tooltip = Tooltip;
exports.XAxis = XAxis;
exports.YAxis = YAxis;
exports.useAnnotations = useAnnotations;
exports.useChart = useChart;
exports.useChartEngine = useChartEngine;
exports.useChartExport = useChartExport;
exports.useChartMetrics = useChartMetrics;
exports.useChartPlugin = useChartPlugin;
exports.useChartState = useChartState;
exports.useChartSync = useChartSync;
exports.useChartTheme = useChartTheme;
exports.useHover = useHover;
exports.useLegend = useLegend;
exports.useSelection = useSelection;
exports.useViewport = useViewport;
//# sourceMappingURL=chunk-LZQJBQ6A.cjs.map
//# sourceMappingURL=chunk-LZQJBQ6A.cjs.map