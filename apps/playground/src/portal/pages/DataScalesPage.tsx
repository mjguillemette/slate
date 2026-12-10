import { useMemo, useState } from 'react';
import {
  ChartCanvas,
  ChartProvider,
  ChartToolbar,
  LineSeries,
  Tooltip,
  XAxis,
  YAxis,
  type ScaleType,
} from '@mjguillemette/slate';
import { ApiTable, CodeBlock, DocExample, DocPage, type ApiRow } from '../components';
import type { PageId } from '../navigation';

const AXIS_API_ROWS: readonly ApiRow[] = [
  { name: 'type', type: "'linear' | 'log' | 'symlog' | 'time' | 'band'", defaultValue: 'auto', description: 'Coordinate scale transform. Auto-detects band for string categories and time for Date instances.' },
  { name: 'label', type: 'string', defaultValue: 'undefined', description: 'Axis title text centered along the spine.' },
  { name: 'min / max', type: "number | 'auto' | 'dataMin' | 'dataMax'", defaultValue: "'auto'", description: 'Explicit bounds or data-fitted min/max.' },
  { name: 'nice', type: 'boolean', defaultValue: 'true', description: 'Expand auto domains cleanly to Wilkinson/Heckbert nice tick boundaries.' },
  { name: 'invert', type: 'boolean', defaultValue: 'false', description: 'Reverses axis direction (ideal for depth profiles, latency rankings, or bathymetry).' },
  { name: 'autoScaleOnZoom', type: 'boolean', defaultValue: 'false', description: 'On Y axes: automatically re-fits the Y domain to the visible X window during zoom and pan.' },
  { name: 'domainClamp', type: 'boolean | readonly [number, number]', defaultValue: 'true', description: 'Clamps pan/zoom to data bounds by default (true), explicit [min, max] limits, or false to disable.' },
  { name: 'tickCount / tickStep / tickValues', type: 'number / number / readonly number[]', defaultValue: 'auto', description: 'Hint target tick density, enforce a fixed numeric tick interval (safety-capped by maxTicks), or supply explicit tick values.' },
  { name: 'tickFormat', type: '(value: number | string, index: number) => string', defaultValue: 'scale default', description: 'Custom tick label formatter (also honored automatically by default tooltips & crosshair badges).' },
  { name: 'tooltipFormat', type: '(value: number | string) => string', defaultValue: 'undefined', description: 'Optional higher-precision formatter dedicated to tooltips and crosshair axis badges.' },
  { name: 'tickRotation', type: 'number', defaultValue: '0', description: 'Rotate X tick labels in degrees (e.g. -35 or -45 for long labels).' },
  { name: 'color / tickColor / labelColor', type: 'string', defaultValue: 'theme tokens', description: 'Override axis spine, tick labels, and axis title colors independently.' },
  { name: 'tickSize / fontSize', type: 'number', defaultValue: '4 / theme.fontSize', description: 'Customize tick dash length and tick label typography size.' },
  { name: 'labelTransform', type: "'uppercase' | 'none'", defaultValue: "'uppercase'", description: 'Control whether axis titles render in editorial uppercase or preserve natural casing.' },
  { name: 'grid (ChartConfig.grid)', type: 'boolean | { x?, y?, dashed?, lineDash?, color?, lineWidth?, opacity? }', defaultValue: 'y: true', description: 'Fine-grained gridline visibility, custom dash patterns, stroke color, width, and opacity.' },
  { name: 'plotBorder (ChartConfig)', type: 'boolean | { color?, width? }', defaultValue: 'theme.plotBorder', description: 'Draw a crisp DPR-snapped border box framing the plot area.' },
];

