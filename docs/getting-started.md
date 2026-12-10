# Getting Started

Slate is designed to feel effortless for everyday charts while scaling seamlessly to tens of thousands of series without changing libraries or rewriting your application.

---

## Installation & Peer Requirements

Slate has **zero runtime dependencies** and requires only `react >= 18` and `react-dom >= 18`:

```bash
pnpm add slate
# or
npm install slate
```

### Package Entrypoints

- **`slate`** — Complete library (core engine + React components + hooks).
- **`slate/react`** — React components and hooks only.
- **`slate/core`** — Pure TypeScript engine, scales, statistical transforms, spatial index, renderers, and serializers with **zero React imports** (ideal for Node tests, headless data pipelines, or non-React wrappers).

---

## The Dual Composition API

Slate supports two complementary ways to provide data, and you can freely mix them on the same chart.

### 1. Declarative JSX API (1–100 series)

Best for standard dashboards, multi-mark composites, and clear readable component trees.

```tsx
import {
  ChartProvider,
  ChartCanvas,
  ChartToolbar,
  LineSeries,
  BarSeries,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from 'slate';

export function QuarterlyReport({ revenue, margin }) {
  return (
    <ChartProvider theme="light" tooltipMode="x" title="Quarterly Performance">
      <ChartToolbar exportFilename="quarterly-report" />
      <ChartCanvas height={340}>
        <XAxis label="Quarter" />
        <YAxis position="left" label="Revenue ($M)" />
        <YAxis position="right" label="Margin (%)" min={0} max={40} />
        <BarSeries id="rev" name="Revenue" data={revenue} yAxisId="left" />
        <LineSeries id="mgn" name="Margin %" data={margin} yAxisId="right" curve="monotone" />
        <Tooltip />
      </ChartCanvas>
      <Legend />
    </ChartProvider>
  );
}
```

Use `<Chart>` as a shorthand when `<Tooltip>` / `<CustomAnnotation>` / `<LineSeries>` live inside the plot container, or use `<ChartProvider>` + `<ChartCanvas>` when placing `<Legend>`, `<ChartToolbar>`, or custom hook-driven panels anywhere outside the canvas box.

### 2. High-Throughput Direct `series` Prop (100–50,000+ series)

When plotting thousands of series, creating thousands of React elements incurs unnecessary Fiber reconciliation overhead. Pass `series` directly to `<Chart>` or `<ChartProvider>` with columnar typed arrays (`Float64Array`):

```tsx
import { useMemo } from 'react';
import { ChartProvider, ChartCanvas, Legend, Tooltip, type SeriesConfig } from 'slate';

function buildEnsemble(seriesCount: number, points: number): SeriesConfig[] {
  const sharedX = Float64Array.from({ length: points }, (_, i) => i);
  return Array.from({ length: seriesCount }, (_, s) => {
    const ys = new Float64Array(points);
    for (let i = 0; i < points; i++) ys[i] = Math.sin(i * 0.1 + s * 0.01) * 50;
    return {
      id: `run-${s}`,
      name: `Simulation #${s + 1}`,
      type: 'line',
      opacity: 0.25,
      data: { x: sharedX, y: ys },
    };
  });
}

export function EnsembleChart() {
  const series = useMemo(() => buildEnsemble(10_000, 100), []);
  return (
    <ChartProvider series={series} renderer="auto" tooltipMode="nearest">
      <ChartCanvas height={460}>
        <Tooltip />
      </ChartCanvas>
      <Legend orientation="vertical" searchable maxHeight={360} />
    </ChartProvider>
  );
}
```

---

## Supported Data Formats

Every XY series (`line`, `area`, `scatter`, `bar`) accepts three input representations:

1. **Object Array** (most ergonomic; supports per-point metadata, size, color, and null gaps):
   ```ts
   const data = [
     { x: 0, y: 12.4, meta: { region: 'US' } },
     { x: 1, y: null }, // renders as a clean gap unless connectNulls={true}
     { x: 2, y: 18.9, size: 8 },
   ];
   ```
2. **Tuple Array** (compact):
   ```ts
   const data: Array<[number, number | null]> = [[0, 12.4], [1, null], [2, 18.9]];
   ```
3. **Columnar Typed Arrays** (zero-copy for `Float64Array`, zero per-point object allocation — recommended above 10,000 points):
   ```ts
   const data = {
     x: new Float64Array([0, 1, 2]),
     y: new Float64Array([12.4, NaN, 18.9]), // NaN encodes a gap
     size: new Float32Array([4, 4, 8]),
   };
   ```

For **Histograms**, pass a flat numeric sample array (`values: number[] | Float64Array`).  
For **Box Plots**, pass either raw sample groups (`{ x: 'Group A', values: [...] }[]`) or precomputed 5-number summaries (`{ x: 'Group A', min, q1, median, q3, max, outliers }[]`).

---

## SSR & React StrictMode

- `ChartEngine` guards all DOM/WebGL checks when `document === undefined` (safe under Next.js / Remix SSR) and memoizes WebGL2 capability detection cleanly without leaking contexts.
- Canvas mounting, WebGL2 resource creation, and `ResizeObserver` run strictly inside `useEffect` and cleanly support React 18/19 `<StrictMode>` double-effect remount cycles.
