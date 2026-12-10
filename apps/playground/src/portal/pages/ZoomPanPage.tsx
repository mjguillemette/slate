import { useMemo, useState } from 'react';
import {
  ChartCanvas,
  ChartProvider,
  ChartToolbar,
  Legend,
  LineSeries,
  Tooltip,
  XAxis,
  YAxis,
  useSelection,
  useViewport,
  type ZoomAxes,
} from '@mjguillemette/slate';
import { ApiTable, DocExample, DocPage, type ApiRow } from '../components';
import type { PageId } from '../navigation';

const ZP_API_ROWS: readonly ApiRow[] = [
  { name: 'enabled', type: 'boolean', defaultValue: 'true', description: 'Master toggle for zoom and pan interaction.' },
  { name: 'axes', type: "'x' | 'y' | 'xy' | 'none'", defaultValue: "'xy'", description: 'Restrict zooming & panning to horizontal, vertical, or both axes.' },
  { name: 'mode', type: "'pan' | 'brush-zoom' | 'brush-select'", defaultValue: "'pan'", description: 'Primary pointer drag behavior: inertial pan, marquee zoom box, or persistent brush range.' },
  { name: 'wheelZoom', type: 'boolean', defaultValue: 'true', description: 'Zoom anchored around cursor position on mouse wheel / trackpad scroll.' },
  { name: 'shiftBrushZoom', type: 'boolean', defaultValue: 'true', description: 'Hold Shift + Drag while in pan mode to draw a quick marquee box-zoom.' },
  { name: 'inertia', type: 'boolean', defaultValue: 'true', description: 'Smooth momentum deceleration after releasing a pan drag.' },
  { name: 'doubleClickReset', type: 'boolean', defaultValue: 'true', description: 'Double-click inside the plot area to reset zoom back to full data bounds.' },
  { name: 'pinchZoom', type: 'boolean', defaultValue: 'true', description: 'Two-finger touch pinch-to-zoom on mobile & tablet viewports.' },
  { name: 'minZoom / maxZoom', type: 'number', defaultValue: '0.5 / 1e6', description: 'Minimum and maximum zoom scale bounds relative to full data extent.' },
  { name: 'useViewport().zoomToSeries()', type: '(seriesId: string, padRatio?: number) => void', defaultValue: '—', description: 'Zoom directly to the bounding box of a specific series.' },
];

