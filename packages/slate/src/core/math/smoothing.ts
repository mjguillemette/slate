import type { NumericArray, SmoothConfig } from '../types.js';
import { computeEMA, computeMovingAverage } from '../plugins.js';

/**
 * Solve an M x M dense linear system Ax = b via Gaussian elimination with partial pivoting.
 * Used internally for tiny (3x3 or 4x4) Savitzky-Golay Vandermonde normal equations.
 */
function solveSmallLinearSystem(A: Float64Array, b: Float64Array, m: number): Float64Array {
  const mat = new Float64Array(A);
  const rhs = new Float64Array(b);

  for (let col = 0; col < m; col++) {
    let pivotRow = col;
    let maxAbs = Math.abs(mat[col * m + col]);
    for (let r = col + 1; r < m; r++) {
      const v = Math.abs(mat[r * m + col]);
      if (v > maxAbs) {
        maxAbs = v;
        pivotRow = r;
      }
    }
    if (maxAbs < 1e-12) continue;
    if (pivotRow !== col) {
      for (let c = col; c < m; c++) {
        const tmp = mat[col * m + c];
        mat[col * m + c] = mat[pivotRow * m + c];
        mat[pivotRow * m + c] = tmp;
      }
      const tmpB = rhs[col];
      rhs[col] = rhs[pivotRow];
      rhs[pivotRow] = tmpB;
    }

    const pivot = mat[col * m + col];
    for (let r = col + 1; r < m; r++) {
      const factor = mat[r * m + col] / pivot;
      if (factor === 0) continue;
      for (let c = col; c < m; c++) {
        mat[r * m + c] -= factor * mat[col * m + c];
      }
      rhs[r] -= factor * rhs[col];
    }
  }

  const x = new Float64Array(m);
  for (let r = m - 1; r >= 0; r--) {
    let sum = rhs[r];
    for (let c = r + 1; c < m; c++) {
      sum -= mat[r * m + c] * x[c];
    }
    const diag = mat[r * m + r];
    x[r] = Math.abs(diag) > 1e-12 ? sum / diag : 0;
  }
  return x;
}

/**
 * Compute Savitzky-Golay polynomial least-squares convolution weights for evaluating
 * the fitted polynomial at relative index `evalOffset` inside `[-half, +half]`.
 */
function savitzkyGolayWeights(windowSize: number, polyOrder: number, evalOffset = 0): Float64Array {
  const half = (windowSize - 1) >> 1;
  const m = Math.min(polyOrder, windowSize - 1) + 1;
  const ata = new Float64Array(m * m);

  // Build normal matrix A^T A where A_{k, j} = (k - half)^j
  for (let k = 0; k < windowSize; k++) {
    const t = k - half;
    let pRow = 1;
    for (let r = 0; r < m; r++) {
      let pCol = pRow * pRow;
      for (let c = r; c < m; c++) {
        ata[r * m + c] += pCol;
        if (c !== r) ata[c * m + r] += pCol;
        pCol *= t;
      }
      pRow *= t;
    }
  }

  // Right-hand side vector for polynomial evaluation at `evalOffset`: e = [1, t0, t0^2, ...]
  const e = new Float64Array(m);
  let p = 1;
  for (let r = 0; r < m; r++) {
    e[r] = p;
    p *= evalOffset;
  }

  // Solve (A^T A) c = e => weights w_k = sum_j c_j * (k - half)^j
  const coeff = solveSmallLinearSystem(ata, e, m);
  const weights = new Float64Array(windowSize);
  for (let k = 0; k < windowSize; k++) {
    const t = k - half;
    let acc = 0;
    let tp = 1;
    for (let j = 0; j < m; j++) {
      acc += coeff[j] * tp;
      tp *= t;
    }
    weights[k] = acc;
  }
  return weights;
}

/**
 * Zero-dependency Savitzky-Golay smoothing filter.
 * Fits a local polynomial of degree 2 or 3 over each sliding window — dramatically preserving
 * peak heights, peak widths, and inflection points compared to simple moving averages.
 * Handles NaN gaps cleanly and uses exact asymmetric polynomial fits at boundaries (no edge loss).
 */
