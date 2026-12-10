import { useMemo, useState } from 'react';
import {
  ChartCanvas,
  ChartProvider,
  CustomAnnotation,
  Legend,
  LineSeries,
  PointAnnotation,
  ReferenceBand,
  ReferenceLine,
  TextAnnotation,
  Tooltip,
  XAxis,
  YAxis,
  useAnnotations,
  type PlotClickEvent,
} from '@mjguillemette/slate';
import { ApiTable, DocExample, DocPage, type ApiRow } from '../components';
import type { PageId } from '../navigation';

const ANN_API_ROWS: readonly ApiRow[] = [
  { name: '<ReferenceLine>', type: '{ axis, value, label?, showLabel?, labelPosition?, labelPlacement?, includeInDomain?, color?, lineWidth?, lineDash?, yAxisId? }', defaultValue: 'labelPlacement: inside', description: 'Crisp DPR-snapped horizontal or vertical reference threshold with inside-plot or outer top/right gutter badge placement (labelPlacement="outside") and optional axis auto-domain expansion (includeInDomain).' },
  { name: '<ReferenceBand>', type: '{ axis, from, to, label?, showLabel?, includeInDomain?, color?, opacity?, borderColor?, yAxisId? }', defaultValue: '—', description: '1D shaded background strip drawn behind gridlines & data with optional axis domain inclusion.' },
  { name: '<ReferenceBox>', type: '{ xMin?, xMax?, yMin?, yMax?, color?, opacity?, borderColor?, borderWidth?, borderDash?, label?, sublabel?, labelAlign?, labelColor?, includeInDomain?, yAxisId? }', defaultValue: 'opacity: 0.14', description: '2D quadrant / box region drawn strictly BEHIND gridlines (supports opacity={1} opaque pastel quadrants) with corner/center labels on the foreground layer.' },
  { name: '<PointAnnotation>', type: '{ x, y, shape?, label?, sublabel?, showLabel?, color?, radius?, yAxisId? }', defaultValue: "shape: 'circle'", description: 'Haloed data-space marker (circle, diamond, square, triangle, cross) with a two-line editorial callout box.' },
  { name: '<TextAnnotation>', type: '{ x, y, text, color?, backgroundColor?, borderColor?, fontSize?, align?, offsetX?, offsetY? }', defaultValue: '—', description: 'Canvas-rendered text note included natively in PNG and SVG exports.' },
  { name: '<CustomAnnotation>', type: '{ x, y, anchor?, clipToPlot?, draggable?, onDrag?, onDragEnd?, children }', defaultValue: '—', description: 'Renders arbitrary interactive React JSX anchored to data-space coordinates with drag support.' },
  { name: 'useAnnotations()', type: '{ annotations, addAnnotation, updateAnnotation, removeAnnotation, setAnnotations, clearAnnotations }', defaultValue: '—', description: 'Fine-grained hook for imperative CRUD over chart annotations (persisted in ChartSavedState JSON).' },
];

function ClickAnnotateWorkbench({
  theme,
  data,
  clickMode,
  includeSpecInDomain,
  showSpecLabel,
  draggablePos,
  setDraggablePos,
}: {
  theme: 'light' | 'dark';
  data: Array<{ x: number; y: number }>;
  clickMode: boolean;
  includeSpecInDomain: boolean;
  showSpecLabel: boolean;
  draggablePos: { x: number; y: number };
  setDraggablePos: (p: { x: number; y: number }) => void;
}) {
  const isDark = theme === 'dark';
  const { annotations, addAnnotation, clearAnnotations } = useAnnotations();
  const dynamicCount = annotations.filter((a) => a.id.startsWith('click-')).length;

  const handleClick = (evt: PlotClickEvent) => {
    if (!clickMode) return;
    addAnnotation({
      id: `click-${Date.now()}`,
      type: 'point',
      x: Number(evt.dataCoords.x.toFixed(1)),
      y: Number(evt.dataCoords.y.toFixed(1)),
      color: isDark ? '#e86558' : '#c83e32',
      label: `Marker @ ${evt.dataCoords.x.toFixed(1)}`,
      sublabel: `y = ${evt.dataCoords.y.toFixed(1)}`,
    });
  };

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <span className="mono" style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
          ACTIVE ANNOTATIONS: {annotations.length} · DRAGGABLE CALLOUT: ({draggablePos.x}, {draggablePos.y})
        </span>
        <button type="button" className="seg-btn standalone-btn" onClick={clearAnnotations} disabled={dynamicCount === 0}>
          Clear Dynamic ({dynamicCount})
        </button>
      </div>
      <div className="plot-surface">
        <ChartCanvas height={320} onPlotClick={handleClick}>
          <XAxis label="Release Day" />
          <YAxis label="Throughput Index" />
          <ReferenceBand axis="y" from={66} to={84} label="Target Operating Envelope" color={isDark ? '#3fb88b' : '#1b7f5c'} opacity={0.11} />
          <ReferenceLine
            axis="y"
            value={112}
            label="Upper Spec Limit (112)"
            labelPosition="start"
            showLabel={showSpecLabel}
            includeInDomain={includeSpecInDomain}
            color={isDark ? '#e86558' : '#c83e32'}
          />
          <ReferenceLine axis="x" value={20} label="Deploy v2.4" color={isDark ? '#5c9ce6' : '#1d5fa7'} />
          <PointAnnotation x={34} y={77.5} label="Peak Load" sublabel="Day 34 · 77.5" color={isDark ? '#e86558' : '#c83e32'} />
          <TextAnnotation x={10} y={32} text="Warm-up Phase" backgroundColor={isDark ? '#161920' : '#ffffff'} borderColor={isDark ? '#434955' : '#111214'} />
          <LineSeries id="sig" name="Throughput" data={data} curve="monotone" lineWidth={2.2} />
          <CustomAnnotation
            x={draggablePos.x}
            y={draggablePos.y}
            draggable
            onDrag={(p) => setDraggablePos({ x: Number(p.x.toFixed(1)), y: Number(p.y.toFixed(1)) })}
            onDragEnd={(p) => setDraggablePos({ x: Number(p.x.toFixed(1)), y: Number(p.y.toFixed(1)) })}
          >
            <div
              style={{
                background: 'var(--ink)',
                color: 'var(--paper)',
                padding: '5px 9px',
                borderLeft: '3px solid var(--accent-red)',
                fontFamily: 'var(--mono)',
                fontSize: 11,
                fontWeight: 600,
                whiteSpace: 'nowrap',
                boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
              }}
            >
              DRAG ME ({draggablePos.x}, {draggablePos.y})
            </div>
          </CustomAnnotation>
          <Tooltip />
        </ChartCanvas>
      </div>
      <Legend />
    </>
  );
}

