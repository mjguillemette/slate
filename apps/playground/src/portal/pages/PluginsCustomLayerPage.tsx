import { useMemo, useState } from 'react';
import {
  ChartCanvas,
  ChartProvider,
  CustomLayer,
  Legend,
  LineSeries,
  ScatterSeries,
  Tooltip,
  XAxis,
  YAxis,
  computeRollingStats,
  createConfidenceBandPlugin,
  createErrorBarsPlugin,
  createLinearRegressionPlugin,
  createMovingAveragePlugin,
  createThresholdHighlightPlugin,
  crispLineWidth,
  snapStroke,
  type ChartPlugin,
} from '@mjguillemette/slate';
import { createRng, gaussian } from '../../data/generators';
import { ApiTable, CodeBlock, DocExample, DocPage, type ApiRow } from '../components';
import type { PageId } from '../navigation';

const PLUGIN_API_ROWS: readonly ApiRow[] = [
  { name: 'createLinearRegressionPlugin(opts)', type: 'ChartPlugin', defaultValue: '—', description: 'Memoized OLS linear trendline with optional ±1 residual stdError band and R² equation badge.' },
  { name: 'createMovingAveragePlugin(opts)', type: 'ChartPlugin', defaultValue: '—', description: 'Automatic trailing/centered SMA or EMA trendline overlay with direct end-of-line label.' },
  { name: 'createThresholdHighlightPlugin(opts)', type: 'ChartPlugin', defaultValue: '—', description: 'Shades excursions above or below any numeric SLA threshold plus a dashed threshold line.' },
  { name: 'createErrorBarsPlugin(opts)', type: 'ChartPlugin', defaultValue: '—', description: 'DPR-snapped scientific error bars with horizontal end caps (vertical & horizontal charts).' },
  { name: 'createConfidenceBandPlugin(opts)', type: 'ChartPlugin', defaultValue: '—', description: 'Lower/upper confidence interval ribbon rendered behind data marks, splitting cleanly on NaN gaps.' },
  { name: 'computeMovingAverage / computeEMA / computeRollingStats', type: 'Math utilities', defaultValue: '—', description: 'O(N) zero-dependency analytical helpers returning columnar Float64Arrays ready for series or bands.' },
  { name: '<CustomLayer zOrder render />', type: "'before-grid' | 'before-data' | 'after-data' | 'overlay'", defaultValue: "'after-data'", description: 'Declarative React bridge into ChartPlugin hooks: before-grid draws behind gridlines (ideal for opaque quadrant fills), before-data draws above gridlines & behind marks, after-data draws above marks, and overlay draws on the interactive canvas.' },
];

