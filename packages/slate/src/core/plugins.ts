import { withAlpha } from './color.js';
import { crispLineWidth, snapPixel, snapStroke } from './render/canvasRenderer.js';
import { drawEditorialBadge } from './render/labelPlacer.js';
import type { ChartPlugin, ColumnarData, NumericArray } from './types.js';

export interface LinearRegressionResult {
  slope: number;
  intercept: number;
  r: number;
  rSquared: number;
  stdError: number;
  n: number;
  predict(x: number): number;
}

/**
 * Ordinary Least Squares (OLS) linear regression over finite (x, y) pairs.
 */
export function computeLinearRegression(
  xs: NumericArray,
  ys: NumericArray
): LinearRegressionResult {
  const len = Math.min(xs.length, ys.length);
  let n = 0;
  let sumX = 0;
  let sumY = 0;
  for (let i = 0; i < len; i++) {
    const x = xs[i];
    const y = ys[i];
    if (Number.isFinite(x) && Number.isFinite(y)) {
      sumX += x;
      sumY += y;
      n++;
    }
  }
  if (n < 2) {
    return {
      slope: 0,
      intercept: n === 1 ? sumY : 0,
      r: 0,
      rSquared: 0,
      stdError: 0,
      n,
      predict: () => (n === 1 ? sumY : 0),
    };
  }

  const meanX = sumX / n;
  const meanY = sumY / n;
  let sxx = 0;
  let syy = 0;
  let sxy = 0;
  for (let i = 0; i < len; i++) {
    const x = xs[i];
    const y = ys[i];
    if (Number.isFinite(x) && Number.isFinite(y)) {
      const dx = x - meanX;
      const dy = y - meanY;
      sxx += dx * dx;
      syy += dy * dy;
      sxy += dx * dy;
    }
  }

  const slope = sxx > 1e-12 ? sxy / sxx : 0;
  const intercept = meanY - slope * meanX;
  const r = sxx > 1e-12 && syy > 1e-12 ? sxy / Math.sqrt(sxx * syy) : 0;
  const rSquared = r * r;

  let sse = 0;
  for (let i = 0; i < len; i++) {
    const x = xs[i];
    const y = ys[i];
    if (Number.isFinite(x) && Number.isFinite(y)) {
      const err = y - (slope * x + intercept);
      sse += err * err;
    }
  }
  const stdError = n > 2 ? Math.sqrt(sse / (n - 2)) : 0;

  return {
    slope,
    intercept,
    r,
    rSquared,
    stdError,
    n,
    predict: (x: number) => slope * x + intercept,
  };
}

/**
 * Compute trailing or centered simple moving average in O(N) time using a sliding window,
 * returning columnar Float64Arrays ready to pass directly into `<LineSeries data={...} />`.
 */
export function computeMovingAverage(
  xs: NumericArray,
  ys: NumericArray,
  windowSize: number,
  mode: 'trailing' | 'centered' = 'trailing'
): ColumnarData {
  const n = Math.min(xs.length, ys.length);
  const w = Math.max(1, Math.round(windowSize));
  const outX = new Float64Array(n);
  const outY = new Float64Array(n);
  if (n === 0) return { x: outX, y: outY };

  const half = Math.floor(w / 2);
  let curStart = 0;
  let curEnd = -1;
  let sum = 0;
  let count = 0;

  for (let i = 0; i < n; i++) {
    outX[i] = xs[i];
    const start = mode === 'centered' ? Math.max(0, i - half) : Math.max(0, i - w + 1);
    const end = mode === 'centered' ? Math.min(n - 1, i + (w - 1 - half)) : i;

    // Periodically re-accumulate to prevent floating-point cancellation drift on very long series
    if (i > 0 && (i & 4095) === 0) {
      sum = 0;
      count = 0;
      for (let j = start; j <= end; j++) {
        const v = ys[j];
        if (Number.isFinite(v)) {
          sum += v;
          count++;
        }
      }
      curStart = start;
      curEnd = end;
    } else {
      while (curEnd < end) {
        curEnd++;
        const v = ys[curEnd];
        if (Number.isFinite(v)) {
          sum += v;
          count++;
        }
      }
      while (curStart < start) {
        const v = ys[curStart];
        if (Number.isFinite(v)) {
          sum -= v;
          count--;
        }
        curStart++;
      }
    }

    outY[i] = count > 0 ? sum / count : NaN;
  }

  return { x: outX, y: outY };
}

