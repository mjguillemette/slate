import type { CurveType } from '../types.js';

export interface PathSink {
  moveTo(x: number, y: number): void;
  lineTo(x: number, y: number): void;
  bezierCurveTo(cp1x: number, cp1y: number, cp2x: number, cp2y: number, x: number, y: number): void;
}

/**
 * Invert step curves when tracing the reversed lower boundary of a stacked/range area
 * so upper and lower step seams align identically.
 */
export function reverseCurveType(curve: CurveType): CurveType {
  if (curve === 'step-after') return 'step-before';
  if (curve === 'step-before') return 'step-after';
  return curve;
}

/**
 * Solve an O(n) tridiagonal system for natural cubic spline second derivatives M_i (M_0 = M_{n-1} = 0)
 * on non-uniform intervals h_i > 0 using the Thomas algorithm.
 */
function solveNaturalSplineM(h: Float64Array, ys: Float64Array, count: number): Float64Array {
  const m = new Float64Array(count);
  if (count <= 2) return m;
  const interior = count - 2;
  const cPrime = new Float64Array(interior);
  const dPrime = new Float64Array(interior);

  for (let k = 0; k < interior; k++) {
    const i = k + 1;
    const hPrev = h[i - 1];
    const hCurr = h[i];
    const a = k === 0 ? 0 : hPrev;
    const b = 2 * (hPrev + hCurr);
    const c = k === interior - 1 ? 0 : hCurr;
    const rhs = 6 * ((ys[i + 1] - ys[i]) / hCurr - (ys[i] - ys[i - 1]) / hPrev);

    if (k === 0) {
      const invB = b !== 0 ? 1 / b : 0;
      cPrime[0] = c * invB;
      dPrime[0] = rhs * invB;
    } else {
      const denom = b - a * cPrime[k - 1];
      const invD = Math.abs(denom) > 1e-12 ? 1 / denom : 0;
      cPrime[k] = c * invD;
      dPrime[k] = (rhs - a * dPrime[k - 1]) * invD;
    }
  }

  m[count - 2] = dPrime[interior - 1];
  for (let k = interior - 2; k >= 0; k--) {
    m[k + 1] = dPrime[k] - cPrime[k] * m[k + 2];
  }
  return m;
}

/**
 * Solve an O(n) uniform-parameter C² natural cubic spline tangent vector D for arbitrary 2D polylines
 * (fallback when X is non-monotonic).
 */
function solveUniformNaturalTangents(vals: Float64Array, count: number): Float64Array {
  const d = new Float64Array(count);
  if (count <= 1) return d;
  if (count === 2) {
    d[0] = vals[1] - vals[0];
    d[1] = vals[1] - vals[0];
    return d;
  }
  const cPrime = new Float64Array(count);
  const dPrime = new Float64Array(count);

  // Row 0: 2 D_0 + D_1 = 3(P_1 - P_0)
  cPrime[0] = 0.5;
  dPrime[0] = 1.5 * (vals[1] - vals[0]);

  // Interior: D_{i-1} + 4 D_i + D_{i+1} = 3(P_{i+1} - P_{i-1})
  for (let i = 1; i < count - 1; i++) {
    const denom = 4 - cPrime[i - 1];
    cPrime[i] = 1 / denom;
    dPrime[i] = (3 * (vals[i + 1] - vals[i - 1]) - dPrime[i - 1]) / denom;
  }

  // Last row: D_{n-2} + 2 D_{n-1} = 3(P_{n-1} - P_{n-2})
  const lastDenom = 2 - cPrime[count - 2];
  d[count - 1] = (3 * (vals[count - 1] - vals[count - 2]) - dPrime[count - 2]) / lastDenom;
  for (let i = count - 2; i >= 0; i--) {
    d[i] = dPrime[i] - cPrime[i] * d[i + 1];
  }
  return d;
}

/**
 * Shared publication-grade curve & spline generator driving BOTH Canvas 2D and SVG vector exports.
 * Supports:
 * - 'linear': exact polyline segments
 * - 'step-before' | 'step-after' | 'step-mid': discrete step interpolators
 * - 'monotone': Fritsch-Carlson overshoot-free monotone cubic Hermite spline
 * - 'natural': exact O(n) C² natural cubic spline (non-uniform X-aware Thomas solver)
 * - 'catmull-rom': centripetal Catmull-Rom spline (alpha=0.5 default, zero cusps/loops)
 * - 'cardinal': cardinal cubic Hermite spline with configurable tension [0..1]
 * - 'basis': endpoint-clamped uniform cubic B-spline (C² smooth, convex-hull bounded, zero overshoot)
 */