export function computeSavitzkyGolay(
  xs: NumericArray,
  ys: NumericArray,
  window = 7,
  polyOrder: 2 | 3 = 2
): { x: Float64Array; y: Float64Array } {
  const n = Math.min(xs.length, ys.length);
  const outX = new Float64Array(n);
  const outY = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    outX[i] = xs[i];
    outY[i] = ys[i];
  }
  if (n < 3) return { x: outX, y: outY };

  const order = polyOrder === 3 ? 3 : 2;
  let win = Math.max(order + 1, Math.floor(window));
  if ((win & 1) === 0) win += 1; // must be odd

  // Process each contiguous finite run independently so NaN gaps are never smeared across
  let runStart = 0;
  while (runStart < n) {
    while (runStart < n && (!Number.isFinite(outX[runStart]) || !Number.isFinite(outY[runStart]))) {
      outY[runStart] = NaN;
      runStart++;
    }
    let runEnd = runStart;
    while (runEnd < n && Number.isFinite(outX[runEnd]) && Number.isFinite(outY[runEnd])) {
      runEnd++;
    }
    const len = runEnd - runStart;
    if (len >= 3) {
      let localWin = Math.min(win, len);
      if ((localWin & 1) === 0) localWin -= 1;
      if (localWin >= 3) {
        const localOrder = Math.min(order, localWin - 1);
        const half = (localWin - 1) >> 1;
        const centerW = savitzkyGolayWeights(localWin, localOrder, 0);

        // Interior points
        for (let i = half; i < len - half; i++) {
          let sum = 0;
          const base = runStart + i - half;
          for (let k = 0; k < localWin; k++) {
            sum += centerW[k] * ys[base + k];
          }
          outY[runStart + i] = sum;
        }

        // Left & right boundaries using exact shifted polynomial fits over the edge window
        for (let i = 0; i < half; i++) {
          const leftW = savitzkyGolayWeights(localWin, localOrder, i - half);
          let sumL = 0;
          for (let k = 0; k < localWin; k++) sumL += leftW[k] * ys[runStart + k];
          outY[runStart + i] = sumL;

          const rightIdx = len - 1 - i;
          const rightW = savitzkyGolayWeights(localWin, localOrder, half - i);
          let sumR = 0;
          const baseR = runStart + len - localWin;
          for (let k = 0; k < localWin; k++) sumR += rightW[k] * ys[baseR + k];
          outY[runStart + rightIdx] = sumR;
        }
      }
    }
    runStart = runEnd;
  }

  return { x: outX, y: outY };
}

/**
 * X-distance-aware Gaussian kernel regression smoother (Nadaraya-Watson estimator).
 * Respects uneven X spacing cleanly and preserves NaN gaps.
 */
export function computeGaussianSmooth(
  xs: NumericArray,
  ys: NumericArray,
  bandwidth?: number
): { x: Float64Array; y: Float64Array } {
  const n = Math.min(xs.length, ys.length);
  const outX = new Float64Array(n);
  const outY = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    outX[i] = xs[i];
    outY[i] = ys[i];
  }
  if (n < 2) return { x: outX, y: outY };

  // Auto-derive bandwidth sigma from median |Δx| when not explicitly provided
  let sigma = bandwidth && bandwidth > 0 ? bandwidth : 0;
  if (sigma <= 0) {
    const diffs: number[] = [];
    for (let i = 1; i < n; i++) {
      const dx = Math.abs(outX[i] - outX[i - 1]);
      if (Number.isFinite(dx) && dx > 0) diffs.push(dx);
    }
    if (diffs.length === 0) return { x: outX, y: outY };
    diffs.sort((a, b) => a - b);
    const medianDx = diffs[diffs.length >> 1];
    sigma = medianDx * 1.8;
  }

  const inv2Sig2 = 1 / (2 * sigma * sigma);
  const cutoff = sigma * 3.5;

  // Check if monotonically sorted in X so we can bound neighbor search in O(k) per point
  let monoAsc = true;
  for (let i = 1; i < n; i++) {
    if (Number.isFinite(outX[i]) && Number.isFinite(outX[i - 1]) && outX[i] < outX[i - 1]) {
      monoAsc = false;
      break;
    }
  }

  for (let i = 0; i < n; i++) {
    const xi = outX[i];
    if (!Number.isFinite(xi) || !Number.isFinite(ys[i])) {
      outY[i] = NaN;
      continue;
    }
    let wSum = 0;
    let ySum = 0;

    if (monoAsc) {
      // Walk left from i until dx > cutoff or NaN gap
      for (let j = i; j >= 0; j--) {
        if (!Number.isFinite(ys[j]) || !Number.isFinite(outX[j])) break;
        const dx = xi - outX[j];
        if (dx > cutoff) break;
        const w = Math.exp(-(dx * dx) * inv2Sig2);
        wSum += w;
        ySum += w * ys[j];
      }
      // Walk right from i + 1 until dx > cutoff or NaN gap
      for (let j = i + 1; j < n; j++) {
        if (!Number.isFinite(ys[j]) || !Number.isFinite(outX[j])) break;
        const dx = outX[j] - xi;
        if (dx > cutoff) break;
        const w = Math.exp(-(dx * dx) * inv2Sig2);
        wSum += w;
        ySum += w * ys[j];
      }
    } else {
      for (let j = 0; j < n; j++) {
        if (!Number.isFinite(ys[j]) || !Number.isFinite(outX[j])) continue;
        const dx = outX[j] - xi;
        if (Math.abs(dx) > cutoff) continue;
        const w = Math.exp(-(dx * dx) * inv2Sig2);
        wSum += w;
        ySum += w * ys[j];
      }
    }
    outY[i] = wSum > 0 ? ySum / wSum : ys[i];
  }

  return { x: outX, y: outY };
}

