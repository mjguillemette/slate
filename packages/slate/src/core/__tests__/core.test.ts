import { describe, expect, it } from 'vitest';
import {
  BandScale,
  ChartEngine,
  LabelPlacer,
  LinearScale,
  LogScale,
  SpatialPointGrid,
  SymLogScale,
  TimeScale,
  applyStackedHistogramBins,
  compileDataset,
  computeBoxPlotStats,
  computeEMA,
  computeGaussianSmooth,
  computeHistogramBinsFromEdges,
  computeHistogramEdges,
  computeLinearRegression,
  computeLoess,
  computeMovingAverage,
  computeRollingStats,
  computeSavitzkyGolay,
  createMovingAveragePlugin,
  createSyncGroup,
  createTheme,
  createThresholdHighlightPlugin,
  crispLineWidth,
  DARK_THEME,
  decimateLTTB,
  decimateM4,
  generateIntervalTicks,
  getSeriesColor,
  parseColor,
  performHitTest,
  projectScatterPoint,
  resolveClampOutliersConfig,
  resolveTheme,
  sliceVisibleRange,
  snapPixel,
  snapStroke,
  THEMES,
  traceCurvePath,
} from '../index.js';

describe('Color Engine', () => {
  it('parses hex, rgb, rgba, hsl, and named colors', () => {
    expect(parseColor('#3b82f6')[0]).toBeCloseTo(59 / 255, 3);
    expect(parseColor('#fff')).toEqual([1, 1, 1, 1]);
    expect(parseColor('rgba(255, 0, 128, 0.5)')).toEqual([1, 0, 128 / 255, 0.5]);
    const hsl = parseColor('hsl(120, 100%, 50%)');
    expect(hsl[0]).toBeCloseTo(0, 3);
    expect(hsl[1]).toBeCloseTo(1, 3);
    expect(hsl[2]).toBeCloseTo(0, 3);
    expect(parseColor('transparent')[3]).toBe(0);
  });

  it('generates distinct deterministic colors for 10,000+ series', () => {
    const c1 = getSeriesColor(0);
    const c2 = getSeriesColor(9999);
    const c3 = getSeriesColor(9999);
    expect(c1).toMatch(/^#[0-9a-f]{6}$/i);
    expect(c2).toBe(c3);
    expect(c2).toMatch(/^#[0-9a-f]{6}$/i);
  });
});

describe('Scales & Ticks', () => {
  it('LinearScale forward/invert round-trips and generates nice ticks', () => {
    const s = new LinearScale([0, 100], [50, 550]);
    expect(s.forward(50)).toBeCloseTo(300, 6);
    expect(s.invert(300)).toBeCloseTo(50, 6);
    const ticks = s.ticks(5);
    expect(ticks.length).toBeGreaterThanOrEqual(4);
    expect(ticks[0].value).toBe(0);
    expect(ticks[ticks.length - 1].value).toBe(100);
  });

  it('LogScale & SymLogScale forward/invert accurately', () => {
    const log = new LogScale([1, 1000], [0, 300], 10);
    expect(log.forward(10)).toBeCloseTo(100, 6);
    expect(log.invert(200)).toBeCloseTo(100, 5);

    const sym = new SymLogScale([-100, 100], [0, 200], 1);
    expect(sym.forward(0)).toBeCloseTo(100, 6);
    expect(sym.invert(sym.forward(-42))).toBeCloseTo(-42, 4);
  });

  it('TimeScale adapts cleanly from multi-year spans down to milliseconds in UTC', () => {
    const yearScale = new TimeScale(
      [Date.UTC(2020, 0, 1), Date.UTC(2026, 0, 1)],
      [0, 600],
      'utc'
    );
    const yearTicks = yearScale.ticks(6);
    expect(yearTicks.length).toBeGreaterThanOrEqual(4);
    expect(yearTicks[0].label).toMatch(/^\d{4}$/);

    const msScale = new TimeScale(
      [Date.UTC(2026, 5, 1, 12, 0, 0, 0), Date.UTC(2026, 5, 1, 12, 0, 0, 500)],
      [0, 600],
      'utc'
    );
    const msTicks = msScale.ticks(5);
    expect(msTicks.length).toBeGreaterThanOrEqual(4);
    expect(msTicks[0].label).toContain('12:00:00.');
  });

  it('BandScale maps categories continuously for smooth zoom/pan', () => {
    const band = new BandScale(['A', 'B', 'C', 'D'], [0, 400]);
    expect(band.format(1)).toBe('B');
    expect(band.bandwidth()).toBeGreaterThan(50);
    expect(band.invert(band.forward(2))).toBeCloseTo(2, 6);
  });
});

describe('Statistics: Decimation, Histograms & Box Plots', () => {
  it('M4 decimation preserves exact min/max peaks per pixel column', () => {
    const n = 50_000;
    const xs = new Float64Array(n);
    const ys = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      xs[i] = i;
      ys[i] = Math.sin(i * 0.01);
    }
    // Inject sharp single-sample spike & dip
    ys[12345] = 999;
    ys[34567] = -888;

    const indices = decimateM4(xs, ys, 0, n - 1, 500, 0, n - 1);
    expect(indices.length).toBeLessThanOrEqual(505 * 4);
    let foundSpike = false;
    let foundDip = false;
    for (let i = 0; i < indices.length; i++) {
      if (indices[i] === 12345) foundSpike = true;
      if (indices[i] === 34567) foundDip = true;
    }
    expect(foundSpike).toBe(true);
    expect(foundDip).toBe(true);
  });

  it('LTTB downsamples to exact requested threshold', () => {
    const xs = Float64Array.from({ length: 1000 }, (_, i) => i);
    const ys = Float64Array.from({ length: 1000 }, (_, i) => Math.sin(i * 0.05));
    const idx = decimateLTTB(xs, ys, 0, 999, 100);
    expect(idx.length).toBe(100);
    expect(idx[0]).toBe(0);
    expect(idx[idx.length - 1]).toBe(999);
  });

  it('sliceVisibleRange slices monotonic arrays in O(log n) with edge neighbors', () => {
    const xs = Float64Array.from({ length: 100 }, (_, i) => i * 10);
    const [start, end] = sliceVisibleRange(xs, 250, 550);
    expect(xs[start]).toBeLessThanOrEqual(250);
    expect(xs[end]).toBeGreaterThanOrEqual(550);
  });

  it('computes accurate Histogram bins and 100% Stacked Histograms', () => {
    const valsA = [1, 2, 3, 4, 5, 5, 6, 7, 8, 9];
    const valsB = [2, 2, 3, 4, 8, 9, 9, 10];
    const edges = computeHistogramEdges([...valsA, ...valsB], { binMethod: 'count', binCount: 5 });
    expect(edges.length).toBe(6);

    const binsA = computeHistogramBinsFromEdges(valsA, edges, 'count');
    const binsB = computeHistogramBinsFromEdges(valsB, edges, 'count');
    expect(binsA.reduce((acc, b) => acc + b.count, 0)).toBe(valsA.length);
    expect(binsB.reduce((acc, b) => acc + b.count, 0)).toBe(valsB.length);

    applyStackedHistogramBins([binsA, binsB], 'percent');
    for (let i = 0; i < binsA.length; i++) {
      if (binsA[i].count + binsB[i].count > 0) {
        expect(binsB[i].y1).toBeCloseTo(100, 4);
      }
    }
  });

  it('computes accurate Box Plot quartiles, Tukey whiskers, and outliers', () => {
    const samples = [10, 12, 13, 14, 15, 16, 17, 18, 19, 20, 95, -30];
    const stats = computeBoxPlotStats(samples, undefined, 0, 0, { whiskerMode: 'tukey', whiskerMultiplier: 1.5 });
    expect(stats.count).toBe(12);
    expect(stats.median).toBeCloseTo(15.5, 4);
    expect(stats.outliers.map((o) => o.value).sort((a, b) => a - b)).toEqual([-30, 95]);
    expect(stats.whiskerLow).toBe(10);
    expect(stats.whiskerHigh).toBe(20);
  });
});

describe('Data Compilation, Stacking & 10,000-Series Performance', () => {
  it('stacks positive and negative diverging bars cleanly', () => {
    const ds = compileDataset({
      theme: DARK_THEME,
      series: [
        { id: 'pos1', type: 'bar', stackGroup: 'g', data: [{ x: 'Q1', y: 50 }] },
        { id: 'pos2', type: 'bar', stackGroup: 'g', data: [{ x: 'Q1', y: 30 }] },
        { id: 'neg1', type: 'bar', stackGroup: 'g', data: [{ x: 'Q1', y: -20 }] },
        { id: 'neg2', type: 'bar', stackGroup: 'g', data: [{ x: 'Q1', y: -15 }] },
      ],
    });
    expect(ds.series[0].bars?.[0]).toMatchObject({ y0: 0, y1: 50 });
    expect(ds.series[1].bars?.[0]).toMatchObject({ y0: 50, y1: 80 });
    expect(ds.series[2].bars?.[0]).toMatchObject({ y0: 0, y1: -20 });
    expect(ds.series[3].bars?.[0]).toMatchObject({ y0: -20, y1: -35 });
  });

  it('compiles and hit-tests 10,000 series (1,000,000 points) swiftly', () => {
    const sharedX = Float64Array.from({ length: 100 }, (_, i) => i);
    const series = Array.from({ length: 10_000 }, (_, s) => {
      const ys = new Float64Array(100);
      const offset = (s - 5000) * 0.02;
      for (let i = 0; i < 100; i++) ys[i] = offset + Math.sin(i * 0.1);
      return { id: `s-${s}`, type: 'line' as const, data: { x: sharedX, y: ys } };
    });

    const ds = compileDataset({ theme: DARK_THEME, series });
    expect(ds.totalPoints).toBe(1_000_000);
    expect(ds.compileMs).toBeLessThan(2000);

    const xScale = new LinearScale(ds.dataDomain.x, [50, 850]);
    const yScale = new LinearScale(ds.dataDomain.y, [450, 50]);

    const hitOpts = {
      series: ds.series,
      xScale,
      yScale,
      yRightScale: null,
      plot: { x: 50, y: 50, width: 800, height: 400 },
      isHorizontal: false,
      categories: [],
      mode: 'nearest' as const,
      maxItems: 8,
      scatterGrid: null,
    };
    // Warm up JIT once so shared CI runners measure steady-state hit-testing rather than cold-compile variance
    performHitTest(400, 250, hitOpts);
    const hit = performHitTest(450, 250, hitOpts);
    expect(hit.nearest).not.toBeNull();
    expect(hit.elapsedMs).toBeLessThan(250);
  });

  it('indexes and queries 100,000 scatter points via CSR SpatialPointGrid in sub-ms', () => {
    const n = 100_000;
    const xs = new Float64Array(n);
    const ys = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      xs[i] = (i % 500) * 0.2;
      ys[i] = Math.floor(i / 500) * 0.5;
    }
    const ds = compileDataset({
      theme: DARK_THEME,
      series: [{ id: 'sc', type: 'scatter', data: { x: xs, y: ys } }],
    });
    const grid = new SpatialPointGrid(ds.series);
    const xScale = new LinearScale([0, 100], [0, 500]);
    const yScale = new LinearScale([0, 100], [500, 0]);
    const hit = performHitTest(250, 250, {
      series: ds.series,
      xScale,
      yScale,
      yRightScale: null,
      plot: { x: 0, y: 0, width: 500, height: 500 },
      isHorizontal: false,
      categories: [],
      mode: 'nearest',
      maxItems: 5,
      scatterGrid: grid,
    });
    expect(hit.nearest).not.toBeNull();
    expect(hit.elapsedMs).toBeLessThan(25);
  });
});

