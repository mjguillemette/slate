import { getSeriesColor, parseColor } from '../color.js';
import { niceDomain } from '../math/scales.js';
import { applySeriesSmoothing, resolveSmoothConfig } from '../math/smoothing.js';
import {
  applyStackedHistogramBins,
  computeBoxPlotStats,
  computeHistogramBinsFromEdges,
  computeHistogramEdges,
  deterministicJitter,
} from '../math/stats.js';
import type {
  AnnotationConfig,
  AreaSeriesConfig,
  AxisConfig,
  BarSeriesConfig,
  BoxPlotComputed,
  BoxPlotDatumInput,
  BoxPlotPrecomputedGroup,
  BoxPlotRawGroup,
  BoxPlotSeriesConfig,
  ChartTheme,
  ColumnarData,
  CompiledBarRect,
  CompiledSeries,
  DataPointObject,
  DataPointTuple,
  HistogramBin,
  HistogramBinInput,
  HistogramNormalization,
  HistogramSeriesConfig,
  NumericArray,
  ScaleType,
  ScatterShape,
  SeriesConfig,
  SeriesDataInput,
  SeriesStyleOverride,
  ViewportDomain,
  XValue,
} from '../types.js';

export interface CompiledDataset {
  series: CompiledSeries[];
  categories: string[];
  xScaleType: ScaleType;
  yScaleType: ScaleType;
  yRightScaleType: ScaleType;
  hasRightAxis: boolean;
  isHorizontal: boolean;
  dataDomain: ViewportDomain;
  totalPoints: number;
  compileMs: number;
}

function isColumnarData(input: SeriesDataInput): input is ColumnarData {
  return (
    typeof input === 'object' &&
    input !== null &&
    !Array.isArray(input) &&
    'x' in input &&
    'y' in input
  );
}

function isBoxPlotRaw(d: BoxPlotDatumInput): d is BoxPlotRawGroup {
  return 'values' in d;
}

function toFloat64(arr: NumericArray): Float64Array {
  if (arr instanceof Float64Array) return arr;
  const out = new Float64Array(arr.length);
  for (let i = 0; i < arr.length; i++) out[i] = arr[i];
  return out;
}

function toFloat32(arr: NumericArray): Float32Array {
  if (arr instanceof Float32Array) return arr;
  const out = new Float32Array(arr.length);
  for (let i = 0; i < arr.length; i++) out[i] = arr[i];
  return out;
}

export function coerceXValue(
  x: XValue,
  categoryMap: Map<string, number>,
  categories: string[],
  treatAsTime: boolean
): { numeric: number; category?: string } {
  if (typeof x === 'number') {
    return { numeric: x };
  }
  if (x instanceof Date) {
    return { numeric: x.getTime() };
  }
  if (treatAsTime) {
    const parsed = Date.parse(x);
    if (!Number.isNaN(parsed)) {
      return { numeric: parsed };
    }
  }
  let idx = categoryMap.get(x);
  if (idx === undefined) {
    idx = categories.length;
    categoryMap.set(x, idx);
    categories.push(x);
  }
  return { numeric: idx, category: x };
}

function scanBoundsAndMonotonic(
  xs: Float64Array,
  ys: Float64Array,
  y0s: Float64Array | null
): { minX: number; maxX: number; minY: number; maxY: number; isMonotonicX: boolean } {
  const n = xs.length;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let isMonotonicX = true;
  let prevX = -Infinity;

  for (let i = 0; i < n; i++) {
    const x = xs[i];
    if (Number.isFinite(x)) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (x < prevX) isMonotonicX = false;
      prevX = x;
    }
    const y = ys[i];
    if (Number.isFinite(y)) {
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    if (y0s) {
      const y0 = y0s[i];
      if (Number.isFinite(y0)) {
        if (y0 < minY) minY = y0;
        if (y0 > maxY) maxY = y0;
      }
    }
  }

  return { minX, maxX, minY, maxY, isMonotonicX };
}