export function PluginsCustomLayerPage({
  theme,
  onNavigate,
}: {
  theme: 'light' | 'dark';
  onNavigate: (id: PageId) => void;
}) {
  const isDark = theme === 'dark';
  const [showOls, setShowOls] = useState(true);
  const [showErrors, setShowErrors] = useState(true);
  const [showBand, setShowBand] = useState(true);
  const [showMa, setShowMa] = useState(true);
  const [slaCeiling, setSlaCeiling] = useState(64);

  const labData = useMemo(() => {
    const rng = createRng(808);
    const n = 28;
    const xArr = new Float64Array(n);
    const yArr = new Float64Array(n);
    const lo = new Float64Array(n);
    const hi = new Float64Array(n);
    const bars: Array<{ x: number; yLow: number; yHigh: number }> = [];
    for (let i = 0; i < n; i++) {
      const x = i * 2;
      const truth = 18 + 1.32 * x;
      const val = truth + gaussian(rng, 0, 5.2);
      const err = 3 + rng() * 3.5;
      xArr[i] = x;
      yArr[i] = val;
      lo[i] = truth - 9;
      hi[i] = truth + 9;
      if (i % 2 === 0) bars.push({ x, yLow: val - err, yHigh: val + err });
    }
    return { xs: xArr, ys: yArr, lower: lo, upper: hi, errorBars: bars };
  }, []);

  const excursionData = useMemo(() => {
    const rng = createRng(505);
    const n = 64;
    const xs = new Float64Array(n);
    const ys = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      xs[i] = i;
      const spike = (i >= 16 && i <= 24) || (i >= 44 && i <= 51) ? 26 : 0;
      ys[i] = 44 + Math.sin(i * 0.25) * 10 + spike + gaussian(rng, 0, 3.2);
    }
    const rolling = computeRollingStats(xs, ys, 9, 1.5);
    return { xs, ys, rolling };
  }, []);

  const studioPlugins = useMemo<ChartPlugin[]>(() => {
    const list: ChartPlugin[] = [];
    if (showBand) {
      list.push(
        createConfidenceBandPlugin({
          x: labData.xs,
          lower: labData.lower,
          upper: labData.upper,
          color: isDark ? '#5c9ce6' : '#1d5fa7',
          opacity: 0.12,
        })
      );
    }
    if (showErrors) {
      list.push(
        createErrorBarsPlugin({
          bars: labData.errorBars,
          color: isDark ? '#8d94a0' : '#595d66',
          capWidth: 6,
        })
      );
    }
    if (showMa) {
      list.push(
        createMovingAveragePlugin({
          seriesId: 'obs',
          window: 5,
          method: 'ema',
          color: isDark ? '#3fb88b' : '#1b7f5c',
          lineWidth: 1.8,
          label: 'EMA(5)',
        })
      );
    }
    if (showOls) {
      list.push(
        createLinearRegressionPlugin({
          seriesId: 'obs',
          color: isDark ? '#e86558' : '#c83e32',
          showErrorBand: true,
          showLabel: true,
        })
      );
    }
    return list;
  }, [showBand, showErrors, showMa, showOls, labData, isDark]);

  const thresholdPlugins = useMemo<ChartPlugin[]>(
    () => [
      createConfidenceBandPlugin({
        x: excursionData.rolling.x,
        lower: excursionData.rolling.lower,
        upper: excursionData.rolling.upper,
        color: isDark ? '#5c9ce6' : '#1d5fa7',
        opacity: 0.11,
      }),
      createThresholdHighlightPlugin({
        seriesId: 'p99-stream',
        threshold: slaCeiling,
        direction: 'above',
        color: isDark ? '#e86558' : '#c83e32',
        opacity: 0.28,
        label: `SLA BREACH > ${slaCeiling}ms`,
      }),
    ],
    [excursionData, slaCeiling, isDark]
  );

  return (
    <DocPage pageId="customization/plugins" onNavigate={onNavigate}>
      <DocExample
        id="plug-live"
        kicker="Built-In Scientific & Analytical Plugins"
        title="OLS Regression, EMA Trendline, Error Bars & Confidence Ribbon"
        description="Toggle any combination of built-in plugins — every plugin runs live inside the clipped plot region AND renders natively inside high-DPI PNG exports."
        code={`const plugins = useMemo(() => [${
          showBand ? `\n  createConfidenceBandPlugin({ x, lower, upper, opacity: 0.12 }),` : ''
        }${
          showErrors ? `\n  createErrorBarsPlugin({ bars: errorBars, capWidth: 6 }),` : ''
        }${
          showMa ? `\n  createMovingAveragePlugin({ seriesId: 'obs', window: 5, method: 'ema', label: 'EMA(5)' }),` : ''
        }${
          showOls ? `\n  createLinearRegressionPlugin({ seriesId: 'obs', showErrorBand: true, showLabel: true }),` : ''
        }
], [x, lower, upper, errorBars]);

<ChartProvider theme="${theme}" plugins={plugins}>
  <ChartCanvas height={290}>
    <XAxis label="Dosage (mg)" />
    <YAxis label="Response Index" />
    <ScatterSeries id="obs" name="Measured Observations" data={{ x, y }} pointRadius={4} />
    <Tooltip />
  </ChartCanvas>
</ChartProvider>`}
        controls={
          <div className="seg-group">
            <button type="button" className={`seg-btn ${showOls ? 'active' : ''}`} onClick={() => setShowOls((v) => !v)}>
              OLS Trendline
            </button>
            <button type="button" className={`seg-btn ${showMa ? 'active' : ''}`} onClick={() => setShowMa((v) => !v)}>
              EMA(5) Plugin
            </button>
            <button type="button" className={`seg-btn ${showErrors ? 'active' : ''}`} onClick={() => setShowErrors((v) => !v)}>
              Error Bars
            </button>
            <button type="button" className={`seg-btn ${showBand ? 'active' : ''}`} onClick={() => setShowBand((v) => !v)}>
              Confidence Ribbon
            </button>
          </div>
        }
      >
        <ChartProvider theme={theme} plugins={studioPlugins} tooltipMode="nearest">
          <div className="plot-surface">
            <ChartCanvas height={290}>
              <XAxis label="Dosage (mg)" />
              <YAxis label="Response Index" />
              <ScatterSeries id="obs" name="Measured Observations" data={{ x: labData.xs, y: labData.ys }} pointRadius={4} />
              <CustomLayer
                zOrder="before-data"
                render={({ ctx, yScale, plot, dpr }) => {
                  const yMid = snapStroke(yScale.forward(50), dpr, 1);
                  ctx.strokeStyle = isDark ? 'rgba(240,241,244,0.18)' : 'rgba(17,18,20,0.18)';
                  ctx.lineWidth = crispLineWidth(1, dpr);
                  ctx.setLineDash([2, 3]);
                  ctx.beginPath();
                  ctx.moveTo(plot.x, yMid);
                  ctx.lineTo(plot.x + plot.width, yMid);
                  ctx.stroke();
                  ctx.setLineDash([]);
                }}
              />
              <Tooltip />
            </ChartCanvas>
          </div>
          <Legend />
        </ChartProvider>
      </DocExample>

      <DocExample
        id="plug-threshold"
        kicker="Threshold Excursion Highlight + Rolling Envelope"
        title="SLA Breach Zone Highlighting & computeRollingStats()"
        description="Slide the SLA ceiling below to dynamically shade every peak exceeding threshold via createThresholdHighlightPlugin(), paired with a rolling ±1.5σ envelope computed via computeRollingStats()."
        code={`const rolling = computeRollingStats(xs, ys, 9, 1.5);
const plugins = [
  createConfidenceBandPlugin({ x: rolling.x, lower: rolling.lower, upper: rolling.upper, opacity: 0.11 }),
  createThresholdHighlightPlugin({
    seriesId: 'p99-stream',
    threshold: ${slaCeiling},
    direction: 'above',
    color: '#c83e32',
    label: 'SLA BREACH > ${slaCeiling}ms',
  }),
];`}
        controls={
          <div className="control-group">
            <span className="control-label">SLA Ceiling: {slaCeiling}ms</span>
            <input type="range" min={45} max={80} value={slaCeiling} onChange={(e) => setSlaCeiling(Number(e.target.value))} />
          </div>
        }
      >
        <ChartProvider theme={theme} plugins={thresholdPlugins} tooltipMode="nearest">
          <div className="plot-surface">
            <ChartCanvas height={250}>
              <XAxis label="Minute" />
              <YAxis label="P99 Latency (ms)" />
              <LineSeries id="p99-stream" name="P99 Latency" data={{ x: excursionData.xs, y: excursionData.ys }} lineWidth={2} />
              <Tooltip />
            </ChartCanvas>
          </div>
        </ChartProvider>
      </DocExample>

      <section id="plug-customlayer" className="doc-section">
        <h2 className="doc-h2">Writing Custom &lt;CustomLayer&gt; &amp; Plugins</h2>
        <p className="doc-p">
          Every plugin receives exact scales (<code>xScale</code>, <code>yScale</code>, <code>yRightScale</code>), <code>plot</code> rect, <code>dpr</code>, <code>theme</code>, compiled columnar <code>series</code>, and <code>dataToPixel</code> / <code>pixelToData</code> helpers. Use <code>snapStroke</code> and <code>crispLineWidth</code> from <code>slate</code> for razor-sharp hairlines at any display scale.
        </p>
        <CodeBlock
          title="Declarative <CustomLayer> Example"
          code={`<Chart height={320}>
  <LineSeries id="signal" data={data} />
  <CustomLayer
    zOrder="overlay" // 'before-grid' | 'before-data' | 'after-data' | 'overlay'
    render={({ ctx, hover, plot, theme, dpr }) => {
      if (!hover.active || !hover.nearest) return;
      ctx.fillStyle = theme.text;
      ctx.font = \`600 10.5px \${theme.monoFontFamily}\`;
      ctx.fillText(\`ACTIVE: \${hover.nearest.y.toFixed(2)}\`, plot.x + 8, plot.y + 16);
    }}
  />
</Chart>`}
        />
      </section>

      <section id="plug-headless" className="doc-section">
        <h2 className="doc-h2">Headless Engine (slate/core)</h2>
        <p className="doc-p">
          Need to run Slate inside Vue, Svelte, vanilla TypeScript, or a Node.js PDF/report generator? Import <code>ChartEngine</code> directly from <code>slate/core</code> with zero React dependency:
        </p>
        <CodeBlock
          title="Node.js / Vanilla TS Headless SVG & CSV"
          code={`import { ChartEngine } from '@mjguillemette/slate/core';

const engine = new ChartEngine({
  theme: 'warm',
  xAxis: { label: 'Quarter' },
  yAxis: { label: 'ARR ($M)' },
  series: [{ id: 'arr', type: 'bar', data: [{ x: 'Q1', y: 42 }, { x: 'Q2', y: 58 }], dataLabels: true }],
});

const svgMarkup = engine.exportSVG({ width: 900, height: 420, title: 'Board Report', includeLegend: true });
const csvString = engine.exportCSV();
engine.dispose();`}
        />
      </section>

      <section id="plug-api" className="doc-section">
        <ApiTable title="Built-In Plugins & Math Helpers" rows={PLUGIN_API_ROWS} />
      </section>
    </DocPage>
  );
}
