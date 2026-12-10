import { useMemo, useState } from 'react';
import {
  BarSeries,
  ChartCanvas,
  ChartProvider,
  ChartToolbar,
  Legend,
  ReferenceLine,
  Tooltip,
  XAxis,
  YAxis,
  type Orientation,
  type StackNormalize,
} from 'slate';
import { ApiTable, DocExample, DocPage, type ApiRow } from '../components';
import type { PageId } from '../navigation';

const BAR_API_ROWS: readonly ApiRow[] = [
  { name: 'data', type: 'SeriesDataInput', required: true, description: 'Category/value pairs supporting optional per-bar color, y0 baseline, and meta.' },
  { name: 'orientation', type: "'vertical' | 'horizontal'", defaultValue: "'vertical'", description: 'Vertical columns or horizontal bars with automatic left-margin label measurement.' },
  { name: 'stackGroup', type: 'string', defaultValue: 'undefined', description: 'Group ID for vertical/horizontal cumulative stacking (supports diverging +/- values).' },
  { name: 'stackNormalize', type: "'none' | 'percent'", defaultValue: "'none'", description: 'Normalize stacked bars to 100% proportional share.' },
  { name: 'barWidth', type: 'number', defaultValue: 'auto', description: 'Optional explicit maximum bar thickness in CSS px.' },
  { name: 'barPadding', type: 'number', defaultValue: '0.16', description: 'Inner gap fraction (0..0.9) between adjacent grouped bars.' },
  { name: 'borderRadius', type: 'number', defaultValue: '0', description: 'Corner radius in CSS px on terminal bar caps (0 for Swiss editorial crispness).' },
  { name: 'strokeColor / strokeWidth', type: 'string / number', defaultValue: 'undefined / 1', description: 'Bar outline stroke color and width.' },
  { name: 'dataLabels', type: 'boolean | DataLabelConfig', defaultValue: 'false', description: 'Direct value labels positioned outside ("auto"/"top") or centered ("inside").', isNew: true },
  { name: 'itemStyler', type: '(ctx: ItemStylerContext) => ItemStyleOverride | void', defaultValue: 'undefined', description: 'Conditionally override any bar color, opacity, or stroke based on value or category.', isNew: true },
  { name: 'valueFormatter', type: '(value: number, item?: HoverItem) => string', defaultValue: 'undefined', description: 'Formats bar values uniformly across tooltips, data labels, and live legend readouts.', isNew: true },
];

