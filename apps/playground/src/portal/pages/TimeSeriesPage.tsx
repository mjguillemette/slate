import { useMemo, useState } from 'react';
import {
  AreaSeries,
  ChartCanvas,
  ChartProvider,
  ChartToolbar,
  Legend,
  LineSeries,
  ReferenceBand,
  ReferenceLine,
  Tooltip,
  XAxis,
  YAxis,
  createSyncGroup,
  useSelection,
} from '@mjguillemette/slate';
import { generateSyncedTimeSeries } from '../../data/generators';
import { ApiTable, DocExample, DocPage, type ApiRow } from '../components';
import type { PageId } from '../navigation';

const SYNC_API_ROWS: readonly ApiRow[] = [
  { name: 'XAxis.type', type: "'time'", defaultValue: 'auto for Date', description: 'Enables calendar-aware TimeScale (years, months, days, hours, minutes, seconds, milliseconds).' },
  { name: 'XAxis.timezone', type: "'utc' | 'local'", defaultValue: "'local'", description: 'Switches tick alignment and label formatting between UTC and browser local timezone.' },
  { name: 'createSyncGroup(opts)', type: '(opts?: SyncGroupOptions) => ChartSyncGroup', defaultValue: '—', description: 'Creates a lightweight event hub linking multiple charts.' },
  { name: 'syncHover', type: 'boolean', defaultValue: 'true', description: 'Mirrors crosshair & tooltip position across all charts in the sync group.' },
  { name: 'syncZoomPan', type: "'x' | 'y' | 'xy' | false", defaultValue: "'x'", description: 'Synchronizes viewport zoom & pan domains across linked charts.' },
  { name: 'syncBrush', type: 'boolean', defaultValue: 'true', description: 'Mirrors active brush selection intervals across every peer chart.' },
];

function BrushSummaryBadge() {
  const sel = useSelection();
  if (!sel.brushRange?.x) return null;
  const start = new Date(sel.brushRange.x[0]).toISOString().slice(0, 16).replace('T', ' ');
  const end = new Date(sel.brushRange.x[1]).toISOString().slice(0, 16).replace('T', ' ');
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11 }}>
      <span className="mono" style={{ borderLeft: '2px solid var(--accent)', paddingLeft: 8 }}>
        BRUSH: {start} → {end} UTC
      </span>
      <button type="button" className="seg-btn standalone-btn" onClick={sel.clearSelection}>
        Clear
      </button>
    </div>
  );
}

