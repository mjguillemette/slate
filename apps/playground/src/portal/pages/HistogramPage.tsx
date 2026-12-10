import { useMemo, useState } from 'react';
import {
  ChartCanvas,
  ChartProvider,
  ChartToolbar,
  HistogramSeries,
  Legend,
  Tooltip,
  XAxis,
  YAxis,
  type HistogramBinMethod,
  type HistogramNormalization,
  type StackNormalize,
} from '@mjguillemette/slate';
import { generateHistogramDistributions } from '../../data/generators';
import { ApiTable, DocExample, DocPage, type ApiRow } from '../components';
import type { PageId } from '../navigation';

const HIST_API_ROWS: readonly ApiRow[] = [
  { name: 'values', type: 'NumericArray', defaultValue: 'undefined', description: 'Raw numeric sample array (Float64Array, Float32Array, Int32Array, or number[]). Optional when pre-aggregated `bins` are provided.' },
  { name: 'bins', type: 'readonly { x0, x1, count, density?, probability?, meta? }[]', defaultValue: 'undefined', description: 'Pre-aggregated server-side histogram bins rendered at exact [x0, x1] bounds with full built-in tooltips, normalizations, and stacking.' },
  { name: 'binMethod', type: "'auto' | 'sturges' | 'scott' | 'fd' | 'count' | 'width' | 'edges'", defaultValue: "'auto'", description: 'Bin-edge algorithm. Auto uses Freedman-Diaconis with Sturges fallback.' },
  { name: 'binCount', type: 'number', defaultValue: 'undefined', description: 'Explicit number of equal-width bins when binMethod === "count".' },
  { name: 'binWidth', type: 'number', defaultValue: 'undefined', description: 'Explicit bin width in data units when binMethod === "width".' },
  { name: 'binEdges', type: 'readonly number[]', defaultValue: 'undefined', description: 'Custom sorted bin boundary array when binMethod === "edges".' },
  { name: 'normalization', type: "'count' | 'density' | 'probability'", defaultValue: "'count'", description: 'Raw frequency count, PDF probability density (integrates to 1), or per-bin probability.' },
  { name: 'stackGroup', type: 'string', defaultValue: 'undefined', description: 'Pools samples across all active sibling HistogramSeries to compute aligned shared bin edges.' },
  { name: 'stackNormalize', type: "'none' | 'percent'", defaultValue: "'none'", description: 'Normalize stacked histogram bins to 100% cohort share.' },
  { name: 'valueRange', type: 'readonly [number, number]', defaultValue: 'auto', description: 'Explicit [min, max] domain bounds for bin calculation.' },
  { name: 'barPadding', type: 'number', defaultValue: '1', description: 'Pixel gap between adjacent histogram bars.' },
  { name: 'dataLabels', type: 'boolean | DataLabelConfig', defaultValue: 'false', description: 'Show bin counts or formatted values directly above bins wide enough to fit text.' },
  { name: 'itemStyler', type: '(ctx: ItemStylerContext) => ItemStyleOverride | void', defaultValue: 'undefined', description: 'Conditionally style individual bins (e.g. highlight tail quantiles > p95).' },
];