function ViewportHudBar() {
  const vp = useViewport();
  const sel = useSelection();
  return (
    <div className="hud-strip">
      <div className="hud-cell">
        <span className="hud-label">Mode</span>
        <span className="hud-val">{vp.interactionMode.toUpperCase()}</span>
      </div>
      <div className="hud-cell">
        <span className="hud-label">X Domain</span>
        <span className="hud-val">
          [{vp.domain.x[0].toFixed(1)}, {vp.domain.x[1].toFixed(1)}]
        </span>
      </div>
      <div className="hud-cell">
        <span className="hud-label">Y Domain</span>
        <span className="hud-val">
          [{vp.domain.y[0].toFixed(1)}, {vp.domain.y[1].toFixed(1)}]
        </span>
      </div>
      <div className="hud-cell">
        <span className="hud-label">Brush Range</span>
        <span className="hud-val">
          {sel.brushRange?.x
            ? `x: ${sel.brushRange.x[0].toFixed(1)} → ${sel.brushRange.x[1].toFixed(1)}`
            : 'None'}
        </span>
      </div>
      <div className="hud-cell" style={{ justifyContent: 'center' }}>
        <div className="seg-group">
          <button type="button" className="seg-btn" onClick={() => vp.zoomTo({ x: [20, 55] })}>
            Focus [20..55]
          </button>
          <button type="button" className="seg-btn" onClick={() => vp.zoomToSeries('peak-burst', 0.1)}>
            Zoom to Burst
          </button>
          {sel.brushRange && (
            <button type="button" className="seg-btn" onClick={sel.clearSelection}>
              Clear Brush
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function ZoomPanPage({
  theme,
  onNavigate,
}: {
  theme: 'light' | 'dark';
  onNavigate: (id: PageId) => void;
}) {
  const [axes, setAxes] = useState<ZoomAxes>('xy');
  const [inertia, setInertia] = useState(true);
  const [controlledX, setControlledX] = useState<[number, number] | null>(null);

  const data = useMemo(() => {
    const main = Array.from({ length: 120 }, (_, i) => ({
      x: i,
      y: Number((40 + Math.sin(i * 0.16) * 24 + Math.cos(i * 0.05) * 14).toFixed(2)),
    }));
    const burst = Array.from({ length: 24 }, (_, i) => ({
      x: 68 + i * 0.8,
      y: Number((76 + Math.sin(i * 0.5) * 14).toFixed(2)),
    }));
    return { main, burst };
  }, []);

  return (
    <DocPage pageId="interactivity/zoom-pan" onNavigate={onNavigate}>
      <DocExample
        id="zp-workbench"
        kicker="Pointer, Wheel & Programmatic Navigation"
        title="Zoom, Inertial Pan, Marquee Box-Zoom & Brush Selection"
        description="Switch interaction modes in ChartToolbar (Pan / Zoom Box / Brush), hold Shift+Drag for instant marquee zoom, or use programmatic buttons backed by useViewport() and useSelection()."
        code={`<ChartProvider
  theme="${theme}"
  zoomPan={{ axes: '${axes}', inertia: ${inertia}, shiftBrushZoom: true, doubleClickReset: true }}
>
  <ChartToolbar exportFilename="slate-zoom" />
  <ViewportHudBar />
  <ChartCanvas height={290}>
    <XAxis label="Sample Index" />
    <YAxis label="Signal" />
    <LineSeries id="main" name="Baseline Signal" data={main} />
    <LineSeries id="peak-burst" name="Local Burst (68–86)" data={burst} lineWidth={2.4} />
    <Tooltip />
  </ChartCanvas>
  <Legend />
</ChartProvider>`}
        controls={
          <>
            <div className="control-group">
              <span className="control-label">Zoom Axes</span>
              <div className="seg-group">
                {(['xy', 'x', 'y', 'none'] as ZoomAxes[]).map((a) => (
                  <button key={a} type="button" className={`seg-btn ${axes === a ? 'active' : ''}`} onClick={() => setAxes(a)}>
                    {a}
                  </button>
                ))}
              </div>
            </div>
            <button type="button" className={`seg-btn standalone-btn ${inertia ? 'active' : ''}`} onClick={() => setInertia((v) => !v)}>
              Inertia: {inertia ? 'ON' : 'OFF'}
            </button>
          </>
        }
      >
        <ChartProvider
          theme={theme}
          zoomPan={{ axes, inertia, shiftBrushZoom: true, doubleClickReset: true }}
          tooltipMode="nearest"
        >
          <ChartToolbar exportFilename="slate-zoom" />
          <ViewportHudBar />
          <div className="plot-surface">
            <ChartCanvas height={290}>
              <XAxis label="Sample Index" />
              <YAxis label="Signal" />
              <LineSeries id="main" name="Baseline Signal" data={data.main} />
              <LineSeries id="peak-burst" name="Local Burst (68–86)" data={data.burst} lineWidth={2.4} />
              <Tooltip />
            </ChartCanvas>
          </div>
          <Legend />
        </ChartProvider>
      </DocExample>

      <DocExample
        id="zp-controlled"
        kicker="Controlled Mode"
        title="React-Controlled Viewport Domain & onViewportChange"
        description="Pass viewport={{ x: [min, max] }} and onViewportChange to synchronize Slate's camera with URL query parameters, Redux/Zustand, or external range preset buttons."
        code={`const [windowX, setWindowX] = useState<[number, number] | null>(null);

<ChartProvider
  viewport={windowX ? { x: windowX } : undefined}
  onViewportChange={(dom, zoomed) => setWindowX(zoomed ? dom.x : null)}
  zoomPan={{ axes: 'x' }}
>
  <ChartCanvas height={220}>
    <YAxis autoScaleOnZoom />
    <LineSeries id="ctrl" name="Controlled Signal" data={main} />
    <Tooltip />
  </ChartCanvas>
</ChartProvider>`}
        controls={
          <div className="seg-group">
            <button type="button" className={`seg-btn ${controlledX === null ? 'active' : ''}`} onClick={() => setControlledX(null)}>
              Full Range
            </button>
            <button type="button" className={`seg-btn ${controlledX?.[0] === 0 && controlledX?.[1] === 40 ? 'active' : ''}`} onClick={() => setControlledX([0, 40])}>
              0 – 40
            </button>
            <button type="button" className={`seg-btn ${controlledX?.[0] === 40 && controlledX?.[1] === 80 ? 'active' : ''}`} onClick={() => setControlledX([40, 80])}>
              40 – 80
            </button>
            <button type="button" className={`seg-btn ${controlledX?.[0] === 80 && controlledX?.[1] === 119 ? 'active' : ''}`} onClick={() => setControlledX([80, 119])}>
              80 – 119
            </button>
          </div>
        }
      >
        <ChartProvider
          theme={theme}
          viewport={controlledX ? { x: controlledX } : undefined}
          onViewportChange={(dom, zoomed) => setControlledX(zoomed ? dom.x : null)}
          zoomPan={{ axes: 'x' }}
        >
          <div className="plot-surface">
            <ChartCanvas height={220}>
              <XAxis label="Index" />
              <YAxis label="Auto-Scaled Y" autoScaleOnZoom />
              <LineSeries id="ctrl" name="Controlled Signal" data={data.main} curve="monotone" />
              <Tooltip />
            </ChartCanvas>
          </div>
        </ChartProvider>
      </DocExample>

      <section id="zp-keyboard" className="doc-section">
        <h2 className="doc-h2">Keyboard &amp; Touch Controls</h2>
        <p className="doc-p">
          Every <code>&lt;ChartCanvas&gt;</code> is focusable (<code>tabIndex={0}</code>, <code>role=&quot;figure&quot;</code>) and includes built-in keyboard navigation out of the box:
        </p>
        <ul className="doc-list">
          <li><code>+</code> / <code>=</code> and <code>-</code> — Zoom in and zoom out around the plot center</li>
          <li><code>0</code> — Reset zoom back to full data bounds</li>
          <li><code>ArrowLeft</code> / <code>ArrowRight</code> / <code>ArrowUp</code> / <code>ArrowDown</code> — Pan viewport by 12% increments</li>
          <li><code>Escape</code> — Unpin any pinned tooltip and clear active brush/point selections</li>
          <li><code>Shift + Drag</code> — Temporary marquee box-zoom even when interaction mode is Pan</li>
        </ul>
      </section>

      <section id="zp-api" className="doc-section">
        <ApiTable title="ZoomPanConfig & useViewport API" rows={ZP_API_ROWS} />
      </section>
    </DocPage>
  );
}