export function TimeSeriesPage({
  theme,
  onNavigate,
}: {
  theme: 'light' | 'dark';
  onNavigate: (id: PageId) => void;
}) {
  const isDark = theme === 'dark';
  const [timezone, setTimezone] = useState<'utc' | 'local'>('utc');
  const [syncBrush, setSyncBrush] = useState(true);
  const syncGroup = useMemo(
    () => createSyncGroup({ syncHover: true, syncZoomPan: 'x', syncBrush }),
    [syncBrush]
  );
  const ts = useMemo(() => generateSyncedTimeSeries(512), []);

  return (
    <DocPage pageId="charts/time-series" onNavigate={onNavigate}>
      <DocExample
        id="ts-linked"
        kicker="Calendar Time Scale & Sync Group"
        title="Synchronized Telemetry Panels (Hover, Zoom/Pan & Brush)"
        description="Zoom with the mouse wheel, switch to Brush mode in the toolbar, or sweep the cursor across either chart. Both panels synchronize crosshairs, time windows, and brushed incident intervals in real time."
        code={`const syncGroup = useMemo(
  () => createSyncGroup({ syncHover: true, syncZoomPan: 'x', syncBrush: ${syncBrush} }),
  []
);

<>
  <ChartProvider syncGroup={syncGroup} tooltipMode="x" crosshair={{ x: true, labels: true }} zoomPan={{ axes: 'x', inertia: true }}>
    <ChartCanvas height={230}>
      <XAxis type="time" timezone="${timezone}" label="Timestamp (${timezone.toUpperCase()})" />
      <YAxis position="left" label="CPU (%)" />
      <YAxis position="right" label="P99 Latency (ms)" />
      <ReferenceBand axis="x" from={incidentStart} to={incidentEnd} label="Incident #418" color="#c83e32" />
      <AreaSeries id="cpu" name="Cluster CPU (%)" data={{ x: xs, y: cpu }} yAxisId="left" fillOpacity={0.16} gradient={false} />
      <LineSeries id="p99" name="P99 Latency (ms)" data={{ x: xs, y: p99 }} yAxisId="right" color="#c83e32" />
      <Tooltip />
    </ChartCanvas>
  </ChartProvider>

  <ChartProvider syncGroup={syncGroup} tooltipMode="x" crosshair={{ x: true, labels: true }} zoomPan={{ axes: 'x', inertia: true }}>
    <ChartCanvas height={210}>
      <XAxis type="time" timezone="${timezone}" />
      <YAxis position="left" label="Requests / sec" />
      <YAxis position="right" label="Error Rate (%)" />
      <AreaSeries id="rps" name="Throughput" data={{ x: xs, y: rps }} yAxisId="left" />
      <LineSeries id="err" name="Error Rate (%)" data={{ x: xs, y: errs }} yAxisId="right" />
      <Tooltip />
    </ChartCanvas>
  </ChartProvider>
</>`}
        controls={
          <>
            <div className="control-group">
              <span className="control-label">Timezone</span>
              <div className="seg-group">
                <button type="button" className={`seg-btn ${timezone === 'utc' ? 'active' : ''}`} onClick={() => setTimezone('utc')}>
                  UTC
                </button>
                <button type="button" className={`seg-btn ${timezone === 'local' ? 'active' : ''}`} onClick={() => setTimezone('local')}>
                  Local
                </button>
              </div>
            </div>
            <button type="button" className={`seg-btn standalone-btn ${syncBrush ? 'active' : ''}`} onClick={() => setSyncBrush((v) => !v)}>
              Sync Brush: {syncBrush ? 'ON' : 'OFF'}
            </button>
          </>
        }
      >
        <ChartProvider
          theme={theme}
          syncGroup={syncGroup}
          tooltipMode="x"
          crosshair={{ x: true, labels: true }}
          zoomPan={{ axes: 'x', inertia: true }}
          title="Cluster CPU & P99 Latency"
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <ChartToolbar exportFilename="slate-ts-top" />
            <BrushSummaryBadge />
          </div>
          <div className="plot-surface">
            <ChartCanvas height={235}>
              <XAxis type="time" timezone={timezone} label={`Timestamp (${timezone.toUpperCase()})`} />
              <YAxis position="left" label="CPU (%)" />
              <YAxis position="right" label="P99 Latency (ms)" />
              <ReferenceBand axis="x" from={ts.incidentStart} to={ts.incidentEnd} label="Incident #418" color={isDark ? '#e86558' : '#c83e32'} opacity={0.12} />
              <ReferenceLine axis="y" yAxisId="right" value={150} label="P99 150ms" color={isDark ? '#e6a43b' : '#c67d14'} />
              <AreaSeries id="cpu" name="Cluster CPU (%)" data={{ x: ts.xs, y: ts.cpu }} yAxisId="left" fillOpacity={0.16} gradient={false} lineWidth={1.6} />
              <LineSeries id="p99" name="P99 Latency (ms)" data={{ x: ts.xs, y: ts.p99 }} yAxisId="right" color={isDark ? '#e86558' : '#c83e32'} lineWidth={2} />
              <Tooltip />
            </ChartCanvas>
          </div>
          <Legend showHoverValues />
        </ChartProvider>

        <div style={{ height: 10 }} />

        <ChartProvider
          theme={theme}
          syncGroup={syncGroup}
          tooltipMode="x"
          crosshair={{ x: true, labels: true }}
          zoomPan={{ axes: 'x', inertia: true }}
          title="Throughput & Error Rate"
        >
          <div className="plot-surface">
            <ChartCanvas height={210}>
              <XAxis type="time" timezone={timezone} />
              <YAxis position="left" label="Requests / sec" />
              <YAxis position="right" label="Error Rate (%)" />
              <ReferenceBand axis="x" from={ts.incidentStart} to={ts.incidentEnd} label="Incident #418" color={isDark ? '#e86558' : '#c83e32'} opacity={0.12} />
              <AreaSeries id="rps" name="Throughput (req/s)" data={{ x: ts.xs, y: ts.rps }} yAxisId="left" color={isDark ? '#3fb88b' : '#1b7f5c'} fillOpacity={0.16} gradient={false} lineWidth={1.6} />
              <LineSeries id="err" name="Error Rate (%)" data={{ x: ts.xs, y: ts.errs }} yAxisId="right" color={isDark ? '#e86558' : '#c83e32'} lineWidth={2} />
              <Tooltip />
            </ChartCanvas>
          </div>
          <Legend showHoverValues />
        </ChartProvider>
      </DocExample>

      <section id="ts-calendar" className="doc-section">
        <h2 className="doc-h2">Calendar Ticks &amp; Timezone Switching</h2>
        <p className="doc-p">
          Slate&apos;s built-in <code>TimeScale</code> requires zero date libraries (no Moment, Day.js, or date-fns). It snaps ticks cleanly to calendar boundaries (years, quarters, months, weeks, midnight boundaries, 6h/1h/15m/5m/1m intervals, down to sub-second milliseconds) and updates axis labels automatically as you zoom in or toggle <code>timezone=&quot;utc&quot;</code> vs <code>&quot;local&quot;</code>.
        </p>
      </section>

      <section id="ts-api" className="doc-section">
        <ApiTable title="Time Scale & Sync Group API" rows={SYNC_API_ROWS} />
      </section>
    </DocPage>
  );
}
