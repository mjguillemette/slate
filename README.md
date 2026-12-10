# SLATE

**Zero-dependency React charting and data visualization library engineered for editorial clarity and extreme throughput.**

Slate pairs Swiss/Tufte-inspired graphic design defaults (high data-ink ratio, crisp tabular typography, sharp geometric marks, restrained hairlines) with a **hybrid Canvas 2D + WebGL2** rendering engine capable of smoothly rendering and interacting with **10,000+ series and 1,000,000+ points**.

---

## Core Pillars

- **Zero Runtime Dependencies** — Only `react` and `react-dom` (`>=18`) as peer dependencies. Scales, calendar-aware time ticks, statistics, spatial indices, WebGL2 shaders, and export pipelines are written cleanly from scratch in TypeScript.
- **Hybrid Canvas 2D + WebGL2 Engine** — Canvas 2D renders crisp typography, axes, bars, histograms, box plots, curves, and exports; WebGL2 automatically engages for dense line and scatter datasets (`0xFFFFFFFF` primitive-restart single draw calls + instanced SDF scatter + `1024×N` GPU style textures).
- **Dual React API** — Compose everyday charts declaratively with JSX (`<LineSeries>`, `<BarSeries>`, `<Tooltip>`, `<Legend>`) or pass `series={tenThousandSeries}` directly via columnar `Float64Array` buffers with zero React Fiber overhead per series.
- **Fine-Grained React Hooks** — External mutable `ChartEngine` subscribed via `useSyncExternalStore` across discrete topics (`viewport`, `hover`, `selection`, `legend`, `annotations`, `state`, `metrics`), so cursor movement never re-renders your chart tree.
- **Full Chart Suite** — Line, Scatter, Area & Stacked Area, Vertical/Horizontal Grouped, Stacked, 100%, and Diverging Bars, Histograms & Aligned Stacked Histograms, Box Plots with Outliers, Calendar Time Series (UTC/Local), and Dual-Axis Composites.
- **Production Interactivity** — Zoom & pan with inertia, marquee box-zoom, brush selection, interactive & pinnable custom React tooltips, virtualized 10k-series legends, draggable data-space React annotations, linked multi-chart sync groups, serializable `ChartSavedState` (`v1`) JSON + Undo/Redo, and 2× PNG/JPEG/WebP, Vector SVG, and CSV export.

---

## Quick Start

```tsx
import {
  Chart,
  LineSeries,
  ReferenceLine,
  Tooltip,
  XAxis,
  YAxis,
} from 'slate';

export function LatencyChart({ data }: { data: Array<{ x: Date; y: number }> }) {
  return (
    <Chart height={340} tooltipMode="x">
      <XAxis type="time" timezone="utc" label="Timestamp (UTC)" />
      <YAxis label="Latency (ms)" />
      <ReferenceLine axis="y" value={120} label="SLA Ceiling" color="#c83e32" />
      <LineSeries id="p99" name="P99 Latency" data={data} curve="monotone" />
      <Tooltip interactive pinnable />
    </Chart>
  );
}
```

---

## Documentation

| Guide | Topics Covered |
| --- | --- |
| **[Getting Started](docs/getting-started.md)** | Installation, entrypoints (`slate`, `slate/core`, `slate/react`), Dual API, SSR & StrictMode |
| **[Data & Scales](docs/data-and-scales.md)** | Columnar `Float64Array` inputs, Linear/Log/SymLog/Time/Band scales, inverted axes, `autoScaleOnZoom`, `domainClamp`, custom ticks |
| **[Chart Types](docs/chart-types.md)** | Line, Scatter, Area, Bar, Stacked/100%/Diverging Bar, Histogram, Stacked Histogram, Box Plot with Outliers, Time Series, Dual-Axis |
| **[Hooks & Interactivity](docs/hooks-and-interactivity.md)** | All 12 React hooks, custom interactive tooltips, virtualized legends, annotations, saved state JSON, undo/redo, multi-chart sync |
| **[Customization & Plugins](docs/customization-and-plugins.md)** | `<CustomLayer>`, `ChartPlugin` lifecycle, built-in OLS regression / error bars / confidence bands / moving averages, controlled mode, headless `slate/core` |
| **[Streaming & Real-Time](docs/streaming-and-realtime.md)** | 60 Hz incremental `appendPoints`, rolling windows, `autoFollow`, server-driven zoom loading, Web Workers |
| **[Architecture & Performance](docs/architecture-and-performance.md)** | Hybrid Canvas 2D + WebGL2 router, physical-pixel DPR snapping, Float64→Float32 rebasing, M4/LTTB LOD, CSR spatial index, 10k+ series |
| **[Theming & Export](docs/theming-and-export.md)** | Editorial graphic design defaults, `ChartTheme` tokens, display crispness, native high-DPI PNG/JPEG/WebP (`width`/`height`/`pixelRatio`), SVG & CSV |
| **[Complete API Reference](docs/api-reference.md)** | Exhaustive reference for every component, hook, `ChartEngine` method, built-in plugin, and math utility |

---

## Workspace Commands

```bash
pnpm install        # Install workspace dev tooling
pnpm dev            # Launch interactive Playground & Docs at http://127.0.0.1:5173
pnpm test           # Run Vitest core & performance test suite
pnpm typecheck      # Strict TypeScript check across packages/slate and apps/playground
pnpm build          # Build ESM/CJS/DTS library bundles + production playground
```

## Repository Structure

```text
slate/
├── packages/slate/           # Zero-dependency charting library (slate, slate/core, slate/react)
│   └── src/
│       ├── core/             # Pure TypeScript engine (scales, stats, spatial, canvas2d, webgl2, export, sync)
│       └── react/            # React provider, Chart, Series, Tooltip, Legend, Annotations, Toolbar, hooks
├── apps/playground/          # Interactive visual workbench, 10k-series stress lab & live docs browser
└── docs/                     # Developer documentation
```
