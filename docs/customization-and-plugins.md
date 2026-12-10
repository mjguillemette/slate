# Customization, Plugins & Headless Core

When off-the-shelf chart types aren't enough, Slate exposes three clean extension surfaces:
1. **`<CustomLayer>` & `ChartPlugin`** — Draw arbitrary DPR-sharp Canvas 2D geometry inside the clipped plot coordinate system (automatically included in high-DPI PNG exports).
2. **Built-In Analytical Plugins & Transforms** — OLS linear regression, confidence bands, scientific error bars, and moving averages.
3. **Controlled State & Headless `slate/core`** — Wire Slate to external stores (Zustand, Redux, URL search params) or instantiate `ChartEngine` directly without React.

---

## 1. Custom Canvas 2D Layers (`<CustomLayer>`)

Drop `<CustomLayer>` anywhere inside `<Chart>` or `<ChartCanvas>` to draw bespoke graphics using live scales, projection helpers, and exact device pixel ratio (`dpr`).

```tsx
import { Chart, LineSeries, CustomLayer, snapStroke, crispLineWidth } from 'slate';

export function ChartWithShadedTarget({ data }: { data: Array<{ x: number; y: number }> }) {
  return (
    <Chart height={320}>
      {/* Draw BEHIND data series (zOrder="before-data") */}
      <CustomLayer
        zOrder="before-data"
        render={({ ctx, xScale, yScale, plot, dpr }) => {
          const yTop = yScale.forward(80);
          const yBot = yScale.forward(60);
          ctx.fillStyle = 'rgba(27, 127, 92, 0.08)';
          ctx.fillRect(plot.x, yTop, plot.width, yBot - yTop);
          ctx.strokeStyle = '#1b7f5c';
          ctx.lineWidth = crispLineWidth(1, dpr);
          ctx.beginPath();
          const mid = snapStroke(yScale.forward(70), dpr, 1);
          ctx.moveTo(plot.x, mid);
          ctx.lineTo(plot.x + plot.width, mid);
          ctx.stroke();
        }}
      />

      <LineSeries id="metric" data={data} />

      {/* Draw on fast interaction overlay (zOrder="overlay") */}
      <CustomLayer
        zOrder="overlay"
        render={({ ctx, hover, plot }) => {
          if (!hover?.active || !hover.nearest) return;
          ctx.fillStyle = '#111214';
          ctx.font = '600 10px monospace';
          ctx.fillText(
            `CURSOR X=${hover.nearest.x.toFixed(1)}`,
            plot.x + 8,
            plot.y + 14
          );
        }}
      />
    </Chart>
  );
}
```

### `PluginDrawContext` Reference

Every plugin hook (`beforeData`, `afterData`, `afterOverlay`) receives:
- `ctx` — DPR-transformed `CanvasRenderingContext2D` clipped to `plot`
- `plot` — `{ x, y, width, height }` in CSS pixels
- `width`, `height`, `dpr` — Active surface dimensions and exact physical pixel ratio
- `xScale`, `yScale`, `yRightScale` — Live scales with `.forward(v)`, `.invert(px)`, `.format(v)`
- `dataToPixel(x, y, yAxisId?)` & `pixelToData(px, py)` — Coordinate projection utilities
- `series` — Readonly compiled columnar series array (`CompiledSeries[]`)
- `theme` — Resolved `ChartTheme` tokens

Layers in `before-data` (drawn above gridlines and behind both WebGL2 and Canvas 2D data) and `after-data` run automatically inside `exportImage()` at full target print DPI (`2×`, `3×`, `4×`). Note that Canvas 2D plugins are included in raster exports (`exportImage()`) rather than vector `exportSVG()`.

---

## 2. Writing Reusable `ChartPlugin` Modules

Package custom rendering logic as a pure, reusable `ChartPlugin` object and register it via `plugins={[...]}`, `useChartPlugin(plugin)`, or `engine.use(plugin)`:

