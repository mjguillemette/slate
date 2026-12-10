import type { Scale } from '../math/scales.js';
import { lowerBound } from '../math/stats.js';
import { projectScatterPoint, resolveClampOutliersConfig } from '../render/canvasRenderer.js';
import type {
  AreaSeriesConfig,
  BarSeriesConfig,
  BoxPlotSeriesConfig,
  CompiledSeries,
  HoverItem,
  LineSeriesConfig,
  PlotRect,
  ScatterSeriesConfig,
  ScatterShape,
  TooltipMode,
} from '../types.js';

interface CSRGridBucket {
  readonly cols: number;
  readonly rows: number;
  readonly minX: number;
  readonly minY: number;
  readonly invCellW: number;
  readonly invCellH: number;
  readonly cellOffsets: Int32Array;
  readonly entrySeries: Int32Array;
  readonly entryPoint: Int32Array;
  readonly count: number;
}

function buildCSRGrid(
  seriesList: readonly CompiledSeries[],
  yAxisId: 'left' | 'right',
  cols: number,
  rows: number
): CSRGridBucket {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let total = 0;

  for (let s = 0; s < seriesList.length; s++) {
    const ser = seriesList[s];
    if (ser.type !== 'scatter' || ser.yAxisId !== yAxisId || ser.pointCount === 0) continue;
    total += ser.pointCount;
    if (ser.minX < minX) minX = ser.minX;
    if (ser.maxX > maxX) maxX = ser.maxX;
    if (ser.minY < minY) minY = ser.minY;
    if (ser.maxY > maxY) maxY = ser.maxY;
  }

  const safeMinX = Number.isFinite(minX) ? minX : 0;
  const safeMinY = Number.isFinite(minY) ? minY : 0;
  const spanX = Number.isFinite(maxX - minX) && maxX > minX ? maxX - minX : 1;
  const spanY = Number.isFinite(maxY - minY) && maxY > minY ? maxY - minY : 1;
  const invCellW = cols / spanX;
  const invCellH = rows / spanY;
  const numCells = cols * rows;

  if (total === 0) {
    return {
      cols,
      rows,
      minX: safeMinX,
      minY: safeMinY,
      invCellW,
      invCellH,
      cellOffsets: new Int32Array(numCells + 1),
      entrySeries: new Int32Array(0),
      entryPoint: new Int32Array(0),
      count: 0,
    };
  }

  const cellIndex = (x: number, y: number): number => {
    let cx = Math.floor((x - safeMinX) * invCellW);
    let cy = Math.floor((y - safeMinY) * invCellH);
    if (cx < 0) cx = 0;
    else if (cx >= cols) cx = cols - 1;
    if (cy < 0) cy = 0;
    else if (cy >= rows) cy = rows - 1;
    return cy * cols + cx;
  };

  const counts = new Int32Array(numCells);
  for (let s = 0; s < seriesList.length; s++) {
    const ser = seriesList[s];
    if (ser.type !== 'scatter' || ser.yAxisId !== yAxisId) continue;
    const xs = ser.xs;
    const ys = ser.ys;
    const n = ser.pointCount;
    for (let i = 0; i < n; i++) {
      const y = ys[i];
      if (!Number.isFinite(y) || !Number.isFinite(xs[i])) continue;
      counts[cellIndex(xs[i], y)]++;
    }
  }

  const offsets = new Int32Array(numCells + 1);
  let running = 0;
  for (let c = 0; c < numCells; c++) {
    offsets[c] = running;
    running += counts[c];
  }
  offsets[numCells] = running;

  const cursors = offsets.slice(0, numCells);
  const entrySeries = new Int32Array(running);
  const entryPoint = new Int32Array(running);

  for (let s = 0; s < seriesList.length; s++) {
    const ser = seriesList[s];
    if (ser.type !== 'scatter' || ser.yAxisId !== yAxisId) continue;
    const xs = ser.xs;
    const ys = ser.ys;
    const n = ser.pointCount;
    for (let i = 0; i < n; i++) {
      const y = ys[i];
      if (!Number.isFinite(y) || !Number.isFinite(xs[i])) continue;
      const pos = cursors[cellIndex(xs[i], y)]++;
      entrySeries[pos] = s;
      entryPoint[pos] = i;
    }
  }

  return {
    cols,
    rows,
    minX: safeMinX,
    minY: safeMinY,
    invCellW,
    invCellH,
    cellOffsets: offsets,
    entrySeries,
    entryPoint,
    count: running,
  };
}

