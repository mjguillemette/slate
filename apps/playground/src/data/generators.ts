import type { BoxPlotRawGroup, SeriesConfig } from '@mjguillemette/slate';

// Deterministic Mulberry32 PRNG so every demo & benchmark is reproducible
export function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function gaussian(rng: () => number, mean = 0, std = 1): number {
  let u = 0;
  let v = 0;
  while (u === 0) u = rng();
  while (v === 0) v = rng();
  return mean + std * Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

/**
 * Generates N line series using zero-allocation columnar Float64Arrays
 * for Stress Lab (1,000 to 25,000+ series).
 */
export function generateMassiveLineSeries(
  seriesCount: number,
  pointsPerSeries: number,
  seed = 1337
): SeriesConfig[] {
  const rng = createRng(seed);
  const sharedX = new Float64Array(pointsPerSeries);
  for (let i = 0; i < pointsPerSeries; i++) {
    sharedX[i] = i;
  }

  const result: SeriesConfig[] = new Array(seriesCount);
  for (let s = 0; s < seriesCount; s++) {
    const ys = new Float64Array(pointsPerSeries);
    const freq = 0.03 + rng() * 0.12;
    const phase = rng() * Math.PI * 2;
    const amp = 8 + rng() * 28;
    const drift = (rng() - 0.5) * 0.4;
    let val = (rng() - 0.5) * 80;
    for (let i = 0; i < pointsPerSeries; i++) {
      val += drift + (rng() - 0.5) * 3.2;
      ys[i] = val + Math.sin(i * freq + phase) * amp;
    }
    result[s] = {
      id: `series-${s}`,
      name: `Series #${String(s + 1).padStart(5, '0')}`,
      type: 'line',
      opacity: seriesCount >= 5000 ? 0.28 : seriesCount >= 1000 ? 0.45 : 0.75,
      lineWidth: 1,
      data: { x: sharedX, y: ys },
    };
  }
  return result;
}

/**
 * Generates multi-cluster high-density scatter cloud using Float64Arrays.
 */
export function generateMassiveScatter(
  totalPoints: number,
  clusters = 5,
  seed = 2026
): SeriesConfig[] {
  const rng = createRng(seed);
  const perCluster = Math.floor(totalPoints / clusters);
  const centers = [
    { name: 'Cluster Alpha', cx: -40, cy: 30, sx: 18, sy: 14, shape: 'circle' as const },
    { name: 'Cluster Beta', cx: 35, cy: 45, sx: 22, sy: 18, shape: 'diamond' as const },
    { name: 'Cluster Gamma', cx: 10, cy: -30, sx: 26, sy: 16, shape: 'triangle' as const },
    { name: 'Cluster Delta', cx: -25, cy: -35, sx: 14, sy: 22, shape: 'square' as const },
    { name: 'Cluster Epsilon', cx: 55, cy: -15, sx: 16, sy: 24, shape: 'circle' as const },
  ];

  return centers.slice(0, clusters).map((c, idx) => {
    const xs = new Float64Array(perCluster);
    const ys = new Float64Array(perCluster);
    for (let i = 0; i < perCluster; i++) {
      xs[i] = gaussian(rng, c.cx, c.sx);
      ys[i] = gaussian(rng, c.cy, c.sy);
    }
    return {
      id: `cluster-${idx}`,
      name: c.name,
      type: 'scatter' as const,
      shape: c.shape,
      pointRadius: totalPoints >= 100_000 ? 2.2 : 3.2,
      opacity: totalPoints >= 100_000 ? 0.42 : 0.7,
      data: { x: xs, y: ys },
    };
  });
}

/**
 * Generates a 500,000-point high-frequency time series to demonstrate
 * pixel-exact M4 decimation and sub-second zooming.
 */
export function generateHighFreqTimeSeries(pointCount = 500_000, seed = 42): SeriesConfig[] {
  const rng = createRng(seed);
  const startMs = Date.UTC(2026, 0, 1, 0, 0, 0);
  const xs = new Float64Array(pointCount);
  const ys1 = new Float64Array(pointCount);
  const ys2 = new Float64Array(pointCount);
  let v1 = 100;
  let v2 = 95;
  for (let i = 0; i < pointCount; i++) {
    xs[i] = startMs + i * 500; // 2 Hz sampling
    const spike = rng() > 0.9994 ? (rng() - 0.5) * 45 : 0;
    v1 += (rng() - 0.5) * 0.4 + Math.sin(i * 0.0004) * 0.05;
    v2 += (rng() - 0.5) * 0.35 + Math.cos(i * 0.0003) * 0.04;
    ys1[i] = v1 + spike;
    ys2[i] = v2 - spike * 0.4;
  }
  return [
    {
      id: 'hf-signal-a',
      name: 'Sensor Channel A (500k pts)',
      type: 'line',
      lineWidth: 1.4,
      data: { x: xs, y: ys1 },
    },
    {
      id: 'hf-signal-b',
      name: 'Sensor Channel B (500k pts)',
      type: 'line',
      lineWidth: 1.4,
      data: { x: xs, y: ys2 },
    },
  ];
}

export function generateHistogramDistributions(seed = 99) {
  const rng = createRng(seed);
  const a = new Float64Array(1200);
  const b = new Float64Array(950);
  const c = new Float64Array(700);
  for (let i = 0; i < a.length; i++) a[i] = gaussian(rng, 48, 12);
  for (let i = 0; i < b.length; i++) b[i] = gaussian(rng, 64, 15);
  for (let i = 0; i < c.length; i++) c[i] = gaussian(rng, 82, 10);
  return { a, b, c };
}

export function generateBoxPlotGroups(seed = 77): BoxPlotRawGroup[] {
  const rng = createRng(seed);
  const specs = [
    { name: 'Baseline', mean: 42, std: 8, outliers: [8, 12, 79, 86] },
    { name: 'Variant A', mean: 51, std: 10, outliers: [14, 92, 97] },
    { name: 'Variant B', mean: 47, std: 6, outliers: [21, 74, 81, 84] },
    { name: 'Variant C', mean: 60, std: 12, outliers: [18, 105, 112] },
    { name: 'Variant D', mean: 55, std: 9, outliers: [19, 22, 95] },
  ];

  return specs.map((spec) => {
    const samples: number[] = [];
    const meta: Array<{ sampleId: string; note: string }> = [];
    for (let i = 0; i < 80; i++) {
      samples.push(Number(gaussian(rng, spec.mean, spec.std).toFixed(2)));
      meta.push({ sampleId: `${spec.name}-${i + 1}`, note: 'Inlier observation' });
    }
    spec.outliers.forEach((ov, oi) => {
      samples.push(ov);
      meta.push({
        sampleId: `${spec.name}-OUT-${oi + 1}`,
        note: ov > spec.mean ? 'High-latency anomaly' : 'Low-bound anomaly',
      });
    });
    return {
      x: spec.name,
      values: samples,
      meta,
      label: spec.name,
    };
  });
}

export function generateSyncedTimeSeries(seed = 512) {
  const rng = createRng(seed);
  const count = 480; // 20 days hourly
  const start = Date.UTC(2026, 5, 1, 0, 0, 0);
  const xs = new Float64Array(count);
  const cpu = new Float64Array(count);
  const p99 = new Float64Array(count);
  const rps = new Float64Array(count);
  const errs = new Float64Array(count);

  for (let i = 0; i < count; i++) {
    xs[i] = start + i * 3600_000;
    const diurnal = Math.sin((i % 24) / 24 * Math.PI * 2 - Math.PI / 2);
    const incident = i >= 210 && i <= 228 ? Math.sin(((i - 210) / 18) * Math.PI) : 0;
    cpu[i] = Math.max(8, 38 + diurnal * 18 + incident * 42 + gaussian(rng, 0, 3.2));
    p99[i] = Math.max(12, 48 + diurnal * 22 + incident * 165 + gaussian(rng, 0, 6));
    rps[i] = Math.max(100, 1400 + diurnal * 750 - incident * 350 + gaussian(rng, 0, 80));
    errs[i] = Math.max(0, 0.35 + incident * 11.5 + Math.abs(gaussian(rng, 0, 0.25)));
  }

  return { xs, cpu, p99, rps, errs, incidentStart: xs[210], incidentEnd: xs[228] };
}