export function AnnotationsPage({
  theme,
  onNavigate,
}: {
  theme: 'light' | 'dark';
  onNavigate: (id: PageId) => void;
}) {
  const [clickMode, setClickMode] = useState(true);
  const [includeSpecInDomain, setIncludeSpecInDomain] = useState(true);
  const [showSpecLabel, setShowSpecLabel] = useState(true);
  const [draggablePos, setDraggablePos] = useState({ x: 46, y: 74 });

  const data = useMemo(
    () =>
      Array.from({ length: 60 }, (_, i) => ({
        x: i,
        y: Number((48 + Math.sin(i * 0.19) * 24 + i * 0.35).toFixed(1)),
      })),
    []
  );

  return (
    <DocPage pageId="interactivity/annotations" onNavigate={onNavigate}>
      <DocExample
        id="ann-interactive"
        kicker="Canvas & React Data-Space Annotations"
        title="Reference Bands, Threshold Lines, Point Callouts & Draggable React Overlays"
        description="Drag the dark callout pill anywhere on the chart to reposition it in live data coordinates, or click anywhere inside the plot while Click-to-Annotate is active to drop persistent PointAnnotations."
        code={`<ChartProvider theme="${theme}">
  <ChartCanvas height={320} onPlotClick={handlePlotClick}>
    <XAxis label="Release Day" />
    <YAxis label="Throughput Index" />
    <ReferenceBand axis="y" from={66} to={84} label="Target Operating Envelope" color="#1b7f5c" opacity={0.11} />
    <ReferenceLine axis="y" value={112} label="Upper Spec Limit (112)" includeInDomain={${includeSpecInDomain}} showLabel={${showSpecLabel}} color="#c83e32" />
    <ReferenceLine axis="x" value={20} label="Deploy v2.4" color="#1d5fa7" />
    <PointAnnotation x={34} y={77.5} label="Peak Load" sublabel="Day 34 · 77.5" color="#c83e32" />
    <TextAnnotation x={10} y={32} text="Warm-up Phase" borderColor="#111214" />
    <LineSeries id="sig" name="Throughput" data={data} curve="monotone" />
    <CustomAnnotation
      x={${draggablePos.x}}
      y={${draggablePos.y}}
      draggable
      onDrag={(coords) => setPos(coords)}
    >
      <div className="my-callout">DRAG ME</div>
    </CustomAnnotation>
    <Tooltip />
  </ChartCanvas>
</ChartProvider>`}
        controls={
          <div className="seg-group">
            <button type="button" className={`seg-btn ${clickMode ? 'active' : ''}`} onClick={() => setClickMode((v) => !v)}>
              Click-to-Annotate: {clickMode ? 'ON' : 'OFF'}
            </button>
            <button type="button" className={`seg-btn ${includeSpecInDomain ? 'active' : ''}`} onClick={() => setIncludeSpecInDomain((v) => !v)}>
              Spec includeInDomain
            </button>
            <button type="button" className={`seg-btn ${showSpecLabel ? 'active' : ''}`} onClick={() => setShowSpecLabel((v) => !v)}>
              Spec showLabel
            </button>
          </div>
        }
      >
        <ChartProvider theme={theme} tooltipMode="nearest">
          <ClickAnnotateWorkbench
            theme={theme}
            data={data}
            clickMode={clickMode}
            includeSpecInDomain={includeSpecInDomain}
            showSpecLabel={showSpecLabel}
            draggablePos={draggablePos}
            setDraggablePos={setDraggablePos}
          />
        </ChartProvider>
      </DocExample>

      <section id="ann-click" className="doc-section">
        <h2 className="doc-h2">Click-to-Annotate &amp; Imperative CRUD</h2>
        <p className="doc-p">
          Canvas annotations (<code>ReferenceLine</code>, <code>ReferenceBand</code>, <code>ReferenceBox</code>, <code>PointAnnotation</code>, <code>TextAnnotation</code>) are rendered natively on the DPR-snapped canvas and included automatically in both PNG and Vector SVG exports. Opaque <code>ReferenceBox</code> quadrants render strictly behind gridlines, while <code>ReferenceLine labelPlacement="outside"</code> places threshold pills neatly in the top or right outer margin. Imperative annotations added via <code>useAnnotations().addAnnotation()</code> are automatically serialized inside <code>ChartSavedState</code> JSON snapshots and tracked by Undo/Redo.
        </p>
      </section>

      <section id="ann-api" className="doc-section">
        <ApiTable title="Annotations API" rows={ANN_API_ROWS} />
      </section>
    </DocPage>
  );
}
