# Architecture & Performance Engineering

Slate treats performance as a foundational architectural invariant rather than a post-hoc optimization. This document explains how Slate handles **10,000–25,000+ series** and **1,000,000+ data points** smoothly in a browser with zero external rendering libraries.

---

## 1. Zero-React-Overhead External Engine

All data compilation, scale math, hit testing, zoom/pan physics, and rendering live inside pure TypeScript `ChartEngine` (`slate/core`).

- React components subscribe via `useSyncExternalStore` to **isolated topics** (`data`, `viewport`, `hover`, `selection`, `legend`, `annotations`, `layout`, `metrics`, `state`, `theme`).
- Moving the pointer over 10,000 series updates only `<Tooltip>` and the lightweight interaction canvas; axes, gridlines, legends, toolbars, and WebGL buffers do **zero work**.
- Passing `series={...}` directly to `<Chart>` or `<ChartProvider>` bypasses creating one React Fiber per series.

---

## 2. Four-Layer Composited Rendering Pipeline

Every `<ChartCanvas>` mounts four aligned layers with independent dirty flags (`dirtyBase`, `dirtyData`, `dirtyOverlay`):

| Layer | Surface | Responsibilities | Redraw Frequency |
| --- | --- | --- | --- |
| **Layer 0** | Canvas 2D | Background ground, behind-data reference bands, gridlines, `beforeData` plugins | Resize, zoom/pan, theme, annotations |
| **Layer 1** | WebGL2 | GPU-accelerated high-density lines & instanced SDF scatter | Data upload once; uniform-only redraw on pan/zoom; tiny style-texture update on legend hover |
| **Layer 2** | Canvas 2D | Bars, stacked bars, histograms, box plots, areas, smooth/dashed lines, crisp axes, foreground annotations | Data/visibility change, zoom/pan, resize |
| **Layer 3** | Canvas 2D | Crosshair lines, hovered series highlight glow, hovered point halos, selections, live marquee box | Pointer hover / brush drag (**~0.2–0.4 ms**) |
| **Layer 4** | React DOM | `<Tooltip>` and `<CustomAnnotation>` positioned via GPU-composited `translate3d` | Only when hovered datum or viewport changes |

---

## 3. Hybrid Canvas 2D + WebGL2 Auto-Router

By default (`renderer="auto"`), Slate inspects the compiled dataset and routes each series to its optimal backend:

- **WebGL2 engages automatically** when eligible vertices exceed `webglThreshold.vertices` (default `15,000`) or eligible series exceed `webglThreshold.series` (default `60`).
- Straight solid lines (`type: 'line'`, `curve: 'linear'`, no dash, no `showPoints`) and uniform/sized scatter series (without `pointColors` or `strokeColor`) route to **WebGL2** while bars, histograms, box plots, areas, smooth curves, stroked/multi-colored scatter, axes, and annotations render crisply on **Canvas 2D** — composited seamlessly in one stack (including during PNG export!).
- Override explicitly at any time with `renderer="webgl"` or `renderer="canvas"`. If WebGL2 is unavailable or loses context (`webglcontextlost`), Slate falls back to Canvas 2D transparently.

### GPU Engineering Techniques in `WebGL2Renderer`

1. **Camera-Relative Float64 → Float32 Origin Shifting:** Modern millisecond timestamps (`~1.79e12`) exceed IEEE-754 32-bit float precision (`24` mantissa bits). Before uploading VBOs, Slate normalizes `(x - baseOriginX) / baseSpanX` in `Float64` into `[0, 1]` and applies pan/zoom via uniform transforms (`u_viewMin`, `u_viewInvSpan`). If zoom exceeds `5,000×`, coordinates automatically re-rebase around the active viewport.
2. **Single Draw-Call Multi-Series Lines:** All GPU line series are packed in `zIndex` order into one vertex buffer `(x, y, seriesId)` (12 bytes/vertex = 12 MB for 1M vertices) separated by WebGL2's native primitive restart index `0xFFFFFFFF`, rendering 10,000+ series in **one `gl.drawElements(gl.LINE_STRIP, ...)` call** (1 physical device pixel width; use `renderer="canvas"` for thick multi-pixel lines).
3. **2D `1024 × N` Series Style Texture:** Each series' RGBA visibility/dimming state is packed into an `RGBA8` texture of width `1024` (supporting up to `1,048,576` series on any GPU via `texelFetch`). For non-stacked charts, toggling visibility, soloing, or dimming 9,999 non-hovered lines updates only a 40 KB texture via `gl.texSubImage2D` in `< 0.05 ms` without touching vertex buffers.
4. **Instanced SDF Scatter Shader:** Draws hundreds of thousands of anti-aliased circles, squares, diamonds, triangles, and crosses in **one `gl.drawArraysInstanced` call** with GPU frustum culling.

---

## 4. Pixel-Exact M4 Decimation & Binary Search Slicing

For Canvas 2D line/area series with monotonic X coordinates:
- **Viewport Slicing (`sliceVisibleRange`)** finds the exact `[start, end]` index slice overlapping the current viewport in $O(\log n)$ time, including one neighbor on each side for clean edge clipping.
- **M4 Algorithm (`decimateM4`)** collapses each visible pixel column into at most 4 extremal points `(first, min, max, last)`. A 500,000-point time series collapses to ≤ 4,000 points while producing a **mathematically pixel-identical** line trace that preserves every single-sample spike and trough.

---

## 5. Sub-Millisecond Spatial Hit Testing

- **Scatter Clouds:** Built into a **Compressed Sparse Row (CSR) 2D Uniform Spatial Grid** using flat `Int32Array` buffers (zero per-cell JS arrays). Hover queries inspect only the cells intersecting the cursor radius in `< 0.2 ms` even across 250,000+ scatter points.
- **10,000+ Line Series:** Series bounding boxes prune non-overlapping traces immediately; remaining monotonic series run $O(\log n)$ `lowerBound` + exact segment-distance checks using **zero-allocation top-K selection** (allocating `HoverItem` objects only when a candidate enters the top-K closest hits), achieving **~1.5 ms** hover latency across 10,000 overlapping series (1,000,000 points).

---

## Best Practices for Massive Datasets

1. **Use Columnar Typed Arrays:** Supply `{ x: Float64Array, y: Float64Array }` (sharing `x` across series when timestamps/indices align) to eliminate JS object allocation and GC pauses.
2. **Use the Direct `series` Prop:** Above ~100 series, pass `series={array}` directly to `<ChartProvider>` instead of rendering `<LineSeries>` elements in JSX.
3. **Keep `series` Reference Memoized:** Wrap generated or transformed `series` arrays in `useMemo` so unrelated parent renders trigger zero recompilations.
4. **Use `<Legend>` Built-in Virtualization:** Keep `virtualizeThreshold` enabled (default `40`) and `searchable` active when displaying legends with hundreds or thousands of series.
5. **Inspect Live Telemetry:** Mount a tiny component using `useChartMetrics()` during development to verify `activeRenderer`, `compileMs`, `lastFrameMs`, `hitTestMs`, and `drawnPoints`.
