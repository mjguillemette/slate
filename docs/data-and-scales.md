# Data Model, Scales & Axis Customization

Understanding Slate's data compiler and scale architecture unlocks full control over scientific plots, financial terminals, log/symlog distributions, inverted depth/ranking charts, and multi-million-point datasets.

---

## Data Input Formats

All XY series (`line`, `area`, `scatter`, `bar`) normalize cleanly into internal columnar `Float64Array` buffers during compilation:

### 1. Object Array (Ergonomic)

Best when attaching per-point metadata (`meta`), labels, variable point sizes, or per-point colors (supported on `scatter` series):

```ts
const data = [
  { x: new Date('2026-06-01T00:00:00Z'), y: 42.1, meta: { host: 'us-east-1a' } },
  { x: new Date('2026-06-01T01:00:00Z'), y: null }, // gap/break in line or area
  { x: new Date('2026-06-01T02:00:00Z'), y: 48.7, size: 12, color: '#c83e32' },
];
```

### 2. Tuple Array (Compact)

```ts
const data: Array<[number, number | null]> = [
  [0, 12.5],
  [1, null],
  [2, 18.2],
];
```

### 3. Columnar Typed Arrays (Zero-Copy High Throughput)

Recommended whenever plotting > 10,000 points or > 100 series. Pass `Float64Array` / `Float32Array` directly (and share a single `x` buffer across all aligned series!):

```ts
const sharedX = new Float64Array(100_000);
const yA = new Float64Array(100_000);
const yB = new Float64Array(100_000);
// Use NaN to encode missing values / line breaks:
yA[500] = NaN;

const series = [
  { id: 'a', type: 'line', data: { x: sharedX, y: yA } },
  { id: 'b', type: 'line', data: { x: sharedX, y: yB } },
];
```

---

## Scale Types (`xAxis.type` / `yAxis.type`)

| Scale Type | Behavior | Key Options |
| --- | --- | --- |
| `'linear'` | Standard continuous domain with Wilkinson/Heckbert nice ticks | `min` (`number \| 'auto' \| 'dataMin'`), `max` (`number \| 'auto' \| 'dataMax'`), `nice`, `domainPadding`, `tickCount`, `tickValues`, `invert` |
| `'log'` | Logarithmic scale (`logBase` default `10`); safe positive domain clamping | `logBase` (`10`, `2`, etc.), `min`, `max` |
| `'symlog'` | Symmetric log via $\operatorname{asinh}(x / c)$ — handles negative, zero, and multi-decade positive spans seamlessly | `symlogConstant` (linear threshold $c$, default `1`) |
| `'time'` | Calendar-aware stepping across 32 intervals (`1ms` → `100yr`) with adaptive multi-level formatting | `timezone: 'utc' \| 'local'` |
| `'band'` | Categorical discrete scale backed by a continuous index domain `[-0.5, N - 0.5]` so bar/box charts zoom & pan smoothly | `categories`, `paddingInner`, `paddingOuter` |

---

## Advanced Axis Configuration

### Inverted Axes (Rankings, Depth Profiles, Latency)

Flip any axis direction with `invert`:

```tsx
<Chart height={320}>
  <XAxis label="Temperature (°C)" />
  <YAxis label="Ocean Depth (m)" invert />
  <LineSeries id="ctd" data={depthProfile} />
</Chart>
```

### Auto-Scale Y Axis on Horizontal Zoom (`autoScaleOnZoom`)

Ideal for financial candlesticks/prices and long-horizon telemetry: when users zoom or pan horizontally along X, Slate slices the visible X window in $O(\log n)$ time and automatically fits the Y domain to visible extrema with 6% headroom.

```tsx
<Chart zoomPan={{ axes: 'x', inertia: true }}>
  <XAxis type="time" timezone="utc" domainClamp />
  <YAxis label="Price ($)" autoScaleOnZoom />
  <LineSeries id="aapl" data={ohlcClose} />
</Chart>
```

### Domain Clamping (`domainClamp`)

Enabled by default (`domainClamp = true`) so users cannot pan or zoom past compiled data bounds. Pass an explicit `[min, max]` tuple for custom hard limits, or `domainClamp={false}` to allow unconstrained panning:

```tsx
<XAxis />                                // Clamped to compiled data extent by default
<YAxis domainClamp={[0, 100]} />         // Clamp strictly within [0, 100]
<XAxis domainClamp={false} />            // Opt out for unconstrained panning/zooming
```

### Explicit Custom Tick Values & Formatters

Override automatic tick spacing with explicit `tickValues`, custom `tickFormat`, rotated labels, or frameless Tufte spines:

```tsx
<XAxis
  tickValues={[0, 25, 50, 75, 100]}
  tickFormat={(v) => `${v}%`}
  tickRotation={-30}
  axisLine={true}
  tickLine={true}
/>
<YAxis
  tickFormat={(v) => `$${Number(v).toLocaleString()}`}
  axisLine={false}   // Pure Tufte frameless Y axis
  tickLine={false}
/>
```

### Multi-Axis (Dual Left / Right Y Axes)

Bind any series or annotation to `yAxisId="right"` and configure `<YAxis position="right" />` (or `yAxisRight` prop):

```tsx
<YAxis position="left" label="Requests / sec" />
<YAxis position="right" label="Error Rate (%)" min={0} max={15} />
<AreaSeries id="rps" data={rpsData} yAxisId="left" />
<LineSeries id="err" data={errData} yAxisId="right" color="#c83e32" />
<ReferenceLine axis="y" yAxisId="right" value={5} label="5% Alert" color="#c83e32" />
```
