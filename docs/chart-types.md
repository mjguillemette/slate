# Chart Types Reference

Every chart type in Slate compiles into the same unified coordinate and interaction engine, meaning all marks support zoom/pan, hover tooltips, legend visibility & soloing, annotations, state serialization, and PNG/SVG/CSV export out of the box.

---

## 1. Line Chart (`<LineSeries>` / `type: 'line'`)

Supports straight polylines, overshoot-free Fritsch-Carlson monotone cubic splines, step functions, dashed lines, null gap handling, point markers, and pixel-exact **M4** / **LTTB** decimation.

```tsx
<LineSeries
  id="metric-a"
  name="Model v3"
  data={points}
  curve="monotone"        // 'linear' | 'monotone' | 'step-before' | 'step-after' | 'step-mid'
  lineWidth={2}
  lineDash={[5, 3]}       // optional dash pattern
  connectNulls={false}    // break line across null / NaN values
  showPoints={false}
  pointRadius={3}
  decimation="m4"         // 'm4' (default, pixel-exact) | 'lttb' | 'none'
/>
```

> **Performance note:** Straight solid lines (`curve="linear"`, no `lineDash`, no `showPoints`) automatically route to the WebGL2 single-draw-call backend once total vertices exceed `webglThreshold.vertices` (default `15,000`) or series exceed `webglThreshold.series` (default `60`). Note that WebGL2 `gl.LINE_STRIP` renders at 1 physical device pixel for maximum throughput; set `renderer="canvas"` if you need thick multi-pixel lines above the threshold.

---

## 2. Scatter Plot (`<ScatterSeries>` / `type: 'scatter'`)

Supports 5 geometric marker shapes (`'circle'`, `'square'`, `'triangle'`, `'diamond'`, `'cross'`), variable bubble size encoding (`sizeRange`), per-point colors, and automatic CSR 2D Spatial Grid hit-testing.

```tsx
<ScatterSeries
  id="cohort-a"
  name="Cohort Alpha"
  data={points}
  shape="diamond"         // 'circle' | 'square' | 'triangle' | 'diamond' | 'cross'
  pointRadius={4}
  sizeRange={[3, 10]}     // maps point `size` field to pixel radius [min, max]
  opacity={0.75}
  strokeColor="#111214"
  strokeWidth={1}
/>
```

Dense scatter clouds without per-point colors or `strokeColor` automatically render on the WebGL2 instanced Signed Distance Field (SDF) shader for crisp anti-aliased shapes at 250,000+ points.

---

## 3. Area & Stacked Area (`<AreaSeries>` / `type: 'area'`)

Supports baseline anchoring (`'zero'`, `'min'`, or custom numeric baseline), flat editorial tint or vertical gradient fill, and aligned multi-series stacking (absolute or `100%` normalized).

```tsx
<AreaSeries
  id="web"
  name="Web"
  data={webData}
  stackGroup="platform"   // series sharing a stackGroup stack cleanly
  stackNormalize="none"   // 'none' | 'percent' (100% normalized)
  curve="monotone"
  fillOpacity={0.28}
  gradient={false}
  baseline="zero"
  showPoints={false}
  pointRadius={3}
/>
```

Toggling any stacked series off in `<Legend>` automatically recalculates the remaining stack and 100% percentages.

---

## 4. Bar, Stacked Bar & Diverging Bar (`<BarSeries>` / `type: 'bar'`)

Supports vertical & horizontal orientations, automatic column grouping across unstacked bar series, stacked bars, 100% normalized stacked bars, and **diverging positive/negative stacks** (positive values stack upward from `0`, negative values stack downward from `0`).

```tsx
{/* Grouped horizontal bars */}
<BarSeries id="cloud" name="Cloud" data={cloudData} orientation="horizontal" />
<BarSeries id="ent" name="Enterprise" data={entData} orientation="horizontal" />

{/* 100% Stacked vertical bars */}
<BarSeries id="a" name="A" data={aData} stackGroup="mix" stackNormalize="percent" />
<BarSeries id="b" name="B" data={bData} stackGroup="mix" stackNormalize="percent" />
```