export function HistogramPage({
  theme,
  onNavigate,
}: {
  theme: 'light' | 'dark';
  onNavigate: (id: PageId) => void;
}) {
  const isDark = theme === 'dark';
  const [binMethod, setBinMethod] = useState<HistogramBinMethod>('auto');
  const [binCount, setBinCount] = useState(22);
  const [norm, setNorm] = useState<HistogramNormalization>('count');
  const [highlightTail, setHighlightTail] = useState(true);
  const [showLabels, setShowLabels] = useState(false);
  const [stackNorm, setStackNorm] = useState<StackNormalize>('none');
  const [preNorm, setPreNorm] = useState<HistogramNormalization>('count');

  const dists = useMemo(() => generateHistogramDistributions(99), []);

  const serverBins = useMemo(
    () => [
      { x0: 0, x1: 10, count: 14 },
      { x0: 10, x1: 20, count: 42 },
      { x0: 20, x1: 30, count: 96 },
      { x0: 30, x1: 40, count: 168 },
      { x0: 40, x1: 50, count: 142 },
      { x0: 50, x1: 65, count: 78 },
      { x0: 65, x1: 85, count: 31 },
      { x0: 85, x1: 110, count: 9 },
    ],
    []
  );

  return (
    <DocPage pageId="charts/histogram" onNavigate={onNavigate}>
      <DocExample
        id="hist-single"
        kicker="Statistical Binning"
        title="Response Latency Distribution & Tail Highlighting"
        description="Compare Freedman-Diaconis, Scott's rule, Sturges' formula, and fixed bin counts across Count, Probability, and PDF Density normalizations — with conditional tail styling via itemStyler."
        code={`<ChartProvider theme="${theme}" tooltipMode="nearest">
  <ChartCanvas height={300}>
    <XAxis label="Response Latency (ms)" />
    <YAxis label="${norm === 'density' ? 'Density (PDF)' : norm === 'probability' ? 'Probability' : 'Frequency'}" />
    <HistogramSeries
      id="latency"
      name="Sample Latency (n=1,200)"
      values={samples}
      binMethod="${binMethod}"${binMethod === 'count' ? `\n      binCount={${binCount}}` : ''}
      normalization="${norm}"
      dataLabels={${showLabels}}${
        highlightTail
          ? `\n      itemStyler={({ bin }) => bin && bin.x0 >= 65 ? { color: '#c83e32' } : undefined}`
          : ''
      }
    />
    <Tooltip />
  </ChartCanvas>
</ChartProvider>`}
        controls={
          <>
            <select className="select-input" value={binMethod} onChange={(e) => setBinMethod(e.target.value as HistogramBinMethod)}>
              <option value="auto">Auto (FD/Sturges)</option>
              <option value="fd">Freedman-Diaconis</option>
              <option value="scott">Scott&apos;s Rule</option>
              <option value="sturges">Sturges&apos; Formula</option>
              <option value="count">Fixed Count ({binCount})</option>
            </select>
            {binMethod === 'count' && (
              <input type="range" min={6} max={50} value={binCount} onChange={(e) => setBinCount(Number(e.target.value))} style={{ width: 84 }} />
            )}
            <select className="select-input" value={norm} onChange={(e) => setNorm(e.target.value as HistogramNormalization)}>
              <option value="count">Count</option>
              <option value="probability">Probability</option>
              <option value="density">Density (PDF)</option>
            </select>
            <div className="seg-group">
              <button type="button" className={`seg-btn ${highlightTail ? 'active' : ''}`} onClick={() => setHighlightTail((v) => !v)}>
                Highlight Tail ≥ 65ms
              </button>
              <button type="button" className={`seg-btn ${showLabels ? 'active' : ''}`} onClick={() => setShowLabels((v) => !v)}>
                Bin Counts
              </button>
            </div>
          </>
        }
      >
        <ChartProvider theme={theme} tooltipMode="nearest">
          <ChartToolbar exportFilename="slate-histogram" exportOptions={{ title: 'Distribution Histogram' }} showModeToggle={false} />
          <div className="plot-surface">
            <ChartCanvas height={300}>
              <XAxis label="Response Latency (ms)" />
              <YAxis label={norm === 'density' ? 'Density' : norm === 'probability' ? 'Probability' : 'Frequency'} />
              <HistogramSeries
                id="latency"
                name="Sample Latency (n=1,200)"
                values={dists.a}
                binMethod={binMethod}
                binCount={binMethod === 'count' ? binCount : undefined}
                normalization={norm}
                opacity={0.88}
                dataLabels={showLabels}
                itemStyler={
                  highlightTail
                    ? ({ bin }) =>
                        bin && bin.x0 >= 65
                          ? { color: isDark ? '#e86558' : '#c83e32' }
                          : undefined
                    : undefined
                }
              />
              <Tooltip />
            </ChartCanvas>
          </div>
        </ChartProvider>
      </DocExample>

      <DocExample
        id="hist-stacked"
        kicker="Aligned Multi-Cohort Stacks"
        title="Stacked Histogram with Unified Bin Edges"
        description="Assigning the same stackGroup pools all visible samples first so every cohort shares exact bin boundaries. Click legend items to recompute shared edges and 100% shares live."
        code={`<ChartProvider theme="${theme}" tooltipMode="x">
  <ChartCanvas height={300}>
    <XAxis label="Score Distribution" />
    <YAxis label="${stackNorm === 'percent' ? 'Cohort Share (%)' : 'Combined Frequency'}" />
    <HistogramSeries id="h-a" name="Cohort A (μ=48)" values={dists.a} binMethod="count" binCount={28} stackGroup="dist" stackNormalize="${stackNorm}" />
    <HistogramSeries id="h-b" name="Cohort B (μ=64)" values={dists.b} binMethod="count" binCount={28} stackGroup="dist" stackNormalize="${stackNorm}" />
    <HistogramSeries id="h-c" name="Cohort C (μ=82)" values={dists.c} binMethod="count" binCount={28} stackGroup="dist" stackNormalize="${stackNorm}" />
    <Tooltip />
  </ChartCanvas>
  <Legend />
</ChartProvider>`}
        controls={
          <div className="seg-group">
            <button type="button" className={`seg-btn ${stackNorm === 'none' ? 'active' : ''}`} onClick={() => setStackNorm('none')}>
              Count
            </button>
            <button type="button" className={`seg-btn ${stackNorm === 'percent' ? 'active' : ''}`} onClick={() => setStackNorm('percent')}>
              100% Share
            </button>
          </div>
        }
      >
        <ChartProvider theme={theme} tooltipMode="x">
          <div className="plot-surface">
            <ChartCanvas height={300}>
              <XAxis label="Score Distribution" />
              <YAxis label={stackNorm === 'percent' ? 'Cohort Share (%)' : 'Combined Frequency'} />
              <HistogramSeries id="h-a" name="Cohort A (μ=48)" values={dists.a} binMethod="count" binCount={28} stackGroup="dist" stackNormalize={stackNorm} />
              <HistogramSeries id="h-b" name="Cohort B (μ=64)" values={dists.b} binMethod="count" binCount={28} stackGroup="dist" stackNormalize={stackNorm} />
              <HistogramSeries id="h-c" name="Cohort C (μ=82)" values={dists.c} binMethod="count" binCount={28} stackGroup="dist" stackNormalize={stackNorm} />
              <Tooltip />
            </ChartCanvas>
          </div>
          <Legend />
        </ChartProvider>
      </DocExample>

      <DocExample
        id="hist-prebinned"
        kicker="Server-Aggregated Bins"
        title="Pre-Binned Histogram Input (Uniform & Variable Bin Widths)"
        description="Feed server-computed bins ({ x0, x1, count }[]) directly via the bins prop — skipping client binning while preserving exact [x0, x1] bar geometry, variable bin widths, density/probability normalization, and Slate's built-in histogram tooltip."
        code={`<HistogramSeries
  id="server-hist"
  name="Measurement Distribution (Pre-Binned)"
  bins={[
    { x0: 0, x1: 10, count: 14 },
    { x0: 10, x1: 20, count: 42 },
    { x0: 50, x1: 65, count: 78 },  // variable bin widths supported natively!
    { x0: 65, x1: 85, count: 31 },
    { x0: 85, x1: 110, count: 9 },
  ]}
  normalization="${preNorm}"
  dataLabels
/>`}
        controls={
          <div className="seg-group">
            {(['count', 'probability', 'density'] as HistogramNormalization[]).map((n) => (
              <button key={n} type="button" className={`seg-btn ${preNorm === n ? 'active' : ''}`} onClick={() => setPreNorm(n)}>
                {n}
              </button>
            ))}
          </div>
        }
      >
        <ChartProvider theme={theme} tooltipMode="nearest">
          <div className="plot-surface">
            <ChartCanvas height={260}>
              <XAxis label="Measurement Bucket (units)" />
              <YAxis label={preNorm === 'density' ? 'Density' : preNorm === 'probability' ? 'Probability' : 'Count'} />
              <HistogramSeries
                id="server-hist"
                name="Measurement Distribution (Pre-Binned)"
                bins={serverBins}
                normalization={preNorm}
                dataLabels
              />
              <Tooltip />
            </ChartCanvas>
          </div>
        </ChartProvider>
      </DocExample>

      <section id="hist-api" className="doc-section">
        <ApiTable title="HistogramSeries Props" rows={HIST_API_ROWS} />
      </section>
    </DocPage>
  );
}
