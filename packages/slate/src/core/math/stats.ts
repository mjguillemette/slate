import type {
  BoxPlotComputed,
  BoxPlotOutlier,
  BoxPlotWhiskerMode,
  HistogramBin,
  HistogramBinMethod,
  HistogramNormalization,
  NumericArray,
  StackNormalize,
} from '../types.js';

// ============================================================================
// Binary Search & Viewport Slicing
// ============================================================================

/**
 * Find first index i in [0, len) where arr[i] >= target.
 */
export function lowerBound(arr: NumericArray, target: number, len = arr.length): number {
  let lo = 0;
  let hi = len;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (arr[mid] < target) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/**
 * Find first index i in [0, len) where arr[i] > target.
 */
export function upperBound(arr: NumericArray, target: number, len = arr.length): number {
  let lo = 0;
  let hi = len;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (arr[mid] <= target) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/**
 * Slice a monotonic X array to the exact index range [start, end] (inclusive)
 * overlapping [minX, maxX], including 1 neighbor on each side so clipped line
 * segments connect cleanly across viewport edges.
 */
export function sliceVisibleRange(
  xs: NumericArray,
  minX: number,
  maxX: number,
  len = xs.length
): [number, number] {
  if (len === 0) return [0, -1];
  const lo = Math.min(minX, maxX);
  const hi = Math.max(minX, maxX);
  let start = lowerBound(xs, lo, len);
  if (start > 0) start--;
  let end = upperBound(xs, hi, len);
  if (end >= len) end = len - 1;
  if (start > end) return [0, -1];
  return [start, end];
}

// ============================================================================
// M4 & LTTB Level-of-Detail Decimation
// ============================================================================

/**
 * M4 Pixel-Exact Decimation for monotonic X series.
 * Emits up to 4 points per pixel column (first, min, max, last) in sorted index order.
 * Guaranteed mathematically pixel-identical rendering on integer pixel grids while
 * collapsing millions of points into <= 4 * pixelWidth points!
 *
 * Accepts an optional `xTransform` for nonlinear X scales (`log` / `symlog`) so pixel
 * columns match transformed coordinates rather than linear data space.
 */
export function decimateM4(
  xs: Float64Array,
  ys: Float64Array,
  startIdx: number,
  endIdx: number,
  pixelWidth: number,
  domainMinX: number,
  domainMaxX: number,
  xTransform?: (x: number) => number
): Int32Array {
  const count = endIdx - startIdx + 1;
  if (count <= 0) return new Int32Array(0);
  const buckets = Math.max(1, Math.floor(pixelWidth));
  if (count <= buckets * 4) {
    const all = new Int32Array(count);
    for (let i = 0; i < count; i++) all[i] = startIdx + i;
    return all;
  }

  const tMin = xTransform ? xTransform(domainMinX) : domainMinX;
  const tMax = xTransform ? xTransform(domainMaxX) : domainMaxX;
  const spanX = tMax - tMin || 1;
  const invBucketSize = buckets / spanX;

  let out = new Int32Array(Math.min(count, (buckets + 2) * 4));
  let outLen = 0;

  const pushOut = (idx: number) => {
    if (outLen >= out.length) {
      const grown = new Int32Array(Math.min(count, Math.max(out.length * 2, outLen + 64)));
      grown.set(out);
      out = grown;
    }
    out[outLen++] = idx;
  };

  let curBucket = -2147483648;
  let firstIdx = -1;
  let lastIdx = -1;
  let minIdx = -1;
  let maxIdx = -1;
  let minVal = Infinity;
  let maxVal = -Infinity;
  let lastWasGap = false;

  const flushBucket = () => {
    if (firstIdx === -1) return;
    // Emit unique indices in ascending order: first, min/max, last
    const a = firstIdx;
    const b = minIdx <= maxIdx ? minIdx : maxIdx;
    const c = minIdx <= maxIdx ? maxIdx : minIdx;
    const d = lastIdx;

    pushOut(a);
    if (b !== a && b !== -1) pushOut(b);
    if (c !== b && c !== a && c !== -1) pushOut(c);
    if (d !== c && d !== b && d !== a && d !== -1) pushOut(d);
    firstIdx = -1;
  };

  for (let i = startIdx; i <= endIdx; i++) {
    const x = xs[i];
    const y = ys[i];
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      flushBucket();
      curBucket = -2147483648;
      // Preserve a single NaN break between finite runs without duplicating consecutive gaps
      if (!lastWasGap) {
        pushOut(i);
        lastWasGap = true;
      }
      continue;
    }
    lastWasGap = false;

    const tx = xTransform ? xTransform(x) : x;
    const rawBucket = Math.floor((tx - tMin) * invBucketSize);
    const bucket = Number.isFinite(rawBucket) ? rawBucket : curBucket;
    if (bucket !== curBucket) {
      flushBucket();
      curBucket = bucket;
      firstIdx = i;
      lastIdx = i;
      minIdx = i;
      maxIdx = i;
      minVal = y;
      maxVal = y;
    } else {
      lastIdx = i;
      if (y < minVal) {
        minVal = y;
        minIdx = i;
      }
      if (y > maxVal) {
        maxVal = y;
        maxIdx = i;
      }
    }
  }
  flushBucket();
  return out.subarray(0, outLen);
}

function decimateLTTBSegment(
  xs: Float64Array,
  ys: Float64Array,
  startIdx: number,
  endIdx: number,
  threshold: number,
  target: number[]
): void {
  const count = endIdx - startIdx + 1;
  if (count <= 0) return;
  if (threshold >= count || threshold <= 2) {
    for (let i = startIdx; i <= endIdx; i++) target.push(i);
    return;
  }

  const every = (count - 2) / (threshold - 2);
  let a = startIdx;
  target.push(a);

  for (let i = 0; i < threshold - 2; i++) {
    const avgRangeStart = startIdx + Math.floor((i + 1) * every) + 1;
    const avgRangeEnd = Math.min(endIdx + 1, startIdx + Math.floor((i + 2) * every) + 1);
    let avgX = 0;
    let avgY = 0;
    let avgCount = 0;
    for (let j = avgRangeStart; j < avgRangeEnd; j++) {
      avgX += xs[j];
      avgY += ys[j];
      avgCount++;
    }
    if (avgCount > 0) {
      avgX /= avgCount;
      avgY /= avgCount;
    } else {
      avgX = xs[Math.min(endIdx, avgRangeStart)];
      avgY = ys[Math.min(endIdx, avgRangeStart)];
    }

    const rangeOffs = startIdx + Math.floor(i * every) + 1;
    const rangeTo = Math.min(endIdx, startIdx + Math.floor((i + 1) * every) + 1);
    const pointAX = xs[a];
    const pointAY = ys[a];

    let maxArea = -1;
    let nextA = rangeOffs;
    for (let j = rangeOffs; j < rangeTo; j++) {
      const area = Math.abs(
        (pointAX - avgX) * (ys[j] - pointAY) - (pointAX - xs[j]) * (avgY - pointAY)
      );
      if (area > maxArea) {
        maxArea = area;
        nextA = j;
      }
    }
    target.push(nextA);
    a = nextA;
  }
  target.push(endIdx);
}

/**
 * Largest-Triangle-Three-Buckets (LTTB) downsampling for smooth perceptual preservation.
 * Preserves NaN/null gaps by segmenting finite runs and allocating budget proportionally.
 */
export function decimateLTTB(
  xs: Float64Array,
  ys: Float64Array,
  startIdx: number,
  endIdx: number,
  threshold: number
): Int32Array {
  const count = endIdx - startIdx + 1;
  const targetBudget = Math.floor(threshold);
  if (count <= 0) return new Int32Array(0);
  if (targetBudget >= count || targetBudget <= 2) {
    const all = new Int32Array(count);
    for (let i = 0; i < count; i++) all[i] = startIdx + i;
    return all;
  }

  // Split into finite runs separated by NaN gap markers
  const segments: Array<{ start: number; end: number; gapAfter: number }> = [];
  let runStart = -1;
  let totalFinite = 0;
  for (let i = startIdx; i <= endIdx; i++) {
    const valid = Number.isFinite(xs[i]) && Number.isFinite(ys[i]);
    if (valid) {
      if (runStart === -1) runStart = i;
      totalFinite++;
    } else if (runStart !== -1) {
      segments.push({ start: runStart, end: i - 1, gapAfter: i });
      runStart = -1;
    }
  }
  if (runStart !== -1) {
    segments.push({ start: runStart, end: endIdx, gapAfter: -1 });
  }

  if (segments.length === 0) {
    return new Int32Array([startIdx]);
  }
  if (segments.length === 1 && segments[0].start === startIdx && segments[0].end === endIdx) {
    const out: number[] = [];
    decimateLTTBSegment(xs, ys, startIdx, endIdx, targetBudget, out);
    return Int32Array.from(out);
  }

  const out: number[] = [];
  const gapSlots = segments.reduce((acc, s) => acc + (s.gapAfter >= 0 ? 1 : 0), 0);
  const finiteBudget = Math.max(segments.length * 2, targetBudget - gapSlots);
  for (let s = 0; s < segments.length; s++) {
    const seg = segments[s];
    const segLen = seg.end - seg.start + 1;
    const segBudget = Math.max(2, Math.round((segLen / Math.max(1, totalFinite)) * finiteBudget));
    decimateLTTBSegment(xs, ys, seg.start, seg.end, segBudget, out);
    if (seg.gapAfter >= 0) out.push(seg.gapAfter);
  }
  return Int32Array.from(out);
}

// ============================================================================
// Quantiles & Box Plot Statistics
// ============================================================================

/**
 * R-7 linear interpolation quantile on a pre-sorted finite numeric array.
 */
export function quantileSorted(sorted: Float64Array, p: number): number {
  const n = sorted.length;
  if (n === 0) return NaN;
  if (n === 1 || p <= 0) return sorted[0];
  if (p >= 1) return sorted[n - 1];
  const h = (n - 1) * p;
  const lo = Math.floor(h);
  const hi = Math.ceil(h);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (h - lo);
}

export interface ComputeBoxPlotOptions {
  whiskerMode?: BoxPlotWhiskerMode;
  whiskerMultiplier?: number;
  whiskerPercentiles?: readonly [number, number];
  jitterOutliers?: boolean;
}

/**
 * Deterministic low-discrepancy jitter in [-1, 1] so outlier points never jump on re-render.
 */
export function deterministicJitter(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return (x - Math.floor(x)) * 2 - 1;
}

export function computeBoxPlotStats(
  values: NumericArray,
  meta: readonly unknown[] | undefined,
  index: number,
  x: number,
  options?: ComputeBoxPlotOptions,
  category?: string,
  label?: string
): BoxPlotComputed {
  // Filter finite values while tracking original indices
  const pairs: Array<{ v: number; origIdx: number }> = [];
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    const v = values[i];
    if (Number.isFinite(v)) {
      pairs.push({ v, origIdx: i });
      sum += v;
    }
  }
  pairs.sort((a, b) => a.v - b.v);
  const n = pairs.length;
  if (n === 0) {
    return {
      index,
      x,
      category,
      label,
      min: 0,
      q1: 0,
      median: 0,
      q3: 0,
      max: 0,
      mean: 0,
      iqr: 0,
      whiskerLow: 0,
      whiskerHigh: 0,
      notchLow: 0,
      notchHigh: 0,
      count: 0,
      outliers: [],
    };
  }

  const sorted = new Float64Array(n);
  for (let i = 0; i < n; i++) sorted[i] = pairs[i].v;

  const min = sorted[0];
  const max = sorted[n - 1];
  const q1 = quantileSorted(sorted, 0.25);
  const median = quantileSorted(sorted, 0.5);
  const q3 = quantileSorted(sorted, 0.75);
  const iqr = q3 - q1;
  const mean = sum / n;

  const mode = options?.whiskerMode ?? 'tukey';
  const k = Math.max(0, options?.whiskerMultiplier ?? 1.5);
  const rawPct = options?.whiskerPercentiles ?? [5, 95];
  const pLo = Math.min(rawPct[0], rawPct[1]);
  const pHi = Math.max(rawPct[0], rawPct[1]);

  let lowFence: number;
  let highFence: number;
  let whiskerLow = min;
  let whiskerHigh = max;

  if (mode === 'minmax') {
    lowFence = min;
    highFence = max;
  } else if (mode === 'percentile') {
    lowFence = quantileSorted(sorted, Math.max(0, Math.min(1, pLo / 100)));
    highFence = quantileSorted(sorted, Math.max(0, Math.min(1, pHi / 100)));
    whiskerLow = lowFence;
    whiskerHigh = highFence;
  } else {
    // True Tukey fences: whiskers snap to the most extreme INLIER data points
    lowFence = q1 - k * iqr;
    highFence = q3 + k * iqr;
    for (let i = 0; i < n; i++) {
      if (sorted[i] >= lowFence) {
        whiskerLow = sorted[i];
        break;
      }
    }
    for (let i = n - 1; i >= 0; i--) {
      if (sorted[i] <= highFence) {
        whiskerHigh = sorted[i];
        break;
      }
    }
  }

  const outliers: BoxPlotOutlier[] = [];
  const doJitter = options?.jitterOutliers ?? true;
  if (mode !== 'minmax') {
    for (let i = 0; i < n; i++) {
      const { v, origIdx } = pairs[i];
      if (v < whiskerLow || v > whiskerHigh) {
        outliers.push({
          value: v,
          index: origIdx,
          jitterOffset: doJitter ? deterministicJitter((index + 1) * 997 + origIdx * 31) : 0,
          meta: meta ? meta[origIdx] : undefined,
        });
      }
    }
  }

  const notchHalf = (1.58 * iqr) / Math.sqrt(n);
  return {
    index,
    x,
    category,
    label,
    min,
    q1,
    median,
    q3,
    max,
    mean,
    iqr,
    whiskerLow,
    whiskerHigh,
    notchLow: Math.max(q1, median - notchHalf),
    notchHigh: Math.min(q3, median + notchHalf),
    count: n,
    outliers,
  };
}

