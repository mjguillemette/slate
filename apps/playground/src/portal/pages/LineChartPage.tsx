import { useMemo, useState } from 'react';
import {
  ChartCanvas,
  ChartProvider,
  ChartToolbar,
  ContextMenu,
  Legend,
  LineSeries,
  ReferenceBand,
  ReferenceLine,
  Tooltip,
  XAxis,
  YAxis,
  type CurveType,
  type ScatterShape,
  type SmoothMethod,
} from '@mjguillemette/slate';
import { ApiTable, Callout, DocExample, DocPage, type ApiRow } from '../components';
import type { PageId } from '../navigation';

const LINE_API_ROWS: readonly ApiRow[] = [
  { name: 'id', type: 'string', defaultValue: 'auto', description: 'Unique series identifier (auto-generated via useId() in JSX mode).' },
  { name: 'name', type: 'string', defaultValue: 'id', description: 'Display name shown in Legend, Tooltip, and CSV headers.' },
  { name: 'data', type: 'SeriesDataInput', required: true, description: 'Object array { x, y }, tuples [x, y], or columnar { x: Float64Array, y: Float64Array }.' },
  { name: 'curve', type: "'linear' | 'monotone' | 'natural' | 'catmull-rom' | 'cardinal' | 'basis' | 'step-before' | 'step-after' | 'step-mid'", defaultValue: "'linear'", description: 'Spline / step interpolation: Fritsch-Carlson monotone, O(n) C² natural cubic, centripetal Catmull-Rom, cardinal, convex-hull basis B-spline, or step modes.' },
  { name: 'curveTension', type: 'number', defaultValue: '0.5', description: 'Tension [0..1] for cardinal splines or alpha parameterization for catmull-rom splines.' },
  { name: 'smooth', type: 'boolean | SmoothConfig', defaultValue: 'false', description: 'Apply signal smoothing (Savitzky-Golay, Gaussian kernel, LOESS, SMA, or EMA) with optional raw ghost trace (showRaw: true).' },
  { name: 'lineWidth', type: 'number', defaultValue: '2', description: 'Stroke thickness in CSS pixels.' },
  { name: 'lineDash', type: 'readonly number[]', defaultValue: 'undefined', description: 'Canvas dash array such as [5, 3] or [2, 2].' },
  { name: 'connectNulls', type: 'boolean', defaultValue: 'false', description: 'Bridge across null/NaN gaps instead of splitting into disjoint segments.' },
  { name: 'showPoints', type: 'boolean', defaultValue: 'false', description: 'Render point markers at each visible datum (up to 4,000 visible points).' },
  { name: 'pointRadius', type: 'number', defaultValue: '3', description: 'Marker radius in CSS pixels when showPoints is enabled.' },
  { name: 'pointShape', type: "'circle' | 'square' | 'triangle' | 'diamond' | 'cross'", defaultValue: "'circle'", description: 'Marker geometry for point overlays.' },
  { name: 'pointFillColor', type: 'string', defaultValue: 'series color', description: 'Override marker interior fill (set to theme background for hollow editorial rings).' },
  { name: 'pointStrokeColor', type: 'string', defaultValue: 'undefined', description: 'Outline stroke color around line markers.' },
  { name: 'pointStrokeWidth', type: 'number', defaultValue: '1.5', description: 'Outline stroke thickness in px when pointStrokeColor is set.' },
  { name: 'dataLabels', type: 'boolean | DataLabelConfig', defaultValue: 'false', description: 'Render direct endpoint labels (position: "end") or per-point value callouts.' },
  { name: 'itemStyler', type: '(ctx: ItemStylerContext) => ItemStyleOverride | void', defaultValue: 'undefined', description: 'Conditionally style individual point markers by value, index, or metadata.' },
  { name: 'valueFormatter', type: '(value: number, item?: HoverItem) => string', defaultValue: 'undefined', description: 'Custom value formatter applied in tooltips, data labels, and live legend values.' },
  { name: 'decimation', type: "'m4' | 'lttb' | 'none'", defaultValue: "'m4'", description: 'Automatic level-of-detail decimation for dense monotonic lines.' },
  { name: 'yAxisId', type: "'left' | 'right'", defaultValue: "'left'", description: 'Bind the series to the primary left or secondary right Y axis.' },
];