describe('ChartEngine State Serialization, Undo/Redo & Sync', () => {
  it('exports & restores JSON state and supports Undo/Redo history', () => {
    const engine = new ChartEngine({
      series: [
        { id: 'a', name: 'Alpha', type: 'line', data: [{ x: 0, y: 10 }, { x: 10, y: 20 }] },
        { id: 'b', name: 'Beta', type: 'line', data: [{ x: 0, y: 5 }, { x: 10, y: 15 }] },
      ],
    });

    engine.toggleSeries('b');
    engine.zoomTo({ x: [2, 8], y: [8, 18] });
    engine.addAnnotation({ id: 'ann-1', type: 'line', axis: 'y', value: 14, label: 'Threshold' });

    const json = engine.exportStateJSON();
    const parsed = JSON.parse(json);
    expect(parsed.version).toBe(1);
    expect(parsed.visibility.b).toBe(false);
    expect(parsed.viewport.isZoomed).toBe(true);
    expect(parsed.annotations.length).toBe(1);

    // Undo removes annotation
    expect(engine.undo()).toBe(true);
    expect(engine.getAnnotationsSnapshot().length).toBe(0);
    // Redo restores annotation
    expect(engine.redo()).toBe(true);
    expect(engine.getAnnotationsSnapshot().length).toBe(1);

    // Restore into a fresh engine
    const fresh = new ChartEngine({
      series: [
        { id: 'a', name: 'Alpha', type: 'line', data: [{ x: 0, y: 10 }, { x: 10, y: 20 }] },
        { id: 'b', name: 'Beta', type: 'line', data: [{ x: 0, y: 5 }, { x: 10, y: 15 }] },
      ],
    });
    expect(fresh.importStateJSON(json)).toBe(true);
    expect(fresh.getViewportSnapshot().isZoomed).toBe(true);
    expect(fresh.getLegendSnapshot().hiddenIds.has('b')).toBe(true);
    expect(fresh.getAnnotationsSnapshot().length).toBe(1);

    engine.dispose();
    fresh.dispose();
  });

  it('synchronizes viewport zoom & brush range across linked charts', () => {
    const group = createSyncGroup({ syncHover: true, syncZoomPan: 'x', syncBrush: true });
    const c1 = new ChartEngine({
      series: [{ id: 's1', type: 'line', data: [{ x: 0, y: 1 }, { x: 100, y: 10 }] }],
    });
    const c2 = new ChartEngine({
      series: [{ id: 's2', type: 'line', data: [{ x: 0, y: 50 }, { x: 100, y: 200 }] }],
    });
    c1.attachSyncGroup(group);
    c2.attachSyncGroup(group);

    c1.zoomTo({ x: [20, 60] });
    expect(c2.getViewportSnapshot().isZoomed).toBe(true);
    expect(c2.getViewportSnapshot().domain.x).toEqual([20, 60]);

    c1.setBrushSelection({ x: [30, 50] });
    expect(c2.getSelectionSnapshot().brushRange?.x).toEqual([30, 50]);

    c1.dispose();
    c2.dispose();
  });

  it('recovers cleanly from StrictMode dispose -> revive lifecycle', () => {
    const engine = new ChartEngine({
      series: [{ id: 's1', type: 'line', data: [{ x: 0, y: 1 }, { x: 10, y: 5 }] }],
    });
    let notifyCount = 0;
    const unsub = engine.subscribe('viewport', () => {
      notifyCount++;
    });
    engine.dispose();
    engine.revive();
    engine.zoomTo({ x: [2, 8] });
    expect(notifyCount).toBeGreaterThan(0);
    expect(engine.getViewportSnapshot().isZoomed).toBe(true);
    unsub();
    engine.dispose();
  });

  it('snaps strokes and edges cleanly to physical device pixels across fractional DPRs', () => {
    for (const dpr of [1, 1.25, 1.5, 2, 3]) {
      const snappedEdge = snapPixel(123.37, dpr);
      expect(Math.abs(snappedEdge * dpr - Math.round(snappedEdge * dpr))).toBeLessThan(1e-9);

      const lw = crispLineWidth(1, dpr);
      const devLW = Math.round(lw * dpr);
      const center = snapStroke(45.2, dpr, 1) * dpr;
      const frac = Math.abs(center - Math.floor(center));
      if ((devLW & 1) === 1) {
        expect(frac).toBeCloseTo(0.5, 6);
      } else {
        expect(frac).toBeCloseTo(0, 6);
      }
    }
  });

  it('computes exact OLS linear regression and moving averages', () => {
    const xs = [0, 1, 2, 3, 4, 5];
    const ys = xs.map((x) => 3 * x + 7);
    const reg = computeLinearRegression(xs, ys);
    expect(reg.slope).toBeCloseTo(3, 6);
    expect(reg.intercept).toBeCloseTo(7, 6);
    expect(reg.rSquared).toBeCloseTo(1, 6);
    expect(reg.predict(10)).toBeCloseTo(37, 6);

    const ma = computeMovingAverage(xs, [10, 20, 30, 40, 50, 60], 3, 'trailing');
    expect(ma.y[2]).toBeCloseTo(20, 6);
    expect(ma.y[5]).toBeCloseTo(50, 6);
  });

  it('streams points incrementally with rolling window and autoFollow', () => {
    const engine = new ChartEngine({
      series: [{ id: 'live', type: 'line', data: { x: new Float64Array([0, 1, 2]), y: new Float64Array([10, 12, 14]) } }],
    });
    engine.zoomTo({ x: [0, 2], y: [0, 30] });
    engine.appendPoints('live', [3, 4, 5], [16, 18, 20], { maxPoints: 4, autoFollow: true });

    const compiled = engine.getCompiledDataset().series[0];
    expect(compiled.pointCount).toBe(4);
    expect(Array.from(compiled.xs)).toEqual([2, 3, 4, 5]);
    expect(engine.getViewportSnapshot().domain.x).toEqual([3, 5]);
    engine.dispose();
  });

  it('supports domainClamp, autoScaleOnZoom, inverted axes, and controlled callbacks', () => {
    let callbackDomain: [number, number] | null = null;
    const engine = new ChartEngine({
      xAxis: { domainClamp: true },
      yAxis: { invert: true, autoScaleOnZoom: true },
      onViewportChange: (dom) => {
        callbackDomain = dom.x;
      },
      series: [
        {
          id: 's',
          type: 'line',
          data: [
            { x: 0, y: 10 },
            { x: 50, y: 20 },
            { x: 100, y: 1000 },
          ],
        },
      ],
    });

    // Inverted Y scale maps larger value lower (larger pixel Y)
    const scalesBefore = engine.getScales();
    expect(scalesBefore.y.forward(1000)).toBeGreaterThan(scalesBefore.y.forward(10));

    // Zoom into [0, 50] -> autoScaleOnZoom should fit Y near [10, 20], NOT 1000!
    engine.zoomTo({ x: [-20, 30] });
    const vp = engine.getViewportSnapshot();
    expect(vp.domain.x[0]).toBe(0); // clamped from -20 to 0!
    expect(vp.domain.y[1]).toBeLessThan(100); // auto-scaled to visible range!
    expect(callbackDomain).toEqual(vp.domain.x);
    engine.dispose();

    // domainClamp is ON by default (without setting xAxis.domainClamp), and opts out via false
    const defaultClamped = new ChartEngine({
      series: [{ id: 's', type: 'line', data: [{ x: 0, y: 0 }, { x: 100, y: 100 }] }],
    });
    defaultClamped.zoomTo({ x: [-40, 20] });
    expect(defaultClamped.getViewportSnapshot().domain.x).toEqual([0, 60]);
    defaultClamped.dispose();

    const unclamped = new ChartEngine({
      xAxis: { domainClamp: false },
      series: [{ id: 's', type: 'line', data: [{ x: 0, y: 0 }, { x: 100, y: 100 }] }],
    });
    unclamped.zoomTo({ x: [-40, 20] });
    expect(unclamped.getViewportSnapshot().domain.x).toEqual([-40, 20]);
    unclamped.dispose();
  });
});