export interface LinearRegressionPluginOptions {
  id?: string;
  seriesId: string;
  color?: string;
  lineWidth?: number;
  lineDash?: readonly number[];
  /** Draw shaded +/- 1 residual standard error band */
  showErrorBand?: boolean;
  /** Render crisp OLS equation & R^2 badge in the top-right corner of the plot */
  showLabel?: boolean;
}

/**
 * Built-in ChartPlugin that fits an OLS regression trendline to a target series
 * and draws it cleanly on canvas (and inside high-DPI exports).
 * Memoizes the regression fit across pan/zoom frames when input buffers are unchanged.
 */
export function createLinearRegressionPlugin(options: LinearRegressionPluginOptions): ChartPlugin {
  let cachedXs: Float64Array | null = null;
  let cachedYs: Float64Array | null = null;
  let cachedCount = -1;
  let cachedReg: LinearRegressionResult | null = null;

  return {
    id: options.id ?? `slate-ols-${options.seriesId}`,
    afterData({ ctx, series, xScale, yScale, yRightScale, plot, theme, dpr, isHorizontal, placeLabel }) {
      if (isHorizontal) return;
      const target = series.find((s) => s.id === options.seriesId);
      if (!target || !target.visible || target.pointCount < 2) return;

      if (
        cachedReg === null ||
        cachedXs !== target.xs ||
        cachedYs !== target.ys ||
        cachedCount !== target.pointCount
      ) {
        cachedReg = computeLinearRegression(target.xs, target.ys);
        cachedXs = target.xs;
        cachedYs = target.ys;
        cachedCount = target.pointCount;
      }
      const reg = cachedReg;
      if (reg.n < 2) return;

      const ys = target.yAxisId === 'right' && yRightScale ? yRightScale : yScale;
      const color = options.color ?? theme.text;
      const x0 = Math.max(target.minX, Math.min(xScale.domain[0], xScale.domain[1]));
      const x1 = Math.min(target.maxX, Math.max(xScale.domain[0], xScale.domain[1]));
      if (x1 <= x0) return;

      const nonlinear =
        xScale.type === 'log' ||
        xScale.type === 'symlog' ||
        ys.type === 'log' ||
        ys.type === 'symlog';
      const steps = nonlinear ? 48 : 1;
      const sampleXs: number[] = [];
      const samplePx: number[] = [];
      const samplePy: number[] = [];
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const xv = x0 + (x1 - x0) * t;
        const yv = reg.predict(xv);
        if (ys.type === 'log' && yv <= 0) continue;
        sampleXs.push(xv);
        samplePx.push(xScale.forward(xv));
        samplePy.push(ys.forward(yv));
      }
      if (samplePx.length < 2) return;

      if (options.showErrorBand && reg.stdError > 0) {
        ctx.fillStyle = withAlpha(color, 0.09);
        ctx.beginPath();
        for (let i = 0; i < sampleXs.length; i++) {
          const pyHi = ys.forward(reg.predict(sampleXs[i]) + reg.stdError);
          if (i === 0) ctx.moveTo(samplePx[i], pyHi);
          else ctx.lineTo(samplePx[i], pyHi);
        }
        for (let i = sampleXs.length - 1; i >= 0; i--) {
          const pyLo = ys.forward(reg.predict(sampleXs[i]) - reg.stdError);
          ctx.lineTo(samplePx[i], pyLo);
        }
        ctx.closePath();
        ctx.fill();
      }

      ctx.strokeStyle = color;
      ctx.lineWidth = crispLineWidth(options.lineWidth ?? 1.5, dpr);
      ctx.setLineDash(options.lineDash ? [...options.lineDash] : [5, 3]);
      ctx.beginPath();
      ctx.moveTo(samplePx[0], samplePy[0]);
      for (let i = 1; i < samplePx.length; i++) {
        ctx.lineTo(samplePx[i], samplePy[i]);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      if (options.showLabel !== false) {
        const sign = reg.intercept >= 0 ? '+' : '−';
        const text = `y = ${reg.slope.toFixed(2)}x ${sign} ${Math.abs(reg.intercept).toFixed(2)}  ·  R² = ${reg.rSquared.toFixed(3)}`;
        ctx.font = `500 10.5px ${theme.monoFontFamily}`;
        const tw = ctx.measureText(text).width;
        const bw = snapPixel(tw + 14, dpr);
        const bh = snapPixel(20, dpr);
        const placed = placeLabel(
          {
            x: snapPixel(plot.x + plot.width - bw - 6, dpr),
            y: snapPixel(plot.y + 8, dpr),
            width: bw,
            height: bh,
          },
          { mode: 'dodge', bounds: { x: plot.x + 4, y: plot.y + 4, width: plot.width - 8, height: plot.height - 8 } }
        );
        if (placed.placed) {
          drawEditorialBadge(ctx, text, placed.x, placed.y, bw, bh, color, theme, dpr);
        }
      }
    },
  };
}

