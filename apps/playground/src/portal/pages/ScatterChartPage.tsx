import { useMemo, useState } from 'react';
import {
  ChartCanvas,
  ChartProvider,
  ChartToolbar,
  ColorScaleLegend,
  ContextMenu,
  Legend,
  PointAnnotation,
  ReferenceBox,
  ReferenceLine,
  ScatterSeries,
  Tooltip,
  XAxis,
  YAxis,
  type PlotClickEvent,
  type ScatterShape,
} from '@mjguillemette/slate';
import { createRng, gaussian } from '../../data/generators';
import { ApiTable, DocExample, DocPage, type ApiRow } from '../components';
import type { PageId } from '../navigation';

const SCATTER_API_ROWS: readonly ApiRow[] = [
  { name: 'data', type: 'SeriesDataInput', required: true, description: 'Points supporting x, y, optional size (bubble weight), per-point color, per-point shape, and meta.' },
  { name: 'shape', type: "'circle' | 'square' | 'triangle' | 'diamond' | 'cross'", defaultValue: "'circle'", description: 'Default marker shape; can be overridden per point via datum.shape, columnar shape[], or itemStyler().shape.' },
  { name: 'clampOutliers', type: 'boolean | ClampOutliersConfig', defaultValue: 'false', description: 'Dynamically clamps off-scale points to the visible plot boundary (default diamond) while keeping true coordinates in tooltips/CSV and revealing them when zooming out or panning.' },
  { name: 'pointRadius', type: 'number', defaultValue: '4', description: 'Base marker radius in CSS px when no size field is supplied.' },
  { name: 'sizeRange', type: 'readonly [number, number]', defaultValue: 'undefined', description: 'Maps datum size values linearly onto pixel radius range [minR, maxR].' },
  { name: 'strokeColor', type: 'string', defaultValue: 'undefined', description: 'Outline stroke color around scatter markers.' },
  { name: 'strokeWidth', type: 'number', defaultValue: '1', description: 'Outline stroke width in CSS px.' },
  { name: 'itemStyler', type: '(ctx: ItemStylerContext) => ItemStyleOverride | void', defaultValue: 'undefined', description: 'Dynamic per-point color, shape, opacity, strokeColor, strokeWidth, and pointRadius callback.' },
  { name: 'dataLabels', type: 'boolean | DataLabelConfig', defaultValue: 'false', description: 'Direct value or metadata labels drawn above scatter markers (up to 100 visible points).' },
];

