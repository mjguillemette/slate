import { useEffect, useMemo, useState } from 'react';
import {
  AreaSeries,
  ChartCanvas,
  ChartProvider,
  ChartToolbar,
  ContextMenu,
  Legend,
  LineSeries,
  ReferenceBand,
  ReferenceLine,
  THEMES,
  Tooltip,
  XAxis,
  YAxis,
  createMovingAveragePlugin,
  type BuiltinThemeName,
} from '@mjguillemette/slate';
import { Callout, DocExample, DocPage } from '../components';
import { DOC_PAGES, type PageId } from '../navigation';

export function OverviewPage({
  theme,
  onNavigate,
}: {
  theme: 'light' | 'dark';
  onNavigate: (id: PageId) => void;
}) {
  const [themeOverride, setThemeOverride] = useState<BuiltinThemeName | null>(null);
  const [showCrossLabels, setShowCrossLabels] = useState(true);
  const [showEma, setShowEma] = useState(true);
  const [showCanvasTitle, setShowCanvasTitle] = useState(false);

  useEffect(() => {
    setThemeOverride(null);
  }, [theme]);

  const activeTheme = themeOverride ?? theme;

  const data = useMemo(() => {
    const rev: Array<{ x: number; y: number }> = [];
    const target: Array<{ x: number; y: number }> = [];
    for (let i = 0; i <= 40; i++) {
      rev.push({
        x: i,
        y: Number((48 + i * 1.15 + Math.sin(i * 0.28) * 14 + Math.cos(i * 0.13) * 6).toFixed(1)),
      });
      target.push({
        x: i,
        y: Number((36 + i * 0.92 + Math.cos(i * 0.21) * 9).toFixed(1)),
      });
    }
    return { rev, target };
  }, []);

  const emaColor = THEMES[activeTheme].palette[2];

  const plugins = useMemo(
    () =>
      showEma
        ? [
            createMovingAveragePlugin({
              seriesId: 'primary',
              window: 7,
              method: 'ema',
              color: emaColor,
              lineDash: [4, 3],
              label: 'EMA(7)',
            }),
          ]
        : [],
    [showEma, emaColor]
  );

  const code = `import {
  ChartProvider, ChartCanvas, ChartToolbar, XAxis, YAxis,
  AreaSeries, LineSeries, ReferenceBand, ReferenceLine,
  Tooltip, ContextMenu, Legend, createMovingAveragePlugin,
} from '@mjguillemette/slate';

export function TelemetryOverview({ data }) {
  return (
    <ChartProvider
      theme="${activeTheme}"${showCanvasTitle ? `\n      title="Quarterly Revenue Throughput"\n      subtitle="Sprint weeks 0–40 · right-click canvas for ContextMenu"` : ''}
      tooltipMode="x"
      crosshair={{ x: true, y: ${showCrossLabels}, labels: ${showCrossLabels} }}
      plugins={${showEma ? `[createMovingAveragePlugin({ seriesId: 'primary', window: 7, method: 'ema', color: '${emaColor}', lineDash: [4, 3], label: 'EMA(7)' })]` : '[]'}}
    >
      <ChartToolbar exportFilename="slate-overview" />
      <ChartCanvas height={310}>
        <XAxis label="Sprint Week" />
        <YAxis label="Throughput ($k)" tickFormat={(v) => \`$\${v}k\`} domainPadding={0.12} />
        <ReferenceBand axis="x" from={18} to={23} label="Peak Launch" opacity={0.11} />
        <ReferenceLine axis="y" value={85} label="Target $85k" labelPosition="start" />
        <AreaSeries id="baseline" name="Committed ARR" data={data.target} curve="monotone" fillOpacity={0.18} />
        <LineSeries id="primary" name="Net Revenue" data={data.rev} curve="monotone" lineWidth={2.2} dataLabels={{ position: 'end', formatter: ({ value }) => \`$\${value}k\` }} />
        <Tooltip showTotal />
        <ContextMenu exportFilename="slate-overview" />
      </ChartCanvas>
      <Legend showHoverValues />
    </ChartProvider>
  );
}`;

  const chartPages = DOC_PAGES.filter((p) => p.group === 'Chart Types');

  return (
    <DocPage pageId="overview" onNavigate={onNavigate}>
      <div className="hero-metrics">
        <div className="hero-metric-cell">
          <span className="hero-metric-num">0</span>
          <span className="hero-metric-lbl">Runtime Dependencies</span>
        </div>
        <div className="hero-metric-cell">
          <span className="hero-metric-num">25,000+</span>
          <span className="hero-metric-lbl">GPU-Accelerated Series</span>
        </div>
        <div className="hero-metric-cell">
          <span className="hero-metric-num">8</span>
          <span className="hero-metric-lbl">Chart Families + Combos</span>
        </div>
        <div className="hero-metric-cell">
          <span className="hero-metric-num">6</span>
          <span className="hero-metric-lbl">Built-In Editorial Themes</span>
        </div>
      </div>

      <DocExample
        id="quick-demo"
        kicker="Interactive Live Showcase"
        title="Editorial Clarity Meets High-Throughput Architecture"
        description="Hover for synchronized crosshair axis badges and live legend values; drag to pan, scroll to zoom, or right-click anywhere on the plot for Slate's context menu."
        code={code}
        controls={
          <>
            <div className="control-group">
              <span className="control-label">Theme</span>
              <div className="seg-group">
                {(['light', 'dark', 'financial', 'blueprint', 'warm', 'high-contrast'] as BuiltinThemeName[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    className={`seg-btn ${activeTheme === t ? 'active' : ''}`}
                    onClick={() => setThemeOverride(t)}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
            <div className="seg-group">
              <button
                type="button"
                className={`seg-btn ${showCrossLabels ? 'active' : ''}`}
                onClick={() => setShowCrossLabels((v) => !v)}
              >
                Axis Crosshair Badges
              </button>
              <button
                type="button"
                className={`seg-btn ${showEma ? 'active' : ''}`}
                onClick={() => setShowEma((v) => !v)}
              >
                EMA(7) Plugin
              </button>
              <button
                type="button"
                className={`seg-btn ${showCanvasTitle ? 'active' : ''}`}
                onClick={() => setShowCanvasTitle((v) => !v)}
              >
                Live Title
              </button>
            </div>
          </>
        }
      >
        <ChartProvider
          theme={activeTheme}
          tooltipMode="x"
          crosshair={{ x: true, y: showCrossLabels, labels: showCrossLabels }}
          plugins={plugins}
          title={showCanvasTitle ? 'Quarterly Revenue Throughput' : undefined}
          subtitle={showCanvasTitle ? 'Sprint weeks 0–40 · right-click canvas for ContextMenu' : undefined}
        >
          <div
            style={{
              background: THEMES[activeTheme].background,
              color: THEMES[activeTheme].text,
              padding: 12,
              border: `1px solid ${THEMES[activeTheme].gridLine}`,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <ChartToolbar exportFilename="slate-overview" exportOptions={{ title: 'Slate Telemetry Overview' }} />
            <div className="plot-surface" style={{ borderColor: THEMES[activeTheme].gridLine }}>
              <ChartCanvas height={showCanvasTitle ? 350 : 310}>
                <XAxis label="Sprint Week" />
                <YAxis label="Throughput ($k)" tickFormat={(v) => `$${v}k`} domainPadding={0.12} />
                <ReferenceBand axis="x" from={18} to={23} label="Peak Launch" opacity={0.11} />
                <ReferenceLine axis="y" value={85} label="Target $85k" labelPosition="start" />
                <AreaSeries
                  id="baseline"
                  name="Committed ARR"
                  data={data.target}
                  curve="monotone"
                  fillOpacity={0.18}
                />
                <LineSeries
                  id="primary"
                  name="Net Revenue"
                  data={data.rev}
                  curve="monotone"
                  lineWidth={2.2}
                  dataLabels={{ position: 'end', offset: 9, formatter: ({ value }) => `$${value}k` }}
                />
                <Tooltip showTotal />
                <ContextMenu exportFilename="slate-overview" />
              </ChartCanvas>
            </div>
            <Legend showHoverValues />
          </div>
        </ChartProvider>
      </DocExample>

      <section id="pillars" className="doc-section">
        <h2 className="doc-h2">Core Engineering Pillars</h2>
        <div className="card-grid-2">
          <div className="feature-card">
            <h3 className="feature-card-title">Hybrid Canvas 2D + WebGL2 Engine</h3>
            <p className="feature-card-desc">
              Canvas 2D renders razor-sharp DPR-snapped axes, typography, bars, histograms, box plots, and curves. WebGL2 engages automatically for dense line and scatter workloads using primitive-restart draw calls and GPU style textures.
            </p>
          </div>
          <div className="feature-card">
            <h3 className="feature-card-title">Dual React API (JSX + Columnar)</h3>
            <p className="feature-card-desc">
              Compose dashboards cleanly with <code>&lt;LineSeries&gt;</code>, <code>&lt;BarSeries&gt;</code>, and <code>&lt;Tooltip&gt;</code>, or pass <code>series=&#123;tenThousandSeries&#125;</code> backed by <code>Float64Array</code> with zero per-series React fibers.
            </p>
          </div>
          <div className="feature-card">
            <h3 className="feature-card-title">Fine-Grained External Store Hooks</h3>
            <p className="feature-card-desc">
              Twelve dedicated hooks backed by <code>useSyncExternalStore</code> across discrete topics (<code>hover</code>, <code>viewport</code>, <code>selection</code>, <code>legend</code>, <code>annotations</code>, <code>state</code>, <code>metrics</code>) guarantee moving the pointer never re-renders your chart tree.
            </p>
          </div>
          <div className="feature-card">
            <h3 className="feature-card-title">Native Print-Resolution Exports</h3>
            <p className="feature-card-desc">
              Export 1×–4× native-DPI PNG/JPEG/WebP rasters (zero upscaling blur), publication-grade vector SVG, RFC-4180 CSV, and serializable <code>ChartSavedState v1</code> JSON with 50-step Undo/Redo.
            </p>
          </div>
        </div>
      </section>

      <section id="chart-matrix" className="doc-section">
        <h2 className="doc-h2">Chart Types &amp; Capabilities</h2>
        <p className="doc-p">
          Every chart type has its own interactive documentation page with live controls, dynamic React code previews, and exhaustive TypeScript API tables.
        </p>
        <div className="card-grid-2">
          {chartPages.map((p) => (
            <button
              key={p.id}
              type="button"
              className="feature-card"
              onClick={() => onNavigate(p.id)}
            >
              <div className="feature-card-title">
                <span>{p.title}</span>
                <span className="figure-kicker">Explore →</span>
              </div>
              <p className="feature-card-desc">{p.description}</p>
            </button>
          ))}
        </div>
      </section>

      <section id="whats-new" className="doc-section">
        <h2 className="doc-h2">Customization Highlights</h2>
        <Callout kind="tip" title="Developer Customization API">
          Slate includes per-datum <code>itemStyler</code> callbacks, direct <code>dataLabels</code> across bars/lines/areas/scatter/histograms, live <code>crosshair.labels</code> axis readout badges, <code>Legend showHoverValues</code>, 6 built-in themes with <code>createTheme()</code>, custom grid/axis/plot-border tokens, plus built-in <code>createMovingAveragePlugin</code> and <code>createThresholdHighlightPlugin</code>.
        </Callout>
        <div className="controls-row">
          <button type="button" className="action-btn" onClick={() => onNavigate('gallery')}>
            Browse Chart Gallery
          </button>
          <button type="button" className="action-btn" onClick={() => onNavigate('customization/theming')}>
            Explore Themes &amp; Styling
          </button>
          <button type="button" className="action-btn" onClick={() => onNavigate('performance/stress-lab')}>
            Launch 10k+ Stress Lab
          </button>
          <button type="button" className="action-btn" onClick={() => onNavigate('api-reference')}>
            Open Complete API Reference
          </button>
        </div>
      </section>
    </DocPage>
  );
}
