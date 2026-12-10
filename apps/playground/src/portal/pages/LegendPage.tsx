import { useMemo, useState } from 'react';
import {
  ChartCanvas,
  ChartProvider,
  ColorScaleLegend,
  Legend,
  LineSeries,
  Tooltip,
  XAxis,
  YAxis,
  type LegendItemRenderContext,
} from '@mjguillemette/slate';
import { ApiTable, DocExample, DocPage, type ApiRow } from '../components';
import type { PageId } from '../navigation';

const LEGEND_API_ROWS: readonly ApiRow[] = [
  { name: 'orientation', type: "'horizontal' | 'vertical'", defaultValue: "'horizontal'", description: 'Flow items inline horizontally or stacked vertically.' },
  { name: 'showHoverValues', type: 'boolean', defaultValue: 'false', description: 'Live-syncs hovered series values inside each legend row (zero hover subscription cost when false).' },
  { name: 'swatchShape', type: "'auto' | 'line' | 'square' | 'circle'", defaultValue: "'auto'", description: 'Override swatch geometry across all items.' },
  { name: 'columns', type: 'number', defaultValue: 'undefined', description: 'Arranges non-virtualized legend items into an aligned N-column CSS grid.' },
  { name: 'searchable', type: 'boolean', defaultValue: 'auto (>40)', description: 'Renders a live series name/ID filter input.' },
  { name: 'virtualizeThreshold', type: 'number', defaultValue: '40', description: 'Automatically switches to windowed virtual scrolling above this series count (handles 25,000+ series at 60 FPS).' },
  { name: 'maxHeight / itemHeight', type: 'number', defaultValue: '260 / 26', description: 'Viewport height and row height for vertical and virtualized legends.' },
  { name: 'showCounts / showActions', type: 'boolean', defaultValue: 'false / true', description: 'Show per-series point counts and the "Show All" quick-restore button.' },
  { name: 'Chart.visibility / onVisibilityChange', type: 'Record<string, boolean> / (vis, id?) => void', defaultValue: 'uncontrolled', description: 'First-class two-way controlled series visibility syncing external UI checkboxes/eye toggles seamlessly with <Legend>.' },
  { name: 'renderItem', type: '(ctx: LegendItemRenderContext) => React.ReactNode', defaultValue: 'undefined', description: 'Fully custom React renderer receiving item, toggle(), solo(), highlight(), and hoverValue.' },
];