export function ScatterChartPage({
  theme,
  onNavigate,
}: {
  theme: 'light' | 'dark';
  onNavigate: (id: PageId) => void;
}) {
  const isDark = theme === 'dark';
  const [useSizeRange, setUseSizeRange] = useState(true);
  const [alphaShape, setAlphaShape] = useState<ScatterShape>('circle');
  const [threshold, setThreshold] = useState(55);
  const [showLabels, setShowLabels] = useState(true);
  const [clampOutliers, setClampOutliers] = useState(true);
  const [tabThroughPoints, setTabThroughPoints] = useState(false);
  const [selectedSpc, setSelectedSpc] = useState<{
    lot: string;
    si: number;
    ppk: number;
    clamped?: boolean;
  } | null>(null);

  const spcMeasurements = useMemo(
    () => [
      // Capable & Stable (SI <= 1.25, Ppk >= 1.33)
      { x: 0.84, y: 1.92, meta: { lot: 'LOT-101' } },
      { x: 0.91, y: 1.78, meta: { lot: 'LOT-104' } },
      { x: 0.96, y: 1.64, meta: { lot: 'LOT-107' } },
      { x: 1.02, y: 1.85, meta: { lot: 'LOT-109' } },
      { x: 1.08, y: 1.54, meta: { lot: 'LOT-112' } },
      { x: 1.13, y: 1.71, meta: { lot: 'LOT-115' } },
      { x: 1.18, y: 1.46, meta: { lot: 'LOT-118' } },
      { x: 0.88, y: 1.49, meta: { lot: 'LOT-121' } },
      // Capable / Unstable (SI > 1.25, Ppk >= 1.33)
      { x: 1.34, y: 1.74, meta: { lot: 'LOT-203' } },
      { x: 1.47, y: 1.58, meta: { lot: 'LOT-208' } },
      { x: 1.62, y: 1.82, meta: { lot: 'LOT-214' } },
      { x: 1.74, y: 1.48, meta: { lot: 'LOT-219' } },
      // Incapable / Stable (SI <= 1.25, Ppk < 1.33)
      { x: 0.82, y: 1.16, meta: { lot: 'LOT-302' } },
      { x: 0.98, y: 0.94, meta: { lot: 'LOT-306' } },
      { x: 1.11, y: 1.21, meta: { lot: 'LOT-311' } },
      { x: 1.19, y: 0.81, meta: { lot: 'LOT-317' } },
      // Action Required (SI > 1.25, Ppk < 1.33) — includes a diamond-flagged drift lot
      { x: 1.36, y: 1.12, meta: { lot: 'LOT-401' } },
      { x: 1.54, y: 0.88, shape: 'diamond' as ScatterShape, meta: { lot: 'LOT-412' } },
      { x: 1.68, y: 0.74, meta: { lot: 'LOT-419' } },
      { x: 1.81, y: 1.04, meta: { lot: 'LOT-425' } },
      // Genuine Off-Scale Boundary Outliers (clamped dynamically to plot border as diamonds; zoom out to reveal true coords!)
      { x: 2.68, y: 1.84, meta: { lot: 'LOT-901 (High SI)' } },
      { x: 1.04, y: 2.94, meta: { lot: 'LOT-904 (Ultra Ppk)' } },
      { x: 2.84, y: 0.72, meta: { lot: 'LOT-908 (Extreme Drift)' } },
      { x: 0.92, y: 0.14, meta: { lot: 'LOT-912 (Low Ppk)' } },
    ],
    []
  );

  const handleSpcClick = (evt: PlotClickEvent) => {
    if (!evt.nearest) return;
    const meta = evt.nearest.meta as { lot?: string } | undefined;
    setSelectedSpc({
      lot: meta?.lot ?? `Point #${evt.nearest.index + 1}`,
      si: evt.nearest.x,
      ppk: evt.nearest.y,
      clamped: evt.nearest.clamped,
    });
  };

  const cohorts = useMemo(() => {
    const rng = createRng(404);
    const make = (n: number, cx: number, cy: number) =>
      Array.from({ length: n }, (_, i) => ({
        x: Number(gaussian(rng, cx, 13).toFixed(2)),
        y: Number(gaussian(rng, cy, 11).toFixed(2)),
        size: Number((3 + rng() * 14).toFixed(1)),
        meta: { id: `PT-${i + 1}` },
      }));
    return {
      a: make(80, 32, 48),
      b: make(80, 62, 68),
      c: make(80, 74, 34),
    };
  }, []);

  const styledBenchmarks = useMemo(
    () => [
      { x: 18, y: 42, size: 6, meta: { label: 'us-east' } },
      { x: 29, y: 66, size: 8, meta: { label: 'eu-west' } },
      { x: 41, y: 51, size: 5, meta: { label: 'ap-south' } },
      { x: 54, y: 78, size: 10, meta: { label: 'us-west' } },
      { x: 66, y: 39, size: 6, meta: { label: 'sa-east' } },
      { x: 75, y: 84, size: 11, meta: { label: 'ap-east' } },
      { x: 88, y: 61, size: 7, meta: { label: 'eu-central' } },
    ],
    []
  );

  return (
    <DocPage pageId="charts/scatter" onNavigate={onNavigate}>
      <DocExample
        id="scatter-quadrant"
        kicker="2D Quadrant SPC · Boundary Clamping · Outside Gutters · A11y"
        title="Process Performance Quadrant Chart (SI vs. Ppk)"
        description="Opaque 2D <ReferenceBox> quadrants draw cleanly behind crisp gridlines, threshold pills sit outside the plot frame via labelPlacement='outside', and a single <ScatterSeries clampOutliers> dynamically pins off-scale outliers as boundary diamonds (zoom out to reveal their true coordinates). Focus the chart and press Arrow keys + Enter or enable Tab-Through Points."
        code={`<ChartProvider
  theme="${theme}"
  tooltipMode="nearest"
  grid={{ x: true, y: true, color: '${isDark ? 'rgba(255,255,255,0.09)' : 'rgba(15,23,42,0.11)'}' }}
  a11y={{ keyboardNavigation: true, tabThroughPoints: ${tabThroughPoints} }}
>
  <ChartCanvas aspectRatio="2 / 1" onPlotClick={handlePlotClick}>
    <XAxis label="Stability Index (SI)" min={0.6} max={2.0} domainClamp={false} />
    <YAxis label="Process Performance (Ppk)" min={0.4} max={2.2} domainClamp={false} />

    {/* Opaque 2D pastel quadrants rendered cleanly BEHIND gridlines */}
    <ReferenceBox xMax={1.25} yMin={1.33} color="#d1fae5" opacity={1} label="Capable & Stable" sublabel="SI ≤ 1.25 · Ppk ≥ 1.33" labelAlign="top-left" labelColor="#065f46" />
    <ReferenceBox xMin={1.25} yMin={1.33} color="#fef3c7" opacity={1} label="Capable / Unstable" labelAlign="top-right" labelColor="#92400e" />
    <ReferenceBox xMax={1.25} yMax={1.33} color="#ffedd5" opacity={1} label="Incapable / Stable" labelAlign="bottom-left" labelColor="#9a3412" />
    <ReferenceBox xMin={1.25} yMax={1.33} color="#ffe4e6" opacity={1} label="Action Required" labelAlign="bottom-right" labelColor="#9f1239" />

    {/* Outside-gutter threshold labels (top & right margins) */}
    <ReferenceLine axis="x" value={1.25} label="SI = 1.25" labelPlacement="outside" color="#475569" />
    <ReferenceLine axis="y" value={1.33} label="Ppk = 1.33" labelPlacement="outside" color="#475569" />

    {/* Shape-matched diamond focal annotation */}
    <PointAnnotation x={1.54} y={0.88} shape="diamond" color="#be123c" radius={5.5} label="LOT-412 Drift" />

    {/* Single series: inliers stay circles, off-scale outliers clamp as diamonds */}
    <ScatterSeries
      id="spc"
      name="Process Lots"
      data={spcMeasurements}
      pointRadius={5}
      clampOutliers={${clampOutliers ? `{ shape: 'diamond', inset: 7 }` : 'false'}}
      itemStyler={({ x, y }) => ({
        color: x <= 1.25 && y >= 1.33 ? '#047857' : x > 1.25 && y < 1.33 ? '#be123c' : '#b45309',
        strokeColor: '#ffffff',
        strokeWidth: 1.4,
      })}
    />
    <Tooltip />
    <ContextMenu />
  </ChartCanvas>
</ChartProvider>`}
        controls={
          <>
            <button
              type="button"
              className={`seg-btn standalone-btn ${clampOutliers ? 'active' : ''}`}
              onClick={() => setClampOutliers((v) => !v)}
            >
              clampOutliers: {clampOutliers ? 'ON (Diamonds)' : 'OFF'}
            </button>
            <button
              type="button"
              className={`seg-btn standalone-btn ${tabThroughPoints ? 'active' : ''}`}
              onClick={() => setTabThroughPoints((v) => !v)}
            >
              Tab-Through Points (DOM): {tabThroughPoints ? 'ON' : 'OFF'}
            </button>
          </>
        }
      >
        <ChartProvider
          theme={theme}
          tooltipMode="nearest"
          grid={{
            x: true,
            y: true,
            color: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(15,23,42,0.11)',
          }}
          plotBorder={{ color: isDark ? '#3a4150' : '#94a3b8', width: 1 }}
          a11y={{
            keyboardNavigation: true,
            tabThroughPoints,
            pointLabel: (item) => {
              const lot = (item.meta as { lot?: string } | undefined)?.lot ?? `Lot #${item.index + 1}`;
              return `${lot}, SI ${item.x.toFixed(2)}, Ppk ${item.y.toFixed(2)}${item.clamped ? ' (off-scale outlier)' : ''}`;
            },
          }}
        >
          <ChartToolbar
            exportFilename="slate-process-performance"
            exportOptions={{ title: 'Process Performance Quadrant (SI vs. Ppk)' }}
          />
          <div className="plot-surface">
            <ChartCanvas aspectRatio="2 / 1" onPlotClick={handleSpcClick}>
              <XAxis label="Stability Index (SI)" min={0.6} max={2.0} tickStep={0.2} domainClamp={false} />
              <YAxis label="Process Performance (Ppk)" min={0.4} max={2.2} tickStep={0.3} domainClamp={false} />

              <ReferenceBox
                xMax={1.25}
                yMin={1.33}
                color={isDark ? '#0f2d24' : '#d1fae5'}
                opacity={1}
                label="Capable & Stable"
                sublabel="SI ≤ 1.25 · Ppk ≥ 1.33"
                labelAlign="top-left"
                labelColor={isDark ? '#6ee7b7' : '#065f46'}
              />
              <ReferenceBox
                xMin={1.25}
                yMin={1.33}
                color={isDark ? '#2d2410' : '#fef3c7'}
                opacity={1}
                label="Capable / Unstable"
                sublabel="SI > 1.25 · Ppk ≥ 1.33"
                labelAlign="top-right"
                labelColor={isDark ? '#fcd34d' : '#92400e'}
              />
              <ReferenceBox
                xMax={1.25}
                yMax={1.33}
                color={isDark ? '#2e1d11' : '#ffedd5'}
                opacity={1}
                label="Incapable / Stable"
                sublabel="SI ≤ 1.25 · Ppk < 1.33"
                labelAlign="bottom-left"
                labelColor={isDark ? '#fdba74' : '#9a3412'}
              />
              <ReferenceBox
                xMin={1.25}
                yMax={1.33}
                color={isDark ? '#32141c' : '#ffe4e6'}
                opacity={1}
                label="Action Required"
                sublabel="SI > 1.25 · Ppk < 1.33"
                labelAlign="bottom-right"
                labelColor={isDark ? '#fda4af' : '#9f1239'}
              />

              <ReferenceLine
                axis="x"
                value={1.25}
                label="SI = 1.25"
                labelPlacement="outside"
                color={isDark ? '#94a3b8' : '#475569'}
                lineDash={[4, 3]}
              />
              <ReferenceLine
                axis="y"
                value={1.33}
                label="Ppk = 1.33"
                labelPlacement="outside"
                color={isDark ? '#94a3b8' : '#475569'}
                lineDash={[4, 3]}
              />

              <PointAnnotation
                x={1.54}
                y={0.88}
                shape="diamond"
                color={isDark ? '#fb7185' : '#be123c'}
                radius={5.5}
                label="LOT-412 Drift"
                sublabel="SI 1.54 · Ppk 0.88"
              />

              <ScatterSeries
                id="spc"
                name="Process Lots"
                data={spcMeasurements}
                pointRadius={5}
                clampOutliers={clampOutliers ? { shape: 'diamond', inset: 7 } : false}
                itemStyler={({ x, y }) => ({
                  color:
                    x <= 1.25 && y >= 1.33
                      ? isDark
                        ? '#34d399'
                        : '#047857'
                      : x > 1.25 && y < 1.33
                      ? isDark
                        ? '#fb7185'
                        : '#be123c'
                      : isDark
                      ? '#fbbf24'
                      : '#b45309',
                  strokeColor: isDark ? '#111317' : '#ffffff',
                  strokeWidth: 1.4,
                })}
              />
              <Tooltip
                xFormatter={(v, item) =>
                  `${(item.meta as { lot?: string } | undefined)?.lot ?? 'Lot'} · SI ${v.toFixed(2)}`
                }
                valueFormatter={(v) => `Ppk ${v.toFixed(2)}`}
              />
              <ContextMenu />
            </ChartCanvas>
          </div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 10,
              marginTop: 8,
              fontSize: 11,
              color: 'var(--ink-muted)',
            }}
          >
            <span className="mono">
              {selectedSpc
                ? `SELECTED: ${selectedSpc.lot} · SI ${selectedSpc.si.toFixed(2)} · Ppk ${selectedSpc.ppk.toFixed(2)}${selectedSpc.clamped ? ' [OFF-SCALE DIAMOND]' : ''}`
                : 'CLICK OR FOCUS CHART + ARROW KEYS / ENTER TO INSPECT · SCROLL OUT TO UNCLAMP DIAMONDS'}
            </span>
            <span className="mono">PROPORTIONAL 2:1 ASPECT RATIO</span>
          </div>
        </ChartProvider>
      </DocExample>

      <DocExample
        id="scatter-cohorts"
        kicker="Spatial Scatter & Bubble Encoding"
        title="Multi-Shape Clusters with CSR 2D Grid Hit-Testing"
        description="Combine five geometric marker shapes with bubble weight sizeRange mapping. Slate indexes all scatter points in a Compressed Sparse Row (CSR) 2D spatial grid for < 0.2 ms hover lookup."
        code={`<ChartProvider theme="${theme}" tooltipMode="nearest">
  <ChartCanvas height={310}>
    <XAxis label="Feature Dimension X" />
    <YAxis label="Feature Dimension Y" />
    <ScatterSeries id="c1" name="Cohort Alpha" data={cohorts.a} shape="${alphaShape}"${useSizeRange ? ' sizeRange={[3, 10]}' : ' pointRadius={4.5}'} opacity={0.76} />
    <ScatterSeries id="c2" name="Cohort Beta" data={cohorts.b} shape="diamond"${useSizeRange ? ' sizeRange={[3, 10]}' : ' pointRadius={4.5}'} opacity={0.76} />
    <ScatterSeries id="c3" name="Cohort Gamma" data={cohorts.c} shape="triangle"${useSizeRange ? ' sizeRange={[3, 10]}' : ' pointRadius={4.5}'} opacity={0.76} />
    <Tooltip />
  </ChartCanvas>
  <Legend showHoverValues />
</ChartProvider>`}
        controls={
          <>
            <div className="control-group">
              <span className="control-label">Alpha Shape</span>
              <select className="select-input" value={alphaShape} onChange={(e) => setAlphaShape(e.target.value as ScatterShape)}>
                <option value="circle">circle</option>
                <option value="square">square</option>
                <option value="diamond">diamond</option>
                <option value="triangle">triangle</option>
                <option value="cross">cross</option>
              </select>
            </div>
            <button type="button" className={`seg-btn standalone-btn ${useSizeRange ? 'active' : ''}`} onClick={() => setUseSizeRange((v) => !v)}>
              {useSizeRange ? 'Bubble sizeRange [3, 10]' : 'Uniform Radius 4.5'}
            </button>
          </>
        }
      >
        <ChartProvider theme={theme} tooltipMode="nearest">
          <ChartToolbar exportFilename="slate-scatter" exportOptions={{ title: 'Multi-Shape Scatter' }} />
          <div className="plot-surface">
            <ChartCanvas height={310}>
              <XAxis label="Feature Dimension X" />
              <YAxis label="Feature Dimension Y" />
              <ScatterSeries id="c1" name="Cohort Alpha" data={cohorts.a} shape={alphaShape} sizeRange={useSizeRange ? [3, 10] : undefined} pointRadius={4.5} opacity={0.76} />
              <ScatterSeries id="c2" name="Cohort Beta" data={cohorts.b} shape="diamond" sizeRange={useSizeRange ? [3, 10] : undefined} pointRadius={4.5} opacity={0.76} />
              <ScatterSeries id="c3" name="Cohort Gamma" data={cohorts.c} shape="triangle" sizeRange={useSizeRange ? [3, 10] : undefined} pointRadius={4.5} opacity={0.76} />
              <Tooltip />
            </ChartCanvas>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <Legend showHoverValues />
            <ColorScaleLegend
              title="Density Spectrum"
              minLabel="Low"
              midLabel="Mid"
              maxLabel="High"
              colors={['#1d5fa7', '#157a8c', '#1b7f5c', '#c67d14', '#c83e32']}
              width={168}
            />
          </div>
        </ChartProvider>
      </DocExample>

      <DocExample
        id="scatter-styler"
        kicker="Dynamic Item Styler & Labels"
        title="Conditional Quadrant Highlighting with itemStyler"
        description="Highlight anomalies above an interactive threshold using itemStyler to override color, strokeColor, and pointRadius dynamically per datum, paired with metadata dataLabels."
        code={`<ScatterSeries
  id="regions"
  name="Edge Clusters"
  data={regions}
  pointRadius={6}
  itemStyler={({ y }) =>
    y >= ${threshold}
      ? { color: '#c83e32', strokeColor: '#ffffff', strokeWidth: 2, pointRadius: 8 }
      : { color: '#1d5fa7', opacity: 0.72 }
  }
  dataLabels={${showLabels ? `{ enabled: true, formatter: ({ meta }) => (meta as { label: string }).label }` : 'false'}}
/>`}
        controls={
          <>
            <div className="control-group">
              <span className="control-label">Alert Threshold: {threshold}ms</span>
              <input type="range" min={35} max={80} value={threshold} onChange={(e) => setThreshold(Number(e.target.value))} />
            </div>
            <button type="button" className={`seg-btn standalone-btn ${showLabels ? 'active' : ''}`} onClick={() => setShowLabels((v) => !v)}>
              Region Labels
            </button>
          </>
        }
      >
        <ChartProvider theme={theme} tooltipMode="nearest">
          <div className="plot-surface">
            <ChartCanvas height={260}>
              <XAxis label="Throughput (k req/s)" />
              <YAxis label="P99 Latency (ms)" />
              <ReferenceLine axis="y" value={threshold} label={`SLA ${threshold}ms`} color={isDark ? '#e86558' : '#c83e32'} />
              <ScatterSeries
                id="regions"
                name="Edge Clusters"
                data={styledBenchmarks}
                pointRadius={6}
                itemStyler={({ y }) =>
                  y >= threshold
                    ? {
                        color: isDark ? '#e86558' : '#c83e32',
                        strokeColor: isDark ? '#111317' : '#ffffff',
                        strokeWidth: 2,
                        pointRadius: 8,
                      }
                    : { color: isDark ? '#5c9ce6' : '#1d5fa7', opacity: 0.78 }
                }
                dataLabels={
                  showLabels
                    ? {
                        enabled: true,
                        formatter: ({ meta }) => (meta as { label?: string })?.label ?? '',
                      }
                    : false
                }
              />
              <Tooltip />
            </ChartCanvas>
          </div>
        </ChartProvider>
      </DocExample>

      <section id="scatter-api" className="doc-section">
        <ApiTable title="ScatterSeries Props" rows={SCATTER_API_ROWS} />
      </section>
    </DocPage>
  );
}