export function LineChartPage({
  theme,
  onNavigate,
}: {
  theme: 'light' | 'dark';
  onNavigate: (id: PageId) => void;
}) {
  const isDark = theme === 'dark';
  const [curve, setCurve] = useState<CurveType>('monotone');
  const [connectNulls, setConnectNulls] = useState(false);
  const [showPoints, setShowPoints] = useState(true);
  const [hollowMarkers, setHollowMarkers] = useState(true);
  const [pointShape, setPointShape] = useState<ScatterShape>('circle');
  const [showEndLabels, setShowEndLabels] = useState(true);
  const [stepMode, setStepMode] = useState<CurveType>('step-after');
  const [smoothMethod, setSmoothMethod] = useState<'none' | SmoothMethod>('savitzky-golay');
  const [smoothWindow, setSmoothWindow] = useState(9);
  const [showRawGhost, setShowRawGhost] = useState(true);
  const [smoothCurve, setSmoothCurve] = useState<CurveType>('natural');

  const noisySignal = useMemo(() => {
    const out: Array<{ x: number; y: number }> = [];
    for (let i = 0; i <= 72; i++) {
      const peak1 = 44 * Math.exp(-Math.pow((i - 22) / 5.5, 2));
      const peak2 = 28 * Math.exp(-Math.pow((i - 52) / 7.5, 2));
      const noise = Math.sin(i * 2.9) * 3.8 + Math.cos(i * 5.1) * 2.6 + Math.sin(i * 8.3) * 1.4;
      out.push({ x: i, y: Number((18 + peak1 + peak2 + noise).toFixed(2)) });
    }
    return out;
  }, []);

  const data = useMemo(() => {
    const primary: Array<{ x: number; y: number | null }> = [];
    const gapped: Array<{ x: number; y: number | null }> = [];
    const baseline: Array<{ x: number; y: number | null }> = [];
    for (let i = 0; i <= 32; i++) {
      primary.push({ x: i, y: Number((46 + Math.sin(i * 0.28) * 19 + i * 0.72).toFixed(1)) });
      gapped.push({
        x: i,
        y: i >= 13 && i <= 16 ? null : Number((34 + Math.cos(i * 0.24) * 15 + i * 0.52).toFixed(1)),
      });
      baseline.push({ x: i, y: Number((22 + Math.sin(i * 0.35 + 1.1) * 9 + i * 0.38).toFixed(1)) });
    }
    return { primary, gapped, baseline };
  }, []);

  const stepData = useMemo(
    () => [
      { x: 0, y: 12 },
      { x: 4, y: 12 },
      { x: 8, y: 24 },
      { x: 12, y: 24 },
      { x: 16, y: 18 },
      { x: 20, y: 36 },
      { x: 24, y: 36 },
      { x: 28, y: 42 },
    ],
    []
  );

  const paperBg = isDark ? '#111317' : '#fbfbfa';
  const primaryColor = isDark ? '#5c9ce6' : '#1d5fa7';

  const workbenchCode = `<ChartProvider theme="${theme}" tooltipMode="x" crosshair={{ x: true, y: true, labels: true }}>
  <ChartToolbar exportFilename="slate-line" />
  <ChartCanvas height={310}>
    <XAxis label="Training Epoch" />
    <YAxis label="Score (%)" tickFormat={(v) => \`\${v}%\`} />
    <ReferenceBand axis="x" from={12.5} to={16.5} label="Telemetry Outage" color="#c83e32" opacity={0.11} />
    <ReferenceLine axis="y" value={70} label="SLA Target (70%)" color="#1b7f5c" />
    <LineSeries
      id="model-v3"
      name="Model v3"
      data={data.primary}
      curve="${curve}"
      lineWidth={2.2}
      showPoints={${showPoints}}
      pointRadius={3.4}
      pointShape="${pointShape}"${
        hollowMarkers
          ? `\n      pointFillColor="${paperBg}"\n      pointStrokeColor="${primaryColor}"\n      pointStrokeWidth={1.8}`
          : ''
      }${
        showEndLabels
          ? `\n      dataLabels={{ position: 'end', formatter: ({ value }) => \`\${value}%\` }}`
          : ''
      }
    />
    <LineSeries
      id="model-v2"
      name="Model v2 (With Gap)"
      data={data.gapped}
      curve="${curve}"
      connectNulls={${connectNulls}}
      lineWidth={1.8}
    />
    <LineSeries
      id="baseline"
      name="Baseline (Dashed)"
      data={data.baseline}
      curve="${curve}"
      lineDash={[5, 3]}
      lineWidth={1.5}
    />
    <Tooltip />
  </ChartCanvas>
  <Legend showHoverValues />
</ChartProvider>`;

  return (
    <DocPage pageId="charts/line" onNavigate={onNavigate}>
      <DocExample
        id="line-interactive"
        kicker="Interactive Workbench"
        title="Multi-Series Line Chart with Curves, Gaps & Hollow Markers"
        description="Toggle interpolation curves, missing-value bridging, hollow ringed markers, marker shapes, and Tufte-style direct endpoint labels. All controls sync live to the TSX code pane."
        code={workbenchCode}
        controls={
          <>
            <div className="control-group">
              <span className="control-label">Curve</span>
              <div className="seg-group">
                {(['monotone', 'natural', 'catmull-rom', 'cardinal', 'basis', 'linear', 'step-after'] as CurveType[]).map((c) => (
                  <button key={c} type="button" className={`seg-btn ${curve === c ? 'active' : ''}`} onClick={() => setCurve(c)}>
                    {c}
                  </button>
                ))}
              </div>
            </div>
            <div className="control-group">
              <span className="control-label">Markers</span>
              <div className="seg-group">
                <button type="button" className={`seg-btn ${showPoints ? 'active' : ''}`} onClick={() => setShowPoints((v) => !v)}>
                  Show
                </button>
                <button type="button" className={`seg-btn ${hollowMarkers ? 'active' : ''}`} onClick={() => setHollowMarkers((v) => !v)}>
                  Hollow Ring
                </button>
              </div>
              <select className="select-input" value={pointShape} onChange={(e) => setPointShape(e.target.value as ScatterShape)}>
                <option value="circle">circle</option>
                <option value="square">square</option>
                <option value="diamond">diamond</option>
                <option value="triangle">triangle</option>
                <option value="cross">cross</option>
              </select>
            </div>
            <div className="seg-group">
              <button type="button" className={`seg-btn ${connectNulls ? 'active' : ''}`} onClick={() => setConnectNulls((v) => !v)}>
                connectNulls
              </button>
              <button type="button" className={`seg-btn ${showEndLabels ? 'active' : ''}`} onClick={() => setShowEndLabels((v) => !v)}>
                End Labels
              </button>
            </div>
          </>
        }
      >
        <ChartProvider
          theme={theme}
          tooltipMode="x"
          crosshair={{ x: true, y: true, labels: true }}
        >
          <ChartToolbar exportFilename="slate-line" exportOptions={{ title: 'Multi-Series Line Chart' }} />
          <div className="plot-surface">
            <ChartCanvas height={310}>
              <XAxis label="Training Epoch" />
              <YAxis label="Score (%)" tickFormat={(v) => `${v}%`} />
              <ReferenceBand
                axis="x"
                from={12.5}
                to={16.5}
                label="Telemetry Outage"
                color={isDark ? '#e86558' : '#c83e32'}
                opacity={0.11}
              />
              <ReferenceLine
                axis="y"
                value={70}
                label="SLA Target (70%)"
                color={isDark ? '#3fb88b' : '#1b7f5c'}
              />
              <LineSeries
                id="model-v3"
                name="Model v3"
                data={data.primary}
                curve={curve}
                lineWidth={2.2}
                showPoints={showPoints}
                pointRadius={3.4}
                pointShape={pointShape}
                pointFillColor={hollowMarkers ? paperBg : undefined}
                pointStrokeColor={hollowMarkers ? primaryColor : undefined}
                pointStrokeWidth={1.8}
                dataLabels={
                  showEndLabels
                    ? { position: 'end', formatter: ({ value }) => `${value}%` }
                    : false
                }
              />
              <LineSeries
                id="model-v2"
                name="Model v2 (With Gap)"
                data={data.gapped}
                curve={curve}
                connectNulls={connectNulls}
                lineWidth={1.8}
              />
              <LineSeries
                id="baseline"
                name="Baseline (Dashed)"
                data={data.baseline}
                curve={curve}
                lineDash={[5, 3]}
                lineWidth={1.5}
              />
              <Tooltip />
              <ContextMenu exportFilename="slate-line" />
            </ChartCanvas>
          </div>
          <Legend showHoverValues />
        </ChartProvider>
      </DocExample>

      <DocExample
        id="line-smoothing"
        kicker="Signal Smoothing & Spline Interpolation"
        title="Savitzky-Golay, Gaussian, LOESS & C² Cubic Splines"
        description="Pass smooth={{ method, window, showRaw }} directly to LineSeries or AreaSeries. Savitzky-Golay fits local quadratic/cubic polynomials that preserve sharp peak amplitudes far better than simple moving averages, while keeping the raw noisy trace optionally visible behind the filtered signal."
        code={`<LineSeries
  id="sensor"
  name="Measured Signal"
  data={noisySignal}
  curve="${smoothCurve}"${
    smoothMethod !== 'none'
      ? `\n  smooth={{ method: '${smoothMethod}', window: ${smoothWindow}, bandwidth: ${(smoothWindow / 36).toFixed(2)}, showRaw: ${showRawGhost} }}`
      : ''
  }
  lineWidth={2.2}
/>`}
        controls={
          <>
            <div className="control-group">
              <span className="control-label">Filter</span>
              <div className="seg-group">
                {(['none', 'savitzky-golay', 'gaussian', 'loess', 'ema'] as const).map((m) => (
                  <button key={m} type="button" className={`seg-btn ${smoothMethod === m ? 'active' : ''}`} onClick={() => setSmoothMethod(m)}>
                    {m}
                  </button>
                ))}
              </div>
            </div>
            <div className="control-group">
              <span className="control-label">Spline</span>
              <select className="select-input" value={smoothCurve} onChange={(e) => setSmoothCurve(e.target.value as CurveType)}>
                <option value="natural">natural (C² cubic)</option>
                <option value="catmull-rom">catmull-rom (centripetal)</option>
                <option value="monotone">monotone (Fritsch-Carlson)</option>
                <option value="cardinal">cardinal</option>
                <option value="basis">basis (B-spline)</option>
                <option value="linear">linear</option>
              </select>
            </div>
            {smoothMethod !== 'none' && (
              <>
                <div className="control-group">
                  <span className="control-label">Window: {smoothWindow}</span>
                  <input type="range" min={5} max={21} step={2} value={smoothWindow} onChange={(e) => setSmoothWindow(Number(e.target.value))} style={{ width: 84 }} />
                </div>
                <button type="button" className={`seg-btn standalone-btn ${showRawGhost ? 'active' : ''}`} onClick={() => setShowRawGhost((v) => !v)}>
                  Raw Ghost
                </button>
              </>
            )}
          </>
        }
      >
        <ChartProvider theme={theme} tooltipMode="nearest">
          <div className="plot-surface">
            <ChartCanvas height={270}>
              <XAxis label="Sample Index" />
              <YAxis label="Intensity (a.u.)" />
              <LineSeries
                id="noisy-signal"
                name={smoothMethod === 'none' ? 'Raw Signal' : `Smoothed (${smoothMethod})`}
                data={noisySignal}
                curve={smoothCurve}
                lineWidth={2.2}
                smooth={
                  smoothMethod === 'none'
                    ? false
                    : {
                        method: smoothMethod,
                        window: smoothWindow,
                        bandwidth: smoothMethod === 'gaussian' ? smoothWindow * 0.35 : smoothWindow / 36,
                        showRaw: showRawGhost,
                      }
                }
              />
              <Tooltip />
              <ContextMenu exportFilename="slate-smoothing" />
            </ChartCanvas>
          </div>
          <Legend showHoverValues />
        </ChartProvider>
      </DocExample>

      <section id="line-markers" className="doc-section">
        <h2 className="doc-h2">Hollow Markers &amp; Direct End Labels</h2>
        <p className="doc-p">
          Editorial data graphics often pair thin strokes with hollow ringed markers (setting <code>pointFillColor</code> to the paper background and <code>pointStrokeColor</code> to the ink color) and direct endpoint labels (<code>dataLabels=&#123;&#123; position: &apos;end&apos; &#125;&#125;</code>) so readers read terminal values directly off the line without scanning back to the Y axis.
        </p>
        <Callout kind="tip" title="Automatic Hybrid WebGL2 Routing">
          Monotone curves, step lines, dashes, point markers, and <code>dataLabels</code> render via DPR-snapped Canvas 2D. When you plot dense solid linear lines (e.g., 10,000 series or 500k points), Slate automatically routes them to WebGL2 with single-draw-call primitive restart and M4 peak-preserving decimation.
        </Callout>
      </section>

      <DocExample
        id="line-gaps"
        kicker="Discrete State Changes"
        title="Step Interpolation (step-before, step-after, step-mid)"
        description="Ideal for pricing tiers, autoscaler replica counts, interest rates, and state-machine telemetry where values hold constant between discrete transitions."
        code={`<Chart height={230} tooltipMode="x">
  <XAxis label="Hour" />
  <YAxis label="Replicas" />
  <LineSeries
    id="replicas"
    name="Active Pods"
    data={stepData}
    curve="${stepMode}"
    lineWidth={2.2}
    showPoints
    dataLabels={{ position: 'top' }}
  />
  <Tooltip />
</Chart>`}
        controls={
          <div className="seg-group">
            {(['step-after', 'step-before', 'step-mid'] as CurveType[]).map((m) => (
              <button key={m} type="button" className={`seg-btn ${stepMode === m ? 'active' : ''}`} onClick={() => setStepMode(m)}>
                {m}
              </button>
            ))}
          </div>
        }
      >
        <ChartProvider theme={theme} tooltipMode="x">
          <div className="plot-surface">
            <ChartCanvas height={230}>
              <XAxis label="Hour" />
              <YAxis label="Replicas" />
              <LineSeries
                id="replicas"
                name="Active Pods"
                data={stepData}
                curve={stepMode}
                lineWidth={2.2}
                showPoints
                dataLabels={{ position: 'top' }}
              />
              <Tooltip />
            </ChartCanvas>
          </div>
        </ChartProvider>
      </DocExample>

      <section id="line-api" className="doc-section">
        <ApiTable title="LineSeries Props" rows={LINE_API_ROWS} />
      </section>
    </DocPage>
  );
}