export function BarChartPage({
  theme,
  onNavigate,
}: {
  theme: 'light' | 'dark';
  onNavigate: (id: PageId) => void;
}) {
  const isDark = theme === 'dark';
  const [orientation, setOrientation] = useState<Orientation>('vertical');
  const [borderRadius, setBorderRadius] = useState(0);
  const [showGroupedLabels, setShowGroupedLabels] = useState(true);
  const [stackNorm, setStackNorm] = useState<StackNormalize>('none');
  const [stackLabels, setStackLabels] = useState(true);
  const [targetKpi, setTargetKpi] = useState(60);

  const regions = ['North America', 'Europe', 'APAC', 'LATAM', 'MEA'];
  const groupedData = useMemo(
    () => ({
      cloud: [84, 67, 58, 32, 21].map((y, i) => ({ x: regions[i], y })),
      enterprise: [62, 54, 41, 24, 17].map((y, i) => ({ x: regions[i], y })),
      services: [31, 28, 25, 16, 12].map((y, i) => ({ x: regions[i], y })),
    }),
    []
  );

  const quarters = ['Q1', 'Q2', 'Q3', 'Q4', 'Q5', 'Q6'];
  const divergingData = useMemo(
    () => ({
      subscriptions: [110, 125, 138, 152, 165, 182].map((y, i) => ({ x: quarters[i], y })),
      expansion: [24, 31, 36, 42, 48, 55].map((y, i) => ({ x: quarters[i], y })),
      infraCost: [-38, -42, -45, -51, -54, -58].map((y, i) => ({ x: quarters[i], y })),
      churn: [-14, -18, -12, -16, -15, -13].map((y, i) => ({ x: quarters[i], y })),
    }),
    []
  );

  const varianceData = useMemo(
    () => [
      { x: 'Jan', y: 42 },
      { x: 'Feb', y: 58 },
      { x: 'Mar', y: 74 },
      { x: 'Apr', y: 63 },
      { x: 'May', y: -14 },
      { x: 'Jun', y: 88 },
      { x: 'Jul', y: 51 },
      { x: 'Aug', y: 96 },
    ],
    []
  );

  return (
    <DocPage pageId="charts/bar" onNavigate={onNavigate}>
      <DocExample
        id="bar-grouped"
        kicker="Grouped Columns & Horizontal Bars"
        title="Annual Recurring Revenue by Region"
        description="Switch seamlessly between vertical columns and horizontal bars (with automatic left-margin calculation for long category strings), corner radius, and direct value labels."
        code={`<ChartProvider theme="${theme}" tooltipMode="nearest">
  <ChartCanvas height={310}>
    <XAxis label="${orientation === 'vertical' ? 'Region' : 'ARR ($M)'}" />
    <YAxis label="${orientation === 'vertical' ? 'ARR ($M)' : 'Region'}" />
    <BarSeries id="cloud" name="Cloud Platform" data={cloud} orientation="${orientation}" borderRadius={${borderRadius}} dataLabels={${showGroupedLabels}} valueFormatter={(v) => \`$\${v}M\`} />
    <BarSeries id="ent" name="Enterprise" data={enterprise} orientation="${orientation}" borderRadius={${borderRadius}} />
    <BarSeries id="svc" name="Pro Services" data={services} orientation="${orientation}" borderRadius={${borderRadius}} />
    <Tooltip />
  </ChartCanvas>
  <Legend showHoverValues />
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
            <div className="control-group">
              <span className="control-label">Radius: {borderRadius}px</span>
              <input type="range" min={0} max={8} value={borderRadius} onChange={(e) => setBorderRadius(Number(e.target.value))} style={{ width: 76 }} />
            </div>
            <button type="button" className={`seg-btn standalone-btn ${showGroupedLabels ? 'active' : ''}`} onClick={() => setShowGroupedLabels((v) => !v)}>
              Data Labels
            </button>
          </>
        }
      >
        <ChartProvider theme={theme} tooltipMode="nearest" title="Grouped Bar Chart">
          <ChartToolbar exportFilename="slate-grouped-bars" showModeToggle={false} />
          <div className="plot-surface">
            <ChartCanvas height={310}>
              {orientation === 'vertical' ? (
                <>
                  <XAxis label="Region" />
                  <YAxis label="ARR ($M)" tickFormat={(v) => `$${v}M`} domainPadding={0.15} />
                </>
              ) : (
                <>
                  <XAxis label="ARR ($M)" tickFormat={(v) => `$${v}M`} domainPadding={0.14} />
                  <YAxis label="Region" />
                </>
              )}
              <BarSeries
                id="cloud"
                name="Cloud Platform"
                data={groupedData.cloud}
                orientation={orientation}
                borderRadius={borderRadius}
                valueFormatter={(v) => `$${v}M`}
                dataLabels={showGroupedLabels}
              />
              <BarSeries id="ent" name="Enterprise" data={groupedData.enterprise} orientation={orientation} borderRadius={borderRadius} valueFormatter={(v) => `$${v}M`} />
              <BarSeries id="svc" name="Pro Services" data={groupedData.services} orientation={orientation} borderRadius={borderRadius} valueFormatter={(v) => `$${v}M`} />
              <Tooltip />
            </ChartCanvas>
          </div>
          <Legend showHoverValues />
        </ChartProvider>
      </DocExample>

      <DocExample
        id="bar-stacked"
        kicker="Stacked & Proportional Mix"
        title="Stacked & 100% Normalized Bars with Inside Labels"
        description="Toggle any series in the legend to trigger live re-stacking and automatic proportional recalculation. Enable Tooltip showTotal to display stack sums automatically."
        code={`<ChartProvider theme="${theme}" tooltipMode="x">
  <ChartCanvas height={300}>
    <XAxis label="Region" />
    <YAxis label="${stackNorm === 'percent' ? 'Share (%)' : 'Total ARR ($M)'}" />
    <BarSeries id="s-cloud" name="Cloud Platform" data={cloud} stackGroup="rev" stackNormalize="${stackNorm}" dataLabels={${stackLabels ? `{ position: 'inside' }` : 'false'}} />
    <BarSeries id="s-ent" name="Enterprise" data={enterprise} stackGroup="rev" stackNormalize="${stackNorm}" dataLabels={${stackLabels ? `{ position: 'inside' }` : 'false'}} />
    <BarSeries id="s-svc" name="Pro Services" data={services} stackGroup="rev" stackNormalize="${stackNorm}" dataLabels={${stackLabels ? `{ position: 'inside' }` : 'false'}} />
    <Tooltip showTotal={${stackNorm === 'none'}} />
  </ChartCanvas>
  <Legend />
</ChartProvider>`}
        controls={
          <>
            <div className="seg-group">
              <button type="button" className={`seg-btn ${stackNorm === 'none' ? 'active' : ''}`} onClick={() => setStackNorm('none')}>
                Absolute
              </button>
              <button type="button" className={`seg-btn ${stackNorm === 'percent' ? 'active' : ''}`} onClick={() => setStackNorm('percent')}>
                100% Stacked
              </button>
            </div>
            <button type="button" className={`seg-btn standalone-btn ${stackLabels ? 'active' : ''}`} onClick={() => setStackLabels((v) => !v)}>
              Inside Segment Labels
            </button>
          </>
        }
      >
        <ChartProvider theme={theme} tooltipMode="x" title="Stacked Bar Chart">
          <div className="plot-surface">
            <ChartCanvas height={300}>
              <XAxis label="Region" />
              <YAxis label={stackNorm === 'percent' ? 'Share (%)' : 'Total ARR ($M)'} />
              <BarSeries id="s-cloud" name="Cloud Platform" data={groupedData.cloud} stackGroup="rev" stackNormalize={stackNorm} dataLabels={stackLabels ? { position: 'inside' } : false} />
              <BarSeries id="s-ent" name="Enterprise" data={groupedData.enterprise} stackGroup="rev" stackNormalize={stackNorm} dataLabels={stackLabels ? { position: 'inside' } : false} />
              <BarSeries id="s-svc" name="Pro Services" data={groupedData.services} stackGroup="rev" stackNormalize={stackNorm} dataLabels={stackLabels ? { position: 'inside' } : false} />
              <Tooltip showTotal={stackNorm === 'none'} />
            </ChartCanvas>
          </div>
          <Legend />
        </ChartProvider>
      </DocExample>

      <DocExample
        id="bar-diverging"
        kicker="Diverging Baseline"
        title="Positive / Negative Cashflow Stack"
        description="Positive components stack upward and negative outflows stack downward from a crisp zero baseline."
        code={`<Chart height={280} tooltipMode="x">
  <XAxis label="Quarter" />
  <YAxis label="Net Flow ($k)" />
  <ReferenceLine axis="y" value={0} lineDash={[]} color="#111214" />
  <BarSeries id="subs" name="Recurring Revenue" data={subs} stackGroup="cf" color="#1b7f5c" />
  <BarSeries id="exp" name="Expansion" data={exp} stackGroup="cf" color="#1d5fa7" />
  <BarSeries id="infra" name="Cloud Infra" data={infra} stackGroup="cf" color="#c67d14" />
  <BarSeries id="churn" name="Contraction" data={churn} stackGroup="cf" color="#c83e32" />
  <Tooltip showTotal />
</Chart>`}
      >
        <ChartProvider theme={theme} tooltipMode="x" title="Diverging Cashflow Stack">
          <div className="plot-surface">
            <ChartCanvas height={280}>
              <XAxis label="Quarter" />
              <YAxis label="Net Flow ($k)" tickFormat={(v) => `$${v}k`} domainPadding={0.12} />
              <ReferenceLine axis="y" value={0} color={isDark ? '#8d94a0' : '#111214'} lineWidth={1.25} lineDash={[]} />
              <BarSeries id="subs" name="Recurring Revenue" data={divergingData.subscriptions} stackGroup="cf" color={isDark ? '#3fb88b' : '#1b7f5c'} />
              <BarSeries id="exp" name="Expansion" data={divergingData.expansion} stackGroup="cf" color={isDark ? '#5c9ce6' : '#1d5fa7'} />
              <BarSeries id="infra" name="Cloud Infra Cost" data={divergingData.infraCost} stackGroup="cf" color={isDark ? '#e6a43b' : '#c67d14'} />
              <BarSeries id="churn" name="Contraction / Churn" data={divergingData.churn} stackGroup="cf" color={isDark ? '#e86558' : '#c83e32'} />
              <Tooltip showTotal />
            </ChartCanvas>
          </div>
          <Legend />
        </ChartProvider>
      </DocExample>

      <DocExample
        id="bar-custom"
        kicker="Conditional Styling · NEW"
        title="Per-Bar itemStyler & Direct Data Labels"
        description="Slide the KPI goal below to dynamically restyle bars exceeding target (emerald), below target (muted cobalt), and negative contractions (vermilion) via itemStyler — mirrored identically in PNG and SVG exports."
        code={`<BarSeries
  id="net-bookings"
  name="Net Bookings ($k)"
  data={varianceData}
  itemStyler={({ value }) => {
    if (value < 0) return { color: '#c83e32' };
    if (value >= ${targetKpi}) return { color: '#1b7f5c' };
    return { color: '#1d5fa7', opacity: 0.65 };
  }}
  dataLabels={{
    enabled: true,
    formatter: ({ value }) => \`\${value >= 0 ? '+' : ''}\${value}k\`,
  }}
/>`}
        controls={
          <div className="control-group">
            <span className="control-label">KPI Target: ${targetKpi}k</span>
            <input type="range" min={35} max={90} value={targetKpi} onChange={(e) => setTargetKpi(Number(e.target.value))} />
          </div>
        }
      >
        <ChartProvider theme={theme} tooltipMode="nearest" title="KPI Variance Bars">
          <div className="plot-surface">
            <ChartCanvas height={260}>
              <XAxis label="Month" />
              <YAxis label="Net Bookings ($k)" domainPadding={0.18} />
              <ReferenceLine axis="y" value={0} lineDash={[]} color={isDark ? '#58606e' : '#23262b'} />
              <ReferenceLine axis="y" value={targetKpi} label={`Target $${targetKpi}k`} labelPosition="start" color={isDark ? '#3fb88b' : '#1b7f5c'} />
              <BarSeries
                id="net-bookings"
                name="Net Bookings"
                data={varianceData}
                itemStyler={({ value }) => {
                  if (value < 0) return { color: isDark ? '#e86558' : '#c83e32' };
                  if (value >= targetKpi) return { color: isDark ? '#3fb88b' : '#1b7f5c' };
                  return { color: isDark ? '#5c9ce6' : '#1d5fa7', opacity: 0.62 };
                }}
                dataLabels={{
                  enabled: true,
                  formatter: ({ value }) => `${value >= 0 ? '+' : ''}${value}k`,
                }}
              />
              <Tooltip />
            </ChartCanvas>
          </div>
        </ChartProvider>
      </DocExample>

      <section id="bar-api" className="doc-section">
        <ApiTable title="BarSeries Props" rows={BAR_API_ROWS} />
      </section>
    </DocPage>
  );
}
