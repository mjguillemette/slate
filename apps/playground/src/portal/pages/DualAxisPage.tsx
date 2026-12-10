import { useMemo, useState } from 'react';
import {
  AreaSeries,
  BarSeries,
  ChartCanvas,
  ChartProvider,
  ChartToolbar,
  Legend,
  LineSeries,
  ReferenceLine,
  Tooltip,
  XAxis,
  YAxis,
} from '@mjguillemette/slate';
import { ApiTable, DocExample, DocPage, type ApiRow } from '../components';
import type { PageId } from '../navigation';

const DUAL_API_ROWS: readonly ApiRow[] = [
  { name: '<YAxis position="left" />', type: 'AxisConfig', defaultValue: 'left', description: 'Configures the primary left vertical axis.' },
  { name: '<YAxis position="right" />', type: 'AxisConfig', defaultValue: 'undefined', description: 'Configures the secondary right vertical axis whenever at least one series specifies yAxisId="right".' },
  { name: 'series.yAxisId', type: "'left' | 'right'", defaultValue: "'left'", description: 'Binds any Line, Area, Scatter, Bar, Histogram, or BoxPlot series to the left or right scale.' },
  { name: 'annotation.yAxisId', type: "'left' | 'right'", defaultValue: "'left'", description: 'Anchors ReferenceLine, ReferenceBand, PointAnnotation, TextAnnotation, or CustomAnnotation to the right scale.' },
  { name: 'series.zIndex', type: 'number', defaultValue: 'area:1, bar:2, line:3', description: 'Controls layering order so lines naturally render crisp above bar columns and filled areas.' },
  { name: 'ctx.formatYRight', type: '(value: number) => string', defaultValue: 'scale formatter', description: 'Available inside custom Tooltip renderers for right-axis values.' },
];