function extractColumnarXY(
  data: SeriesDataInput,
  categoryMap: Map<string, number>,
  categories: string[],
  treatAsTime: boolean
): {
  xs: Float64Array;
  ys: Float64Array;
  y0s: Float64Array | null;
  sizes: Float32Array | null;
  pointColors: readonly string[] | null;
  pointShapes: readonly ScatterShape[] | null;
  metas: readonly unknown[] | null;
  pointCategories: (string | undefined)[] | null;
} {
  if (isColumnarData(data)) {
    const rawXs = toFloat64(data.x);
    const rawYs = toFloat64(data.y);
    const len = Math.min(rawXs.length, rawYs.length);
    const xs = rawXs.length === len ? rawXs : rawXs.subarray(0, len);
    const ys = rawYs.length === len ? rawYs : rawYs.subarray(0, len);
    const rawY0s = data.y0 ? toFloat64(data.y0) : null;
    const y0s = rawY0s ? (rawY0s.length >= len ? rawY0s.subarray(0, len) : rawY0s) : null;
    const rawSizes = data.size ? toFloat32(data.size) : null;
    const sizes = rawSizes ? (rawSizes.length >= len ? rawSizes.subarray(0, len) : rawSizes) : null;
    return {
      xs,
      ys,
      y0s,
      sizes,
      pointColors: data.color ?? null,
      pointShapes: data.shape ?? null,
      metas: data.meta ?? null,
      pointCategories: null,
    };
  }

  const n = data.length;
  const xs = new Float64Array(n);
  const ys = new Float64Array(n);
  let y0s: Float64Array | null = null;
  let sizes: Float32Array | null = null;
  let pointColors: string[] | null = null;
  let pointShapes: ScatterShape[] | null = null;
  let metas: unknown[] | null = null;
  let pointCategories: (string | undefined)[] | null = null;

  for (let i = 0; i < n; i++) {
    const item = data[i];
    if (Array.isArray(item)) {
      const tuple = item as DataPointTuple;
      const cx = coerceXValue(tuple[0], categoryMap, categories, treatAsTime);
      xs[i] = cx.numeric;
      if (cx.category !== undefined) {
        if (!pointCategories) pointCategories = new Array(n);
        pointCategories[i] = cx.category;
      }
      ys[i] = tuple[1] === null || tuple[1] === undefined ? NaN : tuple[1];
    } else {
      const obj = item as DataPointObject;
      const cx = coerceXValue(obj.x, categoryMap, categories, treatAsTime);
      xs[i] = cx.numeric;
      if (cx.category !== undefined) {
        if (!pointCategories) pointCategories = new Array(n);
        pointCategories[i] = cx.category;
      }
      ys[i] = obj.y === null || obj.y === undefined ? NaN : obj.y;
      if (obj.y0 !== undefined) {
        if (!y0s) {
          y0s = new Float64Array(n);
          y0s.fill(NaN);
        }
        y0s[i] = obj.y0;
      }
      if (obj.size !== undefined) {
        if (!sizes) {
          sizes = new Float32Array(n);
          sizes.fill(NaN);
        }
        sizes[i] = obj.size;
      }
      if (obj.color !== undefined) {
        if (!pointColors) pointColors = new Array(n);
        pointColors[i] = obj.color;
      }
      if (obj.shape !== undefined) {
        if (!pointShapes) pointShapes = new Array(n);
        pointShapes[i] = obj.shape;
      }
      if (obj.meta !== undefined || obj.label !== undefined) {
        if (!metas) metas = new Array(n);
        metas[i] = obj.meta ?? (obj.label ? { label: obj.label } : undefined);
      }
    }
  }

  return { xs, ys, y0s, sizes, pointColors, pointShapes, metas, pointCategories };
}

function detectXScaleType(
  rawSeries: readonly SeriesConfig[],
  xAxis?: AxisConfig,
  categoriesCount = 0
): ScaleType {
  if (xAxis?.type) return xAxis.type;
  if (categoriesCount > 0) return 'band';
  // Check for Date instances in data
  for (let s = 0; s < rawSeries.length; s++) {
    const cfg = rawSeries[s];
    if (cfg.type === 'line' || cfg.type === 'area' || cfg.type === 'scatter' || cfg.type === 'bar') {
      if (Array.isArray(cfg.data) && cfg.data.length > 0) {
        const first = cfg.data[0];
        const xVal = Array.isArray(first) ? first[0] : (first as DataPointObject).x;
        if (xVal instanceof Date) return 'time';
      }
    } else if (cfg.type === 'boxplot' && cfg.data.length > 0) {
      if (cfg.data[0].x instanceof Date) return 'time';
    }
  }
  return 'linear';
}

export interface CompileOptions {
  series: readonly SeriesConfig[];
  theme: ChartTheme;
  xAxis?: AxisConfig;
  yAxis?: AxisConfig;
  yAxisRight?: AxisConfig;
  annotations?: readonly AnnotationConfig[];
  visibility?: Readonly<Record<string, boolean>>;
  soloSeriesId?: string | null;
  seriesOverrides?: Record<string, SeriesStyleOverride>;
}

function compilePrecomputedHistogramBins(
  rawBins: readonly HistogramBinInput[],
  normalization: HistogramNormalization
): HistogramBin[] {
  const valid: HistogramBinInput[] = [];
  let totalCount = 0;
  for (let i = 0; i < rawBins.length; i++) {
    const b = rawBins[i];
    if (!Number.isFinite(b.x0) || !Number.isFinite(b.x1) || !Number.isFinite(b.count)) continue;
    const x0 = Math.min(b.x0, b.x1);
    const x1 = Math.max(b.x0, b.x1);
    if (x1 <= x0) continue;
    const count = Math.max(0, b.count);
    valid.push({ ...b, x0, x1, count });
    totalCount += count;
  }
  valid.sort((a, b) => a.x0 - b.x0);

  return valid.map((b, index) => {
    const width = b.x1 - b.x0;
    const probability = b.probability ?? (totalCount > 0 ? b.count / totalCount : 0);
    const density = b.density ?? (totalCount > 0 && width > 0 ? b.count / (totalCount * width) : 0);
    const value =
      normalization === 'density'
        ? density
        : normalization === 'probability'
        ? probability
        : b.count;
    return {
      index,
      x0: b.x0,
      x1: b.x1,
      count: b.count,
      density,
      probability,
      value,
      y0: 0,
      y1: value,
      meta: b.meta,
    };
  });
}

