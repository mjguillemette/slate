import { useMemo, useState } from 'react';
import {
  ChartCanvas,
  ChartProvider,
  ChartToolbar,
  ColorScaleLegend,
  Legend,
  ReferenceLine,
  ScatterSeries,
  Tooltip,
  XAxis,
  YAxis,
  type ScatterShape,
} from '@mjguillemette/slate';
import { createRng, gaussian } from '../../data/generators';
import { ApiTable, DocExample, DocPage, type ApiRow } from '../components';
import type { PageId } from '../navigation';

const SCATTER_API_ROWS: readonly ApiRow[] = [
  { name: 'data', type: 'SeriesDataInput', required: true, description: 'Points supporting x, y, optional size (bubble weight), per-point color, and meta.' },
  { name: 'shape', type: "'circle' | 'square' | 'triangle' | 'diamond' | 'cross'", defaultValue: "'circle'", description: 'Geometric marker shape rendered on Canvas 2D or WebGL2 SDF shaders.' },
  { name: 'pointRadius', type: 'number', defaultValue: '4', description: 'Base marker radius in CSS px when no size field is supplied.' },
  { name: 'sizeRange', type: 'readonly [number, number]', defaultValue: 'undefined', description: 'Maps datum size values linearly onto pixel radius range [minR, maxR].' },
  { name: 'strokeColor', type: 'string', defaultValue: 'undefined', description: 'Outline stroke color around scatter markers.' },
  { name: 'strokeWidth', type: 'number', defaultValue: '1', description: 'Outline stroke width in CSS px.' },
  { name: 'itemStyler', type: '(ctx: ItemStylerContext) => ItemStyleOverride | void', defaultValue: 'undefined', description: 'Dynamic per-point color, opacity, stroke, and pointRadius callback.' },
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
