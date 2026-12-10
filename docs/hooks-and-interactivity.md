# Hooks, Interactivity & Saved State

Slate stores all mutable interaction and viewport state inside an external `ChartEngine` instance and exposes **12 fine-grained React hooks** backed by `useSyncExternalStore`. Each hook subscribes strictly to its own topic so moving the cursor never triggers re-renders in unrelated chart components.

---

## Hooks Reference

| Hook | Subscribed Topic(s) | Key State & Actions |
| --- | --- | --- |
| `useChart()` | `theme` | `engine`, `theme`, `dataToPixel(x, y)`, `pixelToData(px, py)`, `getScales()`, `onPlotClick(fn)` |
| `useChartTheme()` | `theme` | Resolved reactive `ChartTheme` tokens |
| `useViewport()` | `viewport`, `layout` | `domain`, `dataDomain`, `isZoomed`, `plot`, `width`, `height`, `interactionMode`, `zoomIn`, `zoomOut`, `zoomTo`, `panByPixels`, `resetZoom`, `setInteractionMode` |
| `useHover()` | `hover` | `active`, `pointer`, `dataCoords`, `nearest`, `items`, `totalMatched`, `pinned`, `pin`, `unpin`, `togglePin`, `clear` |
| `useSelection()` | `selection` | `seriesIds`, `points`, `brushRange`, `selectPoint`, `selectSeries`, `setBrushSelection`, `clearSelection` |
| `useLegend()` | `legend`, `data` | `items`, `hiddenIds`, `soloSeriesId`, `highlightedSeriesId`, `totalCount`, `visibleCount`, `toggle`, `setVisible`, `solo`, `showAll`, `hideAll`, `highlight`, `setOverride` |
| `useAnnotations()` | `annotations` | `annotations`, `addAnnotation`, `updateAnnotation`, `removeAnnotation`, `setAnnotations`, `clearAnnotations` |
| `useChartState()` | `state` | `canUndo`, `canRedo`, `version`, `exportState`, `exportJSON`, `importState`, `importJSON`, `resetState`, `undo`, `redo` |
| `useChartExport()` | None | `exportImage`, `downloadImage`, `exportSVG`, `downloadSVG`, `exportCSV`, `downloadCSV` |
| `useChartMetrics()` | `metrics` (100ms throttled) | `fps`, `lastFrameMs`, `hitTestMs`, `compileMs`, `activeRenderer`, `totalSeries`, `visibleSeries`, `totalPoints`, `drawnPoints`, `webglSupported` |
| `useChartSync(group)` | Lifecycle | Attaches/detaches the chart to a `ChartSyncGroup` |
| `useChartPlugin(plugin)` | Lifecycle | Registers/unregisters a custom Canvas 2D `ChartPlugin` |

---

## Custom Interactive & Pinnable React Tooltips

Pass `interactive` and `pinnable` to `<Tooltip>` and render any React component inside `render`. Because the tooltip renders inside the `<ChartProvider>` context, you can call any Slate hook (`useAnnotations`, `useLegend`, `useViewport`) directly inside your tooltip!

```tsx
import { Tooltip, useAnnotations, useLegend, type TooltipRenderContext } from 'slate';

function ActionTooltip({ ctx }: { ctx: TooltipRenderContext }) {
  const { addAnnotation } = useAnnotations();
  const { solo } = useLegend();
  const item = ctx.nearest;
  if (!item) return null;

  return (
    <div>
      <strong>{item.seriesName}</strong>: {item.y.toFixed(2)}
      <div>
        <button
          onClick={() =>
            addAnnotation({
              id: `note-${Date.now()}`,
              type: 'point',
              x: item.x,
              y: item.y,
              label: `Flagged ${item.y.toFixed(1)}`,
            })
          }
        >
          Flag Point
        </button>
        <button onClick={() => solo(item.seriesId)}>Isolate</button>
        {ctx.pinned && <button onClick={ctx.unpin}>Unpin</button>}
      </div>
    </div>
  );
}

// Inside <ChartCanvas>:
<Tooltip interactive pinnable render={(ctx) => <ActionTooltip ctx={ctx} />} />
```

Elements inside interactive tooltips and custom annotations are tagged with `data-slate-interactive="true"`, so clicking or scrolling inside them never accidentally pans the chart or dismisses hover.

---

## Custom Legends & Virtualized 10k-Series Keys

