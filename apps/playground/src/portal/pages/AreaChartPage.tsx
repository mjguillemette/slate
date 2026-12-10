import { useMemo, useState } from 'react';
import {
  AreaSeries,
  ChartCanvas,
  ChartProvider,
  ChartToolbar,
  Legend,
  LineSeries,
  Tooltip,
  XAxis,
  YAxis,
  type CurveType,
  type StackNormalize,
} from '@mjguillemette/slate';
import { ApiTable, DocExample, DocPage, type ApiRow } from '../components';
import type { PageId } from '../navigation';

const AREA_API_ROWS: readonly ApiRow[] = [
  { name: 'data', type: 'SeriesDataInput', required: true, description: 'Series points (objects, tuples, or columnar Float64Arrays; supports per-point y0 lower contour).' },
  { name: 'stackGroup', type: 'string', defaultValue: 'undefined', description: 'Group ID for cumulative vertical stacking across sibling AreaSeries.' },
  { name: 'stackNormalize', type: "'none' | 'percent'", defaultValue: "'none'", description: 'Normalize each stack slice to 0–100% proportional composition.' },
  { name: 'fillOpacity', type: 'number', defaultValue: '0.25', description: 'Base fill alpha for flat fills or default vertical gradients.' },
  { name: 'gradient', type: 'boolean | { fromOpacity?, toOpacity?, fromColor?, toColor? }', defaultValue: 'true (false for y0 range bands)', description: 'Vertical linear fill gradient; range-area envelopes using y0 automatically default to a crisp flat fill.' },
  { name: 'strokeEdge', type: "'top' | 'both' | 'none'", defaultValue: "'top' ('none' for y0 range bands)", description: 'Controls which contour edge is stroked when lineWidth > 0: top only, both upper & lower boundaries, or fill-only band.' },
  { name: 'baseline', type: "'zero' | 'min' | number", defaultValue: "'zero'", description: 'Baseline reference when unstacked (zero line, plot bottom, or explicit numeric threshold).' },
  { name: 'curve', type: 'CurveType', defaultValue: "'linear'", description: 'Curve interpolation applied consistently to both upper and lower stack/range seams.' },
  { name: 'lineWidth', type: 'number', defaultValue: '2 (0 for y0 range bands)', description: 'Contour stroke width (automatically defaults to 0 on y0 min–max envelope bands).' },
  { name: 'showPoints', type: 'boolean', defaultValue: 'false', description: 'Render point markers along the upper contour.' },
  { name: 'pointShape', type: 'ScatterShape', defaultValue: "'circle'", description: 'Marker shape when showPoints is enabled.' },
  { name: 'pointFillColor / pointStrokeColor', type: 'string', defaultValue: 'undefined', description: 'Custom marker fill and stroke colors for hollow rings.' },
  { name: 'dataLabels', type: 'boolean | DataLabelConfig', defaultValue: 'false', description: 'Render formatted data values above each visible area vertex.' },
];

