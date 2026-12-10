import { useMemo } from 'react';
import {
  AreaSeries,
  BarSeries,
  BoxPlotSeries,
  Chart,
  HistogramSeries,
  LineSeries,
  ReferenceLine,
  ScatterSeries,
  Tooltip,
  XAxis,
  YAxis,
  createLinearRegressionPlugin,
  createThresholdHighlightPlugin,
} from '@mjguillemette/slate';
import {
  createRng,
  gaussian,
  generateBoxPlotGroups,
  generateHistogramDistributions,
  generateSyncedTimeSeries,
} from '../../data/generators';
import { DocPage } from '../components';
import type { PageId } from '../navigation';

export function GalleryPage({
  theme,
  onNavigate,
}: {
  theme: 'light' | 'dark';
  onNavigate: (id: PageId) => void;
}) {
  const isDark = theme === 'dark';

  const lineData = useMemo(
    () =>
      Array.from({ length: 24 }, (_, i) => ({
        x: i,
        y: Number((42 + Math.sin(i * 0.32) * 18 + i * 0.9).toFixed(1)),
      })),
    []
  );

  const areaData = useMemo(() => {
    const ms = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
    return {
      a: ms.map((m, i) => ({ x: m, y: [22, 26, 31, 35, 42, 48][i] })),
      b: ms.map((m, i) => ({ x: m, y: [14, 16, 18, 22, 25, 29][i] })),
    };
  }, []);

  const barData = useMemo(
    () => [
      { x: 'NA', y: 84 },
      { x: 'EU', y: 67 },
      { x: 'APAC', y: 58 },
      { x: 'LATAM', y: 34 },
    ],
    []
  );

  const divBars = useMemo(
    () => ({
      pos: [45, 58, 62, 74].map((y, i) => ({ x: `Q${i + 1}`, y })),
      neg: [-18, -24, -15, -21].map((y, i) => ({ x: `Q${i + 1}`, y })),
    }),
    []
  );

  const scatter = useMemo(() => {
    const rng = createRng(91);
    return Array.from({ length: 42 }, (_, i) => {
      const x = 10 + i * 1.8;
      return { x: Number(x.toFixed(1)), y: Number((18 + x * 0.85 + gaussian(rng, 0, 8)).toFixed(1)), size: 4 + rng() * 10 };
    });
  }, []);

  const hist = useMemo(() => generateHistogramDistributions(99), []);
  const boxes = useMemo(() => generateBoxPlotGroups(77).slice(0, 4), []);
  const ts = useMemo(() => generateSyncedTimeSeries(512), []);

  const olsPlugin = useMemo(
    () => [createLinearRegressionPlugin({ seriesId: 'sc', showErrorBand: true, showLabel: false })],
    []
  );

  const threshPlugin = useMemo(
    () => [
      createThresholdHighlightPlugin({
        seriesId: 'sla',
        threshold: 62,
        direction: 'above',
        color: isDark ? '#e86558' : '#c83e32',
        label: 'SLA 62',
      }),
    ],
    [isDark]
  );

  return (
    <DocPage pageId="gallery" onNavigate={onNavigate}>
      <section id="gallery-core" className="doc-section">
        <h2 className="doc-h2">Core Cartesian Charts</h2>
        <div className="card-grid-2">
          <div className="gallery-card">
            <div className="gallery-card-head">
              <span className="gallery-card-title">Line &amp; Endpoint Labels</span>
              <button type="button" className="seg-btn standalone-btn" onClick={() => onNavigate('charts/line')}>
                Docs →
              </button>
            </div>
            <div className="gallery-card-stage">
              <Chart theme={theme} height={190} zoomPan={false}>
                <YAxis domainPadding={0.14} />
                <LineSeries id="l1" name="Accuracy" data={lineData} curve="monotone" showPoints pointRadius={2.5} dataLabels={{ position: 'end', offset: 8 }} />
                <Tooltip />
              </Chart>
            </div>
            <div className="gallery-card-foot">
              <span>Monotone / step / linear curves &amp; hollow markers</span>
              <code>&lt;LineSeries&gt;</code>
            </div>
          </div>

          <div className="gallery-card">
            <div className="gallery-card-head">
              <span className="gallery-card-title">Stacked Composition Area</span>
              <button type="button" className="seg-btn standalone-btn" onClick={() => onNavigate('charts/area')}>
                Docs →
              </button>
            </div>
            <div className="gallery-card-stage">
              <Chart theme={theme} height={190} tooltipMode="x" zoomPan={false}>
                <AreaSeries id="a1" name="Web" data={areaData.a} stackGroup="g" curve="monotone" fillOpacity={0.28} />
                <AreaSeries id="a2" name="Mobile" data={areaData.b} stackGroup="g" curve="monotone" fillOpacity={0.28} />
                <Tooltip showTotal />
              </Chart>
            </div>
            <div className="gallery-card-foot">
              <span>Gradients, custom baselines &amp; 100% normalized share</span>
              <code>&lt;AreaSeries&gt;</code>
            </div>
          </div>

          <div className="gallery-card">
            <div className="gallery-card-head">
              <span className="gallery-card-title">Styled Columns &amp; Data Labels</span>
              <button type="button" className="seg-btn standalone-btn" onClick={() => onNavigate('charts/bar')}>
                Docs →
              </button>
            </div>
            <div className="gallery-card-stage">
              <Chart theme={theme} height={190} zoomPan={false}>
                <YAxis domainPadding={0.18} />
                <BarSeries
                  id="b1"
                  name="ARR ($M)"
                  data={barData}
                  dataLabels={{ enabled: true, offset: 6, formatter: ({ value }) => `$${value}M` }}
                  itemStyler={({ value }) =>
                    value >= 80 ? { color: isDark ? '#3fb88b' : '#1b7f5c' } : undefined
                  }
                />
                <Tooltip />
              </Chart>
            </div>
            <div className="gallery-card-foot">
              <span>Grouped, horizontal, stacked, 100%, itemStyler &amp; labels</span>
              <code>&lt;BarSeries&gt;</code>
            </div>
          </div>

          <div className="gallery-card">
            <div className="gallery-card-head">
              <span className="gallery-card-title">Diverging +/- Stacked Bars</span>
              <button type="button" className="seg-btn standalone-btn" onClick={() => onNavigate('charts/bar')}>
                Docs →
              </button>
            </div>
            <div className="gallery-card-stage">
              <Chart theme={theme} height={190} tooltipMode="x" zoomPan={false}>
                <ReferenceLine axis="y" value={0} lineDash={[]} color={isDark ? '#8d94a0' : '#111214'} />
                <BarSeries id="bp" name="Inflow" data={divBars.pos} stackGroup="cf" color={isDark ? '#3fb88b' : '#1b7f5c'} />
                <BarSeries id="bn" name="Outflow" data={divBars.neg} stackGroup="cf" color={isDark ? '#e86558' : '#c83e32'} />
                <Tooltip showTotal />
              </Chart>
            </div>
            <div className="gallery-card-foot">
              <span>Automatic upward/downward zero-spine stacking</span>
              <code>stackGroup</code>
            </div>
          </div>
        </div>
      </section>

      <section id="gallery-stats" className="doc-section">
        <h2 className="doc-h2">Statistical &amp; Distribution Plots</h2>
        <div className="card-grid-2">
          <div className="gallery-card">
            <div className="gallery-card-head">
              <span className="gallery-card-title">Bubble Scatter + OLS Regression</span>
              <button type="button" className="seg-btn standalone-btn" onClick={() => onNavigate('charts/scatter')}>
                Docs →
              </button>
            </div>
            <div className="gallery-card-stage">
              <Chart theme={theme} height={190} plugins={olsPlugin} zoomPan={false}>
                <ScatterSeries id="sc" name="Samples" data={scatter} sizeRange={[3, 8]} opacity={0.78} />
                <Tooltip />
              </Chart>
            </div>
            <div className="gallery-card-foot">
              <span>5 marker shapes, sizeRange encoding &amp; OLS plugin</span>
              <code>&lt;ScatterSeries&gt;</code>
            </div>
          </div>

          <div className="gallery-card">
            <div className="gallery-card-head">
              <span className="gallery-card-title">Aligned Stacked Histogram</span>
              <button type="button" className="seg-btn standalone-btn" onClick={() => onNavigate('charts/histogram')}>
                Docs →
              </button>
            </div>
            <div className="gallery-card-stage">
              <Chart theme={theme} height={190} tooltipMode="x" zoomPan={false}>
                <HistogramSeries id="ha" name="Cohort A" values={hist.a} binMethod="count" binCount={20} stackGroup="h" />
                <HistogramSeries id="hb" name="Cohort B" values={hist.b} binMethod="count" binCount={20} stackGroup="h" />
                <Tooltip />
              </Chart>
            </div>
            <div className="gallery-card-foot">
              <span>Freedman-Diaconis, Scott, Sturges, density &amp; stacking</span>
              <code>&lt;HistogramSeries&gt;</code>
            </div>
          </div>

          <div className="gallery-card">
            <div className="gallery-card-head">
              <span className="gallery-card-title">Tukey Notched Box Plot &amp; Outliers</span>
              <button type="button" className="seg-btn standalone-btn" onClick={() => onNavigate('charts/boxplot')}>
                Docs →
              </button>
            </div>
            <div className="gallery-card-stage">
              <Chart theme={theme} height={190} zoomPan={false}>
                <BoxPlotSeries id="bx" name="Latency" data={boxes} showNotch showMean showOutliers outlierColor={isDark ? '#e86558' : '#c83e32'} />
                <Tooltip />
              </Chart>
            </div>
            <div className="gallery-card-foot">
              <span>R-7 quartiles, individual jittered outlier hit-testing</span>
              <code>&lt;BoxPlotSeries&gt;</code>
            </div>
          </div>

          <div className="gallery-card">
            <div className="gallery-card-head">
              <span className="gallery-card-title">Dual-Axis Bar + Line Composite</span>
              <button type="button" className="seg-btn standalone-btn" onClick={() => onNavigate('charts/dual-axis')}>
                Docs →
              </button>
            </div>
            <div className="gallery-card-stage">
              <Chart theme={theme} height={190} tooltipMode="x" zoomPan={false}>
                <YAxis position="left" />
                <YAxis position="right" min={0} max={40} tickFormat={(v) => `${v}%`} />
                <BarSeries id="rev" name="Revenue" data={barData} yAxisId="left" opacity={0.82} />
                <LineSeries
                  id="mgn"
                  name="Margin"
                  data={[{ x: 'NA', y: 28 }, { x: 'EU', y: 24 }, { x: 'APAC', y: 31 }, { x: 'LATAM', y: 19 }]}
                  yAxisId="right"
                  color={isDark ? '#e6a43b' : '#c67d14'}
                  showPoints
                />
                <Tooltip />
              </Chart>
            </div>
            <div className="gallery-card-foot">
              <span>Independent left/right scales &amp; axis formatters</span>
              <code>yAxisId=&quot;right&quot;</code>
            </div>
          </div>
        </div>
      </section>

      <section id="gallery-advanced" className="doc-section">
        <h2 className="doc-h2">Time Series, Plugins &amp; Themes</h2>
        <div className="card-grid-2">
          <div className="gallery-card">
            <div className="gallery-card-head">
              <span className="gallery-card-title">Calendar Time Series (UTC/Local)</span>
              <button type="button" className="seg-btn standalone-btn" onClick={() => onNavigate('charts/time-series')}>
                Docs →
              </button>
            </div>
            <div className="gallery-card-stage">
              <Chart theme={theme} height={190} tooltipMode="x" crosshair={{ x: true, y: true, labels: true }} zoomPan={false}>
                <XAxis type="time" timezone="utc" />
                <AreaSeries id="ts-cpu" name="CPU %" data={{ x: ts.xs, y: ts.cpu }} fillOpacity={0.18} />
                <Tooltip />
              </Chart>
            </div>
            <div className="gallery-card-foot">
              <span>Multi-resolution calendar ticks + linked sync groups</span>
              <code>type=&quot;time&quot;</code>
            </div>
          </div>

          <div className="gallery-card">
            <div className="gallery-card-head">
              <span className="gallery-card-title">Threshold Excursion Plugin + Financial Theme</span>
              <button type="button" className="seg-btn standalone-btn" onClick={() => onNavigate('customization/plugins')}>
                Docs →
              </button>
            </div>
            <div className="gallery-card-stage">
              <Chart theme="financial" height={190} plugins={threshPlugin} zoomPan={false}>
                <LineSeries id="sla" name="P99 Latency" data={lineData} curve="monotone" lineWidth={2} />
                <Tooltip />
              </Chart>
            </div>
            <div className="gallery-card-foot">
              <span>Built-in SLA excursion fills &amp; 6 publication themes</span>
              <code>plugins</code>
            </div>
          </div>
        </div>
      </section>
    </DocPage>
  );
}
