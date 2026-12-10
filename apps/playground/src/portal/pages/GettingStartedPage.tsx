import { useMemo } from 'react';
import {
  Chart,
  ChartCanvas,
  ChartProvider,
  ContextMenu,
  Legend,
  LineSeries,
  Tooltip,
  XAxis,
  YAxis,
} from '@mjguillemette/slate';
import { Callout, CodeBlock, DocExample, DocPage } from '../components';
import type { PageId } from '../navigation';

export function GettingStartedPage({
  theme,
  onNavigate,
}: {
  theme: 'light' | 'dark';
  onNavigate: (id: PageId) => void;
}) {
  const sample = useMemo(
    () =>
      Array.from({ length: 16 }, (_, i) => ({
        x: i + 1,
        y: Number((28 + Math.sin(i * 0.45) * 14 + i * 2.1).toFixed(1)),
      })),
    []
  );

  const columnar = useMemo(() => {
    const n = 200;
    const x = new Float64Array(n);
    const y = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      x[i] = i;
      y[i] = 50 + Math.sin(i * 0.09) * 20 + Math.cos(i * 0.03) * 10;
    }
    return [{ id: 'signal', name: 'Columnar Float64 Signal', type: 'line' as const, data: { x, y } }];
  }, []);

  return (
    <DocPage pageId="getting-started" onNavigate={onNavigate}>
      <section id="install" className="doc-section">
        <h2 className="doc-h2">Installation &amp; Entrypoints</h2>
        <p className="doc-p">
          Slate ships with zero third-party runtime dependencies — only <code>react</code> and <code>react-dom</code> (<code>&gt;=18</code>) as peer dependencies — and exports three tree-shakeable entrypoints.
        </p>
        <CodeBlock
          title="Terminal"
          code={`# Install directly from the prebuilt GitHub dist branch (zero build step)
pnpm add github:mjguillemette/slate#dist
# or: npm install github:mjguillemette/slate#dist

# Or install a tagged release tarball from GitHub Releases
npm install https://github.com/mjguillemette/slate/releases/download/v0.2.0/mjguillemette-slate-0.2.0.tgz`}
        />
        <CodeBlock
          title="Entrypoints"
          code={`import { Chart, LineSeries, Tooltip, useViewport } from '@mjguillemette/slate';        // Full React + Core bundle
import { ChartEngine, createScale, createTheme } from '@mjguillemette/slate/core';     // Headless pure TypeScript engine
import { ChartProvider, ChartCanvas, Legend } from '@mjguillemette/slate/react';       // React primitives & hooks`}
        />
      </section>

      <DocExample
        id="declarative"
        kicker="Pattern 01 · Declarative JSX"
        title="All-in-One <Chart> Composition"
        description="Ideal for 1–50 series. Drop series, axes, annotations, and tooltips directly as JSX children."
        code={`import { Chart, XAxis, YAxis, LineSeries, Tooltip, ContextMenu } from '@mjguillemette/slate';

export function QuickLine({ data }) {
  return (
    <Chart title="Active Accounts" subtitle="16-day rolling signal" height={260} tooltipMode="nearest">
      <XAxis label="Day" />
      <YAxis label="Active Accounts" />
      <LineSeries id="accounts" name="Active Accounts" data={data} curve="natural" showPoints />
      <Tooltip />
      <ContextMenu />
    </Chart>
  );
}`}
      >
        <div className="plot-surface">
          <Chart
            theme={theme}
            title="Active Accounts"
            subtitle="16-day rolling signal (live canvas header — right-click for ContextMenu)"
            height={265}
            tooltipMode="nearest"
          >
            <XAxis label="Day" />
            <YAxis label="Active Accounts" />
            <LineSeries id="accounts" name="Active Accounts" data={sample} curve="natural" showPoints />
            <Tooltip />
            <ContextMenu />
          </Chart>
        </div>
      </DocExample>

      <DocExample
        id="direct-prop"
        kicker="Pattern 02 · High-Throughput Direct Series Prop"
        title="Zero React Fiber Overhead with Columnar Float64Arrays"
        description="For 100 to 25,000+ series or 1,000,000+ vertices, pass series directly as a prop with columnar Float64Array buffers so React never reconciles thousands of child fibers."
        code={`import { Chart, Tooltip } from '@mjguillemette/slate';

const series = [
  {
    id: 'signal',
    name: 'Columnar Float64 Signal',
    type: 'line' as const,
    data: { x: new Float64Array(xs), y: new Float64Array(ys) },
  },
];

<Chart series={series} height={220} renderer="auto">
  <Tooltip />
</Chart>`}
      >
        <div className="plot-surface">
          <Chart theme={theme} series={columnar} height={220} tooltipMode="nearest">
            <XAxis label="Sample Index" />
            <YAxis label="Amplitude" />
            <Tooltip />
          </Chart>
        </div>
      </DocExample>

      <section id="provider-split" className="doc-section">
        <h2 className="doc-h2">ChartProvider Layout Composition</h2>
        <p className="doc-p">
          When you want a sidebar legend, header toolbar, metrics HUD, or custom React panels outside the canvas viewport, wrap your layout in <code>&lt;ChartProvider&gt;</code> and place <code>&lt;ChartCanvas&gt;</code>, <code>&lt;ChartToolbar&gt;</code>, and <code>&lt;Legend&gt;</code> anywhere inside your CSS grid.
        </p>
        <CodeBlock
          title="Flexible Layout Composition"
          code={`<ChartProvider theme="light" tooltipMode="x">
  <div className="my-dashboard-card">
    <ChartToolbar exportFilename="report" />
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 240px', gap: 16 }}>
      <ChartCanvas height={360}>
        <XAxis label="Date" type="time" />
        <YAxis label="Revenue" />
        <LineSeries id="rev" name="Revenue" data={rows} />
        <Tooltip interactive pinnable />
      </ChartCanvas>
      <Legend orientation="vertical" searchable showHoverValues />
    </div>
  </div>
</ChartProvider>`}
        />
        <div className="plot-surface" style={{ padding: '12px 0' }}>
          <ChartProvider theme={theme} tooltipMode="nearest">
            <ChartCanvas height={200}>
              <XAxis label="Day" />
              <YAxis label="Score" />
              <LineSeries id="demo-p" name="Provider Series" data={sample} curve="monotone" />
              <Tooltip />
            </ChartCanvas>
            <div style={{ paddingTop: 8 }}>
              <Legend showHoverValues />
            </div>
          </ChartProvider>
        </div>
      </section>

      <section id="ssr" className="doc-section">
        <h2 className="doc-h2">SSR, StrictMode &amp; Lifecycle</h2>
        <Callout kind="tip" title="Next.js App Router & React 19 StrictMode Safe">
          Slate guards all <code>window</code>, <code>document</code>, <code>ResizeObserver</code>, and <code>WebGL2</code> calls so <code>ChartEngine</code> can be instantiated on the server (including headless SVG &amp; CSV generation in Node.js). Under React 18/19 StrictMode double-effects, <code>ChartProvider</code> automatically revives the internal engine on remount without leaking WebGL contexts or listeners.
        </Callout>
      </section>
    </DocPage>
  );
}