function queryCSRBucket(
  grid: CSRGridBucket,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
  visitor: (seriesIdx: number, pointIdx: number) => void
): void {
  if (grid.count === 0) return;
  let c0 = Math.floor((minX - grid.minX) * grid.invCellW);
  let c1 = Math.floor((maxX - grid.minX) * grid.invCellW);
  let r0 = Math.floor((minY - grid.minY) * grid.invCellH);
  let r1 = Math.floor((maxY - grid.minY) * grid.invCellH);
  if (c1 < 0 || c0 >= grid.cols || r1 < 0 || r0 >= grid.rows) return;
  if (c0 < 0) c0 = 0;
  if (c1 >= grid.cols) c1 = grid.cols - 1;
  if (r0 < 0) r0 = 0;
  if (r1 >= grid.rows) r1 = grid.rows - 1;

  for (let r = r0; r <= r1; r++) {
    const rowBase = r * grid.cols;
    for (let c = c0; c <= c1; c++) {
      const cell = rowBase + c;
      const start = grid.cellOffsets[cell];
      const end = grid.cellOffsets[cell + 1];
      for (let k = start; k < end; k++) {
        visitor(grid.entrySeries[k], grid.entryPoint[k]);
      }
    }
  }
}

/**
 * Compact CSR (Compressed Sparse Row) 2D Uniform Spatial Grid over typed arrays.
 * Partitions left and right Y-axis scatter clouds independently so dual-axis scales
 * never crush a narrow-range axis into a single grid row.
 */
export class SpatialPointGrid {
  private readonly left: CSRGridBucket;
  private readonly right: CSRGridBucket;
  readonly count: number;

  constructor(seriesList: readonly CompiledSeries[], cols = 64, rows = 64) {
    this.left = buildCSRGrid(seriesList, 'left', cols, rows);
    this.right = buildCSRGrid(seriesList, 'right', cols, rows);
    this.count = this.left.count + this.right.count;
  }

  queryRect(
    minX: number,
    maxX: number,
    minY: number,
    maxY: number,
    visitor: (seriesIdx: number, pointIdx: number) => void,
    yAxisId?: 'left' | 'right'
  ): void {
    if (this.count === 0) return;
    if (yAxisId !== 'right') {
      queryCSRBucket(this.left, minX, maxX, minY, maxY, visitor);
    }
    if (yAxisId !== 'left') {
      queryCSRBucket(this.right, minX, maxX, minY, maxY, visitor);
    }
  }
}

export interface HitTestContext {
  series: readonly CompiledSeries[];
  xScale: Scale;
  yScale: Scale;
  yRightScale: Scale | null;
  plot: PlotRect;
  isHorizontal: boolean;
  categories: readonly string[];
  mode: TooltipMode;
  maxItems: number;
  maxRadiusPx?: number;
  scatterGrid: SpatialPointGrid | null;
}

export interface HitTestResult {
  nearest: HoverItem | null;
  items: HoverItem[];
  totalMatched: number;
  elapsedMs: number;
}

/**
 * Shortest distance squared from point (px, py) to segment (ax, ay)-(bx, by).
 */
