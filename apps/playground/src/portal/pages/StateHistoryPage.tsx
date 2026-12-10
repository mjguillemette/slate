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
  useAnnotations,
  useChartState,
  type PlotClickEvent,
} from '@mjguillemette/slate';
import { ApiTable, CodeBlock, DocExample, DocPage, type ApiRow } from '../components';
import type { PageId } from '../navigation';

const STATE_API_ROWS: readonly ApiRow[] = [
  { name: 'exportState() / exportJSON(pretty?)', type: '() => ChartSavedState / string', defaultValue: '—', description: 'Captures live viewport zoom, visibility, soloSeriesId, seriesOverrides, annotations, and selection into ChartSavedState v1.' },
  { name: 'importState(state) / importJSON(json)', type: '(state) => void / boolean', defaultValue: '—', description: 'Hydrates engine state cleanly from a previously exported snapshot (also pushes a history entry).' },
  { name: 'undo() / redo()', type: '() => boolean', defaultValue: '—', description: 'Step backward/forward through the built-in 50-entry history stack.' },
  { name: 'canUndo / canRedo', type: 'boolean', defaultValue: 'false', description: 'Reactive history booleans updated only when history state changes.' },
  { name: 'resetState()', type: '() => void', defaultValue: '—', description: 'Clears zoom, visibility overrides, solo mode, dynamic annotations, and selection in one atomic operation.' },
  { name: 'Chart.initialState', type: 'Partial<ChartSavedState>', defaultValue: 'undefined', description: 'Hydrate a chart directly from persisted database/URL state on initial mount.' },
  { name: 'Chart.onStateChange', type: '(state: ChartSavedState) => void', defaultValue: 'undefined', description: 'Fires whenever a user commits zoom, visibility, solo, annotation, or undo/redo state changes.' },
];

function StateInspectorInner({ data }: { data: { a: Array<{ x: number; y: number }>; b: Array<{ x: number; y: number }> } }) {
  const state = useChartState();
  const anns = useAnnotations();
  const [json, setJson] = useState('');
  const [status, setStatus] = useState('');

  const handlePlotClick = (evt: PlotClickEvent) => {
    anns.addAnnotation({
      id: `note-${Date.now()}`,
      type: 'point',
      x: Number(evt.dataCoords.x.toFixed(1)),
      y: Number(evt.dataCoords.y.toFixed(1)),
      label: `Pinned @ ${evt.dataCoords.x.toFixed(1)}`,
    });
    setStatus('Added point annotation (recorded in Undo/Redo stack).');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <ChartToolbar exportFilename="slate-state" />
        <div className="seg-group">
          <button
            type="button"
            className="seg-btn"
            onClick={() => {
              setJson(state.exportJSON(true));
              setStatus('Captured live ChartSavedState v1 JSON.');
            }}
          >
            Snapshot JSON
          </button>
          <button
            type="button"
            className="seg-btn"
            onClick={() => {
              const ok = state.importJSON(json);
              setStatus(ok ? 'Restored chart state cleanly from JSON!' : 'Invalid ChartSavedState JSON.');
            }}
          >
            Restore JSON
          </button>
          <button
            type="button"
            className="seg-btn"
            onClick={() => {
              state.resetState();
              setStatus('Reset chart state to defaults.');
            }}
          >
            Reset State
          </button>
        </div>
      </div>

      <div className="plot-surface">
        <ChartCanvas height={240} onPlotClick={handlePlotClick}>
          <XAxis label="Step" />
          <YAxis label="Value" />
          <LineSeries id="primary" name="Primary Signal" data={data.a} curve="monotone" lineWidth={2.2} />
          <LineSeries id="secondary" name="Secondary Signal" data={data.b} curve="monotone" lineWidth={1.8} />
          <Tooltip />
        </ChartCanvas>
      </div>
      <Legend />

      <textarea
        className="code-editor"
        value={json}
        onChange={(e) => setJson(e.target.value)}
        placeholder='Zoom, toggle a series, or click the plot to add an annotation, then click "Snapshot JSON" to inspect or edit ChartSavedState v1…'
      />
      {status && <div className="status-note">{status}</div>}
    </div>
  );
}

export function StateHistoryPage({
  theme,
  onNavigate,
}: {
  theme: 'light' | 'dark';
  onNavigate: (id: PageId) => void;
}) {
  const data = useMemo(
    () => ({
      a: Array.from({ length: 48 }, (_, i) => ({ x: i, y: Number((50 + Math.sin(i * 0.24) * 22).toFixed(1)) })),
      b: Array.from({ length: 48 }, (_, i) => ({ x: i, y: Number((38 + Math.cos(i * 0.2) * 16 + i * 0.3).toFixed(1)) })),
    }),
    []
  );

  return (
    <DocPage pageId="interactivity/state-history" onNavigate={onNavigate}>
      <DocExample
        id="state-live"
        kicker="Serializable Analytics State"
        title="Live ChartSavedState v1 Serializer & Undo/Redo Stack"
        description="Zoom in, toggle a legend item, or click anywhere on the plot to drop a point annotation. Click Snapshot JSON, edit values or reset the chart, then click Restore JSON — or step Undo/Redo in the toolbar."
        code={`function SavedStateControls() {
  const { exportJSON, importJSON, undo, redo, canUndo, canRedo, resetState } = useChartState();

  const saveToBackend = () => {
    const payload = exportJSON(false);
    localStorage.setItem('dashboard-chart-v1', payload);
  };

  return (
    <div>
      <button onClick={undo} disabled={!canUndo}>Undo</button>
      <button onClick={redo} disabled={!canRedo}>Redo</button>
      <button onClick={saveToBackend}>Save View</button>
      <button onClick={() => importJSON(localStorage.getItem('dashboard-chart-v1') ?? '')}>Restore</button>
      <button onClick={resetState}>Reset</button>
    </div>
  );
}`}
      >
        <ChartProvider theme={theme} tooltipMode="nearest">
          <StateInspectorInner data={data} />
        </ChartProvider>
      </DocExample>

      <section id="state-schema" className="doc-section">
        <h2 className="doc-h2">ChartSavedState v1 Schema</h2>
        <CodeBlock
          title="TypeScript Schema"
          code={`interface ChartSavedState {
  version: 1;
  viewport: {
    x?: [number, number];
    y?: [number, number];
    yRight?: [number, number];
    isZoomed: boolean;
  };
  visibility: Record<string, boolean>;
  soloSeriesId: string | null;
  seriesOverrides: Record<string, { color?: string; opacity?: number; lineWidth?: number; name?: string }>;
  annotations: AnnotationConfig[];
  selection: {
    seriesIds: string[];
    points: Array<{ seriesId: string; index: number }>;
    brushRange?: { x?: [number, number]; y?: [number, number] } | null;
  };
  options?: { renderer?: 'auto' | 'canvas' | 'webgl'; theme?: string };
}`}
        />
      </section>

      <section id="state-api" className="doc-section">
        <ApiTable title="useChartState & Persistence API" rows={STATE_API_ROWS} />
      </section>
    </DocPage>
  );
}
