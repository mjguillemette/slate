import { useMemo, useState } from 'react';
import {
  ChartCanvas,
  ChartProvider,
  ChartToolbar,
  Legend,
  Tooltip,
  useChartMetrics,
  type RendererMode,
} from '@mjguillemette/slate';
import {
  generateHighFreqTimeSeries,
  generateMassiveLineSeries,
  generateMassiveScatter,
} from '../../data/generators';
import { Callout, CodeBlock, DocPage } from '../components';
import type { PageId } from '../navigation';

type StressPreset = '1k-lines' | '10k-lines' | '25k-lines' | '250k-scatter' | '500k-timeseries';

function MetricsHud() {
  const m = useChartMetrics();
  return (
    <div className="hud-strip">
      <div className="hud-cell">
        <span className="hud-label">Backend</span>
        <span className={`hud-val ${m.activeRenderer === 'canvas' ? 'tag-canvas' : 'tag-gpu'}`}>
          {m.activeRenderer.toUpperCase()}
        </span>
      </div>
      <div className="hud-cell">
        <span className="hud-label">Frame</span>
        <span className="hud-val">{m.lastFrameMs.toFixed(2)} ms</span>
      </div>
      <div className="hud-cell">
        <span className="hud-label">Hit-Test</span>
        <span className="hud-val">{m.hitTestMs.toFixed(2)} ms</span>
      </div>
      <div className="hud-cell">
        <span className="hud-label">Compile</span>
        <span className="hud-val">{m.compileMs.toFixed(1)} ms</span>
      </div>
      <div className="hud-cell">
        <span className="hud-label">Series</span>
        <span className="hud-val">
          {m.visibleSeries.toLocaleString()} / {m.totalSeries.toLocaleString()}
        </span>
      </div>
      <div className="hud-cell">
        <span className="hud-label">Total Points</span>
        <span className="hud-val">{m.totalPoints.toLocaleString()}</span>
      </div>
      <div className="hud-cell">
        <span className="hud-label">Drawn Verts</span>
        <span className="hud-val">{m.drawnPoints.toLocaleString()}</span>
      </div>
    </div>
  );
}

