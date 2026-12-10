import { useMemo, useState } from 'react';
import {
  ChartCanvas,
  ChartProvider,
  ContextMenu,
  Legend,
  LineSeries,
  Tooltip,
  XAxis,
  YAxis,
  formatNumericValue,
  useAnnotations,
  useLegend,
  type TooltipMode,
  type TooltipRenderContext,
} from '@mjguillemette/slate';
import { ApiTable, DocExample, DocPage, type ApiRow } from '../components';
import type { PageId } from '../navigation';

const TIP_API_ROWS: readonly ApiRow[] = [
  { name: 'Chart.tooltipMode', type: "'nearest' | 'x' | 'point' | 'none'", defaultValue: "'nearest'", description: 'Hit-test lookup strategy: closest mark, vertical X-slice crosshair, strict cursor radius, or disabled.' },
  { name: 'Chart.crosshair', type: 'boolean | CrosshairConfig', defaultValue: 'true', description: 'Configure X/Y crosshair hairlines, custom color/dash, and live axis coordinate pills (labels: true).' },
  { name: 'Tooltip.interactive', type: 'boolean', defaultValue: 'false', description: 'Allows pointer hover & clicks inside the tooltip DOM without dismissing or panning.' },
  { name: 'Tooltip.pinnable', type: 'boolean', defaultValue: 'false', description: 'Click any data point to lock the tooltip in place (click plot again or press Escape to unpin).' },
  { name: 'Tooltip.showTotal', type: 'boolean', defaultValue: 'false', description: 'Appends a bold Total summary row across all hovered items (ideal for stacked bars/areas).' },
  { name: 'Tooltip.placement', type: "'auto' | 'top' | 'bottom' | 'left' | 'right'", defaultValue: "'auto'", description: 'Preferred anchor side relative to the datum (auto-flips on container edge collision).' },
  { name: 'Tooltip.valueFormatter', type: '(value: number, item: HoverItem) => string', defaultValue: 'axis / series formatter', description: 'Override Y formatting for every item in the default tooltip.' },
  { name: 'Tooltip.xFormatter', type: '(value: number, item: HoverItem) => string', defaultValue: 'xAxis formatter', description: 'Override header X label formatting in the default tooltip.' },
  { name: 'Tooltip.render', type: '(ctx: TooltipRenderContext) => React.ReactNode', defaultValue: 'DefaultTooltipContent', description: 'Full custom React renderer receiving nearest, items, pin/unpin, formatX, formatY, and formatYRight.' },
  { name: '<ContextMenu>', type: 'ContextMenuProps (items, getItems, showDefaults, allowAnnotations, allowExport, allowSeriesActions)', defaultValue: 'all defaults true', description: 'Declarative right-click context menu with point copy, series solo/hide, cursor reference lines, zoom/mode switches, PNG/SVG/CSV export, and custom actions.' },
];