/**
 * Compile all raw SeriesConfig definitions into normalized, columnar CompiledSeries,
 * executing histogram binning, stacked histograms, box plot statistics, bar grouping/stacking,
 * area stacking, and domain computation in a single clean pass.
 */
export function compileDataset(options: CompileOptions): CompiledDataset {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const {
    series: rawSeries,
    theme,
    xAxis,
    yAxis,
    yAxisRight,
    annotations = [],
    visibility = {},
    soloSeriesId = null,
    seriesOverrides = {},
  } = options;

  const categories: string[] = xAxis?.categories ? [...xAxis.categories] : [];
  const categoryMap = new Map<string, number>();
  for (let i = 0; i < categories.length; i++) {
    categoryMap.set(categories[i], i);
  }

  const treatAsTime = xAxis?.type === 'time';

  // Detect horizontal bar / boxplot orientation
  let isHorizontal = false;
  for (let i = 0; i < rawSeries.length; i++) {
    const s = rawSeries[i];
    if ((s.type === 'bar' || s.type === 'boxplot') && s.orientation === 'horizontal') {
      isHorizontal = true;
      break;
    }
  }

  const compiled: CompiledSeries[] = new Array(rawSeries.length);
  let totalPoints = 0;
  let hasRightAxis = false;

  // Track groups for post-pass transforms
  const histogramStackGroups = new Map<string, number[]>();
  const barStackGroups = new Map<string, number[]>();
  const unstackedBarIndices: number[] = [];
  const areaStackGroups = new Map<string, number[]>();

  for (let i = 0; i < rawSeries.length; i++) {
    const cfg = rawSeries[i];
    const override = seriesOverrides[cfg.id];
    const baseVisible = visibility[cfg.id] !== undefined ? visibility[cfg.id] : cfg.visible ?? true;
    const isVisible = soloSeriesId !== null ? cfg.id === soloSeriesId : baseVisible;
    const color = override?.color ?? cfg.color ?? getSeriesColor(i, theme.palette);
    const rgba = parseColor(color);
    const opacity = override?.opacity ?? cfg.opacity ?? 1;
    const lineWidthOverride = override?.lineWidth;
    const name = override?.name ?? cfg.name ?? cfg.id;
    const yAxisId = cfg.yAxisId ?? 'left';
    if (yAxisId === 'right') hasRightAxis = true;

    const zIndex = cfg.zIndex ?? (cfg.type === 'area' ? 1 : cfg.type === 'bar' || cfg.type === 'histogram' ? 2 : 3);
    const showInLegend = cfg.showInLegend ?? true;

    if (cfg.type === 'line' || cfg.type === 'scatter' || cfg.type === 'area') {
      const extracted = extractColumnarXY(cfg.data, categoryMap, categories, treatAsTime);
      const { xs, sizes, pointColors, pointShapes, metas } = extracted;
      let ys = extracted.ys;
      let y0s = extracted.y0s;
      let rawYs: Float64Array | null = null;
      const isRangeArea = cfg.type === 'area' && y0s !== null && !cfg.stackGroup;

      if ((cfg.type === 'line' || cfg.type === 'area') && cfg.smooth) {
        const smoothCfg = resolveSmoothConfig(cfg.smooth);
        if (smoothCfg) {
          const smoothed = applySeriesSmoothing(xs, ys, smoothCfg);
          if (smoothed) {
            rawYs = ys;
            ys = smoothed;
          }
          if (isRangeArea && y0s) {
            const smoothedY0 = applySeriesSmoothing(xs, y0s, smoothCfg);
            if (smoothedY0) y0s = smoothedY0;
          }
        }
      }

      const bounds = scanBoundsAndMonotonic(xs, ys, y0s);
      // Include raw Y bounds when showRaw ghost trace is enabled so raw peaks are never clipped
      if (rawYs && (cfg.type === 'line' || cfg.type === 'area') && typeof cfg.smooth === 'object' && cfg.smooth.showRaw) {
        const rawBounds = scanBoundsAndMonotonic(xs, rawYs, null);
        if (rawBounds.minY < bounds.minY) bounds.minY = rawBounds.minY;
        if (rawBounds.maxY > bounds.maxY) bounds.maxY = rawBounds.maxY;
      }
      totalPoints += xs.length;

      compiled[i] = {
        id: cfg.id,
        name,
        type: cfg.type,
        config: cfg,
        color,
        rgba,
        opacity,
        lineWidthOverride,
        isRangeArea: isRangeArea || undefined,
        rawYs,
        visible: isVisible,
        yAxisId,
        zIndex,
        showInLegend,
        xs,
        ys,
        y0s,
        sizes,
        pointColors,
        pointShapes,
        metas,
        pointCount: xs.length,
        isMonotonicX: bounds.isMonotonicX,
        minX: bounds.minX,
        maxX: bounds.maxX,
        minY: bounds.minY,
        maxY: bounds.maxY,
        seriesIndex: i,
      };

      if (cfg.type === 'area' && cfg.stackGroup && isVisible) {
        const list = areaStackGroups.get(cfg.stackGroup) ?? [];
        list.push(i);
        areaStackGroups.set(cfg.stackGroup, list);
      }
    } else if (cfg.type === 'bar') {
      const extracted = extractColumnarXY(cfg.data, categoryMap, categories, treatAsTime);
      const { xs, ys, y0s, pointColors, metas, pointCategories } = extracted;
      const n = xs.length;
      const bars: CompiledBarRect[] = new Array(n);
      let hasCustomBaseline = false;
      for (let j = 0; j < n; j++) {
        const val = Number.isFinite(ys[j]) ? ys[j] : 0;
        const base = y0s && j < y0s.length && Number.isFinite(y0s[j]) ? y0s[j] : 0;
        if (base !== 0) hasCustomBaseline = true;
        const xNum = xs[j];
        const catFromIdx =
          Number.isInteger(xNum) && xNum >= 0 && xNum < categories.length ? categories[xNum] : undefined;
        bars[j] = {
          index: j,
          x: xNum,
          category: pointCategories?.[j] ?? catFromIdx,
          y0: base,
          y1: val,
          rawValue: val,
          groupIndex: 0,
          groupCount: 1,
          meta: metas ? metas[j] : undefined,
        };
      }
      totalPoints += n;

      const bounds = scanBoundsAndMonotonic(xs, ys, y0s);
      compiled[i] = {
        id: cfg.id,
        name,
        type: 'bar',
        config: cfg,
        color,
        rgba,
        opacity,
        lineWidthOverride,
        visible: isVisible,
        yAxisId,
        zIndex,
        showInLegend,
        xs,
        ys,
        y0s,
        sizes: null,
        pointColors,
        metas,
        pointCount: n,
        isMonotonicX: bounds.isMonotonicX,
        minX: bounds.minX,
        maxX: bounds.maxX,
        minY: hasCustomBaseline ? bounds.minY : Math.min(0, bounds.minY),
        maxY: hasCustomBaseline ? bounds.maxY : Math.max(0, bounds.maxY),
        bars,
        seriesIndex: i,
      };

      if (isVisible) {
        if (cfg.stackGroup) {
          const list = barStackGroups.get(cfg.stackGroup) ?? [];
          list.push(i);
          barStackGroups.set(cfg.stackGroup, list);
        } else {
          unstackedBarIndices.push(i);
        }
      }
    } else if (cfg.type === 'histogram') {
      const hasPreBins = Array.isArray(cfg.bins) && cfg.bins.length > 0;
      const rawVals = cfg.values ?? [];
      totalPoints += hasPreBins ? cfg.bins!.length : rawVals.length;
      compiled[i] = {
        id: cfg.id,
        name,
        type: 'histogram',
        config: cfg,
        color,
        rgba,
        opacity,
        lineWidthOverride,
        visible: isVisible,
        yAxisId,
        zIndex,
        showInLegend,
        xs: new Float64Array(0),
        ys: new Float64Array(0),
        y0s: null,
        sizes: null,
        pointColors: null,
        metas: null,
        pointCount: 0,
        isMonotonicX: true,
        minX: Infinity,
        maxX: -Infinity,
        minY: 0,
        maxY: 0,
        bins: [],
        seriesIndex: i,
      };

      if (cfg.stackGroup) {
        if (isVisible) {
          const list = histogramStackGroups.get(cfg.stackGroup) ?? [];
          list.push(i);
          histogramStackGroups.set(cfg.stackGroup, list);
        }
      } else if (hasPreBins) {
        const bins = compilePrecomputedHistogramBins(cfg.bins!, cfg.normalization ?? 'count');
        populateHistogramCompiled(compiled[i], bins);
      } else {
        // Standalone raw-values histogram
        const edges = computeHistogramEdges(rawVals, {
          binMethod: cfg.binMethod,
          binCount: cfg.binCount,
          binWidth: cfg.binWidth,
          binEdges: cfg.binEdges,
          normalization: cfg.normalization,
          valueRange: cfg.valueRange,
        });
        const bins = computeHistogramBinsFromEdges(rawVals, edges, cfg.normalization ?? 'count');
        populateHistogramCompiled(compiled[i], bins);
      }
    } else {
      // BoxPlot series
      const bCfg = cfg as BoxPlotSeriesConfig;
      const n = bCfg.data.length;
      const boxes: BoxPlotComputed[] = new Array(n);
      const xs = new Float64Array(n);
      const ys = new Float64Array(n);
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      let isMonotonicX = true;
      let prevX = -Infinity;
      const doJitter = bCfg.jitterOutliers ?? true;

      for (let j = 0; j < n; j++) {
        const d = bCfg.data[j];
        const cx = coerceXValue(d.x, categoryMap, categories, treatAsTime);
        xs[j] = cx.numeric;
        if (Number.isFinite(cx.numeric)) {
          if (cx.numeric < prevX) isMonotonicX = false;
          prevX = cx.numeric;
        }
        let box: BoxPlotComputed;
        if (isBoxPlotRaw(d)) {
          box = computeBoxPlotStats(
            d.values,
            d.meta,
            j,
            cx.numeric,
            {
              whiskerMode: bCfg.whiskerMode,
              whiskerMultiplier: bCfg.whiskerMultiplier,
              whiskerPercentiles: bCfg.whiskerPercentiles,
              jitterOutliers: bCfg.jitterOutliers,
            },
            cx.category,
            d.label
          );
          totalPoints += d.values.length;
        } else {
          const pre = d as BoxPlotPrecomputedGroup;
          const iqr = pre.q3 - pre.q1;
          const count = pre.count ?? 1;
          const notchHalf = (1.58 * iqr) / Math.sqrt(Math.max(1, count));
          const outliers = (pre.outliers ?? []).map((o, oi) => {
            const jitterOffset = doJitter ? deterministicJitter((j + 1) * 997 + oi * 31) : 0;
            return typeof o === 'number'
              ? { value: o, index: oi, jitterOffset }
              : { value: o.value, index: oi, jitterOffset, meta: o.meta };
          });
          box = {
            index: j,
            x: cx.numeric,
            category: cx.category,
            label: pre.label,
            min: pre.min,
            q1: pre.q1,
            median: pre.median,
            q3: pre.q3,
            max: pre.max,
            mean: pre.mean ?? pre.median,
            iqr,
            whiskerLow: pre.whiskerLow ?? pre.min,
            whiskerHigh: pre.whiskerHigh ?? pre.max,
            notchLow: Math.max(pre.q1, pre.median - notchHalf),
            notchHigh: Math.min(pre.q3, pre.median + notchHalf),
            count,
            outliers,
          };
          totalPoints += 1 + outliers.length;
        }

        boxes[j] = box;
        ys[j] = box.median;
        if (cx.numeric < minX) minX = cx.numeric;
        if (cx.numeric > maxX) maxX = cx.numeric;
        const lowVal = Math.min(box.min, box.whiskerLow);
        const highVal = Math.max(box.max, box.whiskerHigh);
        if (lowVal < minY) minY = lowVal;
        if (highVal > maxY) maxY = highVal;
        for (let oi = 0; oi < box.outliers.length; oi++) {
          const ov = box.outliers[oi].value;
          if (ov < minY) minY = ov;
          if (ov > maxY) maxY = ov;
        }
      }

      compiled[i] = {
        id: cfg.id,
        name,
        type: 'boxplot',
        config: cfg,
        color,
        rgba,
        opacity,
        lineWidthOverride,
        visible: isVisible,
        yAxisId,
        zIndex,
        showInLegend,
        xs,
        ys,
        y0s: null,
        sizes: null,
        pointColors: null,
        metas: null,
        pointCount: n,
        isMonotonicX,
        minX,
        maxX,
        minY,
        maxY,
        boxes,
        seriesIndex: i,
      };
    }
  }

  // ---- Post-pass 1: Stacked Histograms (shared aligned bin edges or pre-aggregated bins) ----
  for (const [, indices] of histogramStackGroups) {
    if (indices.length === 0) continue;
    const cfgs = indices.map((idx) => compiled[idx].config as HistogramSeriesConfig);
    const norm = cfgs.find((c) => c.normalization !== undefined)?.normalization ?? 'count';
    const stackNorm = cfgs.some((c) => c.stackNormalize === 'percent') ? 'percent' : 'none';
    const allPreBinned = cfgs.every((c) => Array.isArray(c.bins) && c.bins.length > 0);

    let groupBins: HistogramBin[][];
    if (allPreBinned) {
      groupBins = cfgs.map((c) => compilePrecomputedHistogramBins(c.bins!, norm));
    } else {
      const binMethod = cfgs.find((c) => c.binMethod !== undefined)?.binMethod;
      const binCount = cfgs.find((c) => c.binCount !== undefined)?.binCount;
      const binWidth = cfgs.find((c) => c.binWidth !== undefined)?.binWidth;
      const binEdges = cfgs.find((c) => c.binEdges !== undefined)?.binEdges;
      const valueRange = cfgs.find((c) => c.valueRange !== undefined)?.valueRange;

      let totalLen = 0;
      for (const idx of indices) {
        totalLen += ((compiled[idx].config as HistogramSeriesConfig).values ?? []).length;
      }
      const pooled = new Float64Array(totalLen);
      let offset = 0;
      for (const idx of indices) {
        const vals = (compiled[idx].config as HistogramSeriesConfig).values ?? [];
        for (let j = 0; j < vals.length; j++) {
          pooled[offset++] = vals[j];
        }
      }
      const sharedEdges = computeHistogramEdges(pooled, {
        binMethod,
        binCount,
        binWidth,
        binEdges,
        normalization: norm,
        valueRange,
      });
      groupBins = indices.map((idx) =>
        computeHistogramBinsFromEdges(
          (compiled[idx].config as HistogramSeriesConfig).values ?? [],
          sharedEdges,
          norm
        )
      );
    }
    applyStackedHistogramBins(groupBins, stackNorm);
    for (let k = 0; k < indices.length; k++) {
      compiled[indices[k]].isPercentStacked = stackNorm === 'percent';
      populateHistogramCompiled(compiled[indices[k]], groupBins[k]);
    }
  }

  // ---- Post-pass 2: Bar Grouping & Stacked Bars (supports diverging +/- & 100%) ----
  const totalBarColumns = unstackedBarIndices.length + barStackGroups.size;
  let colIdx = 0;

  for (const idx of unstackedBarIndices) {
    const s = compiled[idx];
    if (s.bars) {
      for (let b = 0; b < s.bars.length; b++) {
        s.bars[b].groupIndex = colIdx;
        s.bars[b].groupCount = Math.max(1, totalBarColumns);
      }
    }
    colIdx++;
  }

  for (const [, indices] of barStackGroups) {
    if (indices.length === 0) continue;
    const stackNorm = indices.some(
      (idx) => (compiled[idx].config as BarSeriesConfig).stackNormalize === 'percent'
    )
      ? 'percent'
      : 'none';

    // Totals per X key for percent normalization
    const absTotals = new Map<number, number>();
    if (stackNorm === 'percent') {
      for (const idx of indices) {
        const bars = compiled[idx].bars ?? [];
        for (const bar of bars) {
          absTotals.set(bar.x, (absTotals.get(bar.x) ?? 0) + Math.abs(bar.rawValue));
        }
      }
    }

    const posRunning = new Map<number, number>();
    const negRunning = new Map<number, number>();

    for (const idx of indices) {
      const s = compiled[idx];
      s.isPercentStacked = stackNorm === 'percent';
      const bars = s.bars ?? [];
      let minY = Infinity;
      let maxY = -Infinity;
      for (const bar of bars) {
        bar.groupIndex = colIdx;
        bar.groupCount = Math.max(1, totalBarColumns);
        const total = absTotals.get(bar.x) ?? 0;
        const v =
          stackNorm === 'percent'
            ? total > 0
              ? (bar.rawValue / total) * 100
              : 0
            : bar.rawValue;
        if (v >= 0) {
          const base = posRunning.get(bar.x) ?? 0;
          bar.y0 = base;
          bar.y1 = base + v;
          posRunning.set(bar.x, bar.y1);
        } else {
          const base = negRunning.get(bar.x) ?? 0;
          bar.y0 = base;
          bar.y1 = base + v;
          negRunning.set(bar.x, bar.y1);
        }
        if (bar.y0 < minY) minY = bar.y0;
        if (bar.y1 < minY) minY = bar.y1;
        if (bar.y0 > maxY) maxY = bar.y0;
        if (bar.y1 > maxY) maxY = bar.y1;
      }
      if (Number.isFinite(minY)) s.minY = minY;
      if (Number.isFinite(maxY)) s.maxY = maxY;
    }
    colIdx++;
  }

  // ---- Post-pass 3: Stacked Areas ----
  for (const [, indices] of areaStackGroups) {
    if (indices.length === 0) continue;
    const stackNorm = indices.some(
      (idx) => (compiled[idx].config as AreaSeriesConfig).stackNormalize === 'percent'
    )
      ? 'percent'
      : 'none';

    const totalsByX = new Map<number, number>();
    if (stackNorm === 'percent') {
      for (const idx of indices) {
        const s = compiled[idx];
        for (let j = 0; j < s.pointCount; j++) {
          const y = s.ys[j];
          if (Number.isFinite(y)) {
            totalsByX.set(s.xs[j], (totalsByX.get(s.xs[j]) ?? 0) + Math.abs(y));
          }
        }
      }
    }

    const runningPos = new Map<number, number>();
    const runningNeg = new Map<number, number>();
    for (const idx of indices) {
      const s = compiled[idx];
      s.isPercentStacked = stackNorm === 'percent';
      const newY0 = new Float64Array(s.pointCount);
      const newY1 = new Float64Array(s.pointCount);
      let minY = Infinity;
      let maxY = -Infinity;

      for (let j = 0; j < s.pointCount; j++) {
        const x = s.xs[j];
        const raw = s.ys[j];
        if (!Number.isFinite(raw)) {
          newY0[j] = NaN;
          newY1[j] = NaN;
          continue;
        }
        const tot = totalsByX.get(x) ?? 0;
        const v = stackNorm === 'percent' ? (tot > 0 ? (raw / tot) * 100 : 0) : raw;
        if (v >= 0) {
          const base = runningPos.get(x) ?? 0;
          newY0[j] = base;
          newY1[j] = base + v;
          runningPos.set(x, newY1[j]);
        } else {
          const base = runningNeg.get(x) ?? 0;
          newY0[j] = base;
          newY1[j] = base + v;
          runningNeg.set(x, newY1[j]);
        }
        if (newY0[j] < minY) minY = newY0[j];
        if (newY1[j] < minY) minY = newY1[j];
        if (newY0[j] > maxY) maxY = newY0[j];
        if (newY1[j] > maxY) maxY = newY1[j];
      }
      s.y0s = newY0;
      s.ys = newY1;
      if (Number.isFinite(minY)) s.minY = minY;
      if (Number.isFinite(maxY)) s.maxY = maxY;
    }
  }

  // ---- Determine Scale Types & Compute Data Domains ----
  const detectedCatScale = detectXScaleType(rawSeries, xAxis, categories.length);
  const xScaleType: ScaleType = isHorizontal ? (xAxis?.type ?? 'linear') : detectedCatScale;
  const yScaleType: ScaleType = isHorizontal
    ? yAxis?.type ?? (categories.length > 0 ? 'band' : 'linear')
    : yAxis?.type ?? 'linear';
  const yRightScaleType: ScaleType = yAxisRight?.type ?? 'linear';

  let dMinX = Infinity;
  let dMaxX = -Infinity;
  let dMinY = Infinity;
  let dMaxY = -Infinity;
  let dMinYR = Infinity;
  let dMaxYR = -Infinity;

  const includeSeriesInBounds = (s: CompiledSeries) => {
    if (isHorizontal) {
      // For horizontal bars/boxplots, numeric value is on X axis and category index is on Y axis
      if (Number.isFinite(s.minY)) {
        if (s.minY < dMinX) dMinX = s.minY;
        if (s.maxY > dMaxX) dMaxX = s.maxY;
      }
      if (Number.isFinite(s.minX)) {
        if (s.minX < dMinY) dMinY = s.minX;
        if (s.maxX > dMaxY) dMaxY = s.maxX;
      }
    } else {
      if (Number.isFinite(s.minX)) {
        if (s.minX < dMinX) dMinX = s.minX;
        if (s.maxX > dMaxX) dMaxX = s.maxX;
      }
      if (Number.isFinite(s.minY)) {
        if (s.yAxisId === 'right') {
          if (s.minY < dMinYR) dMinYR = s.minY;
          if (s.maxY > dMaxYR) dMaxYR = s.maxY;
        } else {
          if (s.minY < dMinY) dMinY = s.minY;
          if (s.maxY > dMaxY) dMaxY = s.maxY;
        }
      }
    }
  };

  let anyVisible = false;
  for (let i = 0; i < compiled.length; i++) {
    if (compiled[i].visible) {
      anyVisible = true;
      includeSeriesInBounds(compiled[i]);
    }
  }
  if (!anyVisible) {
    for (let i = 0; i < compiled.length; i++) includeSeriesInBounds(compiled[i]);
  }

  // Optionally expand auto-domains to include ReferenceLine / ReferenceBand annotations with includeInDomain: true
  if (annotations.length > 0) {
    const resolveAnnVal = (val: XValue, scaleType: ScaleType): number => {
      if (typeof val === 'number') return val;
      if (val instanceof Date) return val.getTime();
      if (scaleType === 'time') {
        const parsed = Date.parse(val);
        if (!Number.isNaN(parsed)) return parsed;
      }
      const catIdx = categoryMap.get(val);
      return catIdx !== undefined ? catIdx : Number(val);
    };
    const expandAxis = (axis: 'x' | 'y', yAxisId: 'left' | 'right' | undefined, raw: XValue) => {
      const targetScale = axis === 'x' ? xScaleType : yAxisId === 'right' ? yRightScaleType : yScaleType;
      const v = resolveAnnVal(raw, targetScale);
      if (!Number.isFinite(v)) return;
      if (axis === 'x') {
        if (v < dMinX) dMinX = v;
        if (v > dMaxX) dMaxX = v;
      } else if (yAxisId === 'right') {
        if (v < dMinYR) dMinYR = v;
        if (v > dMaxYR) dMaxYR = v;
      } else {
        if (v < dMinY) dMinY = v;
        if (v > dMaxY) dMaxY = v;
      }
    };
    for (let i = 0; i < annotations.length; i++) {
      const ann = annotations[i];
      if (ann.type === 'line' && ann.includeInDomain) {
        expandAxis(ann.axis, ann.yAxisId, ann.value);
      } else if (ann.type === 'band' && ann.includeInDomain) {
        expandAxis(ann.axis, ann.yAxisId, ann.from);
        expandAxis(ann.axis, ann.yAxisId, ann.to);
      } else if (ann.type === 'box' && ann.includeInDomain) {
        if (ann.xMin !== undefined) expandAxis('x', ann.yAxisId, ann.xMin);
        if (ann.xMax !== undefined) expandAxis('x', ann.yAxisId, ann.xMax);
        if (ann.yMin !== undefined) expandAxis('y', ann.yAxisId, ann.yMin);
        if (ann.yMax !== undefined) expandAxis('y', ann.yAxisId, ann.yMax);
      }
    }
  }

  // Fallback defaults for empty datasets
  if (!Number.isFinite(dMinX) || !Number.isFinite(dMaxX)) {
    dMinX = 0;
    dMaxX = 10;
  }
  if (!Number.isFinite(dMinY) || !Number.isFinite(dMaxY)) {
    dMinY = 0;
    dMaxY = 10;
  }
  if (hasRightAxis && (!Number.isFinite(dMinYR) || !Number.isFinite(dMaxYR))) {
    dMinYR = 0;
    dMaxYR = 10;
  }

  const finalizeDomain = (
    lo: number,
    hi: number,
    scaleType: ScaleType,
    axisCfg: AxisConfig | undefined,
    defaultPadding: number,
    includeZeroIfBars: boolean
  ): [number, number] => {
    if (scaleType === 'band') {
      const padOuter = axisCfg?.paddingOuter ?? 0.5;
      const count = Math.max(categories.length, Math.round(hi) + 1);
      return [-padOuter, Math.max(0, count - 1) + padOuter];
    }

    const pinMin = axisCfg?.min === 'dataMin';
    const pinMax = axisCfg?.max === 'dataMax';
    let min = lo;
    let max = hi;
    if (includeZeroIfBars) {
      if (!pinMin && min > 0) min = 0;
      if (!pinMax && max < 0) max = 0;
    }

    if (min === max) {
      const delta = min === 0 ? 1 : Math.abs(min) * 0.1;
      min -= delta;
      max += delta;
    }

    const padRatio = axisCfg?.domainPadding ?? defaultPadding;
    if (padRatio > 0 && scaleType !== 'log') {
      const span = max - min;
      if (!pinMin && (!includeZeroIfBars || min < 0)) min -= span * padRatio;
      if (!pinMax && (!includeZeroIfBars || max > 0)) max += span * padRatio;
    }

    if (axisCfg?.nice && (scaleType === 'linear' || scaleType === 'symlog')) {
      const [nMin, nMax] = niceDomain(min, max, axisCfg.tickCount ?? 5);
      if (!pinMin && typeof axisCfg.min !== 'number') min = nMin;
      if (!pinMax && typeof axisCfg.max !== 'number') max = nMax;
    }

    if (typeof axisCfg?.min === 'number') min = axisCfg.min;
    if (typeof axisCfg?.max === 'number') max = axisCfg.max;
    if (scaleType === 'log') {
      min = Math.max(1e-6, min);
      max = Math.max(min * 10, max);
    }
    return [min, max];
  };

  const hasBarOrHist = compiled.some((s) => s.type === 'bar' || s.type === 'histogram');

  const xDomain = finalizeDomain(
    dMinX,
    dMaxX,
    xScaleType,
    xAxis,
    isHorizontal ? 0.06 : 0,
    isHorizontal && hasBarOrHist
  );
  const yDomain = finalizeDomain(
    dMinY,
    dMaxY,
    yScaleType,
    yAxis,
    isHorizontal ? 0 : 0.06,
    !isHorizontal && hasBarOrHist
  );
  const yRightDomain = hasRightAxis
    ? finalizeDomain(dMinYR, dMaxYR, yRightScaleType, yAxisRight, 0.06, false)
    : undefined;

  const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();

  return {
    series: compiled,
    categories,
    xScaleType,
    yScaleType,
    yRightScaleType,
    hasRightAxis,
    isHorizontal,
    dataDomain: {
      x: xDomain,
      y: yDomain,
      yRight: yRightDomain,
    },
    totalPoints,
    compileMs: t1 - t0,
  };
}

function populateHistogramCompiled(target: CompiledSeries, bins: HistogramBin[]): void {
  const n = bins.length;
  const xs = new Float64Array(n);
  const ys = new Float64Array(n);
  const y0s = new Float64Array(n);
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = 0;
  let maxY = 0;

  for (let i = 0; i < n; i++) {
    const b = bins[i];
    xs[i] = (b.x0 + b.x1) * 0.5;
    ys[i] = b.y1;
    y0s[i] = b.y0;
    if (b.x0 < minX) minX = b.x0;
    if (b.x1 > maxX) maxX = b.x1;
    if (b.y0 < minY) minY = b.y0;
    if (b.y1 > maxY) maxY = b.y1;
  }

  target.bins = bins;
  target.xs = xs;
  target.ys = ys;
  target.y0s = y0s;
  target.pointCount = n;
  target.minX = minX;
  target.maxX = maxX;
  target.minY = minY;
  target.maxY = maxY;
}
