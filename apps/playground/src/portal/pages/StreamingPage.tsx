import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Chart,
  LineSeries,
  Tooltip,
  XAxis,
  YAxis,
  type ChartEngine,
} from '@mjguillemette/slate';
import { ApiTable, CodeBlock, DocExample, DocPage, type ApiRow } from '../components';
import type { PageId } from '../navigation';

const STREAM_API_ROWS: readonly ApiRow[] = [
  { name: 'engine.appendPoints(id, x, y, opts?)', type: '(seriesId, x, y, { maxPoints?, autoFollow? }) => void', defaultValue: '—', description: 'Appends 1 or N points into growable power-of-2 Float64Array buffers with zero React re-renders per tick.' },
  { name: 'options.maxPoints', type: 'number', defaultValue: '0 (unbounded)', description: 'Rolling window ring eviction cap — keeps memory O(maxPoints) for 24/7 telemetry dashboards.' },
  { name: 'options.autoFollow', type: 'boolean', defaultValue: 'false', description: 'Smoothly scrolls a zoomed X window forward to track the newest incoming timestamp.' },
  { name: 'engine.updateSeriesData(id, nextData)', type: '(seriesId: string, nextData: SeriesDataInput) => void', defaultValue: '—', description: 'Imperatively replaces an entire series buffer (e.g. after server-driven zoom level-of-detail fetch).' },
  { name: 'engine.getVisibleData(id)', type: '(seriesId: string) => { x, y, startIndex, endIndex } | null', defaultValue: '—', description: 'Returns a zero-copy Float64Array subarray slice of the visible viewport range.' },
];

export function StreamingPage({
  theme,
  onNavigate,
}: {
  theme: 'light' | 'dark';
  onNavigate: (id: PageId) => void;
}) {
  const engineRef = useRef<ChartEngine | null>(null);
  const [running, setRunning] = useState(true);
  const [intervalMs, setIntervalMs] = useState(80);
  const [maxPoints, setMaxPoints] = useState(180);
  const [ingested, setIngested] = useState(60);

  const initial = useMemo(() => {
    const now = Date.now();
    const x = new Float64Array(60);
    const y = new Float64Array(60);
    let val = 50;
    for (let i = 0; i < 60; i++) {
      x[i] = now - (60 - i) * 100;
      val += Math.sin(i * 0.25) * 1.6;
      y[i] = val;
    }
    return { data: { x, y }, lastT: x[59], lastV: val };
  }, []);

  const stateRef = useRef({ t: initial.lastT, v: initial.lastV, step: 60 });

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      const s = stateRef.current;
      s.step += 1;
      s.t += intervalMs;
      s.v = Math.max(8, Math.min(95, s.v + (Math.random() - 0.5) * 4.2 + Math.sin(s.step * 0.14) * 1.1));
      engineRef.current?.appendPoints('live-feed', s.t, s.v, { maxPoints, autoFollow: true });
      if (s.step % 5 === 0) setIngested(s.step);
    }, intervalMs);
    return () => clearInterval(id);
  }, [running, intervalMs, maxPoints]);

  return (
    <DocPage pageId="customization/streaming" onNavigate={onNavigate}>
      <DocExample
        id="stream-live"
        kicker="Zero-Re-Render Incremental Ingestion"
        title="Live Rolling-Window Telemetry Feed (appendPoints)"
        description="Calls engine.appendPoints() imperatively into pre-allocated Float64Array buffers — zero React fiber reconciliations per tick, and streamed points survive subsequent legend toggles or theme switches."
        code={`const engineRef = useRef<ChartEngine | null>(null);

useEffect(() => {
  const ws = new WebSocket('wss://telemetry.example.com/stream');
  ws.onmessage = (evt) => {
    const { timestamps, values } = JSON.parse(evt.data);
    engineRef.current?.appendPoints('live-feed', timestamps, values, {
      maxPoints: ${maxPoints},
      autoFollow: true,
    });
  };
  return () => ws.close();
}, []);

<Chart engineRef={engineRef} height={240} tooltipMode="nearest">
  <XAxis type="time" timezone="utc" label="UTC Live Stream" />
  <YAxis label="Throughput" min={0} max={100} />
  <LineSeries id="live-feed" name="Live Telemetry Feed" data={initialData} lineWidth={1.8} />
  <Tooltip />
</Chart>`}
        controls={
          <>
            <div className="seg-group">
              <button type="button" className={`seg-btn ${running ? 'active' : ''}`} onClick={() => setRunning(true)}>
                Stream Live
              </button>
              <button type="button" className={`seg-btn ${!running ? 'active' : ''}`} onClick={() => setRunning(false)}>
                Pause
              </button>
            </div>
            <select className="select-input" value={intervalMs} onChange={(e) => setIntervalMs(Number(e.target.value))}>
              <option value={16}>60 Hz (16ms)</option>
              <option value={80}>12.5 Hz (80ms)</option>
              <option value={250}>4 Hz (250ms)</option>
            </select>
            <select className="select-input" value={maxPoints} onChange={(e) => setMaxPoints(Number(e.target.value))}>
              <option value={100}>Window: 100 pts</option>
              <option value={180}>Window: 180 pts</option>
              <option value={400}>Window: 400 pts</option>
            </select>
          </>
        }
      >
        <div className="mono" style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
          ROLLING WINDOW: {maxPoints} PTS · RATE: {Math.round(1000 / intervalMs)} HZ · INGESTED: {ingested.toLocaleString()} SAMPLES
        </div>
        <div className="plot-surface">
          <Chart engineRef={engineRef} theme={theme} height={240} tooltipMode="nearest" crosshair={{ x: true, y: true, labels: true }}>
            <XAxis type="time" timezone="utc" label="UTC Live Stream" />
            <YAxis label="Throughput" min={0} max={100} />
            <LineSeries id="live-feed" name="Live Telemetry Feed" data={initial.data} lineWidth={1.8} />
            <Tooltip />
          </Chart>
        </div>
      </DocExample>

      <section id="stream-patterns" className="doc-section">
        <h2 className="doc-h2">Batching, WebSockets &amp; Server Zoom Loading</h2>
        <p className="doc-p">
          For ultra-high-frequency feeds (&gt;1,000 events/sec), buffer samples in a plain array or <code>Float64Array</code> and flush once per <code>requestAnimationFrame</code> via a single batched <code>appendPoints(id, batchX, batchY)</code> call. For multi-terabyte historical ranges, listen to <code>onViewportChange</code> with a debounce and call <code>engine.updateSeriesData()</code> with higher-resolution data fetched from your backend.
        </p>
        <CodeBlock
          title="Server-Driven Zoom-Level Fetching"
          code={`const handleViewportChange = useMemo(
  () =>
    debounce(async (domain: ViewportDomain) => {
      const [startMs, endMs] = domain.x;
      const res = await fetch(\`/api/metrics?from=\${Math.floor(startMs)}&to=\${Math.ceil(endMs)}\`);
      const { x, y } = await res.json();
      engineRef.current?.updateSeriesData('metric', {
        x: new Float64Array(x),
        y: new Float64Array(y),
      });
    }, 180),
  []
);`}
        />
      </section>

      <section id="stream-api" className="doc-section">
        <ApiTable title="Streaming & Imperative Data API" rows={STREAM_API_ROWS} />
      </section>
    </DocPage>
  );
}