function distSqToSegment(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): number {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-6) {
    const ex = px - ax;
    const ey = py - ay;
    return ex * ex + ey * ey;
  }
  let t = ((px - ax) * dx + (py - ay) * dy) / lenSq;
  if (t < 0) t = 0;
  else if (t > 1) t = 1;
  const projX = ax + t * dx;
  const projY = ay + t * dy;
  const ex = px - projX;
  const ey = py - projY;
  return ex * ex + ey * ey;
}

export function performHitTest(
  pointerX: number,
  pointerY: number,
  ctx: HitTestContext
): HitTestResult {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const {
    series,
    xScale,
    yScale,
    yRightScale,
    plot,
    isHorizontal,
    categories,
    mode,
    maxItems,
    scatterGrid,
  } = ctx;

  if (mode === 'none' || series.length === 0) {
    return { nearest: null, items: [], totalMatched: 0, elapsedMs: 0 };
  }

  const maxRadius = ctx.maxRadiusPx ?? 28;
  const maxRadiusSq = maxRadius * maxRadius;
  const dataX = xScale.invert(pointerX);

  // Exact scale-aware data-space bounds (handles linear, log, symlog, and inverted scales accurately!)
  const xLowPx = xScale.invert(pointerX - maxRadius);
  const xHighPx = xScale.invert(pointerX + maxRadius);
  const xMinTol = Math.min(xLowPx, xHighPx);
  const xMaxTol = Math.max(xLowPx, xHighPx);

  const xCrossRadius = Math.max(maxRadius, 40);
  const xCrossLow = xScale.invert(pointerX - xCrossRadius);
  const xCrossHigh = xScale.invert(pointerX + xCrossRadius);
  const xMinCross = Math.min(xCrossLow, xCrossHigh);
  const xMaxCross = Math.max(xCrossLow, xCrossHigh);

  const yLLow = yScale.invert(pointerY - maxRadius);
  const yLHigh = yScale.invert(pointerY + maxRadius);
  const yLMinTol = Math.min(yLLow, yLHigh);
  const yLMaxTol = Math.max(yLLow, yLHigh);

  const yRLow = yRightScale ? yRightScale.invert(pointerY - maxRadius) : yLLow;
  const yRHigh = yRightScale ? yRightScale.invert(pointerY + maxRadius) : yLHigh;
  const yRMinTol = Math.min(yRLow, yRHigh);
  const yRMaxTol = Math.max(yRLow, yRHigh);

  const candidates: HoverItem[] = [];
  const cap = Math.max(1, maxItems);
  let worstCandidateDist = Infinity;
  let worstCandidateIdx = -1;
  let bestOverall: HoverItem | null = null;
  let bestDistSq = Infinity;
  let totalMatched = 0;

  const canEnterTopK = (dist: number): boolean => {
    if (candidates.length < cap) return true;
    return dist < worstCandidateDist;
  };

  const considerItem = (item: HoverItem, distSq: number) => {
    totalMatched++;
    if (distSq < bestDistSq) {
      bestDistSq = distSq;
      bestOverall = item;
    }
    if (mode === 'x' || mode === 'nearest') {
      if (candidates.length < cap) {
        candidates.push(item);
        if (candidates.length === cap) {
          worstCandidateDist = -1;
          for (let i = 0; i < cap; i++) {
            if (candidates[i].distance > worstCandidateDist) {
              worstCandidateDist = candidates[i].distance;
              worstCandidateIdx = i;
            }
          }
        }
      } else if (item.distance < worstCandidateDist && worstCandidateIdx >= 0) {
        candidates[worstCandidateIdx] = item;
        worstCandidateDist = -1;
        for (let i = 0; i < cap; i++) {
          if (candidates[i].distance > worstCandidateDist) {
            worstCandidateDist = candidates[i].distance;
            worstCandidateIdx = i;
          }
        }
      }
    }
  };

  // ---- 1. Fast Spatial Grid Hit-Test for Unclamped Scatter Series ----
  if (scatterGrid && scatterGrid.count > 0) {
    const visitScatter = (sIdx: number, pIdx: number) => {
      const s = series[sIdx];
      if (!s || !s.visible) return;
      const scCfg = s.config as ScatterSeriesConfig;
      // Clamped-outlier scatter series are hit-tested via projected edge coords in pass 1b
      if (resolveClampOutliersConfig(scCfg.clampOutliers)) return;
      const ys = s.yAxisId === 'right' && yRightScale ? yRightScale : yScale;
      const x = s.xs[pIdx];
      const y = s.ys[pIdx];
      const px = xScale.forward(x);
      const py = ys.forward(y);
      const dx = px - pointerX;
      const dy = py - pointerY;
      const dSq = dx * dx + dy * dy;
      const accept = mode === 'x' ? Math.abs(dx) <= maxRadius : dSq <= maxRadiusSq;
      if (accept) {
        const dist = mode === 'x' ? Math.abs(dy) : Math.sqrt(dSq);
        const metricSq = mode === 'x' ? dy * dy : dSq;
        const baseColor = s.pointColors?.[pIdx] ?? s.color;
        const styled = scCfg.itemStyler
          ? scCfg.itemStyler({
              x,
              y,
              value: y,
              index: pIdx,
              seriesId: s.id,
              seriesName: s.name,
              defaultColor: baseColor,
              meta: s.metas?.[pIdx],
            })
          : undefined;
        const ptShape: ScatterShape = styled?.shape ?? s.pointShapes?.[pIdx] ?? scCfg.shape ?? 'circle';
        considerItem(
          {
            seriesId: s.id,
            seriesName: s.name,
            seriesType: s.type,
            color: styled?.color ?? baseColor,
            shape: ptShape,
            index: pIdx,
            x,
            y,
            xLabel: xScale.format(x),
            pixelX: px,
            pixelY: py,
            distance: dist,
            meta: s.metas ? s.metas[pIdx] : undefined,
          },
          metricSq
        );
      }
    };

    const yLeftDomMin = Math.min(yScale.domain[0], yScale.domain[1]);
    const yLeftDomMax = Math.max(yScale.domain[0], yScale.domain[1]);
    scatterGrid.queryRect(
      xMinTol,
      xMaxTol,
      mode === 'x' ? yLeftDomMin : yLMinTol,
      mode === 'x' ? yLeftDomMax : yLMaxTol,
      visitScatter,
      'left'
    );
    if (yRightScale) {
      const yRightDomMin = Math.min(yRightScale.domain[0], yRightScale.domain[1]);
      const yRightDomMax = Math.max(yRightScale.domain[0], yRightScale.domain[1]);
      scatterGrid.queryRect(
        xMinTol,
        xMaxTol,
        mode === 'x' ? yRightDomMin : yRMinTol,
        mode === 'x' ? yRightDomMax : yRMaxTol,
        visitScatter,
        'right'
      );
    }
  }

  // ---- 1b. Boundary-Clamped Scatter Series (hits clamped diamonds at plot edge while returning true x/y) ----
  for (let sIdx = 0; sIdx < series.length; sIdx++) {
    const s = series[sIdx];
    if (!s.visible || s.type !== 'scatter') continue;
    const scCfg = s.config as ScatterSeriesConfig;
    const clampCfg = resolveClampOutliersConfig(scCfg.clampOutliers);
    if (!clampCfg) continue;

    const ys = s.yAxisId === 'right' && yRightScale ? yRightScale : yScale;
    const n = s.pointCount;
    for (let pIdx = 0; pIdx < n; pIdx++) {
      const x = s.xs[pIdx];
      const y = s.ys[pIdx];
      if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
      const rawPx = xScale.forward(x);
      const rawPy = ys.forward(y);
      const proj = projectScatterPoint(rawPx, rawPy, plot, clampCfg);
      const dx = proj.px - pointerX;
      const dy = proj.py - pointerY;
      const dSq = dx * dx + dy * dy;
      const accept = mode === 'x' ? Math.abs(dx) <= maxRadius : dSq <= maxRadiusSq;
      if (!accept) continue;

      const dist = mode === 'x' ? Math.abs(dy) : Math.sqrt(dSq);
      const metricSq = mode === 'x' ? dy * dy : dSq;
      const baseColor = s.pointColors?.[pIdx] ?? s.color;
      const styled = scCfg.itemStyler
        ? scCfg.itemStyler({
            x,
            y,
            value: y,
            index: pIdx,
            seriesId: s.id,
            seriesName: s.name,
            defaultColor: baseColor,
            meta: s.metas?.[pIdx],
          })
        : undefined;
      const ptShape: ScatterShape = proj.clamped
        ? styled?.shape ?? clampCfg.shape
        : styled?.shape ?? s.pointShapes?.[pIdx] ?? scCfg.shape ?? 'circle';
      const ptColor = styled?.color ?? (proj.clamped && clampCfg.color ? clampCfg.color : baseColor);

      considerItem(
        {
          seriesId: s.id,
          seriesName: s.name,
          seriesType: s.type,
          color: ptColor,
          shape: ptShape,
          clamped: proj.clamped,
          index: pIdx,
          x,
          y,
          xLabel: xScale.format(x),
          pixelX: proj.px,
          pixelY: proj.py,
          distance: dist,
          meta: s.metas ? s.metas[pIdx] : undefined,
        },
        metricSq
      );
    }
  }

  // ---- 2. Line, Area, Bar, Histogram, BoxPlot Series ----
  for (let sIdx = 0; sIdx < series.length; sIdx++) {
    const s = series[sIdx];
    if (!s.visible || s.type === 'scatter') continue;

    const ysScale = s.yAxisId === 'right' && yRightScale ? yRightScale : yScale;
    const yMinTol = s.yAxisId === 'right' ? yRMinTol : yLMinTol;
    const yMaxTol = s.yAxisId === 'right' ? yRMaxTol : yLMaxTol;

    if (s.type === 'line' || s.type === 'area') {
      const n = s.pointCount;
      if (n === 0) continue;

      // Fast bbox pruning (skips non-overlapping series in nanoseconds when 10k series exist!)
      if (mode !== 'x') {
        if (s.maxX < xMinTol || s.minX > xMaxTol || s.maxY < yMinTol || s.minY > yMaxTol) {
          continue;
        }
      } else {
        if (s.maxX < xMinCross || s.minX > xMaxCross) {
          continue;
        }
      }

      let bestIdx = -1;
      let bestLocalDistSq = Infinity;

      if (s.isMonotonicX) {
        const idx = lowerBound(s.xs, dataX, n);
        // Inspect a small window around dataX so dense spikes and adjacent NaN gaps are handled accurately
        const loIdx = Math.max(0, lowerBound(s.xs, xMinTol, n) - 1);
        const hiIdx = Math.min(n - 1, lowerBound(s.xs, xMaxTol, n));
        const windowLen = hiIdx - loIdx + 1;
        const step = windowLen > 32 ? Math.ceil(windowLen / 32) : 1;

        const checkPair = (a: number, b: number) => {
          const xa = s.xs[a];
          const ya = s.ys[a];
          const xb = s.xs[b];
          const yb = s.ys[b];
          const va = Number.isFinite(xa) && Number.isFinite(ya);
          const vb = Number.isFinite(xb) && Number.isFinite(yb);
          if (va) {
            const pxa = xScale.forward(xa);
            const pya = ysScale.forward(ya);
            const da = (pxa - pointerX) ** 2 + (pya - pointerY) ** 2;
            if (da < bestLocalDistSq) {
              bestLocalDistSq = da;
              bestIdx = a;
            }
          }
          if (vb && b !== a) {
            const pxb = xScale.forward(xb);
            const pyb = ysScale.forward(yb);
            const db = (pxb - pointerX) ** 2 + (pyb - pointerY) ** 2;
            if (db < bestLocalDistSq) {
              bestLocalDistSq = db;
              bestIdx = b;
            }
          }
          if (va && vb && b !== a && mode !== 'point') {
            const pxa = xScale.forward(xa);
            const pya = ysScale.forward(ya);
            const pxb = xScale.forward(xb);
            const pyb = ysScale.forward(yb);
            const segDistSq = distSqToSegment(pointerX, pointerY, pxa, pya, pxb, pyb);
            if (segDistSq < bestLocalDistSq) {
              bestLocalDistSq = segDistSq;
              bestIdx = Math.abs(pointerX - pxa) <= Math.abs(pointerX - pxb) ? a : b;
            }
          }
        };

        // Always check the immediate straddling segment first
        checkPair(Math.max(0, idx - 1), Math.min(n - 1, idx));
        // Also scan remaining vertices in the cursor's X tolerance window
        if (windowLen > 2) {
          for (let i = loIdx; i < hiIdx; i += step) {
            const next = Math.min(hiIdx, i + step);
            checkPair(i, next);
          }
        }
      } else {
        for (let i = 0; i < n; i++) {
          const y = s.ys[i];
          if (!Number.isFinite(y)) continue;
          const px = xScale.forward(s.xs[i]);
          const py = ysScale.forward(y);
          const dSq = (px - pointerX) ** 2 + (py - pointerY) ** 2;
          if (dSq < bestLocalDistSq) {
            bestLocalDistSq = dSq;
            bestIdx = i;
          }
        }
      }

      if (bestIdx !== -1) {
        const x = s.xs[bestIdx];
        const y = s.ys[bestIdx];
        const px = xScale.forward(x);
        const py = ysScale.forward(y);
        const xDist = Math.abs(px - pointerX);
        const accept =
          mode === 'x'
            ? xDist <= Math.max(maxRadius, 40)
            : bestLocalDistSq <= maxRadiusSq;
        if (accept) {
          const dist = mode === 'x' ? Math.abs(py - pointerY) : Math.sqrt(bestLocalDistSq);
          const metricDistSq = mode === 'x' ? dist * dist : bestLocalDistSq;
          // Fast-path: avoid allocating HoverItem objects for thousands of dominated series
          if (metricDistSq >= bestDistSq && !canEnterTopK(dist)) {
            totalMatched++;
          } else {
            const laCfg = s.config as LineSeriesConfig | AreaSeriesConfig;
            const ptShape = s.pointShapes?.[bestIdx] ?? laCfg.pointShape;
            considerItem(
              {
                seriesId: s.id,
                seriesName: s.name,
                seriesType: s.type,
                color: s.pointColors?.[bestIdx] ?? s.color,
                shape: ptShape,
                index: bestIdx,
                x,
                y,
                xLabel: xScale.format(x),
                pixelX: px,
                pixelY: py,
                distance: dist,
                meta: s.metas ? s.metas[bestIdx] : undefined,
              },
              metricDistSq
            );
          }
        }
      }
    } else if (s.type === 'bar' && s.bars) {
      const cfg = s.config as BarSeriesConfig;
      const pad = cfg.barPadding ?? 0.16;
      const catScale = isHorizontal ? ysScale : xScale;
      const valScale = isHorizontal ? xScale : ysScale;
      const bandPx = catScale.bandwidth ? catScale.bandwidth() : Math.max(12, (isHorizontal ? plot.height : plot.width) / Math.max(1, s.bars.length) * 0.72);

      for (let b = 0; b < s.bars.length; b++) {
        const bar = s.bars[b];
        const slotW = cfg.barWidth
          ? Math.min(cfg.barWidth, bandPx / Math.max(1, bar.groupCount))
          : Math.max(2, (bandPx / Math.max(1, bar.groupCount)) * (1 - pad));
        const groupOffset = (bar.groupIndex - (bar.groupCount - 1) / 2) * (bandPx / Math.max(1, bar.groupCount));
        const centerCat = catScale.forward(bar.x) + groupOffset;
        const v0 = valScale.forward(bar.y0);
        const v1 = valScale.forward(bar.y1);

        let rx0: number;
        let rx1: number;
        let ry0: number;
        let ry1: number;
        let anchorX: number;
        let anchorY: number;

        if (isHorizontal) {
          ry0 = centerCat - slotW * 0.5;
          ry1 = centerCat + slotW * 0.5;
          rx0 = Math.min(v0, v1);
          rx1 = Math.max(v0, v1);
          anchorX = v1;
          anchorY = centerCat;
        } else {
          rx0 = centerCat - slotW * 0.5;
          rx1 = centerCat + slotW * 0.5;
          ry0 = Math.min(v0, v1);
          ry1 = Math.max(v0, v1);
          anchorX = centerCat;
          anchorY = v1;
        }

        const inRect = pointerX >= rx0 - 2 && pointerX <= rx1 + 2 && pointerY >= ry0 - 2 && pointerY <= ry1 + 2;
        const inCrosshairCat =
          mode === 'x' &&
          (isHorizontal
            ? Math.abs(pointerY - catScale.forward(bar.x)) <= bandPx * 0.55
            : Math.abs(pointerX - catScale.forward(bar.x)) <= bandPx * 0.55);

        if (inRect || inCrosshairCat) {
          const dx = pointerX - anchorX;
          const dy = pointerY - anchorY;
          const dSq = inRect ? Math.min(1, dx * dx + dy * dy) : dx * dx + dy * dy;
          considerItem(
            {
              seriesId: s.id,
              seriesName: s.name,
              seriesType: 'bar',
              color: s.color,
              index: bar.index,
              x: bar.x,
              y: bar.rawValue,
              xLabel: bar.category ?? categories[bar.x] ?? catScale.format(bar.x),
              pixelX: anchorX,
              pixelY: anchorY,
              distance: Math.sqrt(dSq),
              meta: bar.meta,
              bar: {
                y0: bar.y0,
                y1: bar.y1,
                value: bar.rawValue,
                percent: s.isPercentStacked || cfg.stackNormalize === 'percent' ? bar.y1 - bar.y0 : undefined,
              },
            },
            dSq
          );
        }
      }
    } else if (s.type === 'histogram' && s.bins) {
      for (let b = 0; b < s.bins.length; b++) {
        const bin = s.bins[b];
        const px0 = xScale.forward(bin.x0);
        const px1 = xScale.forward(bin.x1);
        const py0 = ysScale.forward(bin.y0);
        const py1 = ysScale.forward(bin.y1);
        const left = Math.min(px0, px1);
        const right = Math.max(px0, px1);
        const top = Math.min(py0, py1);
        const bottom = Math.max(py0, py1);

        const inX = pointerX >= left && pointerX <= right;
        const inRect = inX && pointerY >= top - 2 && pointerY <= bottom + 2;
        if (inRect || (mode === 'x' && inX && bin.count > 0)) {
          const anchorX = (left + right) * 0.5;
          const anchorY = py1;
          const dSq = inRect ? 0.5 : (pointerY - (top + bottom) * 0.5) ** 2;
          considerItem(
            {
              seriesId: s.id,
              seriesName: s.name,
              seriesType: 'histogram',
              color: s.color,
              index: bin.index,
              x: (bin.x0 + bin.x1) * 0.5,
              y: bin.y1 - bin.y0,
              xLabel: `[${xScale.format(bin.x0)}, ${xScale.format(bin.x1)})`,
              pixelX: anchorX,
              pixelY: anchorY,
              distance: Math.sqrt(dSq),
              bin,
            },
            dSq
          );
        }
      }
    } else if (s.type === 'boxplot' && s.boxes) {
      const cfg = s.config as BoxPlotSeriesConfig;
      const catScale = isHorizontal ? ysScale : xScale;
      const valScale = isHorizontal ? xScale : ysScale;
      const bandPx = catScale.bandwidth ? catScale.bandwidth() : Math.max(20, (isHorizontal ? plot.height : plot.width) / Math.max(1, s.boxes.length) * 0.6);
      const boxW = Math.min(cfg.boxWidth ?? bandPx * 0.54, bandPx * 0.82);
      const showOutliers = cfg.showOutliers ?? true;
      const outlierHitR = Math.max(8, (cfg.outlierRadius ?? 3.5) + 5);

      for (let b = 0; b < s.boxes.length; b++) {
        const box = s.boxes[b];
        const centerCat = catScale.forward(box.x);
        let hitOutlier = false;

        // 1. Prioritize individual outlier points so users can inspect exact outliers!
        if (showOutliers && box.outliers.length > 0) {
          for (let oi = 0; oi < box.outliers.length; oi++) {
            const out = box.outliers[oi];
            const jitterPx = out.jitterOffset * (boxW * 0.28);
            const ox = isHorizontal ? valScale.forward(out.value) : centerCat + jitterPx;
            const oy = isHorizontal ? centerCat + jitterPx : valScale.forward(out.value);
            const dSq = (pointerX - ox) ** 2 + (pointerY - oy) ** 2;
            if (dSq <= outlierHitR * outlierHitR) {
              hitOutlier = true;
              considerItem(
                {
                  seriesId: s.id,
                  seriesName: s.name,
                  seriesType: 'boxplot',
                  color: cfg.outlierColor ?? s.color,
                  index: out.index,
                  x: box.x,
                  y: out.value,
                  xLabel: box.label ?? box.category ?? catScale.format(box.x),
                  pixelX: ox,
                  pixelY: oy,
                  distance: Math.sqrt(dSq) * 0.25, // prioritize outlier over box body
                  meta: out.meta,
                  box,
                  outlier: out,
                },
                dSq * 0.1
              );
            }
          }
        }

        // 2. Box & whisker region hit test
        const wLo = valScale.forward(box.whiskerLow);
        const wHi = valScale.forward(box.whiskerHigh);
        const medPos = valScale.forward(box.median);
        const vMin = Math.min(wLo, wHi);
        const vMax = Math.max(wLo, wHi);

        const inBox = isHorizontal
          ? pointerY >= centerCat - boxW * 0.6 &&
            pointerY <= centerCat + boxW * 0.6 &&
            (mode === 'x' || (pointerX >= vMin - 4 && pointerX <= vMax + 4))
          : pointerX >= centerCat - boxW * 0.6 &&
            pointerX <= centerCat + boxW * 0.6 &&
            (mode === 'x' || (pointerY >= vMin - 4 && pointerY <= vMax + 4));

        if (!hitOutlier && inBox) {
          const px = isHorizontal ? medPos : centerCat;
          const py = isHorizontal ? centerCat : medPos;
          const dSq = (pointerX - px) ** 2 + (pointerY - py) ** 2;
          considerItem(
            {
              seriesId: s.id,
              seriesName: s.name,
              seriesType: 'boxplot',
              color: s.color,
              index: box.index,
              x: box.x,
              y: box.median,
              xLabel: box.label ?? box.category ?? catScale.format(box.x),
              pixelX: px,
              pixelY: py,
              distance: Math.sqrt(dSq),
              box,
            },
            dSq
          );
        }
      }
    }
  }

  candidates.sort((a, b) => a.distance - b.distance);
  const items = mode === 'point'
    ? bestOverall
      ? [bestOverall]
      : []
    : candidates.slice(0, maxItems);

  const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  return {
    nearest: bestOverall ?? items[0] ?? null,
    items,
    totalMatched,
    elapsedMs: t1 - t0,
  };
}
