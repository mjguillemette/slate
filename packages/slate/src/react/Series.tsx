import { useEffect, useId, useRef } from 'react';
import type {
  AreaSeriesConfig,
  AxisConfig,
  BarSeriesConfig,
  BoxPlotSeriesConfig,
  HistogramSeriesConfig,
  LineSeriesConfig,
  ScatterSeriesConfig,
  SeriesConfig,
} from '../core/types.js';
import { useChartEngine } from './context.js';

function isColumnarLike(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v) && 'x' in v && 'y' in v;
}

function valuesEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  // Compare small option tuple/array props (e.g. lineDash, sizeRange, whiskerPercentiles) by value
  if (Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.length <= 8) {
    for (let i = 0; i < a.length; i++) {
      if (!Object.is(a[i], b[i])) return false;
    }
    return true;
  }
  // Compare inline ColumnarData wrappers `{ x: bufX, y: bufY }` by underlying buffer identity
  if (isColumnarLike(a) && isColumnarLike(b)) {
    return (
      Object.is(a.x, b.x) &&
      Object.is(a.y, b.y) &&
      Object.is(a.y0, b.y0) &&
      Object.is(a.size, b.size) &&
      Object.is(a.color, b.color) &&
      Object.is(a.meta, b.meta)
    );
  }
  // Compare small inline option objects (smooth, dataLabels, gradient) by shallow field equality
  if (
    typeof a === 'object' &&
    a !== null &&
    typeof b === 'object' &&
    b !== null &&
    !Array.isArray(a) &&
    !Array.isArray(b) &&
    Object.getPrototypeOf(a) === Object.prototype &&
    Object.getPrototypeOf(b) === Object.prototype
  ) {
    const ka = Object.keys(a as Record<string, unknown>);
    const kb = Object.keys(b as Record<string, unknown>);
    if (ka.length === kb.length && ka.length <= 12) {
      for (let i = 0; i < ka.length; i++) {
        const k = ka[i];
        if (!Object.is((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k])) return false;
      }
      return true;
    }
  }
  return false;
}

function shallowEqual(a: Record<string, unknown> | null, b: Record<string, unknown>): boolean {
  if (!a) return false;
  const ka = Object.keys(a);
  const kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  for (let i = 0; i < ka.length; i++) {
    const k = ka[i];
    if (!valuesEqual(a[k], b[k])) return false;
  }
  return true;
}

function useRegisterSeries(config: Omit<SeriesConfig, 'id'> & { id?: string }): void {
  const engine = useChartEngine();
  const fallbackId = useId();
  const id = config.id || fallbackId;
  const prevRef = useRef<SeriesConfig | null>(null);

  useEffect(() => {
    const normalized = { ...config, id } as SeriesConfig;
    if (!shallowEqual(prevRef.current as Record<string, unknown> | null, normalized as unknown as Record<string, unknown>)) {
      prevRef.current = normalized;
      engine.upsertDeclarativeSeries(id, normalized);
    }
  });

  useEffect(() => {
    return () => {
      prevRef.current = null;
      engine.removeDeclarativeSeries(id);
    };
  }, [engine, id]);
}

export type LineSeriesProps = Omit<LineSeriesConfig, 'type' | 'id'> & { id?: string };
export function LineSeries(props: LineSeriesProps) {
  useRegisterSeries({ ...props, type: 'line' });
  return null;
}

export type AreaSeriesProps = Omit<AreaSeriesConfig, 'type' | 'id'> & { id?: string };
export function AreaSeries(props: AreaSeriesProps) {
  useRegisterSeries({ ...props, type: 'area' });
  return null;
}

export type ScatterSeriesProps = Omit<ScatterSeriesConfig, 'type' | 'id'> & { id?: string };
export function ScatterSeries(props: ScatterSeriesProps) {
  useRegisterSeries({ ...props, type: 'scatter' });
  return null;
}

export type BarSeriesProps = Omit<BarSeriesConfig, 'type' | 'id'> & { id?: string };
export function BarSeries(props: BarSeriesProps) {
  useRegisterSeries({ ...props, type: 'bar' });
  return null;
}

export type HistogramSeriesProps = Omit<HistogramSeriesConfig, 'type' | 'id'> & { id?: string };
export function HistogramSeries(props: HistogramSeriesProps) {
  useRegisterSeries({ ...props, type: 'histogram' });
  return null;
}

export type BoxPlotSeriesProps = Omit<BoxPlotSeriesConfig, 'type' | 'id'> & { id?: string };
export function BoxPlotSeries(props: BoxPlotSeriesProps) {
  useRegisterSeries({ ...props, type: 'boxplot' });
  return null;
}

export type XAxisProps = AxisConfig;
export function XAxis(props: XAxisProps) {
  const engine = useChartEngine();
  const prevRef = useRef<AxisConfig | null>(null);
  useEffect(() => {
    if (!shallowEqual(prevRef.current as Record<string, unknown> | null, props as Record<string, unknown>)) {
      prevRef.current = props;
      engine.registerDeclarativeAxis('x', props);
    }
  });
  useEffect(() => {
    return () => {
      prevRef.current = null;
      engine.registerDeclarativeAxis('x', undefined);
    };
  }, [engine]);
  return null;
}

export interface YAxisProps extends AxisConfig {
  position?: 'left' | 'right';
}
export function YAxis({ position = 'left', ...props }: YAxisProps) {
  const engine = useChartEngine();
  const slot = position === 'right' ? 'yRight' : 'y';
  const prevRef = useRef<AxisConfig | null>(null);
  useEffect(() => {
    if (!shallowEqual(prevRef.current as Record<string, unknown> | null, props as Record<string, unknown>)) {
      prevRef.current = props;
      engine.registerDeclarativeAxis(slot, props);
    }
  });
  useEffect(() => {
    return () => {
      prevRef.current = null;
      engine.registerDeclarativeAxis(slot, undefined);
    };
  }, [engine, slot]);
  return null;
}
