# @mjguillemette/slate

Zero-dependency TypeScript & React charting library with hybrid Canvas 2D + WebGL2 rendering, publication-grade typography, automatic label collision resolution, statistical smoothing & spline interpolation, pre-binned histograms, and right-click context menus.

## Install

Install directly from the prebuilt `dist` branch on GitHub (no cloning or manual building required):

```bash
npm install github:mjguillemette/slate#dist
# or
pnpm add github:mjguillemette/slate#dist
```

Or install a tagged release tarball from [GitHub Releases](https://github.com/mjguillemette/slate/releases):

```bash
npm install https://github.com/mjguillemette/slate/releases/download/v0.2.0/mjguillemette-slate-0.2.0.tgz
```

## Quick Start

```tsx
import {
  Chart,
  XAxis,
  YAxis,
  LineSeries,
  Tooltip,
  ContextMenu,
} from '@mjguillemette/slate';

export function Example({ data }: { data: Array<{ x: number; y: number }> }) {
  return (
    <Chart title="Signal Throughput" subtitle="Live interactive canvas" height={340}>
      <XAxis label="Time (s)" tickStep={5} />
      <YAxis label="Value" />
      <LineSeries
        id="signal"
        name="Measured"
        data={data}
        curve="natural"
        smooth={{ method: 'savitzky-golay', window: 7, showRaw: true }}
      />
      <Tooltip />
      <ContextMenu />
    </Chart>
  );
}
```

Interactive documentation portal: https://slate-black.vercel.app