function InteractiveActionTooltip({ ctx }: { ctx: TooltipRenderContext }) {
  const { addAnnotation } = useAnnotations();
  const { solo, soloSeriesId } = useLegend();
  const [copied, setCopied] = useState(false);

  const item = ctx.nearest;
  if (!item) return null;
  const isSolo = soloSeriesId === item.seriesId;

  return (
    <div style={{ minWidth: 230, display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, paddingBottom: 5, borderBottom: '1px solid var(--rule)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 700, fontSize: 12 }}>
          <span style={{ width: 10, height: 2, background: item.color }} />
          <span>{item.seriesName}</span>
        </div>
        <span className="mono" style={{ fontSize: 9.5, color: 'var(--ink-muted)', textTransform: 'uppercase' }}>
          {ctx.pinned ? 'Pinned' : 'Click to Pin'}
        </span>
      </div>
      <div className="mono" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: 11.5 }}>
        <div>
          <div style={{ fontSize: 9.5, color: 'var(--ink-muted)', textTransform: 'uppercase' }}>Step</div>
          <strong>{ctx.formatX(item.x)}</strong>
        </div>
        <div>
          <div style={{ fontSize: 9.5, color: 'var(--ink-muted)', textTransform: 'uppercase' }}>Value</div>
          <strong>{formatNumericValue(item.y)}</strong>
        </div>
      </div>
      <div className="seg-group" style={{ width: 'fit-content' }}>
        <button
          type="button"
          className="seg-btn"
          onClick={(e) => {
            e.stopPropagation();
            addAnnotation({
              id: `tip-pin-${Date.now()}`,
              type: 'point',
              x: item.x,
              y: item.y,
              color: item.color,
              label: item.seriesName,
              sublabel: `(${ctx.formatX(item.x)}, ${formatNumericValue(item.y)})`,
            });
          }}
        >
          + Annotate
        </button>
        <button
          type="button"
          className={`seg-btn ${isSolo ? 'active' : ''}`}
          onClick={(e) => {
            e.stopPropagation();
            solo(item.seriesId);
          }}
        >
          {isSolo ? 'Un-Solo' : 'Solo'}
        </button>
        <button
          type="button"
          className="seg-btn"
          onClick={(e) => {
            e.stopPropagation();
            navigator.clipboard?.writeText(JSON.stringify({ series: item.seriesId, x: item.x, y: item.y })).catch(() => {});
            setCopied(true);
            setTimeout(() => setCopied(false), 1200);
          }}
        >
          {copied ? 'Copied' : 'JSON'}
        </button>
        {ctx.pinned && (
          <button
            type="button"
            className="seg-btn"
            onClick={(e) => {
              e.stopPropagation();
              ctx.unpin();
            }}
          >
            Unpin
          </button>
        )}
      </div>
    </div>
  );
}