export interface ErrorBarDatum {
  x: number;
  yLow: number;
  yHigh: number;
}

export interface ErrorBarsPluginOptions {
  id?: string;
  bars: readonly ErrorBarDatum[];
  yAxisId?: 'left' | 'right';
  color?: string;
  lineWidth?: number;
  capWidth?: number;
  opacity?: number;
}

/**
 * Built-in ChartPlugin drawing crisp DPR-snapped scientific error bars with horizontal end caps.
 */
export function createErrorBarsPlugin(options: ErrorBarsPluginOptions): ChartPlugin {
  return {
    id: options.id ?? 'slate-error-bars',
    afterData({ ctx, xScale, yScale, yRightScale, plot, theme, dpr, isHorizontal }) {
      const ys = options.yAxisId === 'right' && yRightScale ? yRightScale : yScale;
      const lw = options.lineWidth ?? 1.25;
      const capHalf = (options.capWidth ?? 7) * 0.5;
      ctx.strokeStyle = withAlpha(options.color ?? theme.text, options.opacity ?? 0.72);
      ctx.lineWidth = crispLineWidth(lw, dpr);
      ctx.beginPath();

      for (let i = 0; i < options.bars.length; i++) {
        const b = options.bars[i];
        if (!Number.isFinite(b.x) || !Number.isFinite(b.yLow) || !Number.isFinite(b.yHigh)) continue;
        if (isHorizontal) {
          const py = snapStroke(ys.forward(b.x), dpr, lw);
          if (py < plot.y - capHalf || py > plot.y + plot.height + capHalf) continue;
          const x0 = snapStroke(xScale.forward(b.yLow), dpr, lw);
          const x1 = snapStroke(xScale.forward(b.yHigh), dpr, lw);
          ctx.moveTo(x0, py);
          ctx.lineTo(x1, py);
          ctx.moveTo(x0, py - capHalf);
          ctx.lineTo(x0, py + capHalf);
          ctx.moveTo(x1, py - capHalf);
          ctx.lineTo(x1, py + capHalf);
        } else {
          const px = snapStroke(xScale.forward(b.x), dpr, lw);
          if (px < plot.x - capHalf || px > plot.x + plot.width + capHalf) continue;
          const y0 = snapStroke(ys.forward(b.yLow), dpr, lw);
          const y1 = snapStroke(ys.forward(b.yHigh), dpr, lw);
          ctx.moveTo(px, y0);
          ctx.lineTo(px, y1);
          ctx.moveTo(px - capHalf, y0);
          ctx.lineTo(px + capHalf, y0);
          ctx.moveTo(px - capHalf, y1);
          ctx.lineTo(px + capHalf, y1);
        }
      }
      ctx.stroke();
    },
  };
}

export interface ConfidenceBandPluginOptions {
  id?: string;
  x: NumericArray;
  lower: NumericArray;
  upper: NumericArray;
  yAxisId?: 'left' | 'right';
  color?: string;
  opacity?: number;
  strokeColor?: string;
}