describe('Regression Suite — Review Fixes', () => {
  it('parses standard CSS named colors, percentage RGB, guards NaN and negative series index', () => {
    expect(parseColor('red')).toEqual([1, 0, 0, 1]);
    expect(parseColor('rgb(100%, 50%, 0%)')).toEqual([1, 0.5, 0, 1]);
    const bad = parseColor('rgb(..5, 0, 0)');
    expect(bad.every((c) => Number.isFinite(c))).toBe(true);
    expect(getSeriesColor(-5)).toMatch(/^#[0-9a-f]{6}$/i);
  });

  it('decimateM4 never truncates trailing points on dense NaN gaps and supports nonlinear xTransform', () => {
    const n = 20_000;
    const xs = new Float64Array(n);
    const ys = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      xs[i] = i;
      ys[i] = i % 2 === 0 ? Math.sin(i * 0.01) : NaN;
    }
    const idx = decimateM4(xs, ys, 0, n - 1, 200, 0, n - 1);
    expect(idx[idx.length - 1]).toBeGreaterThanOrEqual(n - 2);

    // Log-space M4 preserves spike in dense first decade
    const logN = 10_000;
    const lxs = new Float64Array(logN);
    const lys = new Float64Array(logN);
    for (let i = 0; i < logN; i++) {
      lxs[i] = 1 + i * 10;
      lys[i] = 1;
    }
    lys[5] = 500;
    const lIdx = decimateM4(lxs, lys, 0, logN - 1, 400, 1, lxs[logN - 1], (x) => Math.log(x));
    expect(Array.from(lIdx)).toContain(5);
  });

  it('decimateLTTB preserves NaN gaps instead of silently bridging across them', () => {
    const xs = Float64Array.from({ length: 200 }, (_, i) => i);
    const ys = Float64Array.from({ length: 200 }, (_, i) => (i >= 95 && i <= 105 ? NaN : Math.sin(i * 0.1)));
    const idx = decimateLTTB(xs, ys, 0, 199, 40);
    const hasGap = Array.from(idx).some((k) => Number.isNaN(ys[k]));
    expect(hasGap).toBe(true);
  });

  it('handles histogram binWidth under auto, duplicate binEdges, and stackNormalize on non-first series', () => {
    const samples = Array.from({ length: 100 }, (_, i) => i);
    const widthEdges = computeHistogramEdges(samples, { binWidth: 10 });
    expect(widthEdges.length).toBe(11);
    const dedup = computeHistogramEdges(samples, { binEdges: [10, 0, 10, 50, NaN, 100] });
    expect(dedup).toEqual([0, 10, 50, 100]);

    const ds = compileDataset({
      theme: DARK_THEME,
      series: [
        { id: 'c1', type: 'histogram', values: [1, 2, 3, 4, 5], binCount: 4, stackGroup: 'g' },
        {
          id: 'c2',
          type: 'histogram',
          values: [2, 3, 4, 5, 6],
          binCount: 4,
          stackGroup: 'g',
          stackNormalize: 'percent',
        },
      ],
    });
    const bins1 = ds.series[0].bins!;
    const bins2 = ds.series[1].bins!;
    for (let i = 0; i < bins1.length; i++) {
      if (bins1[i].count + bins2[i].count > 0) {
        expect(bins2[i].y1).toBeCloseTo(100, 4);
      }
    }
  });

  it('supports AxisConfig.nice, dataMin/dataMax, floating bar y0, and SeriesStyleOverride.lineWidth', () => {
    const ds = compileDataset({
      theme: DARK_THEME,
      xAxis: { min: 'dataMin', max: 'dataMax' },
      yAxis: { nice: true },
      seriesOverrides: { s1: { lineWidth: 4.5 } },
      series: [
        {
          id: 's1',
          type: 'line',
          data: [
            { x: 10, y: 13 },
            { x: 50, y: 87 },
          ],
        },
      ],
    });
    expect(ds.dataDomain.x).toEqual([10, 50]);
    expect(ds.dataDomain.y[0]).toBeLessThanOrEqual(10);
    expect(ds.dataDomain.y[1]).toBeGreaterThanOrEqual(90);
    expect(ds.series[0].lineWidthOverride).toBe(4.5);

    const barDs = compileDataset({
      theme: DARK_THEME,
      series: [{ id: 'float', type: 'bar', data: [{ x: 'A', y: 80, y0: 30 }] }],
    });
    expect(barDs.series[0].bars?.[0]).toMatchObject({ y0: 30, y1: 80 });
  });

  it('zooms, pans, and hit-tests LogScale accurately without negative clamping or asymmetric misses', () => {
    const engine = new ChartEngine({
      xAxis: { type: 'log' },
      yAxis: { type: 'log' },
      series: [
        {
          id: 'log-sc',
          type: 'scatter',
          data: [
            { x: 10, y: 10 },
            { x: 100, y: 100 },
            { x: 100, y: 170 },
            { x: 1000, y: 1000 },
          ],
        },
      ],
    });

    const before = engine.getScales();
    const anchorPx = { x: before.x.forward(100), y: before.y.forward(100) };
    engine.zoomBy(0.5, anchorPx, true);
    const afterZoom = engine.getViewportSnapshot().domain;
    expect(afterZoom.x[0]).toBeGreaterThan(0);
    expect(afterZoom.y[0]).toBeGreaterThan(0);
    expect(engine.getScales().x.forward(100)).toBeCloseTo(anchorPx.x, 3);
    expect(engine.getScales().y.forward(100)).toBeCloseTo(anchorPx.y, 3);

    const spanLogBefore = Math.log10(afterZoom.y[1]) - Math.log10(afterZoom.y[0]);
    engine.panByPixels(40, -30, true);
    const afterPan = engine.getViewportSnapshot().domain;
    expect(afterPan.x[0]).toBeGreaterThan(0);
    expect(afterPan.y[0]).toBeGreaterThan(0);
    const spanLogAfter = Math.log10(afterPan.y[1]) - Math.log10(afterPan.y[0]);
    expect(spanLogAfter).toBeCloseTo(spanLogBefore, 5);

    // Hit-test upward on a LogScale: point at y=170 should be found when cursor is at y=100 within 28px
    const ds = compileDataset({
      theme: DARK_THEME,
      series: [{ id: 'sc', type: 'scatter', data: [{ x: 100, y: 170 }] }],
    });
    const grid = new SpatialPointGrid(ds.series);
    const xS = new LogScale([1, 10000], [0, 400]);
    const yS = new LogScale([1, 10000], [400, 0]);
    const cursorX = xS.forward(100);
    const cursorY = yS.forward(100);
    const hit = performHitTest(cursorX, cursorY, {
      series: ds.series,
      xScale: xS,
      yScale: yS,
      yRightScale: null,
      plot: { x: 0, y: 0, width: 400, height: 400 },
      isHorizontal: false,
      categories: [],
      mode: 'nearest',
      maxItems: 5,
      scatterGrid: grid,
    });
    expect(hit.nearest?.y).toBe(170);
    engine.dispose();
  });

  it('persists appendPoints across theme and legend toggles and updates right Y axis', () => {
    const initialData = { x: new Float64Array([0, 1]), y: new Float64Array([10, 20]) };
    const engine = new ChartEngine({
      series: [
        { id: 'live', type: 'line', yAxisId: 'right', data: initialData },
        { id: 'other', type: 'line', data: [{ x: 0, y: 1 }, { x: 1, y: 2 }] },
      ],
    });
    engine.appendPoints('live', [2, 3, 4], [30, 80, 150], { maxPoints: 4 });
    expect(engine.getCompiledDataset().dataDomain.yRight?.[1]).toBeGreaterThanOrEqual(150);

    // Toggle another series and change theme -> streamed points MUST survive!
    engine.toggleSeries('other');
    engine.updateConfig({
      ...engine.getConfig(),
      theme: 'dark',
    });
    const liveSeries = engine.getCompiledDataset().series.find((s) => s.id === 'live')!;
    expect(liveSeries.pointCount).toBe(4);
    expect(Array.from(liveSeries.ys)).toEqual([20, 30, 80, 150]);
    engine.dispose();
  });

  it('restores selection.points, seriesIds, theme, controlled viewport, and fires onStateChange', () => {
    let stateChanges = 0;
    let themeEvents = 0;
    const engine = new ChartEngine({
      viewport: { x: [2, 8] },
      onStateChange: () => {
        stateChanges++;
      },
      series: [
        {
          id: 'a',
          type: 'line',
          data: [
            { x: 0, y: 10 },
            { x: 5, y: 25 },
            { x: 10, y: 40 },
          ],
        },
        { id: 'b', type: 'line', data: [{ x: 0, y: 5 }, { x: 10, y: 15 }] },
      ],
    });
    engine.subscribe('theme', () => themeEvents++);

    // Initial controlled viewport applied immediately in constructor
    expect(engine.getViewportSnapshot().isZoomed).toBe(true);
    expect(engine.getViewportSnapshot().domain.x).toEqual([2, 8]);

    // Clearing controlled viewport back to undefined resets zoom
    engine.updateConfig({ ...engine.getConfig(), viewport: undefined, theme: 'dark' });
    expect(engine.getViewportSnapshot().isZoomed).toBe(false);
    expect(themeEvents).toBeGreaterThan(0);

    engine.selectPoint({ seriesId: 'a', index: 1, x: 5, y: 25 });
    engine.selectSeries('a');
    engine.toggleSeries('b');
    expect(stateChanges).toBeGreaterThan(0);

    const json = engine.exportStateJSON();
    const fresh = new ChartEngine({ series: engine.getConfig().series });
    expect(fresh.importStateJSON(json)).toBe(true);
    expect(fresh.getSelectionSnapshot().points).toHaveLength(1);
    expect(fresh.getSelectionSnapshot().points[0]).toMatchObject({ seriesId: 'a', index: 1, x: 5, y: 25 });
    expect(fresh.getSelectionSnapshot().seriesIds).toEqual(['a']);
    expect(fresh.getTheme().name).toBe('dark');

    engine.dispose();
    fresh.dispose();
  });

  it('handles horizontal charts in dataToPixel/zoomToSeries and autoScaleOnZoom for stacked bars', () => {
    const horiz = new ChartEngine({
      series: [
        {
          id: 'hb',
          type: 'bar',
          orientation: 'horizontal',
          data: [
            { x: 'North', y: 40 },
            { x: 'South', y: 90 },
          ],
        },
      ],
    });
    const pNorth = horiz.dataToPixel('North', 40);
    const pSouth = horiz.dataToPixel('South', 90);
    expect(pSouth.x).toBeGreaterThan(pNorth.x);
    expect(pSouth.y).not.toBeCloseTo(pNorth.y, 1);
    horiz.dispose();

    const stacked = new ChartEngine({
      yAxis: { autoScaleOnZoom: true },
      series: [
        { id: 'b1', type: 'bar', stackGroup: 's', data: [{ x: 0, y: 50 }, { x: 1, y: 10 }] },
        { id: 'b2', type: 'bar', stackGroup: 's', data: [{ x: 0, y: 60 }, { x: 1, y: 10 }] },
      ],
    });
    stacked.zoomTo({ x: [-0.5, 0.5] });
    expect(stacked.getViewportSnapshot().domain.y[1]).toBeGreaterThanOrEqual(110);
    stacked.dispose();
  });

  it('exports complete SVG with annotations/curves/unique clipIds and crash-free mixed CSV', () => {
    const engine = new ChartEngine({
      xAxis: { type: 'time', timezone: 'utc', label: 'Time' },
      yAxis: { label: 'Primary' },
      yAxisRight: { label: 'Secondary' },
      annotations: [
        { id: 'b1', type: 'band', axis: 'x', from: new Date('2026-01-01T00:00:00Z'), to: new Date('2026-01-02T00:00:00Z'), label: 'Window' },
        { id: 'l1', type: 'line', axis: 'y', value: 50, label: 'Limit' },
        { id: 'p1', type: 'point', x: new Date('2026-01-01T12:00:00Z'), y: 75, label: 'Peak' },
        { id: 't1', type: 'text', x: new Date('2026-01-02T00:00:00Z'), y: 40, text: 'Note' },
      ],
      series: [
        {
          id: 's1',
          type: 'line',
          curve: 'monotone',
          lineDash: [4, 2],
          data: [
            { x: new Date('2026-01-01T00:00:00Z'), y: 20 },
            { x: new Date('2026-01-02T00:00:00Z'), y: 75 },
            { x: new Date('2026-01-03T00:00:00Z'), y: 50 },
          ],
        },
        {
          id: 's2',
          type: 'scatter',
          yAxisId: 'right',
          data: [{ x: new Date('2026-01-02T00:00:00Z'), y: 300 }],
        },
      ],
    });

    const svg1 = engine.exportSVG({ title: 'Test', includeLegend: true });
    const svg2 = engine.exportSVG({ title: 'Test' });
    expect(svg1).not.toContain('NaN');
    expect(svg1).toContain('Window');
    expect(svg1).toContain('Limit');
    expect(svg1).toContain('Peak');
    expect(svg1).toContain('Note');
    expect(svg1).toContain('stroke-dasharray="4 2"');
    expect(svg1).toContain('SECONDARY');
    const id1 = svg1.match(/id="(slate-plot-clip-\d+)"/)?.[1];
    const id2 = svg2.match(/id="(slate-plot-clip-\d+)"/)?.[1];
    expect(id1).toBeTruthy();
    expect(id1).not.toBe(id2);
    engine.dispose();

    // Mixed chart CSV (histogram + line) and fractional numeric X with categories
    const mixed = new ChartEngine({
      xAxis: { categories: ['CatA', 'CatB'] },
      series: [
        { id: 'h', name: 'Hist', type: 'histogram', values: [0, 0.5, 1] },
        { id: 'l', name: 'Overlay', type: 'line', data: [{ x: 0.5, y: 12 }] },
      ],
    });
    const csv = mixed.exportCSV();
    expect(csv).toContain('Hist');
    expect(csv).toContain('Overlay');
    expect(csv).toContain('0.5,12');
    mixed.dispose();
  });

  it('computes O(N) moving average accurately for trailing and centered modes with NaN gaps', () => {
    const xs = [0, 1, 2, 3, 4, 5];
    const ys = [10, 20, NaN, 40, 50, 60];
    const trailing = computeMovingAverage(xs, ys, 3, 'trailing');
    expect(trailing.y[0]).toBeCloseTo(10, 6);
    expect(trailing.y[1]).toBeCloseTo(15, 6);
    expect(trailing.y[2]).toBeCloseTo(15, 6); // mean(10, 20)
    expect(trailing.y[3]).toBeCloseTo(30, 6); // mean(20, 40)
    expect(trailing.y[5]).toBeCloseTo(50, 6); // mean(40, 50, 60)

    const centered = computeMovingAverage(xs, ys, 3, 'centered');
    expect(centered.y[2]).toBeCloseTo(30, 6); // mean(20, 40)
    expect(centered.y[4]).toBeCloseTo(50, 6); // mean(40, 50, 60)
  });

  it('syncs yRight viewports and respects pinned tooltips on peer charts', () => {
    const group = createSyncGroup({ syncHover: true, syncZoomPan: 'xy', syncBrush: true });
    const c1 = new ChartEngine({
      series: [
        { id: 'l1', type: 'line', data: [{ x: 0, y: 0 }, { x: 10, y: 10 }] },
        { id: 'r1', type: 'line', yAxisId: 'right', data: [{ x: 0, y: 0 }, { x: 10, y: 100 }] },
      ],
    });
    const c2 = new ChartEngine({
      series: [
        { id: 'l2', type: 'line', data: [{ x: 0, y: 0 }, { x: 10, y: 10 }] },
        { id: 'r2', type: 'line', yAxisId: 'right', data: [{ x: 0, y: 0 }, { x: 10, y: 100 }] },
      ],
    });
    c1.attachSyncGroup(group);
    c2.attachSyncGroup(group);

    c1.zoomTo({ x: [2, 6], y: [1, 5], yRight: [20, 80] });
    expect(c2.getViewportSnapshot().domain.yRight).toEqual([20, 80]);

    // Pin hover on c2 and ensure c1 hover doesn't unpin/overwrite it
    c2.updateHoverAtPixel(200, 150);
    c2.pinTooltip();
    expect(c2.getHoverSnapshot().pinned).toBe(true);
    c1.updateHoverAtPixel(300, 150);
    expect(c2.getHoverSnapshot().pinned).toBe(true);

    c1.dispose();
    c2.dispose();
  });

  it('resolves all 6 built-in themes and composes custom themes via createTheme()', () => {
    const names = ['light', 'dark', 'financial', 'blueprint', 'warm', 'high-contrast'] as const;
    for (const name of names) {
      const t = resolveTheme(name);
      expect(t.name).toBe(name);
      expect(t.palette.length).toBeGreaterThanOrEqual(6);
      expect(THEMES[name]).toBe(t);
    }

    const custom = createTheme('blueprint', {
      name: 'blueprint-custom',
      background: '#05152b',
      tooltipRadius: 4,
    });
    expect(custom.name).toBe('blueprint-custom');
    expect(custom.background).toBe('#05152b');
    expect(custom.text).toBe(THEMES.blueprint.text);
    expect(custom.palette).toBe(THEMES.blueprint.palette);
    expect(custom.tooltipRadius).toBe(4);
  });

  it('preserves bar pointColors, applies itemStyler & dataLabels in SVG export, and honors plotBorder/grid styling', () => {
    const engine = new ChartEngine({
      theme: 'light',
      plotBorder: { color: '#112233', width: 2 },
      grid: { x: true, y: true, color: '#abcdef', lineDash: [3, 2], lineWidth: 1.5, opacity: 0.7 },
      series: [
        {
          id: 'bars',
          name: 'Quarter Revenue',
          type: 'bar',
          data: [
            { x: 'Q1', y: 40, color: '#11aa22' },
            { x: 'Q2', y: -15 },
            { x: 'Q3', y: 95 },
          ],
          itemStyler: ({ value }) => (value < 0 ? { color: '#cc0000' } : undefined),
          dataLabels: {
            enabled: true,
            formatter: ({ value }) => `$${value}M`,
          },
        },
      ],
    });

    const compiled = engine.getCompiledDataset();
    expect(compiled.series[0].pointColors?.[0]).toBe('#11aa22');

    const svg = engine.exportSVG({ title: 'Styled Bars' });
    expect(svg).toContain('#11aa22'); // pointColors preserved
    expect(svg).toContain('#cc0000'); // itemStyler negative override
    expect(svg).toContain('$95M'); // dataLabels formatter
    expect(svg).toContain('#112233'); // plotBorder
    expect(svg).toContain('#abcdef'); // custom grid color
    expect(svg).toContain('stroke-dasharray="3 2"'); // custom grid lineDash
    engine.dispose();
  });

  it('computes EMA, rolling stats envelopes, and creates moving-average & threshold plugins cleanly', () => {
    const xs = [0, 1, 2, 3, 4, 5];
    const ys = [10, 20, 30, 40, 50, 60];
    const ema = computeEMA(xs, ys, 3); // alpha = 0.5
    expect(ema.y[0]).toBeCloseTo(10, 6);
    expect(ema.y[1]).toBeCloseTo(15, 6);
    expect(ema.y[2]).toBeCloseTo(22.5, 6);

    const rolling = computeRollingStats(xs, ys, 3, 2);
    expect(rolling.mean[2]).toBeCloseTo(20, 6);
    expect(rolling.std[2]).toBeCloseTo(10, 6);
    expect(rolling.upper[2]).toBeCloseTo(40, 6);
    expect(rolling.lower[2]).toBeCloseTo(0, 6);

    const maPlugin = createMovingAveragePlugin({ seriesId: 's1', window: 5, method: 'ema', label: 'EMA(5)' });
    const threshPlugin = createThresholdHighlightPlugin({ seriesId: 's1', threshold: 45, direction: 'above' });
    expect(maPlugin.id).toContain('ema');
    expect(typeof maPlugin.afterData).toBe('function');
    expect(threshPlugin.id).toContain('threshold');
    expect(typeof threshPlugin.afterData).toBe('function');
  });

  it('emits theme updates when any extended theme token changes via updateConfig()', () => {
    const engine = new ChartEngine({ theme: 'light' });
    let themeEvents = 0;
    engine.subscribe('theme', () => {
      themeEvents++;
    });
    engine.updateConfig({
      theme: createTheme('light', { plotBorder: '#224466', tooltipRadius: 6 }),
    });
    expect(themeEvents).toBe(1);
    expect(engine.getTheme().plotBorder).toBe('#224466');
    expect(engine.getTheme().tooltipRadius).toBe(6);
    engine.dispose();
  });

  it('resolves label collisions cleanly via LabelPlacer (dodge, hide, none) within bounds', () => {
    const placer = new LabelPlacer();
    const bounds = { x: 0, y: 0, width: 300, height: 200 };

    const first = placer.place({ x: 100, y: 80, width: 60, height: 18 }, { mode: 'dodge', bounds });
    expect(first.placed).toBe(true);
    expect(first.shifted).toBe(false);
    expect(first.y).toBe(80);

    // Hide mode drops an overlapping label
    const hidden = placer.place({ x: 110, y: 82, width: 60, height: 18 }, { mode: 'hide', bounds });
    expect(hidden.placed).toBe(false);

    // Dodge mode shifts vertically out of collision within bounds
    const dodged = placer.place({ x: 110, y: 82, width: 60, height: 18 }, { mode: 'dodge', bounds });
    expect(dodged.placed).toBe(true);
    expect(dodged.shifted).toBe(true);
    expect(Math.abs(dodged.y - first.y)).toBeGreaterThanOrEqual(20);
    expect(dodged.y).toBeGreaterThanOrEqual(bounds.y);
    expect(dodged.y + 18).toBeLessThanOrEqual(bounds.y + bounds.height);

    // None mode always places even when colliding
    const forced = placer.place({ x: 100, y: 80, width: 60, height: 18 }, { mode: 'none', bounds });
    expect(forced.placed).toBe(true);
    expect(forced.y).toBe(80);
  });

  it('automatically reserves a clean right gutter for end-of-line labels and labeled plugins', () => {
    const pts = [
      { x: 0, y: 10 },
      { x: 1, y: 20 },
      { x: 2, y: 30 },
      { x: 3, y: 28 },
    ];

    const plain = new ChartEngine({
      series: [{ id: 's', type: 'line', data: pts }],
    });
    const plainRightMargin =
      plain.getViewportSnapshot().width -
      (plain.getViewportSnapshot().plot.x + plain.getViewportSnapshot().plot.width);

    const withEndLabel = new ChartEngine({
      series: [{ id: 's', type: 'line', data: pts, dataLabels: { position: 'end' } }],
    });
    const endLabelRightMargin =
      withEndLabel.getViewportSnapshot().width -
      (withEndLabel.getViewportSnapshot().plot.x + withEndLabel.getViewportSnapshot().plot.width);
    expect(endLabelRightMargin).toBeGreaterThanOrEqual(74);
    expect(endLabelRightMargin).toBeGreaterThan(plainRightMargin + 40);

    // Dynamic plugin mount/unmount with hasEndLabel reserves and restores right gutter
    const unregister = plain.use(
      createMovingAveragePlugin({ seriesId: 's', window: 2, method: 'ema', label: 'EMA(2)' })
    );
    const withPluginRightMargin =
      plain.getViewportSnapshot().width -
      (plain.getViewportSnapshot().plot.x + plain.getViewportSnapshot().plot.width);
    expect(withPluginRightMargin).toBeGreaterThanOrEqual(74);

    unregister();
    const restoredRightMargin =
      plain.getViewportSnapshot().width -
      (plain.getViewportSnapshot().plot.x + plain.getViewportSnapshot().plot.width);
    expect(restoredRightMargin).toBe(plainRightMargin);

    plain.dispose();
    withEndLabel.dispose();
  });

  it('renders high-contrast ReferenceLine editorial badges and haloed bar labels in SVG export', () => {
    const engine = new ChartEngine({
      theme: 'light',
      annotations: [{ id: 'target', type: 'line', axis: 'y', value: 50, label: 'Target $50k', color: '#c67d14' }],
      series: [
        {
          id: 'bars',
          type: 'bar',
          data: [{ x: 'Q1', y: 48 }, { x: 'Q2', y: 62 }],
          dataLabels: true,
        },
      ],
    });
    const svg = engine.exportSVG();
    expect(svg).toContain('Target $50k');
    expect(svg).toContain(`fill="${THEMES.light.text}"`);
    expect(svg).toContain('width="2.5"');
    expect(svg).toContain('paint-order="stroke"');
    engine.dispose();
  });

  it('supports pre-binned HistogramSeries input with variable widths, normalizations, stacking, and hit-testing', () => {
    const preBins = [
      { x0: 0, x1: 10, count: 20 },
      { x0: 10, x1: 30, count: 60 },
      { x0: 30, x1: 50, count: 20 },
    ];
    const engine = new ChartEngine({
      series: [
        {
          id: 'pre',
          name: 'Server Bins',
          type: 'histogram',
          bins: preBins,
          normalization: 'probability',
        },
      ],
    });
    const compiled = engine.getCompiledDataset();
    const s = compiled.series[0];
    expect(s.bins?.length).toBe(3);
    expect(s.minX).toBe(0);
    expect(s.maxX).toBe(50);
    expect(s.bins![1].probability).toBeCloseTo(0.6, 6);
    expect(s.bins![1].density).toBeCloseTo(60 / (100 * 20), 6);
    expect(s.bins![1].y1).toBeCloseTo(0.6, 6);

    // Built-in histogram hit-test locates exact bin under pointer
    const scales = engine.getScales();
    const px = scales.x.forward(20);
    const py = scales.y.forward(0.3);
    const hit = performHitTest(px, py, {
      series: compiled.series,
      xScale: scales.x,
      yScale: scales.y,
      yRightScale: null,
      plot: engine.getPlotRect(),
      isHorizontal: false,
      categories: [],
      mode: 'nearest',
      maxItems: 10,
      scatterGrid: null,
    });
    expect(hit.nearest?.bin?.x0).toBe(10);
    expect(hit.nearest?.bin?.x1).toBe(30);
    expect(hit.nearest?.bin?.count).toBe(60);
    engine.dispose();
  });

  it('expands axis domains for ReferenceLine/ReferenceBand with includeInDomain and honors showLabel: false', () => {
    const engine = new ChartEngine({
      annotations: [
        {
          id: 'spec-hi',
          type: 'line',
          axis: 'y',
          value: 150,
          label: 'Upper Spec 150',
          includeInDomain: true,
          showLabel: false,
        },
        {
          id: 'band-x',
          type: 'band',
          axis: 'x',
          from: 0,
          to: 25,
          includeInDomain: true,
        },
      ],
      series: [
        {
          id: 's',
          type: 'line',
          data: [
            { x: 2, y: 10 },
            { x: 10, y: 40 },
          ],
        },
      ],
    });
    const dom = engine.getViewportSnapshot().dataDomain;
    expect(dom.y[1]).toBeGreaterThanOrEqual(150);
    expect(dom.x[0]).toBeLessThanOrEqual(0);
    expect(dom.x[1]).toBeGreaterThanOrEqual(25);

    const svg = engine.exportSVG();
    expect(svg).not.toContain('Upper Spec 150'); // showLabel: false hides badge text

    // Removing the domain-expanding annotation contracts the auto-domain back
    engine.removeAnnotation('spec-hi');
    expect(engine.getViewportSnapshot().dataDomain.y[1]).toBeLessThan(60);
    engine.dispose();
  });

  it('generates exact interval ticks with tickStep and safely caps tiny steps', () => {
    const scale = new LinearScale([0, 1], [0, 500]);
    const ticks = generateIntervalTicks(scale, 0.2);
    expect(ticks.map((t) => t.value)).toEqual([0, 0.2, 0.4, 0.6, 0.8, 1]);

    // Tiny step over huge span must never hang or explode memory
    const huge = new LinearScale([0, 1_000_000], [0, 500]);
    const capped = generateIntervalTicks(huge, 0.01, 50);
    expect(capped.length).toBeLessThanOrEqual(55);
    expect(capped.length).toBeGreaterThanOrEqual(2);
  });

  it('supports controlled visibility + onVisibilityChange two-way sync', () => {
    const events: Array<{ vis: Record<string, boolean>; changed?: string }> = [];
    const engine = new ChartEngine({
      visibility: { a: true, b: false },
      onVisibilityChange: (vis, changed) => events.push({ vis, changed }),
      series: [
        { id: 'a', type: 'line', data: [{ x: 0, y: 1 }, { x: 1, y: 2 }] },
        { id: 'b', type: 'line', data: [{ x: 0, y: 3 }, { x: 1, y: 4 }] },
      ],
    });
    expect(engine.getCompiledDataset().series[0].visible).toBe(true);
    expect(engine.getCompiledDataset().series[1].visible).toBe(false);

    // Toggling emits proposed visibility without mutating controlled source directly
    engine.toggleSeries('b');
    expect(events.length).toBe(1);
    expect(events[0].changed).toBe('b');
    expect(events[0].vis).toEqual({ a: true, b: true });
    expect(engine.getCompiledDataset().series[1].visible).toBe(false);

    // Parent updates controlled visibility prop -> engine syncs immediately
    engine.updateConfig({
      ...engine.getConfig(),
      visibility: events[0].vis,
    });
    expect(engine.getCompiledDataset().series[1].visible).toBe(true);
    engine.dispose();
  });

  it('reserves live canvas title/subtitle header space unless showTitle is false', () => {
    const plain = new ChartEngine({
      series: [{ id: 's', type: 'line', data: [{ x: 0, y: 1 }, { x: 1, y: 2 }] }],
    });
    const titled = new ChartEngine({
      title: 'Live Header',
      subtitle: 'Subtitle text',
      series: [{ id: 's', type: 'line', data: [{ x: 0, y: 1 }, { x: 1, y: 2 }] }],
    });
    const hiddenTitle = new ChartEngine({
      title: 'Export Only',
      showTitle: false,
      series: [{ id: 's', type: 'line', data: [{ x: 0, y: 1 }, { x: 1, y: 2 }] }],
    });
    expect(titled.getPlotRect().y).toBeGreaterThan(plain.getPlotRect().y + 30);
    expect(hiddenTitle.getPlotRect().y).toBe(plain.getPlotRect().y);
    plain.dispose();
    titled.dispose();
    hiddenTitle.dispose();
  });

  it('applies range-area band defaults (y0) and supports strokeEdge: both in SVG export', () => {
    const engine = new ChartEngine({
      series: [
        {
          id: 'band',
          type: 'area',
          data: [
            { x: 0, y0: 10, y: 20 },
            { x: 1, y0: 14, y: 26 },
            { x: 2, y0: 12, y: 24 },
          ],
        },
      ],
    });
    expect(engine.getCompiledDataset().series[0].isRangeArea).toBe(true);
    // Default range-area omits stroke (lineWidth defaults to 0)
    const svgBorderless = engine.exportSVG();
    const fillPaths = (svgBorderless.match(/<path /g) ?? []).length;
    expect(fillPaths).toBe(1);

    // Explicit lineWidth + strokeEdge: 'both' strokes both upper and lower boundaries (1 fill + 2 strokes = 3 paths)
    engine.updateConfig({
      series: [
        {
          id: 'band',
          type: 'area',
          lineWidth: 1.5,
          strokeEdge: 'both',
          data: [
            { x: 0, y0: 10, y: 20 },
            { x: 1, y0: 14, y: 26 },
            { x: 2, y0: 12, y: 24 },
          ],
        },
      ],
    });
    const svgStroked = engine.exportSVG();
    expect((svgStroked.match(/<path /g) ?? []).length).toBe(3);
    engine.dispose();
  });

  it('computes Savitzky-Golay, Gaussian, and LOESS smoothing filters and traces all spline CurveTypes cleanly', () => {
    // Exact quadratic y = 2x^2 - 3x + 5 must be reproduced identically by Savitzky-Golay order 2!
    const xs = Float64Array.from({ length: 15 }, (_, i) => i);
    const quadYs = Float64Array.from(xs, (x) => 2 * x * x - 3 * x + 5);
    const sg = computeSavitzkyGolay(xs, quadYs, 7, 2);
    for (let i = 0; i < xs.length; i++) {
      expect(sg.y[i]).toBeCloseTo(quadYs[i], 6);
    }

    // Noisy constant signal smoothed by Gaussian and LOESS has strictly lower variance than raw noise
    const noisy = Float64Array.from(xs, (_, i) => 50 + (i % 2 === 0 ? 10 : -10));
    const g = computeGaussianSmooth(xs, noisy, 1.8);
    const l = computeLoess(xs, noisy, 0.4);
    expect(Math.abs(g.y[7] - 50)).toBeLessThan(3);
    expect(Math.abs(l.y[7] - 50)).toBeLessThan(3);

    // NaN gaps are preserved by Savitzky-Golay and LOESS
    const gapped = new Float64Array(quadYs);
    gapped[7] = NaN;
    expect(Number.isNaN(computeSavitzkyGolay(xs, gapped, 5, 2).y[7])).toBe(true);
    expect(Number.isNaN(computeLoess(xs, gapped, 0.5).y[7])).toBe(true);

    // Every spline curve produces finite Bezier/line commands starting at P0 and ending at Pn-1
    const curves = ['linear', 'monotone', 'natural', 'catmull-rom', 'cardinal', 'basis', 'step-before', 'step-after', 'step-mid'] as const;
    const px = new Float64Array([0, 40, 90, 160, 210, 300]);
    const py = new Float64Array([100, 40, 80, 20, 90, 50]);
    for (const curve of curves) {
      let endX = NaN;
      let endY = NaN;
      let ops = 0;
      traceCurvePath(
        {
          moveTo: (x, y) => {
            expect(Number.isFinite(x) && Number.isFinite(y)).toBe(true);
            endX = x;
            endY = y;
            ops++;
          },
          lineTo: (x, y) => {
            expect(Number.isFinite(x) && Number.isFinite(y)).toBe(true);
            endX = x;
            endY = y;
            ops++;
          },
          bezierCurveTo: (c1x, c1y, c2x, c2y, x, y) => {
            expect([c1x, c1y, c2x, c2y, x, y].every(Number.isFinite)).toBe(true);
            endX = x;
            endY = y;
            ops++;
          },
        },
        px,
        py,
        px.length,
        curve
      );
      expect(ops).toBeGreaterThan(2);
      expect(endX).toBeCloseTo(300, 4);
      expect(endY).toBeCloseTo(50, 4);
    }

    // LineSeries with smooth.showRaw preserves rawYs and emits both raw ghost and smoothed path in SVG
    const engine = new ChartEngine({
      series: [
        {
          id: 'smoothed',
          type: 'line',
          curve: 'natural',
          smooth: { method: 'savitzky-golay', window: 5, showRaw: true },
          data: { x: xs, y: noisy },
        },
      ],
    });
    expect(engine.getCompiledDataset().series[0].rawYs?.length).toBe(xs.length);
    const svg = engine.exportSVG();
    expect((svg.match(/<path /g) ?? []).length).toBe(2);
    engine.dispose();
  });

  it('supports 2D ReferenceBox quadrants behind gridlines, includeInDomain, and SVG corner labels', () => {
    const engine = new ChartEngine({
      grid: { x: true, y: true, color: '#cccccc' },
      annotations: [
        {
          id: 'q1',
          type: 'box',
          xMax: 1.25,
          yMin: 1.33,
          color: '#d1fae5',
          opacity: 1,
          label: 'Capable & Stable',
          sublabel: 'SI <= 1.25',
          labelAlign: 'top-left',
          includeInDomain: true,
        },
        {
          id: 'q4',
          type: 'box',
          xMin: 1.25,
          xMax: 3.5,
          yMin: 0.2,
          yMax: 1.33,
          color: '#ffe4e6',
          opacity: 1,
          label: 'Action Required',
          labelAlign: 'bottom-right',
          includeInDomain: true,
        },
      ],
      series: [
        { id: 'pts', type: 'scatter', data: [{ x: 1.0, y: 1.5 }, { x: 1.4, y: 1.1 }] },
      ],
    });

    // includeInDomain expands both X and Y domains to cover finite ReferenceBox bounds
    const dom = engine.getViewportSnapshot().dataDomain;
    expect(dom.x[1]).toBeGreaterThanOrEqual(3.5);
    expect(dom.y[0]).toBeLessThanOrEqual(0.2);

    // SVG draws opaque quadrant fills strictly BEFORE gridlines, and corner labels AFTER
    const svg = engine.exportSVG();
    const fillIdx = svg.indexOf('#d1fae5');
    const gridIdx = svg.indexOf('#cccccc');
    const labelIdx = svg.indexOf('Capable &amp; Stable');
    expect(fillIdx).toBeGreaterThan(-1);
    expect(gridIdx).toBeGreaterThan(fillIdx);
    expect(labelIdx).toBeGreaterThan(gridIdx);
    expect(svg).toContain('Action Required');
    engine.dispose();
  });

  it('supports per-point marker shapes, shaped PointAnnotation, and dynamic boundary-clamped outliers', () => {
    const plot = { x: 60, y: 20, width: 400, height: 200 };
    const clampCfg = resolveClampOutliersConfig({ shape: 'diamond', inset: 7 });
    expect(clampCfg).toMatchObject({ shape: 'diamond', inset: 7 });

    const inside = projectScatterPoint(200, 100, plot, clampCfg);
    expect(inside.clamped).toBe(false);
    expect(inside.px).toBe(200);
    expect(inside.py).toBe(100);

    const offRight = projectScatterPoint(620, 100, plot, clampCfg);
    expect(offRight.clamped).toBe(true);
    expect(offRight.clampedX).toBe(true);
    expect(offRight.px).toBe(plot.x + plot.width - 7);
    expect(offRight.py).toBe(100);

    const engine = new ChartEngine({
      xAxis: { min: 0, max: 2, domainClamp: false },
      yAxis: { min: 0, max: 2, domainClamp: false },
      annotations: [
        { id: 'sel', type: 'point', x: 1.9, y: 1.2, shape: 'diamond', color: '#c83e32', label: 'Outlier' },
      ],
      series: [
        {
          id: 'spc',
          name: 'Process',
          type: 'scatter',
          clampOutliers: { shape: 'diamond', inset: 7 },
          data: [
            { x: 1.0, y: 1.4, shape: 'square' },
            { x: 3.4, y: 1.2 }, // off-scale right -> dynamically clamped diamond
          ],
        },
      ],
    });
    engine.resize(560, 300);

    const compiled = engine.getCompiledDataset();
    expect(compiled.series[0].pointShapes?.[0]).toBe('square');

    // Hover near right plot border hits the clamped outlier and returns TRUE unclamped x=3.4 + shape='diamond'
    const plotRect = engine.getPlotRect();
    const { y: yScale } = engine.getScales();
    const edgeX = plotRect.x + plotRect.width - 7;
    const edgeY = yScale.forward(1.2);
    engine.updateHoverAtPixel(edgeX, edgeY);
    const hit = engine.getHoverSnapshot().nearest;
    expect(hit).not.toBeNull();
    expect(hit!.index).toBe(1);
    expect(hit!.x).toBeCloseTo(3.4, 5);
    expect(hit!.y).toBeCloseTo(1.2, 5);
    expect(hit!.clamped).toBe(true);
    expect(hit!.shape).toBe('diamond');

    // Zooming out to [0, 4] dynamically un-clamps the outlier back to its true coordinate!
    engine.zoomTo({ x: [0, 4], y: [0, 2] });
    const focused = engine.focusPoint('spc', 1);
    expect(focused).not.toBeNull();
    expect(focused!.clamped).toBeUndefined();
    expect(focused!.shape).toBe('circle');
    expect(focused!.x).toBeCloseTo(3.4, 5);

    // SVG export renders diamond polygons for PointAnnotation and clamped markers, plus square for point 0
    engine.resetZoom();
    const svg = engine.exportSVG();
    expect(svg).toContain('<polygon points='); // diamond shapes
    expect(svg).toContain('<rect '); // square per-point shape
    engine.dispose();
  });

  it('reserves outer top and right gutters for ReferenceLine labelPlacement: outside', () => {
    const inside = new ChartEngine({
      annotations: [
        { id: 'lx', type: 'line', axis: 'x', value: 1.25, label: 'SI = 1.25', labelPlacement: 'inside' },
        { id: 'ly', type: 'line', axis: 'y', value: 1.33, label: 'Ppk = 1.33', labelPlacement: 'inside' },
      ],
      series: [{ id: 's', type: 'scatter', data: [{ x: 1, y: 1 }, { x: 2, y: 2 }] }],
    });
    const outside = new ChartEngine({
      annotations: [
        { id: 'lx', type: 'line', axis: 'x', value: 1.25, label: 'SI = 1.25', labelPlacement: 'outside' },
        { id: 'ly', type: 'line', axis: 'y', value: 1.33, label: 'Ppk = 1.33', labelPlacement: 'outside' },
      ],
      series: [{ id: 's', type: 'scatter', data: [{ x: 1, y: 1 }, { x: 2, y: 2 }] }],
    });
    inside.resize(600, 320);
    outside.resize(600, 320);

    // Outside-X reserves top gutter; Outside-Y reserves right gutter
    expect(outside.getPlotRect().y).toBeGreaterThan(inside.getPlotRect().y);
    expect(outside.getPlotRect().width).toBeLessThan(inside.getPlotRect().width);

    const svg = outside.exportSVG();
    expect(svg).toContain('SI = 1.25');
    expect(svg).toContain('Ppk = 1.33');
    inside.dispose();
    outside.dispose();
  });

  it('supports WAI-ARIA keyboard point cycling, activation, and accessible DOM point listing', () => {
    const clicked: Array<{ seriesId: string; index: number }> = [];
    const engine = new ChartEngine({
      a11y: {
        tabThroughPoints: true,
        pointLabel: (item) => `Measurement #${item.index + 1}: x=${item.x}, y=${item.y}`,
      },
      series: [
        {
          id: 's1',
          name: 'Batch A',
          type: 'scatter',
          data: [
            { x: 3, y: 30 },
            { x: 1, y: 10 },
            { x: 2, y: 20 },
          ],
        },
        {
          id: 's2',
          name: 'Batch B',
          type: 'scatter',
          data: [{ x: 2, y: 40 }],
        },
      ],
    });
    engine.resize(500, 300);
    engine.onPlotClick((evt) => {
      if (evt.nearest) clicked.push({ seriesId: evt.nearest.seriesId, index: evt.nearest.index });
    });

    // Step forward starts at leftmost spatial point (x=1, index=1), then x=2 (index=2), then x=3 (index=0)
    const first = engine.stepKeyboardFocus(1, 0);
    expect(first?.index).toBe(1);
    expect(engine.formatA11yPointLabel(first!)).toBe('Measurement #2: x=1, y=10');

    const second = engine.stepKeyboardFocus(1, 0);
    expect(second?.index).toBe(2);

    // Switch series via deltaSeries=1
    const nextSeries = engine.stepKeyboardFocus(0, 1);
    expect(nextSeries?.seriesId).toBe('s2');

    // Activate focused point selects it and fires onPlotClick
    engine.activateFocusedPoint();
    expect(engine.getSelectionSnapshot().points).toHaveLength(1);
    expect(engine.getSelectionSnapshot().points[0].seriesId).toBe('s2');
    expect(clicked).toEqual([{ seriesId: 's2', index: 0 }]);

    // getA11yPoints returns all visible points in spatial reading order
    const a11yPts = engine.getA11yPoints();
    expect(a11yPts).toHaveLength(4);
    expect(a11yPts.slice(0, 3).map((p) => p.x)).toEqual([1, 2, 3]);
    engine.dispose();
  });
});