// ============================================================================
// Histogram Binning & Stacked Histograms
// ============================================================================

export interface ComputeHistogramOptions {
  binMethod?: HistogramBinMethod;
  binCount?: number;
  binWidth?: number;
  binEdges?: readonly number[];
  normalization?: HistogramNormalization;
  valueRange?: readonly [number, number];
}

export function computeHistogramEdges(
  samples: NumericArray,
  options?: ComputeHistogramOptions
): number[] {
  if (options?.binEdges && options.binEdges.length >= 2) {
    const sorted = Array.from(options.binEdges)
      .filter((v) => Number.isFinite(v))
      .sort((a, b) => a - b);
    const unique: number[] = [];
    for (let i = 0; i < sorted.length; i++) {
      if (unique.length === 0 || sorted[i] > unique[unique.length - 1]) {
        unique.push(sorted[i]);
      }
    }
    if (unique.length >= 2) return unique;
  }

  const finite: number[] = [];
  let min = Infinity;
  let max = -Infinity;
  let sum = 0;
  for (let i = 0; i < samples.length; i++) {
    const v = samples[i];
    if (Number.isFinite(v)) {
      finite.push(v);
      if (v < min) min = v;
      if (v > max) max = v;
      sum += v;
    }
  }

  const n = finite.length;
  if (n === 0) return [0, 1];

  const lo = options?.valueRange ? Math.min(options.valueRange[0], options.valueRange[1]) : min;
  const hi = options?.valueRange ? Math.max(options.valueRange[0], options.valueRange[1]) : max;
  if (lo === hi) {
    const pad = lo === 0 ? 0.5 : Math.abs(lo) * 0.1;
    return [lo - pad, hi + pad];
  }
  const span = hi - lo;
  const method = options?.binMethod ?? 'auto';
  const useExplicitWidth =
    (method === 'width' || method === 'auto') &&
    options?.binWidth !== undefined &&
    Number.isFinite(options.binWidth) &&
    options.binWidth > 0;

  let binCount: number;
  let cappedWidth = false;

  if (method === 'count' || (options?.binCount !== undefined && method === 'auto' && !useExplicitWidth)) {
    binCount = Math.max(1, Math.min(500, Math.round(options?.binCount ?? 15)));
  } else if (useExplicitWidth && options?.binWidth) {
    const rawCount = Math.ceil(span / options.binWidth);
    if (rawCount > 500) {
      binCount = 500;
      cappedWidth = true;
    } else {
      binCount = Math.max(1, rawCount);
    }
  } else if (method === 'sturges') {
    binCount = Math.max(1, Math.ceil(Math.log2(n) + 1));
  } else if (method === 'scott') {
    const mean = sum / n;
    let sq = 0;
    for (let i = 0; i < n; i++) {
      const d = finite[i] - mean;
      sq += d * d;
    }
    const std = Math.sqrt(sq / Math.max(1, n - 1));
    const w = std > 0 ? (3.49 * std) / Math.cbrt(n) : span / Math.ceil(Math.log2(n) + 1);
    binCount = Math.max(1, Math.min(200, Math.ceil(span / w)));
  } else {
    // 'fd' or 'auto' (Freedman-Diaconis with Sturges fallback when IQR === 0)
    const sorted = Float64Array.from(finite).sort();
    const q1 = quantileSorted(sorted, 0.25);
    const q3 = quantileSorted(sorted, 0.75);
    const iqr = q3 - q1;
    const fdWidth = iqr > 0 ? (2 * iqr) / Math.cbrt(n) : 0;
    const sturgesCount = Math.ceil(Math.log2(n) + 1);
    if (fdWidth > 0) {
      const fdCount = Math.ceil(span / fdWidth);
      binCount =
        method === 'auto'
          ? Math.max(Math.min(sturgesCount, 60), Math.min(fdCount, 80))
          : Math.max(1, Math.min(250, fdCount));
    } else {
      binCount = Math.max(1, Math.min(100, sturgesCount));
    }
  }

  const width = useExplicitWidth && !cappedWidth && options?.binWidth ? options.binWidth : span / binCount;

  const edges: number[] = [];
  for (let i = 0; i <= binCount; i++) {
    const edge = i === binCount && (!useExplicitWidth || cappedWidth) ? hi : lo + i * width;
    edges.push(edge);
  }
  return edges;
}

