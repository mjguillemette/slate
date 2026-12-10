# Streaming, Real-Time Telemetry & Large-Scale Data Patterns

Real-time observability dashboards, industrial sensors, and financial orderbooks often ingest 10–1,000+ samples per second. Rebuilding React state arrays on every tick wastes CPU and causes garbage-collection frame drops. Slate solves this with an imperative columnar streaming pipeline directly on `ChartEngine`.

---

## 1. Zero-React-Churn Streaming (`engine.appendPoints`)

Attach an `engineRef` to `<Chart>` (or read `engine` from `useChart()`) and push new samples directly into the target series' `Float64Array` buffers:

```tsx
import { useEffect, useMemo, useRef } from 'react';
import { Chart, LineSeries, Tooltip, XAxis, YAxis, type ChartEngine } from 'slate';

export function LiveSensorPlot() {
  const engineRef = useRef<ChartEngine | null>(null);
  const initialData = useMemo(() => ({ x: new Float64Array(0), y: new Float64Array(0) }), []);

  useEffect(() => {
    let t = Date.now();
    let v = 50;
    const timer = window.setInterval(() => {
      t += 100;
      v += (Math.random() - 0.5) * 3;
      engineRef.current?.appendPoints('sensor-1', t, v, {
        maxPoints: 600,     // rolling 60-second window at 10 Hz
        autoFollow: true,   // keeps zoomed viewports scrolling smoothly with newest data
      });
    }, 100);
    return () => clearInterval(timer);
  }, []);

  return (
    <Chart engineRef={engineRef} height={260} tooltipMode="nearest">
      <XAxis type="time" timezone="utc" label="UTC Time" />
      <YAxis label="Reading" />
      <LineSeries id="sensor-1" name="Live Telemetry" data={initialData} />
      <Tooltip />
    </Chart>
  );
}
```

### Batch Appending & Buffer Persistence

When WebSocket messages arrive in batches (e.g., 50 samples per packet), pass `Float64Array` or `number[]` directly to `appendPoints`. Internally, `ChartEngine` maintains amortized $O(1)$ growable buffers (using in-place `copyWithin` for rolling windows) that automatically survive legend toggles, theme changes, and annotation updates until you replace the series data via `updateSeriesData()` or a new `data` prop.

```ts
engine.appendPoints('sensor-1', batchTimestampsFloat64, batchValuesFloat64, {
  maxPoints: 50_000,
  autoFollow: true,
});
```

---

## 2. Imperative Full-Series Replacement (`updateSeriesData`)

If an upstream store or Web Worker produces a brand-new `Float64Array` buffer, swap it imperatively without triggering React tree reconciliation:

```ts
engine.updateSeriesData('signal-a', { x: nextX, y: nextY });
```

---

## 3. Server-Driven Zoom & Progressive Resolution Loading

For multi-year telemetry stored in a time-series database (TimescaleDB, ClickHouse, Prometheus), pair `onViewportChange` with `xAxis.domainClamp` and `yAxis.autoScaleOnZoom`:

```tsx
const engineRef = useRef<ChartEngine | null>(null);
const fetchRef = useRef<number | null>(null);
const initialMetrics = useMemo(() => ({ x: initialXs, y: initialYs }), [initialXs, initialYs]);

<Chart
  engineRef={engineRef}
  zoomPan={{ axes: 'x', inertia: true }}
  xAxis={{ type: 'time', timezone: 'utc', domainClamp: true }}
  yAxis={{ autoScaleOnZoom: true }}
  onViewportChange={(domain) => {
    if (fetchRef.current) clearTimeout(fetchRef.current);
    fetchRef.current = window.setTimeout(async () => {
      const [startMs, endMs] = domain.x;
      const hiRes = await fetchTimeSeriesSlice(startMs, endMs);
      engineRef.current?.updateSeriesData('metrics', hiRes);
    }, 180);
  }}
>
  <LineSeries id="metrics" name="Telemetry" data={initialMetrics} />
</Chart>
```

---

## 4. Inspecting Visible Window Statistics (`getVisibleData`)

Query the exact visible subarray slice for any series in $O(\log n)$ time without copying memory (`Float64Array.subarray`):

```ts
const slice = engine.getVisibleData('sensor-1');
if (slice && slice.y.length > 0) {
  let sum = 0;
  for (let i = 0; i < slice.y.length; i++) sum += slice.y[i];
  console.log('Visible window mean:', sum / slice.y.length);
}
```

---

## 5. Web Worker Data Preparation with Transferables

For multi-million-point CSV/Parquet ingestion, parse raw rows into `Float64Array` columns inside a Web Worker and transfer ownership (`postMessage({ x, y }, [x.buffer, y.buffer])`) in zero milliseconds — then pass `{ x, y }` straight into Slate's `series` prop.