export function LegendPage({
  theme,
  onNavigate,
}: {
  theme: 'light' | 'dark';
  onNavigate: (id: PageId) => void;
}) {
  const [showHoverValues, setShowHoverValues] = useState(true);
  const [swatchShape, setSwatchShape] = useState<'auto' | 'line' | 'square' | 'circle'>('auto');
  const [columns, setColumns] = useState<number>(2);
  const [searchable, setSearchable] = useState(false);
  const [controlledVis, setControlledVis] = useState<Record<string, boolean>>({
    'node-0': true,
    'node-1': true,
    'node-2': true,
    'node-3': false,
  });

  const seriesData = useMemo(() => {
    const names = ['US-East Primary', 'EU-West Replica', 'AP-South Edge', 'SA-East Archive'];
    return names.map((name, sIdx) => ({
      id: `node-${sIdx}`,
      name,
      data: Array.from({ length: 28 }, (_, i) => ({
        x: i,
        y: Number((30 + sIdx * 14 + Math.sin(i * 0.3 + sIdx) * 11).toFixed(1)),
      })),
    }));
  }, []);

  const renderCustomChip = ({ item, toggle, solo, highlight, hoverValue }: LegendItemRenderContext) => (
    <div
      onMouseEnter={() => highlight(true)}
      onMouseLeave={() => highlight(false)}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 10,
        padding: '6px 10px',
        border: `1px solid ${item.solo ? item.color : 'var(--rule)'}`,
        opacity: item.visible ? 1 : 0.4,
        background: item.highlighted ? 'var(--paper-alt)' : 'transparent',
      }}
    >
      <button
        type="button"
        onClick={toggle}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 7,
          border: 'none',
          background: 'transparent',
          color: 'var(--ink)',
          cursor: 'pointer',
          padding: 0,
          fontSize: 12,
          fontWeight: 600,
        }}
      >
        <span style={{ width: 9, height: 9, background: item.color }} />
        <span>{item.name}</span>
      </button>
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
        <span className="mono" style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
          {hoverValue ?? '—'}
        </span>
        <button type="button" className={`seg-btn standalone-btn ${item.solo ? 'active' : ''}`} onClick={solo}>
          Solo
        </button>
      </div>
    </div>
  );

  return (
    <DocPage pageId="interactivity/legends" onNavigate={onNavigate}>
      <DocExample
        id="leg-interactive"
        kicker="Interactive Legend"
        title="Live Hover Values, Grid Columns & Series Isolation"
        description="Sweep the cursor across the plot to see live hover values stream into the legend. Click any item to toggle visibility, double-click or Alt+Click to solo, and hover a legend row to dim sibling series via dimOpacity."
        code={`<ChartProvider theme="${theme}" tooltipMode="x" dimOpacity={0.14}>
  <ChartCanvas height={260}>
    <XAxis label="Hour" />
    <YAxis label="Latency (ms)" tickFormat={(v) => \`\${v}ms\`} />
    {nodes.map((n) => (
      <LineSeries key={n.id} id={n.id} name={n.name} data={n.data} valueFormatter={(v) => \`\${v}ms\`} curve="monotone" />
    ))}
    <Tooltip />
  </ChartCanvas>
  <Legend
    showHoverValues={${showHoverValues}}
    swatchShape="${swatchShape}"
    columns={${columns || 'undefined'}}
    searchable={${searchable}}
  />
</ChartProvider>`}
        controls={
          <>
            <div className="seg-group">
              <button type="button" className={`seg-btn ${showHoverValues ? 'active' : ''}`} onClick={() => setShowHoverValues((v) => !v)}>
                showHoverValues
              </button>
              <button type="button" className={`seg-btn ${searchable ? 'active' : ''}`} onClick={() => setSearchable((v) => !v)}>
                searchable
              </button>
            </div>
            <select className="select-input" value={swatchShape} onChange={(e) => setSwatchShape(e.target.value as typeof swatchShape)}>
              <option value="auto">swatch: auto</option>
              <option value="line">swatch: line</option>
              <option value="square">swatch: square</option>
              <option value="circle">swatch: circle</option>
            </select>
            <div className="seg-group">
              {[0, 2, 4].map((c) => (
                <button key={c} type="button" className={`seg-btn ${columns === c ? 'active' : ''}`} onClick={() => setColumns(c)}>
                  {c === 0 ? 'Inline' : `${c} Cols`}
                </button>
              ))}
            </div>
          </>
        }
      >
        <ChartProvider theme={theme} tooltipMode="x" dimOpacity={0.14}>
          <div className="plot-surface">
            <ChartCanvas height={260}>
              <XAxis label="Hour" />
              <YAxis label="Latency (ms)" tickFormat={(v) => `${v}ms`} />
              {seriesData.map((n) => (
                <LineSeries key={n.id} id={n.id} name={n.name} data={n.data} valueFormatter={(v) => `${v}ms`} curve="monotone" />
              ))}
              <Tooltip />
            </ChartCanvas>
          </div>
          <Legend
            showHoverValues={showHoverValues}
            swatchShape={swatchShape}
            columns={columns || undefined}
            searchable={searchable}
          />
        </ChartProvider>
      </DocExample>

      <DocExample
        id="leg-custom"
        kicker="Custom Legend Renderers & Continuous Keys"
        title="Custom renderItem Cards & <ColorScaleLegend>"
        description="Replace default legend rows completely using renderItem (with toggle, solo, highlight, and live hoverValue injected) or render continuous color ramps with ColorScaleLegend."
        code={`<Legend
  columns={2}
  showHoverValues
  renderItem={({ item, toggle, solo, highlight, hoverValue }) => (
    <div onMouseEnter={() => highlight(true)} onMouseLeave={() => highlight(false)}>
      <button onClick={toggle}>{item.name}</button>
      <span>{hoverValue ?? '—'}</span>
      <button onClick={solo}>Solo</button>
    </div>
  )}
/>

<ColorScaleLegend
  title="Anomaly Score"
  minLabel="0.0"
  midLabel="0.5"
  maxLabel="1.0"
  colors={['#1d5fa7', '#157a8c', '#1b7f5c', '#c67d14', '#c83e32']}
/>`}
      >
        <ChartProvider theme={theme} tooltipMode="x" dimOpacity={0.14}>
          <div className="plot-surface">
            <ChartCanvas height={220}>
              <XAxis label="Hour" />
              <YAxis label="Latency (ms)" />
              {seriesData.map((n) => (
                <LineSeries key={n.id} id={n.id} name={n.name} data={n.data} valueFormatter={(v) => `${v}ms`} curve="monotone" />
              ))}
              <Tooltip />
            </ChartCanvas>
          </div>
          <Legend columns={2} showHoverValues renderItem={renderCustomChip} />
          <div style={{ paddingTop: 6 }}>
            <ColorScaleLegend
              title="Anomaly Intensity Scale"
              minLabel="0.0 (Nominal)"
              midLabel="0.5"
              maxLabel="1.0 (Critical)"
              colors={['#1d5fa7', '#157a8c', '#1b7f5c', '#c67d14', '#c83e32']}
              width={260}
            />
          </div>
        </ChartProvider>
      </DocExample>

      <DocExample
        id="leg-controlled"
        kicker="Two-Way Controlled Visibility"
        title="Syncing External Visibility Controls with <Legend>"
        description="Pass visibility and onVisibilityChange directly to ChartProvider (or Chart) so external toggles and Legend clicks share a single source of truth — zero ref bridging required."
        code={`const [visibility, setVisibility] = useState<Record<string, boolean>>(${JSON.stringify(controlledVis)});

<ChartProvider
  theme="${theme}"
  visibility={visibility}
  onVisibilityChange={(next) => setVisibility(next)}
>
  <ChartCanvas height={220}>
    {nodes.map((n) => <LineSeries key={n.id} id={n.id} name={n.name} data={n.data} />)}
    <Tooltip />
  </ChartCanvas>
  <Legend showHoverValues />
</ChartProvider>`}
        controls={
          <div className="seg-group">
            {seriesData.map((n) => {
              const on = controlledVis[n.id] !== false;
              return (
                <button
                  key={n.id}
                  type="button"
                  className={`seg-btn ${on ? 'active' : ''}`}
                  onClick={() => setControlledVis((prev) => ({ ...prev, [n.id]: !on }))}
                >
                  {on ? '● ' : '○ '}
                  {n.name.split(' ')[0]}
                </button>
              );
            })}
          </div>
        }
      >
        <ChartProvider
          theme={theme}
          tooltipMode="x"
          visibility={controlledVis}
          onVisibilityChange={(next) => setControlledVis(next)}
        >
          <div className="plot-surface">
            <ChartCanvas height={220}>
              <XAxis label="Hour" />
              <YAxis label="Latency (ms)" />
              {seriesData.map((n) => (
                <LineSeries key={n.id} id={n.id} name={n.name} data={n.data} valueFormatter={(v) => `${v}ms`} curve="monotone" />
              ))}
              <Tooltip />
            </ChartCanvas>
          </div>
          <Legend showHoverValues />
        </ChartProvider>
      </DocExample>

      <section id="leg-api" className="doc-section">
        <ApiTable title="Legend Props" rows={LEGEND_API_ROWS} />
      </section>
    </DocPage>
  );
}
