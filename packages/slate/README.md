# `slate`

Zero-dependency React charting library with hybrid Canvas 2D + WebGL2 rendering, editorial graphic-design defaults, and fine-grained React hooks.

## Subpath Entrypoints

| Import Path | Contents | Runtime Dependencies |
| --- | --- | --- |
| `slate` | Full library (Core engine + React components & hooks) | `react`, `react-dom` (peer) |
| `slate/react` | React components (`<Chart>`, `<LineSeries>`, `<Tooltip>`, `<Legend>`, …) and hooks | `react`, `react-dom` (peer) |
| `slate/core` | Pure TypeScript `ChartEngine`, scales, stats, spatial grid, WebGL2 & Canvas renderers, export & sync (usable outside React / in tests) | **None (0 deps)** |

## Minimal Example

```tsx
import { ChartProvider, ChartCanvas, LineSeries, Tooltip, Legend, ChartToolbar } from 'slate';

export function SignalPlot() {
  return (
    <ChartProvider theme="light" tooltipMode="nearest">
      <ChartToolbar />
      <ChartCanvas height={320}>
        <LineSeries
          id="signal"
          name="Primary Signal"
          data={[
            { x: 0, y: 12 },
            { x: 1, y: 19 },
            { x: 2, y: 15 },
            { x: 3, y: 27 },
          ]}
        />
        <Tooltip />
      </ChartCanvas>
      <Legend />
    </ChartProvider>
  );
}
```

See the repository documentation under `docs/` (starting with `docs/getting-started.md`).