export function AreaChartPage({
  theme,
  onNavigate,
}: {
  theme: 'light' | 'dark';
  onNavigate: (id: PageId) => void;
}) {
  const isDark = theme === 'dark';
  const [norm, setNorm] = useState<StackNormalize>('none');
  const [curve, setCurve] = useState<CurveType>('monotone');
  const [useGradient, setUseGradient] = useState(false);
  const [baseline, setBaseline] = useState<'zero' | 'min' | number>(25);
  const [bandEdge, setBandEdge] = useState<'none' | 'both' | 'top'>('none');

  const rangeEnvelope = useMemo(() => {
    const band: Array<{ x: number; y: number; y0: number }> = [];
    const mean: Array<{ x: number; y: number }> = [];
    for (let i = 0; i <= 30; i++) {
      const m = 52 + Math.sin(i * 0.25) * 14 + i * 0.45;
      const spread = 8 + Math.cos(i * 0.18) * 3.5;
      band.push({ x: i, y0: Number((m - spread).toFixed(1)), y: Number((m + spread).toFixed(1)) });
      mean.push({ x: i, y: Number(m.toFixed(1)) });
    }
    return { band, mean };
  }, []);

  const areaData = useMemo(() => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const web = [18, 22, 26, 29, 34, 38, 42, 46, 44, 51, 56, 62];
    const ios = [12, 14, 16, 19, 21, 25, 29, 31, 33, 37, 40, 44];
    const android = [9, 10, 11, 13, 15, 16, 19, 21, 23, 25, 29, 33];
    return {
      months,
      web: months.map((m, i) => ({ x: m, y: web[i] })),
      ios: months.map((m, i) => ({ x: m, y: ios[i] })),
      android: months.map((m, i) => ({ x: m, y: android[i] })),
    };
  }, []);

  const baselineData = useMemo(
    () =>
      Array.from({ length: 18 }, (_, i) => ({
        x: i + 1,
        y: Number((25 + Math.sin(i * 0.45) * 16 + Math.cos(i * 0.2) * 5).toFixed(1)),
      })),
    []
  );

  const stackedCode = `<ChartProvider theme="${theme}" tooltipMode="x">
  <ChartCanvas height={300}>
    <XAxis type="band" categories={months} />
    <YAxis label="${norm === 'percent' ? 'Share (%)' : 'Active Users (k)'}" />
    <AreaSeries id="web" name="Web App" data={web} stackGroup="mau" stackNormalize="${norm}" curve="${curve}" fillOpacity={0.28} gradient={${useGradient}} />
    <AreaSeries id="ios" name="iOS" data={ios} stackGroup="mau" stackNormalize="${norm}" curve="${curve}" fillOpacity={0.28} gradient={${useGradient}} />
    <AreaSeries id="android" name="Android" data={android} stackGroup="mau" stackNormalize="${norm}" curve="${curve}" fillOpacity={0.28} gradient={${useGradient}} />
    <Tooltip showTotal={${norm === 'none'}} />
  </ChartCanvas>
  <Legend showHoverValues />
</ChartProvider>`;

  return (
    <DocPage pageId="charts/area" onNavigate={onNavigate}>
      <DocExample
        id="area-stacked"
        kicker="Composition Area"
        title="Stacked Volume & 100% Normalized Share"
        description="Toggle any series in the legend to immediately recompute cumulative stacks and 100% proportions. Lower stack seams invert step curves automatically for zero visual gaps."
        code={stackedCode}
        controls={
          <>
            <div className="control-group">
              <span className="control-label">Stack Mode</span>
              <div className="seg-group">
                <button type="button" className={`seg-btn ${norm === 'none' ? 'active' : ''}`} onClick={() => setNorm('none')}>
                  Volume
                </button>
                <button type="button" className={`seg-btn ${norm === 'percent' ? 'active' : ''}`} onClick={() => setNorm('percent')}>
                  100% Share
                </button>
              </div>
            </div>
            <div className="control-group">
              <span className="control-label">Curve</span>
              <div className="seg-group">
                {(['monotone', 'linear', 'step-after'] as CurveType[]).map((c) => (
                  <button key={c} type="button" className={`seg-btn ${curve === c ? 'active' : ''}`} onClick={() => setCurve(c)}>
                    {c}
                  </button>
                ))}
              </div>
            </div>
            <button type="button" className={`seg-btn standalone-btn ${useGradient ? 'active' : ''}`} onClick={() => setUseGradient((v) => !v)}>
              {useGradient ? 'Gradient Fill' : 'Flat Editorial Fill'}
            </button>
          </>
        }
      >
        <ChartProvider theme={theme} tooltipMode="x">
          <ChartToolbar exportFilename="slate-stacked-area" exportOptions={{ title: 'Stacked Area Chart' }} showModeToggle={false} />
          <div className="plot-surface">
            <ChartCanvas height={300}>
              <XAxis type="band" categories={areaData.months} />
              <YAxis label={norm === 'percent' ? 'Share (%)' : 'Active Users (k)'} />
              <AreaSeries id="web" name="Web App" data={areaData.web} stackGroup="mau" stackNormalize={norm} curve={curve} fillOpacity={0.28} gradient={useGradient} />
              <AreaSeries id="ios" name="iOS" data={areaData.ios} stackGroup="mau" stackNormalize={norm} curve={curve} fillOpacity={0.28} gradient={useGradient} />
              <AreaSeries id="android" name="Android" data={areaData.android} stackGroup="mau" stackNormalize={norm} curve={curve} fillOpacity={0.28} gradient={useGradient} />
              <Tooltip showTotal={norm === 'none'} />
            </ChartCanvas>
          </div>
          <Legend showHoverValues />
        </ChartProvider>
      </DocExample>

      <DocExample
        id="area-gradient"
        kicker="Custom Baselines & Gradients"
        title="Numeric Baseline & Custom Two-Tone Gradient Object"
        description="Anchor the area fill to zero, the bottom of the plot, or an explicit target threshold (such as 25°C) with custom gradient color stops and hollow diamond markers."
        code={`<AreaSeries
  id="temp"
  name="Sensor Temperature"
  data={series}
  baseline={${typeof baseline === 'number' ? baseline : `'${baseline}'`}}
  curve="monotone"
  gradient={{
    fromColor: '${isDark ? '#5c9ce6' : '#1d5fa7'}',
    toColor: '${isDark ? '#3fb88b' : '#1b7f5c'}',
    fromOpacity: 0.42,
    toOpacity: 0.04,
  }}
  showPoints
  pointShape="diamond"
  pointFillColor="${isDark ? '#111317' : '#fbfbfa'}"
  pointStrokeColor="${isDark ? '#5c9ce6' : '#1d5fa7'}"
/>`}
        controls={
          <div className="control-group">
            <span className="control-label">Baseline</span>
            <div className="seg-group">
              <button type="button" className={`seg-btn ${baseline === 'zero' ? 'active' : ''}`} onClick={() => setBaseline('zero')}>
                &apos;zero&apos;
              </button>
              <button type="button" className={`seg-btn ${baseline === 'min' ? 'active' : ''}`} onClick={() => setBaseline('min')}>
                &apos;min&apos;
              </button>
              <button type="button" className={`seg-btn ${baseline === 25 ? 'active' : ''}`} onClick={() => setBaseline(25)}>
                25 (Threshold)
              </button>
            </div>
          </div>
        }
      >
        <ChartProvider theme={theme} tooltipMode="nearest">
          <div className="plot-surface">
            <ChartCanvas height={250}>
              <XAxis label="Hour" />
              <YAxis label="Temperature (°C)" tickFormat={(v) => `${v}°`} />
              <AreaSeries
                id="temp"
                name="Sensor Temperature"
                data={baselineData}
                baseline={baseline}
                curve="monotone"
                gradient={{
                  fromColor: isDark ? '#5c9ce6' : '#1d5fa7',
                  toColor: isDark ? '#3fb88b' : '#1b7f5c',
                  fromOpacity: 0.42,
                  toOpacity: 0.04,
                }}
                showPoints
                pointShape="diamond"
                pointRadius={3.5}
                pointFillColor={isDark ? '#111317' : '#fbfbfa'}
                pointStrokeColor={isDark ? '#5c9ce6' : '#1d5fa7'}
              />
              <Tooltip />
            </ChartCanvas>
          </div>
        </ChartProvider>
      </DocExample>

      <DocExample
        id="area-range-band"
        kicker="Range-Area Envelopes (y0..y)"
        title="Zero-Boilerplate Min–Max Range Band + Mean Overlay"
        description="Whenever an AreaSeries includes lower-bound y0 values, Slate automatically switches to range-envelope defaults (flat uniform fill, borderless edges) — or set strokeEdge='both' to outline both upper and lower boundaries."
        code={`<ChartProvider theme="${theme}" tooltipMode="x">
  <ChartCanvas height={250}>
    <XAxis label="Sweep Step" />
    <YAxis label="Measured Value" />
    <AreaSeries
      id="envelope"
      name="Min–Max Envelope"
      data={band} // { x, y0, y }
      curve="natural"
      fillOpacity={0.22}${bandEdge !== 'none' ? `\n      lineWidth={1.2}\n      strokeEdge="${bandEdge}"` : ''}
    />
    <LineSeries id="mean" name="Mean Trace" data={mean} curve="natural" lineWidth={2.2} />
    <Tooltip />
  </ChartCanvas>
  <Legend showHoverValues />
</ChartProvider>`}
        controls={
          <div className="control-group">
            <span className="control-label">strokeEdge</span>
            <div className="seg-group">
              {(['none', 'both', 'top'] as const).map((e) => (
                <button key={e} type="button" className={`seg-btn ${bandEdge === e ? 'active' : ''}`} onClick={() => setBandEdge(e)}>
                  {e}
                </button>
              ))}
            </div>
          </div>
        }
      >
        <ChartProvider theme={theme} tooltipMode="x">
          <div className="plot-surface">
            <ChartCanvas height={250}>
              <XAxis label="Sweep Step" />
              <YAxis label="Measured Value" />
              <AreaSeries
                id="envelope"
                name="Min–Max Envelope"
                data={rangeEnvelope.band}
                curve="natural"
                fillOpacity={0.22}
                lineWidth={bandEdge === 'none' ? 0 : 1.2}
                strokeEdge={bandEdge}
              />
              <LineSeries id="mean" name="Mean Trace" data={rangeEnvelope.mean} curve="natural" lineWidth={2.2} />
              <Tooltip />
            </ChartCanvas>
          </div>
          <Legend showHoverValues />
        </ChartProvider>
      </DocExample>

      <section id="area-api" className="doc-section">
        <ApiTable title="AreaSeries Props" rows={AREA_API_ROWS} />
      </section>
    </DocPage>
  );
}