```ts
import type { ChartPlugin } from 'slate/core';

export function createPeakMarkerPlugin(seriesId: string): ChartPlugin {
  return {
    id: `peak-marker-${seriesId}`,
    afterData({ ctx, series, xScale, yScale, theme }) {
      const target = series.find((s) => s.id === seriesId);
      if (!target || !target.visible || target.pointCount === 0) return;

      let bestIdx = 0;
      let bestY = -Infinity;
      for (let i = 0; i < target.pointCount; i++) {
        if (target.ys[i] > bestY) {
          bestY = target.ys[i];
          bestIdx = i;
        }
      }
      const px = xScale.forward(target.xs[bestIdx]);
      const py = yScale.forward(bestY);

      ctx.fillStyle = '#c83e32';
      ctx.fillRect(px - 3, py - 3, 6, 6);
      ctx.fillStyle = theme.text;
      ctx.font = `600 10.5px ${theme.monoFontFamily}`;
      ctx.fillText(`PEAK ${bestY.toFixed(1)}`, px + 8, py + 3);
    },
  };
}
```

---

## 3. Built-In Analytical Plugins & Helpers

Slate ships with zero-dependency statistical helpers and ready-made plugins:

```tsx
import {
  Chart,
  ScatterSeries,
  LineSeries,
  createLinearRegressionPlugin,
  createErrorBarsPlugin,
  createConfidenceBandPlugin,
  computeMovingAverage,
  computeLinearRegression,
} from 'slate';

const olsPlugin = createLinearRegressionPlugin({
  seriesId: 'observations',
  color: '#c83e32',
  showErrorBand: true,
  showLabel: true,        // displays `y = mx + b · R² = ...` in crisp monospace
});

const errPlugin = createErrorBarsPlugin({
  bars: [
    { x: 10, yLow: 22, yHigh: 31 },
    { x: 20, yLow: 35, yHigh: 46 },
  ],
  capWidth: 8,
});

const bandPlugin = createConfidenceBandPlugin({
  x: xs,
  lower: ci95Low,
  upper: ci95High,
  color: '#1d5fa7',
  opacity: 0.14,
});

// Moving average returns columnar Float64Arrays ready for <LineSeries>:
const ma7 = computeMovingAverage(xs, ys, 7, 'trailing');

<Chart plugins={[bandPlugin, olsPlugin, errPlugin]} height={340}>
  <ScatterSeries id="observations" data={{ x: xs, y: ys }} />
  <LineSeries id="ma7" name="7-pt Moving Avg" data={ma7} lineDash={[4, 3]} />
</Chart>
```

---

## 4. Controlled Mode & External Store Integration

Integrate Slate cleanly with Zustand, Redux, React Router URL parameters, or server-side query loaders via controlled props and callbacks:

```tsx
const [domain, setDomain] = useState<ViewportDomain | undefined>();

<Chart
  viewport={domain}
  onViewportChange={(nextDom, isZoomed) => {
    setDomain(isZoomed ? nextDom : undefined);
    // e.g., debounce-fetch finer-resolution server data for nextDom.x!
  }}
  onHoverChange={(hover) => {
    // inspect active hover state externally
  }}
  onSelectionChange={(sel) => {
    // cross-filter sibling data tables by sel.brushRange
  }}
  onAnnotationsChange={(anns) => {
    // persist analyst notes to your API
  }}
  onStateChange={(savedState) => {
    localStorage.setItem('chart-state', JSON.stringify(savedState));
  }}
/>
```

---

## 5. Headless Usage (`slate/core` Without React)

`slate/core` has **zero React dependency**. You can mount `ChartEngine` directly in vanilla TypeScript, Svelte, Vue, Solid, Web Components, or run headless statistical tests in Node:

```ts
import { ChartEngine } from 'slate/core';

const engine = new ChartEngine({
  theme: 'light',
  series: [{ id: 's1', type: 'line', data: { x: xs, y: ys } }],
});

const unmount = engine.mount(containerEl, {
  bg: bgCanvas,
  webgl: webglCanvas,
  data: dataCanvas,
  overlay: overlayCanvas,
});

engine.subscribe('viewport', () => {
  console.log('Viewport changed:', engine.getViewportSnapshot().domain);
});

// Clean up
unmount();
engine.dispose();
```