/**
 * Built-in ChartPlugin rendering a shaded lower/upper confidence interval ribbon behind data marks.
 * Splits cleanly into separate ribbons across NaN/non-finite gaps.
 */
export function createConfidenceBandPlugin(options: ConfidenceBandPluginOptions): ChartPlugin {
  return {
    id: options.id ?? 'slate-confidence-band',
    beforeData({ ctx, xScale, yScale, yRightScale, theme, dpr }) {
      const n = Math.min(options.x.length, options.lower.length, options.upper.length);
      if (n < 2) return;
      const ys = options.yAxisId === 'right' && yRightScale ? yRightScale : yScale;
      const color = options.color ?? theme.palette[0];
      const fillStyle = withAlpha(color, options.opacity ?? 0.14);

      const drawRun = (runStart: number, runEnd: number) => {
        if (runEnd - runStart + 1 < 2) return;
        ctx.beginPath();
        for (let i = runStart; i <= runEnd; i++) {
          const px = xScale.forward(options.x[i]);
          const py = ys.forward(options.upper[i]);
          if (i === runStart) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        for (let i = runEnd; i >= runStart; i--) {
          ctx.lineTo(xScale.forward(options.x[i]), ys.forward(options.lower[i]));
        }
        ctx.closePath();
        ctx.fillStyle = fillStyle;
        ctx.fill();

        if (options.strokeColor) {
          ctx.strokeStyle = options.strokeColor;
          ctx.lineWidth = crispLineWidth(1, dpr);
          ctx.stroke();
        }
      };

      let runStart = -1;
      for (let i = 0; i < n; i++) {
        const ok =
          Number.isFinite(options.x[i]) &&
          Number.isFinite(options.lower[i]) &&
          Number.isFinite(options.upper[i]);
        if (ok) {
          if (runStart === -1) runStart = i;
        } else if (runStart !== -1) {
          drawRun(runStart, i - 1);
          runStart = -1;
        }
      }
      if (runStart !== -1) drawRun(runStart, n - 1);
    },
  };
}

/**
 * Compute Exponential Moving Average (EMA) in O(N) time, returning columnar Float64Arrays.
 * Passing `span >= 1` computes standard smoothing factor `alpha = 2 / (span + 1)`;
 * passing `0 < span < 1` treats the parameter directly as `alpha`.
 */
export function computeEMA(
  xs: NumericArray,
  ys: NumericArray,
  spanOrAlpha: number
): ColumnarData {
  const n = Math.min(xs.length, ys.length);
  const outX = new Float64Array(n);
  const outY = new Float64Array(n);
  if (n === 0) return { x: outX, y: outY };

  const alpha =
    spanOrAlpha > 0 && spanOrAlpha < 1
      ? spanOrAlpha
      : 2 / (Math.max(1, spanOrAlpha) + 1);

  let ema = NaN;
  for (let i = 0; i < n; i++) {
    outX[i] = xs[i];
    const v = ys[i];
    if (!Number.isFinite(v)) {
      outY[i] = NaN;
      continue;
    }
    ema = Number.isFinite(ema) ? alpha * v + (1 - alpha) * ema : v;
    outY[i] = ema;
  }

  return { x: outX, y: outY };
}

export interface RollingStatsResult {
  x: Float64Array;
  mean: Float64Array;
  std: Float64Array;
  lower: Float64Array;
  upper: Float64Array;
}

/**
 * Compute trailing rolling mean, standard deviation, and +/- sigma envelope bands
 * ready to pass into `<LineSeries />` and `createConfidenceBandPlugin()`.
 */
export function computeRollingStats(
  xs: NumericArray,
  ys: NumericArray,
  windowSize: number,
  sigmaMultiplier = 1.96
): RollingStatsResult {
  const n = Math.min(xs.length, ys.length);
  const w = Math.max(2, Math.round(windowSize));
  const outX = new Float64Array(n);
  const mean = new Float64Array(n);
  const std = new Float64Array(n);
  const lower = new Float64Array(n);
  const upper = new Float64Array(n);

  for (let i = 0; i < n; i++) {
    outX[i] = xs[i];
    const start = Math.max(0, i - w + 1);
    let sum = 0;
    let count = 0;
    for (let j = start; j <= i; j++) {
      const v = ys[j];
      if (Number.isFinite(v)) {
        sum += v;
        count++;
      }
    }
    if (count === 0) {
      mean[i] = NaN;
      std[i] = NaN;
      lower[i] = NaN;
      upper[i] = NaN;
      continue;
    }
    const m = sum / count;
    let sq = 0;
    for (let j = start; j <= i; j++) {
      const v = ys[j];
      if (Number.isFinite(v)) {
        const d = v - m;
        sq += d * d;
      }
    }
    const s = count > 1 ? Math.sqrt(sq / (count - 1)) : 0;
    mean[i] = m;
    std[i] = s;
    lower[i] = m - sigmaMultiplier * s;
    upper[i] = m + sigmaMultiplier * s;
  }

  return { x: outX, mean, std, lower, upper };
}

export interface MovingAveragePluginOptions {
  id?: string;
  seriesId: string;
  window: number;
  method?: 'sma' | 'ema';
  mode?: 'trailing' | 'centered';
  color?: string;
  lineWidth?: number;
  lineDash?: readonly number[];
  /** Optional direct end-of-line label (e.g. "EMA(12)") */
  label?: string;
}

/**
 * Built-in ChartPlugin that automatically computes and overlays an SMA or EMA trendline
 * for a target series (memoized across pan/zoom frames and rendered in high-DPI exports).
 */
export function createMovingAveragePlugin(options: MovingAveragePluginOptions): ChartPlugin {
  let cachedXs: Float64Array | null = null;
  let cachedYs: Float64Array | null = null;
  let cachedCount = -1;
  let cachedData: ColumnarData | null = null;

  return {
    id: options.id ?? `slate-ma-${options.seriesId}-${options.method ?? 'sma'}-${options.window}`,
    hasEndLabel: Boolean(options.label),
    afterData({ ctx, series, xScale, yScale, yRightScale, plot, dpr, isHorizontal, queueEndLabel }) {
      if (isHorizontal) return;
      const target = series.find((s) => s.id === options.seriesId);
      if (!target || !target.visible || target.pointCount < 2) return;

      if (
        !cachedData ||
        cachedXs !== target.xs ||
        cachedYs !== target.ys ||
        cachedCount !== target.pointCount
      ) {
        cachedData =
          options.method === 'ema'
            ? computeEMA(target.xs, target.ys, options.window)
            : computeMovingAverage(target.xs, target.ys, options.window, options.mode ?? 'trailing');
        cachedXs = target.xs;
        cachedYs = target.ys;
        cachedCount = target.pointCount;
      }

      const ys = target.yAxisId === 'right' && yRightScale ? yRightScale : yScale;
      const color = options.color ?? target.color;
      const cx = cachedData.x;
      const cy = cachedData.y;
      const n = cx.length;

      ctx.strokeStyle = color;
      ctx.lineWidth = crispLineWidth(options.lineWidth ?? 1.8, dpr);
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      if (options.lineDash && options.lineDash.length > 0) {
        ctx.setLineDash([...options.lineDash]);
      }

      ctx.beginPath();
      let started = false;
      let lastPx = NaN;
      let lastPy = NaN;
      for (let i = 0; i < n; i++) {
        const xv = cx[i];
        const yv = cy[i];
        if (!Number.isFinite(xv) || !Number.isFinite(yv)) {
          started = false;
          continue;
        }
        const px = xScale.forward(xv);
        const py = ys.forward(yv);
        if (!started) {
          ctx.moveTo(px, py);
          started = true;
        } else {
          ctx.lineTo(px, py);
        }
        if (px >= plot.x && px <= plot.x + plot.width + 1) {
          lastPx = px;
          lastPy = py;
        }
      }
      ctx.stroke();
      ctx.setLineDash([]);

      if (
        options.label &&
        Number.isFinite(lastPx) &&
        Number.isFinite(lastPy) &&
        lastPy >= plot.y - 4 &&
        lastPy <= plot.y + plot.height + 4
      ) {
        queueEndLabel({
          anchorX: lastPx,
          anchorY: lastPy,
          text: options.label,
          accentColor: color,
          fontSize: 10,
          fontWeight: 600,
        });
      }
    },
  };
}

export interface ThresholdHighlightPluginOptions {
  id?: string;
  seriesId: string;
  threshold: number;
  /** Shade excursions 'above' or 'below' the threshold (default 'above') */
  direction?: 'above' | 'below';
  color?: string;
  opacity?: number;
  showThresholdLine?: boolean;
  label?: string;
}

/**
 * Built-in ChartPlugin that fills excursions where a series crosses above or below a threshold
 * (ideal for SLA ceiling breaches, drawdown zones, or thermal excursions).
 */
export function createThresholdHighlightPlugin(
  options: ThresholdHighlightPluginOptions
): ChartPlugin {
  return {
    id: options.id ?? `slate-threshold-${options.seriesId}-${options.threshold}`,
    afterData({ ctx, series, xScale, yScale, yRightScale, plot, theme, dpr, isHorizontal, placeLabel }) {
      if (isHorizontal) return;
      const target = series.find((s) => s.id === options.seriesId);
      if (!target || !target.visible || target.pointCount < 2) return;

      const ys = target.yAxisId === 'right' && yRightScale ? yRightScale : yScale;
      const dir = options.direction ?? 'above';
      const color = options.color ?? '#c83e32';
      const fillOpacity = options.opacity ?? 0.22;
      const threshPy = ys.forward(options.threshold);
      if (!Number.isFinite(threshPy)) return;

      // Clip to either above or below threshold pixel line
      ctx.save();
      ctx.beginPath();
      if (dir === 'above') {
        ctx.rect(plot.x, plot.y, plot.width, Math.max(0, threshPy - plot.y));
      } else {
        ctx.rect(plot.x, threshPy, plot.width, Math.max(0, plot.y + plot.height - threshPy));
      }
      ctx.clip();

      const xs = target.xs;
      const yArr = target.ys;
      const n = target.pointCount;
      ctx.fillStyle = withAlpha(color, fillOpacity);

      let runStart = -1;
      const flush = (start: number, end: number) => {
        if (end - start < 1) return;
        ctx.beginPath();
        const firstPx = xScale.forward(xs[start]);
        const lastPx = xScale.forward(xs[end]);
        ctx.moveTo(firstPx, threshPy);
        for (let i = start; i <= end; i++) {
          ctx.lineTo(xScale.forward(xs[i]), ys.forward(yArr[i]));
        }
        ctx.lineTo(lastPx, threshPy);
        ctx.closePath();
        ctx.fill();
      };

      for (let i = 0; i < n; i++) {
        if (Number.isFinite(xs[i]) && Number.isFinite(yArr[i])) {
          if (runStart === -1) runStart = i;
        } else if (runStart !== -1) {
          flush(runStart, i - 1);
          runStart = -1;
        }
      }
      if (runStart !== -1) flush(runStart, n - 1);
      ctx.restore();

      if (options.showThresholdLine !== false) {
        const sy = snapStroke(threshPy, dpr, 1.25);
        ctx.strokeStyle = withAlpha(color, 0.85);
        ctx.lineWidth = crispLineWidth(1.25, dpr);
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(plot.x, sy);
        ctx.lineTo(plot.x + plot.width, sy);
        ctx.stroke();
        ctx.setLineDash([]);

        if (options.label) {
          ctx.font = `600 10px ${theme.monoFontFamily}`;
          const tw = ctx.measureText(options.label).width;
          const bw = snapPixel(tw + 13, dpr);
          const bh = snapPixel(18, dpr);
          const prefY = dir === 'above' ? sy - bh - 4 : sy + 4;
          const placed = placeLabel(
            {
              x: snapPixel(plot.x + plot.width - bw - 6, dpr),
              y: snapPixel(prefY, dpr),
              width: bw,
              height: bh,
            },
            { mode: 'dodge', bounds: { x: plot.x + 4, y: plot.y + 4, width: plot.width - 8, height: plot.height - 8 } }
          );
          if (placed.placed) {
            drawEditorialBadge(ctx, options.label, placed.x, placed.y, bw, bh, color, theme, dpr);
          }
        }
      }
    },
  };
}