/**
 * Cleveland LOESS (Locally Estimated Scatterplot Smoothing) using tricube-weighted local linear regression.
 * Eliminates boundary bias common in kernel smoothers while tracking curved trends cleanly.
 * `bandwidth` is the neighborhood fraction in (0, 1] (default 0.25).
 */
export function computeLoess(
  xs: NumericArray,
  ys: NumericArray,
  bandwidth = 0.25
): { x: Float64Array; y: Float64Array } {
  const n = Math.min(xs.length, ys.length);
  const outX = new Float64Array(n);
  const outY = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    outX[i] = xs[i];
    outY[i] = ys[i];
  }
  if (n < 3) return { x: outX, y: outY };

  const frac = Math.max(0.05, Math.min(1, Number.isFinite(bandwidth) ? bandwidth : 0.25));

  // Process contiguous finite runs independently
  let runStart = 0;
  while (runStart < n) {
    while (runStart < n && (!Number.isFinite(outX[runStart]) || !Number.isFinite(outY[runStart]))) {
      outY[runStart] = NaN;
      runStart++;
    }
    let runEnd = runStart;
    while (runEnd < n && Number.isFinite(outX[runEnd]) && Number.isFinite(outY[runEnd])) {
      runEnd++;
    }
    const len = runEnd - runStart;
    if (len >= 3) {
      // Cap effective neighborhood width so very large series stay sub-frame
      const q = Math.max(3, Math.min(len, Math.min(250, Math.round(len * frac))));
      let left = 0;
      let right = q - 1;

      // Verify ascending X within run for O(n * q) sliding window
      let ascending = true;
      for (let i = 1; i < len; i++) {
        if (outX[runStart + i] < outX[runStart + i - 1]) {
          ascending = false;
          break;
        }
      }

      for (let i = 0; i < len; i++) {
        const xi = outX[runStart + i];
        let winL = 0;
        let winR = len - 1;

        if (ascending) {
          while (right < len - 1 && outX[runStart + right + 1] - xi < xi - outX[runStart + left]) {
            left++;
            right++;
          }
          winL = left;
          winR = right;
        }

        const maxDist = Math.max(
          Math.abs(xi - outX[runStart + winL]),
          Math.abs(outX[runStart + winR] - xi),
          1e-12
        );

        // Weighted linear regression y = a + b*(x - xi) evaluated at x = xi -> a!
        let sumW = 0;
        let sumWX = 0;
        let sumWXX = 0;
        let sumWY = 0;
        let sumWXY = 0;

        for (let j = winL; j <= winR; j++) {
          const dx = outX[runStart + j] - xi;
          const u = Math.abs(dx) / maxDist;
          if (u >= 1) continue;
          const t = 1 - u * u * u;
          const w = t * t * t; // tricube weight
          const yj = ys[runStart + j];
          sumW += w;
          sumWX += w * dx;
          sumWXX += w * dx * dx;
          sumWY += w * yj;
          sumWXY += w * dx * yj;
        }

        if (sumW <= 1e-12) {
          outY[runStart + i] = ys[runStart + i];
        } else {
          const denom = sumW * sumWXX - sumWX * sumWX;
          if (Math.abs(denom) > 1e-12) {
            outY[runStart + i] = (sumWXX * sumWY - sumWX * sumWXY) / denom;
          } else {
            outY[runStart + i] = sumWY / sumW;
          }
        }
      }
    }
    runStart = runEnd;
  }

  return { x: outX, y: outY };
}

/**
 * Resolve boolean | SmoothConfig and apply the configured smoothing filter to columnar (xs, ys).
 */
export function resolveSmoothConfig(raw: boolean | SmoothConfig | undefined): SmoothConfig | null {
  if (!raw) return null;
  if (raw === true) return { enabled: true, method: 'savitzky-golay', window: 7, order: 2 };
  return raw.enabled === false ? null : raw;
}

export function applySeriesSmoothing(
  xs: Float64Array,
  ys: Float64Array,
  rawConfig: boolean | SmoothConfig | undefined
): Float64Array | null {
  const cfg = resolveSmoothConfig(rawConfig);
  if (!cfg || xs.length < 3) return null;
  const method = cfg.method ?? 'savitzky-golay';
  switch (method) {
    case 'savitzky-golay':
      return computeSavitzkyGolay(xs, ys, cfg.window ?? 7, cfg.order ?? 2).y;
    case 'gaussian':
      return computeGaussianSmooth(xs, ys, cfg.bandwidth).y;
    case 'loess':
      return computeLoess(xs, ys, cfg.bandwidth ?? 0.25).y;
    case 'ema': {
      const res = computeEMA(xs, ys, cfg.window ?? 7).y;
      return res instanceof Float64Array ? res : Float64Array.from(res);
    }
    case 'sma': {
      const res = computeMovingAverage(xs, ys, cfg.window ?? 7, 'centered').y;
      return res instanceof Float64Array ? res : Float64Array.from(res);
    }
    default:
      return null;
  }
}