export function DualAxisPage({
  theme,
  onNavigate,
}: {
  theme: 'light' | 'dark';
  onNavigate: (id: PageId) => void;
}) {
  const isDark = theme === 'dark';
  const [showBarLabels, setShowBarLabels] = useState(true);
  const [rightMax, setRightMax] = useState(36);

  const comboData = useMemo(() => {
    const quarters = ['Q1 24', 'Q2 24', 'Q3 24', 'Q4 24', 'Q1 25', 'Q2 25', 'Q3 25', 'Q4 25'];
    const rev = [120, 148, 165, 210, 185, 224, 248, 296];
    const margin = [18.2, 20.5, 22.1, 25.4, 21.8, 24.9, 27.3, 29.8];
    const cash = [90, 112, 134, 162, 150, 188, 212, 255];
    return {
      revenue: quarters.map((q, i) => ({ x: q, y: rev[i] })),
      margin: quarters.map((q, i) => ({ x: q, y: margin[i] })),
      cash: quarters.map((q, i) => ({ x: q, y: cash[i] })),
    };
  }, []);

  return (
    <DocPage pageId="charts/dual-axis" onNavigate={onNavigate}>
      <DocExample
        id="dual-combo"
        kicker="Multi-Series Composite"
        title="Quarterly Revenue Columns + Operating Margin Line"
        description="Mix BarSeries on the left Y axis ($M) with LineSeries and ReferenceLine anchored to the right Y axis (%). Default tooltips automatically format each series using its bound axis tickFormat."
        code={`<ChartProvider theme="${theme}" tooltipMode="x" crosshair={{ x: true, y: true, labels: true }}>
  <ChartCanvas height={310}>
    <XAxis label="Fiscal Quarter" />
    <YAxis position="left" label="Revenue ($M)" tickFormat={(v) => \`$\${v}M\`} />
    <YAxis position="right" label="Operating Margin (%)" min={0} max={${rightMax}} tickFormat={(v) => \`\${v}%\`} />
    <BarSeries id="rev" name="Revenue ($M)" data={revenue} yAxisId="left" opacity={0.85} dataLabels={${showBarLabels}} />
    <LineSeries
      id="margin"
      name="Operating Margin (%)"
      data={margin}
      yAxisId="right"
      color="#c67d14"
      lineWidth={2.3}
      showPoints
      pointRadius={3.8}
      curve="monotone"
    />
    <ReferenceLine axis="y" yAxisId="right" value={25} label="25% Margin Goal" color="#c67d14" />
    <Tooltip />
  </ChartCanvas>
  <Legend showHoverValues />
</ChartProvider>`}
        controls={
          <>
            <button type="button" className={`seg-btn standalone-btn ${showBarLabels ? 'active' : ''}`} onClick={() => setShowBarLabels((v) => !v)}>
              Column Labels
            </button>
            <div className="control-group">
              <span className="control-label">Right Y Max: {rightMax}%</span>
              <input type="range" min={30} max={50} step={2} value={rightMax} onChange={(e) => setRightMax(Number(e.target.value))} style={{ width: 84 }} />
            </div>
          </>
        }
      >
        <ChartProvider
          theme={theme}
          tooltipMode="x"
          crosshair={{ x: true, y: true, labels: true }}
          title="Dual-Axis Revenue & Margin"
        >
          <ChartToolbar exportFilename="slate-dual-axis" showModeToggle={false} />
          <div className="plot-surface">
            <ChartCanvas height={310}>
              <XAxis label="Fiscal Quarter" />
              <YAxis position="left" label="Revenue ($M)" tickFormat={(v) => `$${v}M`} />
              <YAxis position="right" label="Operating Margin (%)" min={0} max={rightMax} tickFormat={(v) => `${v}%`} />
              <BarSeries
                id="rev"
                name="Revenue ($M)"
                data={comboData.revenue}
                yAxisId="left"
                opacity={0.85}
                valueFormatter={(v) => `$${v}M`}
                dataLabels={showBarLabels}
              />
              <LineSeries
                id="margin"
                name="Operating Margin (%)"
                data={comboData.margin}
                yAxisId="right"
                color={isDark ? '#e6a43b' : '#c67d14'}
                lineWidth={2.3}
                showPoints
                pointRadius={3.8}
                curve="monotone"
                valueFormatter={(v) => `${v.toFixed(1)}%`}
              />
              <ReferenceLine axis="y" yAxisId="right" value={25} label="25% Margin Goal" color={isDark ? '#e6a43b' : '#c67d14'} />
              <Tooltip />
            </ChartCanvas>
          </div>
          <Legend showHoverValues />
        </ChartProvider>
      </DocExample>

      <DocExample
        id="dual-log"
        kicker="Layered Composite"
        title="Combining Area, Bar & Line with Explicit zIndex"
        description="Slate assigns clean default z-indices (Area: 1, Bar/Histogram: 2, Line/Scatter: 3) and lets you override zIndex per series to fine-tune depth layering."
        code={`<Chart height={250} tooltipMode="x">
  <YAxis position="left" label="Cash & Revenue ($M)" />
  <YAxis position="right" label="Margin (%)" min={0} max={40} />
  <AreaSeries id="cash" name="Free Cash ($M)" data={cash} zIndex={1} fillOpacity={0.2} curve="monotone" />
  <BarSeries id="rev" name="Revenue ($M)" data={revenue} zIndex={2} opacity={0.55} />
  <LineSeries id="mgn" name="Margin (%)" data={margin} yAxisId="right" zIndex={3} lineWidth={2.2} />
  <Tooltip />
</Chart>`}
      >
        <ChartProvider theme={theme} tooltipMode="x">
          <div className="plot-surface">
            <ChartCanvas height={250}>
              <XAxis label="Quarter" />
              <YAxis position="left" label="USD ($M)" tickFormat={(v) => `$${v}M`} />
              <YAxis position="right" label="Margin (%)" min={0} max={40} tickFormat={(v) => `${v}%`} />
              <AreaSeries id="cash" name="Free Cash ($M)" data={comboData.cash} zIndex={1} color={isDark ? '#3fb88b' : '#1b7f5c'} fillOpacity={0.18} curve="monotone" />
              <BarSeries id="rev" name="Revenue ($M)" data={comboData.revenue} zIndex={2} opacity={0.45} />
              <LineSeries id="mgn" name="Margin (%)" data={comboData.margin} yAxisId="right" zIndex={3} color={isDark ? '#e86558' : '#c83e32'} lineWidth={2.2} showPoints />
              <Tooltip />
            </ChartCanvas>
          </div>
          <Legend />
        </ChartProvider>
      </DocExample>

      <section id="dual-api" className="doc-section">
        <ApiTable title="Dual-Axis & Composite Properties" rows={DUAL_API_ROWS} />
      </section>
    </DocPage>
  );
}