export function computeHistogramBinsFromEdges(
  values: NumericArray,
  edges: readonly number[],
  normalization: HistogramNormalization = 'count'
): HistogramBin[] {
  const numBins = Math.max(0, edges.length - 1);
  const counts = new Int32Array(numBins);
  let totalFinite = 0;

  for (let i = 0; i < values.length; i++) {
    const v = values[i];
    if (!Number.isFinite(v)) continue;
    if (v < edges[0] || v > edges[numBins]) continue;
    totalFinite++;
    // Binary search bin index
    let lo = 0;
    let hi = numBins - 1;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (v >= edges[mid + 1]) lo = mid + 1;
      else hi = mid;
    }
    counts[lo]++;
  }

  const bins: HistogramBin[] = new Array(numBins);
  const denom = Math.max(1, totalFinite);
  for (let i = 0; i < numBins; i++) {
    const x0 = edges[i];
    const x1 = edges[i + 1];
    const width = Math.max(1e-12, x1 - x0);
    const count = counts[i];
    const probability = count / denom;
    const density = probability / width;
    const value =
      normalization === 'density'
        ? density
        : normalization === 'probability'
        ? probability
        : count;
    bins[i] = {
      index: i,
      x0,
      x1,
      count,
      density,
      probability,
      value,
      y0: 0,
      y1: value,
    };
  }
  return bins;
}

/**
 * Compute stacked histogram bins sharing identical bin edges across a group of series,
 * supporting both absolute stacking and 100% normalized stacking.
 */
export function applyStackedHistogramBins(
  groupBins: HistogramBin[][],
  stackNormalize: StackNormalize = 'none'
): void {
  if (groupBins.length === 0) return;
  const numBins = groupBins[0].length;
  const totals = new Float64Array(numBins);
  for (let s = 0; s < groupBins.length; s++) {
    const bins = groupBins[s];
    for (let b = 0; b < numBins; b++) {
      totals[b] += bins[b].value;
    }
  }

  const running = new Float64Array(numBins);
  for (let s = 0; s < groupBins.length; s++) {
    const bins = groupBins[s];
    for (let b = 0; b < numBins; b++) {
      const bin = bins[b];
      const v =
        stackNormalize === 'percent'
          ? totals[b] > 0
            ? (bin.value / totals[b]) * 100
            : 0
          : bin.value;
      bin.y0 = running[b];
      bin.y1 = running[b] + v;
      running[b] = bin.y1;
    }
  }
}