export function TooltipsCrosshairPage({
  theme,
  onNavigate,
}: {
  theme: 'light' | 'dark';
  onNavigate: (id: PageId) => void;
}) {
  const [mode, setMode] = useState<TooltipMode>('x');
  const [crossY, setCrossY] = useState(true);
  const [axisLabels, setAxisLabels] = useState(true);
  const [showTotal, setShowTotal] = useState(true);
  const [placement, setPlacement] = useState<'auto' | 'top' | 'bottom' | 'left' | 'right'>('auto');
  const [lastMenuAction, setLastMenuAction] = useState<string>('Right-click anywhere on the plot below to open ContextMenu');

  const data = useMemo(
    () => ({
      a: Array.from({ length: 36 }, (_, i) => ({ x: i, y: Number((54 + Math.sin(i * 0.25) * 20).toFixed(1)) })),
      b: Array.from({ length: 36 }, (_, i) => ({ x: i, y: Number((38 + Math.cos(i * 0.22) * 16).toFixed(1)) })),
      c: Array.from({ length: 36 }, (_, i) => ({ x: i, y: Number((22 + Math.sin(i * 0.19 + 1) * 10).toFixed(1)) })),
    }),
    []
  );

  return (
    <DocPage pageId="interactivity/tooltips-crosshair" onNavigate={onNavigate}>
      <DocExample
        id="tip-modes"
        kicker="Crosshair Axis Readouts & Default Tooltip"
        title="Tooltip Modes, Axis Crosshair Pills & Stack Totals"
        description="Enable crosshair.labels to stamp exact formatted X and Y coordinate pills directly onto the axis spines (like TradingView / AG Charts), while the default Tooltip inherits your axis tickFormat and computes totals."
        code={`<ChartProvider
  theme="${theme}"
  tooltipMode="${mode}"
  crosshair={{ x: true, y: ${crossY}, labels: ${axisLabels}, lineDash: [3, 2] }}
>
  <ChartCanvas height={290}>
    <XAxis label="Day" tickFormat={(v) => \`D\${v}\`} />
    <YAxis label="Throughput ($k)" tickFormat={(v) => \`$\${v}k\`} />
    <LineSeries id="web" name="Web Tier" data={data.a} curve="monotone" />
    <LineSeries id="api" name="API Gateway" data={data.b} curve="monotone" />
    <LineSeries id="worker" name="Async Workers" data={data.c} curve="monotone" />
    <Tooltip placement="${placement}" showTotal={${showTotal}} />
  </ChartCanvas>
</ChartProvider>`}
        controls={
          <>
            <div className="control-group">
              <span className="control-label">Mode</span>
              <div className="seg-group">
                {(['x', 'nearest', 'point'] as TooltipMode[]).map((m) => (
                  <button key={m} type="button" className={`seg-btn ${mode === m ? 'active' : ''}`} onClick={() => setMode(m)}>
                    {m}
                  </button>
                ))}
              </div>
            </div>
            <select className="select-input" value={placement} onChange={(e) => setPlacement(e.target.value as typeof placement)}>
              <option value="auto">placement: auto</option>
              <option value="top">placement: top</option>
              <option value="bottom">placement: bottom</option>
              <option value="left">placement: left</option>
              <option value="right">placement: right</option>
            </select>
            <div className="seg-group">
              <button type="button" className={`seg-btn ${crossY ? 'active' : ''}`} onClick={() => setCrossY((v) => !v)}>
                Y Crosshair
              </button>
              <button type="button" className={`seg-btn ${axisLabels ? 'active' : ''}`} onClick={() => setAxisLabels((v) => !v)}>
                Axis Badges
              </button>
              <button type="button" className={`seg-btn ${showTotal ? 'active' : ''}`} onClick={() => setShowTotal((v) => !v)}>
                Show Total
              </button>
            </div>
          </>
        }
      >
        <ChartProvider
          theme={theme}
          tooltipMode={mode}
          crosshair={{ x: true, y: crossY, labels: axisLabels, lineDash: [3, 2] }}
        >
          <div className="plot-surface">
            <ChartCanvas height={290}>
              <XAxis label="Day" tickFormat={(v) => `D${v}`} />
              <YAxis label="Throughput ($k)" tickFormat={(v) => `$${v}k`} />
              <LineSeries id="web" name="Web Tier" data={data.a} curve="monotone" />
              <LineSeries id="api" name="API Gateway" data={data.b} curve="monotone" />
              <LineSeries id="worker" name="Async Workers" data={data.c} curve="monotone" />
              <Tooltip placement={placement} showTotal={showTotal} />
            </ChartCanvas>
          </div>
          <Legend />
        </ChartProvider>
      </DocExample>

      <DocExample
        id="tip-custom"
        kicker="Interactive React Tooltips"
        title="Click-to-Pin Custom Tooltip Using Slate Hooks Inside render()"
        description="Click any point to pin the tooltip in place, then click + Annotate, Solo, or JSON directly inside the tooltip card. Slate marks interactive tooltips with data-slate-interactive so clicking buttons never pans the chart."
        code={`<Tooltip
  interactive
  pinnable
  render={(ctx) => <InteractiveActionTooltip ctx={ctx} />}
/>

// Inside InteractiveActionTooltip:
const { addAnnotation } = useAnnotations();
const { solo, soloSeriesId } = useLegend();`}
      >
        <ChartProvider theme={theme} tooltipMode="nearest">
          <div className="plot-surface">
            <ChartCanvas height={290}>
              <XAxis label="Time Index" />
              <YAxis label="Signal Amplitude" />
              <LineSeries id="sig-a" name="Primary Signal" data={data.a} curve="monotone" lineWidth={2.2} />
              <LineSeries id="sig-b" name="Control Trend" data={data.b} curve="monotone" lineWidth={1.8} />
              <Tooltip interactive pinnable render={(ctx) => <InteractiveActionTooltip ctx={ctx} />} />
              <ContextMenu
                exportFilename="slate-context-demo"
                items={[
                  {
                    id: 'log-inspection',
                    label: 'Inspect Point in Status Bar',
                    hint: 'CUSTOM',
                    onSelect: (ctx) =>
                      setLastMenuAction(
                        ctx.event.nearest
                          ? `Inspected ${ctx.event.nearest.seriesName} @ (${ctx.formattedX}, ${ctx.formattedY})`
                          : `Inspected plot cursor @ (${ctx.formattedX}, ${ctx.formattedY})`
                      ),
                  },
                ]}
              />
            </ChartCanvas>
          </div>
          <div className="mono" style={{ fontSize: 11, color: 'var(--ink-muted)', paddingTop: 6 }}>
            CONTEXT MENU STATUS: {lastMenuAction}
          </div>
          <Legend />
        </ChartProvider>
      </DocExample>

      <section id="tip-api" className="doc-section">
        <ApiTable title="Tooltip & CrosshairConfig API" rows={TIP_API_ROWS} />
      </section>
    </DocPage>
  );
}