**Graphic design defaults:**
- Bars default to `borderRadius={0}` for exact, undistorted height comparison (pass `borderRadius` to override).
- Unstacked bars also support per-bar `y0` baselines for range, Gantt, or waterfall charts.
- Horizontal bar charts automatically reserve left padding for category labels based on label length.
- Categorical `BandScale` uses a continuous underlying index domain, so bar charts smoothly zoom and pan across categories.

---

## 5. Histogram & Stacked Histogram (`<HistogramSeries>` / `type: 'histogram'`)

Pass raw numeric samples directly — Slate computes optimal bin edges and densities in zero-dependency TypeScript.

```tsx
{/* Single Histogram */}
<HistogramSeries
  id="latency"
  name="Latency (ms)"
  values={rawFloat64Samples}
  binMethod="fd"            // 'auto' | 'fd' | 'scott' | 'sturges' | 'count' | 'width' | 'edges'
  normalization="density"   // 'count' | 'probability' | 'density'
/>

{/* Aligned Stacked Histogram */}
<HistogramSeries id="c1" name="Cohort A" values={a} binMethod="count" binCount={28} stackGroup="dist" stackNormalize="percent" />
<HistogramSeries id="c2" name="Cohort B" values={b} binMethod="count" binCount={28} stackGroup="dist" stackNormalize="percent" />
```

When multiple `<HistogramSeries>` share a `stackGroup`, Slate pools all visible samples to compute **aligned shared bin edges**, guaranteeing every cohort aligns cleanly on identical bin boundaries.

---

## 6. Box Plot with Outliers (`<BoxPlotSeries>` / `type: 'boxplot'`)

Computes exact R-7 linear-interpolated quartiles (`Q1`, `median`, `Q3`), IQR, mean, confidence notches ($\text{median} \pm 1.58 \cdot \text{IQR} / \sqrt{n}$), configurable whiskers, and deterministic low-discrepancy jittered outliers with preserved original sample indices and metadata.

```tsx
<BoxPlotSeries
  id="variants"
  name="Experiment Variants"
  data={[
    { x: 'Baseline', values: baselineSamples, meta: baselineMeta },
    { x: 'Variant A', values: variantASamples, meta: variantAMeta },
  ]}
  orientation="vertical"      // 'vertical' | 'horizontal'
  whiskerMode="tukey"         // 'tukey' (1.5×IQR snapped to inliers) | 'percentile' | 'minmax'
  whiskerMultiplier={1.5}
  whiskerPercentiles={[5, 95]}
  showNotch={true}
  showMean={true}
  showOutliers={true}
  jitterOutliers={true}
  outlierColor="#c83e32"
/>
```

**Outlier-first hit testing:** Hovering an individual outlier circle prioritizes that outlier in `<Tooltip>` (showing exact value, sample index, and custom `meta`), while hovering the box body displays the full 5-number summary, mean, IQR, sample count `N`, and outlier count.

---

## 7. Time Series (`<XAxis type="time" />`)

Any `line`, `area`, `scatter`, `bar`, or annotation supports millisecond timestamps, `Date` instances, or ISO date strings when `xAxis.type === 'time'`.

```tsx
<XAxis type="time" timezone="utc" label="Timestamp (UTC)" />
```

- Calendar-aware stepping across 32 intervals from `1ms` up to `100 years` in both `'utc'` and `'local'` timezones.
- Tick formatting adapts automatically as you zoom in (e.g., `2026` → `Jun 2026` → `Jun 14` → `14:30` → `14:30:05.250`).
- Camera-relative Float64→Float32 origin shifting in WebGL2 prevents floating-point jitter on modern Unix millisecond timestamps (`~1.79e12`).

---

## 8. Dual-Axis & Composite Charts

Combine any mark types (`bar` + `line`, `area` + `scatter`, etc.) on the same `<ChartCanvas>` and bind secondary series to `yAxisId="right"`:

```tsx
<YAxis position="left" label="Revenue ($M)" />
<YAxis position="right" label="Margin (%)" min={0} max={40} />
<BarSeries id="rev" data={revData} yAxisId="left" />
<LineSeries id="margin" data={marginData} yAxisId="right" />
```