export function traceCurvePath(
  sink: PathSink,
  pxs: Float64Array,
  pys: Float64Array,
  count: number,
  curve: CurveType,
  moveToFirst = true,
  tension = 0.5
): void {
  if (count <= 0) return;
  if (moveToFirst) {
    sink.moveTo(pxs[0], pys[0]);
  } else {
    sink.lineTo(pxs[0], pys[0]);
  }
  if (count === 1) return;

  if (curve === 'linear' || count === 2) {
    for (let i = 1; i < count; i++) {
      sink.lineTo(pxs[i], pys[i]);
    }
    return;
  }

  if (curve === 'step-after') {
    for (let i = 1; i < count; i++) {
      sink.lineTo(pxs[i], pys[i - 1]);
      sink.lineTo(pxs[i], pys[i]);
    }
    return;
  }

  if (curve === 'step-before') {
    for (let i = 1; i < count; i++) {
      sink.lineTo(pxs[i - 1], pys[i]);
      sink.lineTo(pxs[i], pys[i]);
    }
    return;
  }

  if (curve === 'step-mid') {
    for (let i = 1; i < count; i++) {
      const mx = (pxs[i - 1] + pxs[i]) * 0.5;
      sink.lineTo(mx, pys[i - 1]);
      sink.lineTo(mx, pys[i]);
      sink.lineTo(pxs[i], pys[i]);
    }
    return;
  }

  if (curve === 'monotone') {
    // Fritsch-Carlson monotone cubic Hermite — strictly preserves local monotonicity (zero overshoot)
    const dx = new Float64Array(count - 1);
    const slopes = new Float64Array(count - 1);
    for (let i = 0; i < count - 1; i++) {
      dx[i] = pxs[i + 1] - pxs[i];
      slopes[i] = Math.abs(dx[i]) > 1e-9 ? (pys[i + 1] - pys[i]) / dx[i] : 0;
    }
    const tangents = new Float64Array(count);
    tangents[0] = slopes[0];
    tangents[count - 1] = slopes[count - 2];
    for (let i = 1; i < count - 1; i++) {
      const s0 = slopes[i - 1];
      const s1 = slopes[i];
      if (s0 * s1 <= 0) {
        tangents[i] = 0;
      } else {
        const w0 = Math.abs(dx[i - 1]) + 2 * Math.abs(dx[i]);
        const w1 = 2 * Math.abs(dx[i - 1]) + Math.abs(dx[i]);
        tangents[i] = (w0 + w1) / (w0 / s0 + w1 / s1);
      }
    }
    for (let i = 0; i < count - 1; i++) {
      const h = dx[i] / 3;
      sink.bezierCurveTo(
        pxs[i] + h,
        pys[i] + tangents[i] * h,
        pxs[i + 1] - h,
        pys[i + 1] - tangents[i + 1] * h,
        pxs[i + 1],
        pys[i + 1]
      );
    }
    return;
  }

  if (curve === 'natural') {
    // Check if strictly monotonic in X (increasing or decreasing, e.g. reversed lower area contour)
    const dir = pxs[count - 1] >= pxs[0] ? 1 : -1;
    let strictlyMonoX = true;
    const h = new Float64Array(count - 1);
    for (let i = 0; i < count - 1; i++) {
      const step = (pxs[i + 1] - pxs[i]) * dir;
      if (step <= 1e-6) {
        strictlyMonoX = false;
        break;
      }
      h[i] = step;
    }
    if (strictlyMonoX) {
      const m = solveNaturalSplineM(h, pys, count);
      for (let i = 0; i < count - 1; i++) {
        const hi = h[i];
        const dx = pxs[i + 1] - pxs[i];
        const dy = pys[i + 1] - pys[i];
        const s0 = dy / hi - (hi / 6) * (2 * m[i] + m[i + 1]);
        const s1 = dy / hi + (hi / 6) * (m[i] + 2 * m[i + 1]);
        sink.bezierCurveTo(
          pxs[i] + dx / 3,
          pys[i] + (s0 * hi) / 3,
          pxs[i + 1] - dx / 3,
          pys[i + 1] - (s1 * hi) / 3,
          pxs[i + 1],
          pys[i + 1]
        );
      }
    } else {
      const tx = solveUniformNaturalTangents(pxs, count);
      const ty = solveUniformNaturalTangents(pys, count);
      for (let i = 0; i < count - 1; i++) {
        sink.bezierCurveTo(
          pxs[i] + tx[i] / 3,
          pys[i] + ty[i] / 3,
          pxs[i + 1] - tx[i + 1] / 3,
          pys[i + 1] - ty[i + 1] / 3,
          pxs[i + 1],
          pys[i + 1]
        );
      }
    }
    return;
  }

  if (curve === 'cardinal') {
    const t = Math.max(0, Math.min(1, Number.isFinite(tension) ? tension : 0.5));
    const scale = (1 - t) / 6;
    for (let i = 0; i < count - 1; i++) {
      const i0 = Math.max(0, i - 1);
      const i1 = i;
      const i2 = i + 1;
      const i3 = Math.min(count - 1, i + 2);
      const c1x = pxs[i1] + (pxs[i2] - pxs[i0]) * scale;
      const c1y = pys[i1] + (pys[i2] - pys[i0]) * scale;
      const c2x = pxs[i2] - (pxs[i3] - pxs[i1]) * scale;
      const c2y = pys[i2] - (pys[i3] - pys[i1]) * scale;
      sink.bezierCurveTo(c1x, c1y, c2x, c2y, pxs[i2], pys[i2]);
    }
    return;
  }

  if (curve === 'catmull-rom') {
    // Centripetal Catmull-Rom (alpha = 0.5 default) converted to exact cubic Bézier segments (Cem Yuksel)
    const alpha = Math.max(0, Math.min(1, Number.isFinite(tension) ? tension : 0.5));
    const distPow = (ax: number, ay: number, bx: number, by: number): number => {
      const dx = bx - ax;
      const dy = by - ay;
      const d2 = dx * dx + dy * dy;
      if (d2 <= 1e-12) return 0;
      if (alpha === 0) return 1;
      if (alpha === 0.5) return Math.pow(d2, 0.25);
      return Math.pow(d2, alpha * 0.5);
    };

    for (let i = 0; i < count - 1; i++) {
      const p1x = pxs[i];
      const p1y = pys[i];
      const p2x = pxs[i + 1];
      const p2y = pys[i + 1];

      // Mirror phantom endpoints so ends maintain natural curvature
      const p0x = i === 0 ? 2 * p1x - p2x : pxs[i - 1];
      const p0y = i === 0 ? 2 * p1y - p2y : pys[i - 1];
      const p3x = i + 2 >= count ? 2 * p2x - p1x : pxs[i + 2];
      const p3y = i + 2 >= count ? 2 * p2y - p1y : pys[i + 2];

      const d1 = distPow(p0x, p0y, p1x, p1y);
      const d2 = distPow(p1x, p1y, p2x, p2y);
      const d3 = distPow(p2x, p2y, p3x, p3y);

      let c1x = p1x;
      let c1y = p1y;
      if (d1 > 1e-9 && d2 > 1e-9) {
        const d1sq = d1 * d1;
        const d2sq = d2 * d2;
        const denom = 3 * d1 * (d1 + d2);
        c1x = (d1sq * p2x - d2sq * p0x + (2 * d1sq + 3 * d1 * d2 + d2sq) * p1x) / denom;
        c1y = (d1sq * p2y - d2sq * p0y + (2 * d1sq + 3 * d1 * d2 + d2sq) * p1y) / denom;
      }

      let c2x = p2x;
      let c2y = p2y;
      if (d2 > 1e-9 && d3 > 1e-9) {
        const d2sq = d2 * d2;
        const d3sq = d3 * d3;
        const denom = 3 * d3 * (d3 + d2);
        c2x = (d3sq * p1x - d2sq * p3x + (2 * d3sq + 3 * d3 * d2 + d2sq) * p2x) / denom;
        c2y = (d3sq * p1y - d2sq * p3y + (2 * d3sq + 3 * d3 * d2 + d2sq) * p2y) / denom;
      }

      sink.bezierCurveTo(c1x, c1y, c2x, c2y, p2x, p2y);
    }
    return;
  }

  // 'basis': endpoint-clamped uniform cubic B-spline (D3 curveBasis exact Bezier equivalence)
  // Guaranteed C² smooth, convex-hull bounded (zero ringing or overshoot), starts & ends at exact endpoints
  const emitBasis = (x0: number, y0: number, x1: number, y1: number, x2: number, y2: number) => {
    sink.bezierCurveTo(
      (2 * x0 + x1) / 3,
      (2 * y0 + y1) / 3,
      (x0 + 2 * x1) / 3,
      (y0 + 2 * y1) / 3,
      (x0 + 4 * x1 + x2) / 6,
      (y0 + 4 * y1 + y2) / 6
    );
  };

  // Start segment connecting exact P_0 cleanly into B-spline knot (P_0, P_1)
  sink.lineTo((5 * pxs[0] + pxs[1]) / 6, (5 * pys[0] + pys[1]) / 6);
  for (let i = 1; i < count - 1; i++) {
    emitBasis(pxs[i - 1], pys[i - 1], pxs[i], pys[i], pxs[i + 1], pys[i + 1]);
  }
  // End segment connecting cleanly into exact P_{n-1}
  emitBasis(
    pxs[count - 2],
    pys[count - 2],
    pxs[count - 1],
    pys[count - 1],
    pxs[count - 1],
    pys[count - 1]
  );
  sink.lineTo(pxs[count - 1], pys[count - 1]);
}
