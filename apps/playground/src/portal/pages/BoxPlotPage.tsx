import { useMemo, useState } from 'react';
import {
  BoxPlotSeries,
  ChartCanvas,
  ChartProvider,
  ChartToolbar,
  Tooltip,
  XAxis,
  YAxis,
  type BoxPlotPrecomputedGroup,
  type BoxPlotWhiskerMode,
  type Orientation,
} from '@mjguillemette/slate';
import { generateBoxPlotGroups } from '../../data/generators';
import { ApiTable, DocExample, DocPage, type ApiRow } from '../components';
import type { PageId } from '../navigation';

const BOX_API_ROWS: readonly ApiRow[] = [
  { name: 'data', type: 'readonly (BoxPlotRawGroup | BoxPlotPrecomputedGroup)[]', required: true, description: 'Either raw sample arrays { x, values, meta? } or precomputed 5-number summaries { x, min, q1, median, q3, max, outliers? }.' },
  { name: 'orientation', type: "'vertical' | 'horizontal'", defaultValue: "'vertical'", description: 'Vertical or horizontal Tukey box-and-whisker layout.' },
  { name: 'whiskerMode', type: "'tukey' | 'minmax' | 'percentile'", defaultValue: "'tukey'", description: 'Fence rule: Tukey 1.5×IQR, full min–max (no outliers), or percentile bounds.' },
  { name: 'whiskerMultiplier', type: 'number', defaultValue: '1.5', description: 'IQR fence multiplier when whiskerMode === "tukey".' },
  { name: 'whiskerPercentiles', type: 'readonly [number, number]', defaultValue: '[5, 95]', description: 'Lower/upper percentiles when whiskerMode === "percentile".' },
  { name: 'showOutliers', type: 'boolean', defaultValue: 'true', description: 'Draw and hit-test individual outlier points beyond the whisker fences.' },
  { name: 'jitterOutliers', type: 'boolean', defaultValue: 'true', description: 'Apply deterministic horizontal/vertical jitter so overlapping outliers remain individually inspectable.' },
  { name: 'showMean', type: 'boolean', defaultValue: 'false', description: 'Render an arithmetic mean diamond inside each box.' },
  { name: 'showNotch', type: 'boolean', defaultValue: 'false', description: 'Render McGill 95% confidence notches (±1.58 × IQR / √n) around the median.' },
  { name: 'boxWidth', type: 'number', defaultValue: 'auto', description: 'Explicit maximum box width in CSS pixels.' },
  { name: 'outlierRadius / outlierColor', type: 'number / string', defaultValue: '3.5 / series color', description: 'Radius and fill color of outlier circles.' },
  { name: 'medianColor / meanColor', type: 'string', defaultValue: 'theme.text', description: 'Override median line and mean diamond colors.' },
  { name: 'fillOpacity / strokeWidth', type: 'number', defaultValue: '0.22 / 1.5', description: 'Box interior alpha and whisker/box stroke width.' },
];