export function PerformanceStressPage({
  theme,
  onNavigate,
}: {
  theme: 'light' | 'dark';
  onNavigate: (id: PageId) => void;
}) {
  const [preset, setPreset] = useState<StressPreset>('10k-lines');
  const [renderer, setRenderer] = useState<RendererMode>('auto');

  const { series, isTime } = useMemo(() => {
    switch (preset) {
      case '1k-lines':
        return { series: generateMassiveLineSeries(1_000, 100), isTime: false };
      case '10k-lines':
        return { series: generateMassiveLineSeries(10_000, 100), isTime: false };
      case '25k-lines':
        return { series: generateMassiveLineSeries(25_000, 50), isTime: false };
      case '250k-scatter':
        return { series: generateMassiveScatter(250_000, 5), isTime: false };
      case '500k-timeseries':
        return { series: generateHighFreqTimeSeries(500_000), isTime: true };
    }
  }, [preset]);

  const presets: Array<{ id: StressPreset; label: string }> = [
    { id: '1k-lines', label: '1,000 Series (100k)' },
    { id: '10k-lines', label: '10,000 Series (1M)' },
    { id: '25k-lines', label: '25,000 Series (1.25M)' },
    { id: '250k-scatter', label: '250k Scatter (SDF)' },
    { id: '500k-timeseries', label: '500k Time Series (M4)' },
  ];

  return (
    <DocPage pageId="performance/stress-lab" onNavigate={onNavigate}>
      <section id="perf-lab" className="doc-section">
        <div className="doc-example">
          <div className="doc-example-head">
            <div className="doc-example-meta">
              <div className="figure-kicker">Interactive GPU Stress Lab</div>
              <h3 className="doc-example-title">10,000–25,000 Series &amp; 1M+ Vertices Live Benchmark</h3>
              <p className="doc-example-desc">
                Hover any row in the virtualized 10k-series legend on the right to see sub-millisecond GPU style-texture dimming, pan &amp; zoom at 60 FPS, or force Canvas 2D vs. WebGL2 to compare frame timings directly.
              </p>
            </div>
            <div className="control-group">
              <span className="control-label">Renderer</span>
              <div className="seg-group">
                {(['auto', 'webgl', 'canvas'] as RendererMode[]).map((r) => (
                  <button key={r} type="button" className={`seg-btn ${renderer === r ? 'active' : ''}`} onClick={() => setRenderer(r)}>
                    {r === 'auto' ? 'Auto' : r === 'webgl' ? 'WebGL2' : 'Canvas 2D'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="doc-example-controls">
            <div className="seg-group" style={{ flexWrap: 'wrap' }}>
              {presets.map((p) => (
                <button key={p.id} type="button" className={`seg-btn ${preset === p.id ? 'active' : ''}`} onClick={() => setPreset(p.id)}>
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="doc-example-stage">
            <ChartProvider
              key={preset}
              series={series}
              renderer={renderer}
              theme={theme}
              tooltipMode="nearest"
              dimOpacity={0.05}
              xAxis={isTime ? { type: 'time', timezone: 'utc', label: 'UTC Timestamp' } : { label: 'Sample Index' }}
              yAxis={{ label: 'Value' }}
              title={`Slate Benchmark — ${preset}`}
            >
              <MetricsHud />
              <ChartToolbar exportFilename={`slate-stress-${preset}`} />

              <div className="stress-layout">
                <div className="plot-surface">
                  <ChartCanvas height={420}>
                    <Tooltip />
                  </ChartCanvas>
                </div>

                <aside className="legend-rail">
                  <div className="figure-kicker">
                    Virtualized Key · Hover to Highlight · Dbl-Click Solo
                  </div>
                  <Legend orientation="vertical" searchable maxHeight={385} showCounts />
                </aside>
              </div>
            </ChartProvider>
          </div>
        </div>
      </section>

      <section id="perf-pipeline" className="doc-section">
        <h2 className="doc-h2">4-Layer Hybrid Pipeline &amp; Routing</h2>
        <p className="doc-p">
          Slate composites four synchronized, exact-device-pixel canvases so pointer movement never triggers data redraws:
        </p>
        <ul className="doc-list">
          <li><strong>Layer 0 (Background Canvas 2D)</strong> — Paper/plot fill, reference bands, DPR-snapped 1-device-pixel gridlines, and <code>beforeData</code> plugins.</li>
          <li><strong>Layer 1 (WebGL2 GPU)</strong> — Single-draw-call <code>0xFFFFFFFF</code> primitive-restart line strips, instanced Signed-Distance-Field (SDF) scatter shapes, Float64→Float32 origin rebasing (zero timestamp jitter even at millisecond zoom!), and a <code>1024×N</code> RGBA style texture for instant 0.05 ms hover dimming &amp; visibility toggling.</li>
          <li><strong>Layer 2 (Data &amp; Axes Canvas 2D)</strong> — Crisp monotone/step lines, stacked areas, bars, histograms, box plots, data labels, <code>afterData</code> plugins, foreground annotations, and axes.</li>
          <li><strong>Layer 3 (Interaction Overlay Canvas 2D)</strong> — Ultra-fast (&lt; 0.3 ms) crosshairs, axis readout pills, hovered series highlight halos, point selections, and drag marquee/brush rectangles.</li>
        </ul>
      </section>

      <section id="perf-checklist" className="doc-section">
        <h2 className="doc-h2">High-Scale Optimization Checklist</h2>
        <Callout kind="tip" title="Scaling Past 1,000 Series or 100,000 Points">
          Use the direct <code>series=&#123;...&#125;</code> prop with columnar <code>Float64Array</code> buffers, keep <code>renderer=&quot;auto&quot;</code>, keep <code>decimation=&quot;m4&quot;</code> for monotonic lines, and share a single <code>xs: Float64Array</code> across aligned series to cut memory usage in half.
        </Callout>
        <CodeBlock
          title="10,000-Series Zero-Fiber Pattern"
          code={`const sharedX = new Float64Array(100);
const series = Array.from({ length: 10_000 }, (_, i) => ({
  id: \`s-\${i}\`,
  type: 'line' as const,
  opacity: 0.25,
  data: { x: sharedX, y: makeValues(i) },
}));

<Chart series={series} renderer="auto" dimOpacity={0.05} height={460}>
  <Tooltip />
</Chart>`}
        />
      </section>
    </DocPage>
  );
}