export function DataScalesPage({
  theme,
  onNavigate,
}: {
  theme: 'light' | 'dark';
  onNavigate: (id: PageId) => void;
}) {
  const isDark = theme === 'dark';
  const [yScale, setYScale] = useState<ScaleType>('linear');
  const [invertY, setInvertY] = useState(false);
  const [autoScale, setAutoScale] = useState(true);
  const [clampX, setClampX] = useState(true);
  const [gridX, setGridX] = useState(true);
  const [dashedGrid, setDashedGrid] = useState(true);
  const [plotBorder, setPlotBorder] = useState(true);
  const [naturalCase, setNaturalCase] = useState(false);
  const [xStep, setXStep] = useState<number | undefined>(5);

  const scaleData = useMemo(() => {
    if (yScale === 'symlog') {
      return Array.from({ length: 41 }, (_, i) => {
        const t = i - 20;
        const val = Math.sign(t) * Math.pow(Math.abs(t), 2.4) * 1.4;
        return { x: i, y: Number(val.toFixed(2)) };
      });
    }
    return Array.from({ length: 41 }, (_, i) => ({
      x: i,
      y: Number((1.5 * Math.pow(1.18, i)).toFixed(2)),
    }));
  }, [yScale]);

  return (
    <DocPage pageId="data/formats-and-scales" onNavigate={onNavigate}>
      <section id="data-formats" className="doc-section">
        <h2 className="doc-h2">Supported Data Inputs</h2>
        <p className="doc-p">
          Every Cartesian series (<code>LineSeries</code>, <code>AreaSeries</code>, <code>ScatterSeries</code>, <code>BarSeries</code>) accepts three ergonomic input shapes compiled internally into typed columnar buffers:
        </p>
        <CodeBlock
          title="Three Zero-Conversion Input Formats"
          code={`// 1. Object Array (ergonomic for dashboards, supports per-point size/color/meta/y0)
const objects = [
  { x: 'Jan', y: 42, color: '#1d5fa7', meta: { region: 'NA' } },
  { x: 'Feb', y: null }, // null / NaN creates a clean line gap
  { x: 'Mar', y: 68 },
];

// 2. Compact Tuples [x, y]
const tuples: Array<[number, number | null]> = [[0, 12], [1, 28], [2, 19]];

// 3. Columnar TypedArrays (zero-copy — mandatory for 100k–1M+ points & 10k+ series!)
const columnar = {
  x: new Float64Array([0, 1, 2, 3]),
  y: new Float64Array([10.5, 22.1, NaN, 41.8]),
  size: new Float32Array([4, 8, 5, 11]), // optional scatter bubble radii
};`}
        />
      </section>

      <DocExample
        id="scales-interactive"
        kicker="Coordinate Transforms & Zoom Constraints"
        title="Linear, Logarithmic, SymLog, Inverted & Auto-Scaling Axes"
        description="Switch scale transforms in real time. Scroll-zoom horizontally with autoScaleOnZoom active to see the Y domain continuously re-fit the visible slice while domainClamp prevents over-panning."
        code={`<ChartProvider theme="${theme}" tooltipMode="nearest" zoomPan={{ axes: 'x', inertia: true }}>
  <ChartCanvas height={290}>
    <XAxis label="Observation Step" domainClamp={${clampX}}${xStep ? ` tickStep={${xStep}}` : ''} />
    <YAxis
      type="${yScale}"
      label="Magnitude (${yScale})"
      invert={${invertY}}
      autoScaleOnZoom={${autoScale}}
      symlogConstant={5}
    />
    <LineSeries id="curve" name="Exponential / Signed Signal" data={scaleData} lineWidth={2.2} showPoints pointRadius={2.5} />
    <Tooltip />
  </ChartCanvas>
</ChartProvider>`}
        controls={
          <>
            <div className="seg-group">
              {(['linear', 'log', 'symlog'] as ScaleType[]).map((s) => (
                <button key={s} type="button" className={`seg-btn ${yScale === s ? 'active' : ''}`} onClick={() => setYScale(s)}>
                  {s}
                </button>
              ))}
            </div>
            <div className="seg-group">
              <button type="button" className={`seg-btn ${invertY ? 'active' : ''}`} onClick={() => setInvertY((v) => !v)}>
                invert Y
              </button>
              <button type="button" className={`seg-btn ${autoScale ? 'active' : ''}`} onClick={() => setAutoScale((v) => !v)}>
                autoScaleOnZoom
              </button>
              <button type="button" className={`seg-btn ${clampX ? 'active' : ''}`} onClick={() => setClampX((v) => !v)}>
                domainClamp
              </button>
            </div>
            <div className="control-group">
              <span className="control-label">X tickStep</span>
              <div className="seg-group">
                {([undefined, 5, 10] as const).map((st) => (
                  <button
                    key={String(st)}
                    type="button"
                    className={`seg-btn ${xStep === st ? 'active' : ''}`}
                    onClick={() => setXStep(st)}
                  >
                    {st === undefined ? 'Auto' : String(st)}
                  </button>
                ))}
              </div>
            </div>
          </>
        }
      >
        <ChartProvider theme={theme} tooltipMode="nearest" zoomPan={{ axes: 'x', inertia: true }}>
          <ChartToolbar exportFilename="slate-scales" showHistory={false} />
          <div className="plot-surface">
            <ChartCanvas height={290}>
              <XAxis label="Observation Step" domainClamp={clampX} tickStep={xStep} />
              <YAxis
                type={yScale}
                label={`Magnitude (${yScale})`}
                invert={invertY}
                autoScaleOnZoom={autoScale}
                symlogConstant={5}
              />
              <LineSeries id="curve" name="Signal" data={scaleData} lineWidth={2.2} showPoints pointRadius={2.4} />
              <Tooltip />
            </ChartCanvas>
          </div>
        </ChartProvider>
      </DocExample>

      <DocExample
        id="axis-grid-styling"
        kicker="Precision Grid & Axis Styling"
        title="Custom Grid Dashes, Axis Ink Tokens & Plot Frame Border"
        description="Fine-tune gridline color, lineDash, opacity, plotBorder framing, tickSize, tickRotation, and natural vs. uppercase axis title styling."
        code={`<ChartProvider
  theme="${theme}"
  grid={{
    x: ${gridX},
    y: true,
    lineDash: ${dashedGrid ? '[3, 3]' : 'undefined'},
    color: '${isDark ? '#3a4252' : '#b8bdc7'}',
    opacity: 0.75,
  }}
  plotBorder={${plotBorder ? `{ color: '${isDark ? '#58606e' : '#23262b'}', width: 1 }` : 'false'}}
>
  <ChartCanvas height={240}>
    <XAxis label="Sample Index" tickSize={6} tickRotation={-20} labelTransform="${naturalCase ? 'none' : 'uppercase'}" />
    <YAxis label="Amplitude (mV)" color="#1d5fa7" labelColor="#1d5fa7" tickSize={6} labelTransform="${naturalCase ? 'none' : 'uppercase'}" />
    <LineSeries id="styled-axis-demo" name="Waveform" data={scaleData.slice(0, 20)} curve="monotone" />
    <Tooltip />
  </ChartCanvas>
</ChartProvider>`}
        controls={
          <div className="seg-group">
            <button type="button" className={`seg-btn ${gridX ? 'active' : ''}`} onClick={() => setGridX((v) => !v)}>
              Vertical Grid
            </button>
            <button type="button" className={`seg-btn ${dashedGrid ? 'active' : ''}`} onClick={() => setDashedGrid((v) => !v)}>
              Dashed Grid
            </button>
            <button type="button" className={`seg-btn ${plotBorder ? 'active' : ''}`} onClick={() => setPlotBorder((v) => !v)}>
              Plot Border
            </button>
            <button type="button" className={`seg-btn ${naturalCase ? 'active' : ''}`} onClick={() => setNaturalCase((v) => !v)}>
              Natural Title Case
            </button>
          </div>
        }
      >
        <ChartProvider
          theme={theme}
          grid={{
            x: gridX,
            y: true,
            lineDash: dashedGrid ? [3, 3] : undefined,
            color: isDark ? '#434c5e' : '#b8bdc7',
            opacity: 0.75,
          }}
          plotBorder={plotBorder ? { color: isDark ? '#58606e' : '#23262b', width: 1 } : false}
        >
          <div className="plot-surface">
            <ChartCanvas height={240}>
              <XAxis label="Sample Index" tickSize={6} tickRotation={-20} labelTransform={naturalCase ? 'none' : 'uppercase'} />
              <YAxis
                label="Amplitude (mV)"
                color={isDark ? '#5c9ce6' : '#1d5fa7'}
                labelColor={isDark ? '#5c9ce6' : '#1d5fa7'}
                tickSize={6}
                labelTransform={naturalCase ? 'none' : 'uppercase'}
              />
              <LineSeries id="styled-axis-demo" name="Waveform" data={scaleData.slice(0, 20)} curve="monotone" />
              <Tooltip />
            </ChartCanvas>
          </div>
        </ChartProvider>
      </DocExample>

      <section id="axis-api" className="doc-section">
        <ApiTable title="XAxis, YAxis, GridConfig & PlotBorder API" rows={AXIS_API_ROWS} />
      </section>
    </DocPage>
  );
}