export function BoxPlotPage({
  theme,
  onNavigate,
}: {
  theme: 'light' | 'dark';
  onNavigate: (id: PageId) => void;
}) {
  const isDark = theme === 'dark';
  const [orientation, setOrientation] = useState<Orientation>('vertical');
  const [whiskerMode, setWhiskerMode] = useState<BoxPlotWhiskerMode>('tukey');
  const [showNotch, setShowNotch] = useState(true);
  const [showMean, setShowMean] = useState(true);
  const [showOutliers, setShowOutliers] = useState(true);

  const rawGroups = useMemo(() => generateBoxPlotGroups(77), []);

  const precomputed = useMemo<BoxPlotPrecomputedGroup[]>(
    () => [
      { x: 'v1.0', min: 14, whiskerLow: 18, q1: 28, median: 36, mean: 38.4, q3: 46, whiskerHigh: 64, max: 78, count: 240, outliers: [14, 78] },
      { x: 'v2.0', min: 12, whiskerLow: 16, q1: 22, median: 29, mean: 30.1, q3: 37, whiskerHigh: 52, max: 66, count: 310, outliers: [12, 61, 66] },
      { x: 'v3.0 (JIT)', min: 9, whiskerLow: 11, q1: 15, median: 20, mean: 21.3, q3: 26, whiskerHigh: 38, max: 49, count: 420, outliers: [49] },
    ],
    []
  );

  return (
    <DocPage pageId="charts/boxplot" onNavigate={onNavigate}>
      <DocExample
        id="box-interactive"
        kicker="Statistical Distribution & Anomalies"
        title="Tukey Box Plot with Notches, Mean Diamonds & Outlier Hit-Testing"
        description="Hover any box body to inspect the full R-7 five-number summary, or hover an individual jittered outlier dot to inspect its exact sample value and attached anomaly metadata."
        code={`<ChartProvider theme="${theme}" tooltipMode="nearest">
  <ChartCanvas height={330}>
    <XAxis label="${orientation === 'vertical' ? 'Experiment Group' : 'Execution Time (ms)'}" />
    <YAxis label="${orientation === 'vertical' ? 'Execution Time (ms)' : 'Experiment Group'}" />
    <BoxPlotSeries
      id="exp-latency"
      name="Experiment Variants"
      data={groups}
      orientation="${orientation}"
      whiskerMode="${whiskerMode}"
      showNotch={${showNotch}}
      showMean={${showMean}}
      showOutliers={${showOutliers}}
      outlierColor="#c83e32"
      meanColor="#c67d14"
    />
    <Tooltip />
  </ChartCanvas>
</ChartProvider>`}
        controls={
          <>
            <div className="seg-group">
              <button type="button" className={`seg-btn ${orientation === 'vertical' ? 'active' : ''}`} onClick={() => setOrientation('vertical')}>
                Vertical
              </button>
              <button type="button" className={`seg-btn ${orientation === 'horizontal' ? 'active' : ''}`} onClick={() => setOrientation('horizontal')}>
                Horizontal
              </button>
            </div>
            <select className="select-input" value={whiskerMode} onChange={(e) => setWhiskerMode(e.target.value as BoxPlotWhiskerMode)}>
              <option value="tukey">Tukey 1.5×IQR</option>
              <option value="percentile">5th–95th Percentile</option>
              <option value="minmax">Min–Max (No Outliers)</option>
            </select>
            <div className="seg-group">
              <button type="button" className={`seg-btn ${showNotch ? 'active' : ''}`} onClick={() => setShowNotch((v) => !v)}>
                Notch
              </button>
              <button type="button" className={`seg-btn ${showMean ? 'active' : ''}`} onClick={() => setShowMean((v) => !v)}>
                Mean ◆
              </button>
              <button type="button" className={`seg-btn ${showOutliers ? 'active' : ''}`} onClick={() => setShowOutliers((v) => !v)}>
                Outliers
              </button>
            </div>
          </>
        }
      >
        <ChartProvider theme={theme} tooltipMode="nearest">
          <ChartToolbar exportFilename="slate-boxplot" exportOptions={{ title: 'Tukey Box Plot' }} />
          <div className="plot-surface">
            <ChartCanvas height={330}>
              {orientation === 'vertical' ? (
                <>
                  <XAxis label="Experiment Group" />
                  <YAxis label="Execution Time (ms)" />
                </>
              ) : (
                <>
                  <XAxis label="Execution Time (ms)" />
                  <YAxis label="Experiment Group" />
                </>
              )}
              <BoxPlotSeries
                id="exp-latency"
                name="Experiment Variants"
                data={rawGroups}
                orientation={orientation}
                whiskerMode={whiskerMode}
                showNotch={showNotch}
                showMean={showMean}
                showOutliers={showOutliers}
                color={isDark ? '#5c9ce6' : '#1d5fa7'}
                outlierColor={isDark ? '#e86558' : '#c83e32'}
                meanColor={isDark ? '#e6a43b' : '#c67d14'}
              />
              <Tooltip />
            </ChartCanvas>
          </div>
        </ChartProvider>
      </DocExample>

      <DocExample
        id="box-precomputed"
        kicker="Server-Aggregated Summaries"
        title="Precomputed Five-Number Summary Input"
        description="When your backend SQL / ClickHouse / DuckDB query already computes quantiles, pass BoxPlotPrecomputedGroup objects directly without shipping millions of raw samples to the browser."
        code={`const precomputed = [
  { x: 'v1.0', min: 14, whiskerLow: 18, q1: 28, median: 36, mean: 38.4, q3: 46, whiskerHigh: 64, max: 78, count: 240, outliers: [14, 78] },
  { x: 'v2.0', min: 12, whiskerLow: 16, q1: 22, median: 29, mean: 30.1, q3: 37, whiskerHigh: 52, max: 66, count: 310, outliers: [12, 61, 66] },
  { x: 'v3.0 (JIT)', min: 9, whiskerLow: 11, q1: 15, median: 20, mean: 21.3, q3: 26, whiskerHigh: 38, max: 49, count: 420, outliers: [49] },
];

<BoxPlotSeries id="releases" name="Release P50/IQR" data={precomputed} orientation="horizontal" showMean />`}
      >
        <ChartProvider theme={theme} tooltipMode="nearest">
          <div className="plot-surface">
            <ChartCanvas height={220}>
              <XAxis label="Compile Time (ms)" />
              <YAxis label="Release" />
              <BoxPlotSeries
                id="releases"
                name="Release P50/IQR"
                data={precomputed}
                orientation="horizontal"
                showMean
                color={isDark ? '#3fb88b' : '#1b7f5c'}
                outlierColor={isDark ? '#e86558' : '#c83e32'}
              />
              <Tooltip />
            </ChartCanvas>
          </div>
        </ChartProvider>
      </DocExample>

      <section id="box-api" className="doc-section">
        <ApiTable title="BoxPlotSeries Props" rows={BOX_API_ROWS} />
      </section>
    </DocPage>
  );
}