`<Legend>` ships with built-in editorial keys:
- **Click**: toggle series visibility
- **Double-click or Alt+Click**: isolate (solo) a single series
- **Hover**: emphasize a series and dim all others (instantaneous on GPU via the WebGL2 style texture)
- **Auto-virtualization**: once series count exceeds `virtualizeThreshold` (default `40`), `<Legend>` automatically mounts a virtual scroll window + search box capable of smoothly browsing 10,000+ series with ~20 DOM nodes.

To build a fully bespoke legend UI, either pass `renderItem` or build directly on `useLegend()`:

```tsx
function CustomSeriesKey() {
  const { items, toggle, solo, highlight, showAll, hiddenIds } = useLegend();
  return (
    <div>
      {items.map((item) => (
        <button
          key={item.id}
          onClick={() => toggle(item.id)}
          onDoubleClick={() => solo(item.id)}
          onMouseEnter={() => highlight(item.id)}
          onMouseLeave={() => highlight(null)}
        >
          <span style={{ background: item.color, width: 10, height: 2, display: 'inline-block' }} />
          {item.name}
        </button>
      ))}
      {hiddenIds.size > 0 && <button onClick={showAll}>Restore All</button>}
    </div>
  );
}
```

---

## Annotations (Canvas & Custom Draggable React)

Slate supports both canvas-rendered annotations (automatically included in PNG/SVG exports) and arbitrary data-anchored React JSX overlays:

```tsx
<ReferenceBand axis="x" from={t0} to={t1} label="Maintenance Window" color="#c83e32" opacity={0.12} />
<ReferenceLine axis="y" value={95} label="SLO 95%" color="#1b7f5c" />
<PointAnnotation x={peakX} y={peakY} label="Peak Load" sublabel="98.4%" />
<TextAnnotation x={10} y={50} text="Baseline" />

{/* Arbitrary React JSX anchored to data coordinates with drag-to-reposition */}
<CustomAnnotation
  x={pos.x}
  y={pos.y}
  draggable
  onDrag={(next) => setPos(next)}
>
  <div className="my-editorial-callout">Milestone ({pos.x.toFixed(1)}, {pos.y.toFixed(1)})</div>
</CustomAnnotation>
```

You can also manage annotations programmatically via `useAnnotations()` (`addAnnotation`, `updateAnnotation`, `removeAnnotation`, `clearAnnotations`).

---

## Zoom, Pan, Brush & Keyboard Shortcuts

Enabled by default on every chart (`zoomPan` prop accepts `boolean` or `ZoomPanConfig`):

| Gesture / Key | Action |
| --- | --- |
| Mouse Wheel | Zoom centered at cursor (`axes: 'x' \| 'y' \| 'xy'`) |
| Left Drag (`pan` mode) | Pan with smooth momentum inertia |
| `Shift` + Drag (or `brush-zoom` mode) | Marquee box zoom |
| Drag (`brush-select` mode) | Select persistent data-space brush range |
| Two-finger Pinch | Touch pinch-to-zoom |
| Double-click | Reset viewport to full data extent |
| `+` / `-` / `0` / Arrow Keys / `Esc` | Keyboard zoom, pan, reset, and clear pin/selection |

---

## Saved State Structure & Undo / Redo

Slate exposes a versioned, JSON-serializable state snapshot (`ChartSavedState` v1) covering zoomed viewport domains, hidden/soloed series, series style overrides, dynamic annotations, active selections, and renderer/theme options:

```ts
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
  seriesOverrides: Record<string, { color?: string; opacity?: number; lineWidth?: number; name?: string }>;
  annotations: AnnotationConfig[];
  selection: {
    seriesIds: string[];
    points: Array<{ seriesId: string; index: number }>;
    brushRange?: { x?: [number, number]; y?: [number, number] } | null;
  };
  options?: { renderer?: 'auto' | 'canvas' | 'webgl'; theme?: string };
}
```

Persist to `localStorage`, URL hashes, or a backend database with `useChartState()`:

```tsx
const { exportJSON, importJSON, undo, redo, canUndo, canRedo, resetState } = useChartState();

// Save
localStorage.setItem('dashboard-chart-1', exportJSON(false));

// Restore
const saved = localStorage.getItem('dashboard-chart-1');
if (saved) importJSON(saved);
```

You can also hydrate a chart on mount via `<ChartProvider initialState={savedState} />`.

---

## Linked Multi-Chart Synchronization

Create a shared sync group with `createSyncGroup()` and pass it to `syncGroup` on any number of `<Chart>` / `<ChartProvider>` components (or attach via `useChartSync(group)`):

```tsx
const group = useMemo(
  () => createSyncGroup({ syncHover: true, syncZoomPan: 'x', syncBrush: true }),
  []
);

<Chart syncGroup={group} ... />
<Chart syncGroup={group} ... />
```
