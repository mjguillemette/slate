import type { ScaleType } from '../types.js';

export interface ScaleTick {
  value: number;
  label: string;
  position: number;
  major?: boolean;
}

export interface Scale {
  readonly type: ScaleType;
  readonly domain: readonly [number, number];
  readonly range: readonly [number, number];
  /** Convert data value to pixel position */
  forward(value: number): number;
  /** Convert pixel position back to data value */
  invert(pixel: number): number;
  /** Generate nicely spaced ticks inside current domain */
  ticks(count?: number): ScaleTick[];
  /** Format a single value with the scale's default formatter */
  format(value: number): string;
  /** Return a new scale with updated domain */
  withDomain(domain: readonly [number, number]): Scale;
  /** Return a new scale with updated range */
  withRange(range: readonly [number, number]): Scale;
  /** Category label lookup for band scales */
  readonly categories?: readonly string[];
  /** Bandwidth in pixels for band scales */
  bandwidth?: () => number;
}

/**
 * Compute Heckbert / Wilkinson nice step size for human-readable ticks.
 */
export function niceStep(span: number, targetCount: number): number {
  if (!Number.isFinite(span) || span <= 0 || targetCount <= 0) return 1;
  const rawStep = span / Math.max(1, targetCount);
  const mag = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const norm = rawStep / mag;
  let step: number;
  if (norm < 1.5) step = 1;
  else if (norm < 3) step = 2;
  else if (norm < 7) step = 5;
  else step = 10;
  return step * mag;
}

export function generateIntervalTicks(
  scale: Scale,
  step: number,
  maxTicks = 150
): ScaleTick[] {
  const [d0, d1] = scale.domain;
  const lo = Math.min(d0, d1);
  const hi = Math.max(d0, d1);
  const span = hi - lo;
  if (!Number.isFinite(span) || !Number.isFinite(step) || step <= 0) {
    return scale.ticks();
  }
  if (span <= 0) {
    return [{ value: lo, label: scale.format(lo), position: scale.forward(lo), major: true }];
  }

  // Safety cap: if requested interval would exceed maxTicks, scale step up by clean multiples (2, 5, 10)
  const cap = Math.max(2, Math.min(500, Math.floor(maxTicks)));
  let effStep = step;
  if (span / effStep > cap) {
    const ratio = span / (effStep * cap);
    const mag = Math.pow(10, Math.floor(Math.log10(ratio)));
    const norm = ratio / mag;
    const mult = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10;
    effStep = step * mult * mag;
  }

  const startIdx = Math.ceil((lo - effStep * 1e-9) / effStep);
  const endIdx = Math.floor((hi + effStep * 1e-9) / effStep);
  const result: ScaleTick[] = [];
  const limit = Math.min(endIdx, startIdx + cap + 2);
  for (let idx = startIdx; idx <= limit; idx++) {
    const rawV = idx * effStep;
    const cleanV = Math.abs(rawV) < effStep * 1e-9 ? 0 : Number(rawV.toPrecision(12));
    if (cleanV < lo - effStep * 1e-7 || cleanV > hi + effStep * 1e-7) continue;
    result.push({
      value: cleanV,
      label: scale.type === 'time' ? scale.format(cleanV) : formatNumericValue(cleanV, effStep),
      position: scale.forward(cleanV),
      major: true,
    });
  }
  return result;
}

export function niceDomain(d0: number, d1: number, count = 5): [number, number] {
  if (!Number.isFinite(d0) || !Number.isFinite(d1)) return [0, 1];
  if (d0 === d1) {
    const pad = d0 === 0 ? 1 : Math.abs(d0) * 0.1;
    return [d0 - pad, d1 + pad];
  }
  const reversed = d0 > d1;
  const lo = reversed ? d1 : d0;
  const hi = reversed ? d0 : d1;
  const step = niceStep(hi - lo, count);
  const nLo = Math.floor(lo / step) * step;
  const nHi = Math.ceil(hi / step) * step;
  return reversed ? [nHi, nLo] : [nLo, nHi];
}

export function roundForAxisDomain(value: number, domain: readonly [number, number]): number {
  if (!Number.isFinite(value)) return value;
  const span = Math.abs(domain[1] - domain[0]);
  if (!Number.isFinite(span) || span <= 0) return Number(value.toPrecision(4));
  // Round to ~0.2% of visible domain span so cursor readouts stay crisp without trailing IEEE-754 noise
  const step = Math.pow(10, Math.floor(Math.log10(span)) - 2);
  if (!Number.isFinite(step) || step <= 0) return value;
  const rounded = Math.round(value / step) * step;
  const decimals = Math.max(0, Math.min(8, Math.ceil(-Math.log10(step))));
  return Math.abs(rounded) < step * 1e-6 ? 0 : Number(rounded.toFixed(decimals));
}

export function formatNumericValue(value: number, step?: number): string {
  if (!Number.isFinite(value)) return '';
  if (Math.abs(value) < 1e-12) return '0';
  const abs = Math.abs(value);
  if (abs >= 1e15) return value.toExponential(1);
  if (abs >= 1e12) return `${trimZeros((value / 1e12).toFixed(2))}T`;
  if (abs >= 1e9) return `${trimZeros((value / 1e9).toFixed(2))}B`;
  if (abs >= 1e6) return `${trimZeros((value / 1e6).toFixed(2))}M`;
  if (abs >= 1e4 && (!step || step >= 100)) return `${trimZeros((value / 1e3).toFixed(1))}k`;
  if (abs < 1e-4 && abs > 0) return value.toExponential(1);

  if (step !== undefined && step > 0) {
    const decimals = Math.max(0, Math.min(8, Math.ceil(-Math.log10(step)) + 1));
    return trimZeros(value.toFixed(decimals));
  }
  if (Number.isInteger(value)) return value.toLocaleString('en-US');
  return trimZeros(value.toFixed(abs >= 100 ? 1 : abs >= 1 ? 2 : 4));
}

function trimZeros(s: string): string {
  if (!s.includes('.')) return s;
  return s.replace(/\.?0+$/, '');
}

export class LinearScale implements Scale {
  readonly type: ScaleType = 'linear';
  readonly domain: readonly [number, number];
  readonly range: readonly [number, number];
  private readonly dSpan: number;
  private readonly rSpan: number;

  constructor(domain: readonly [number, number], range: readonly [number, number]) {
    this.domain = domain;
    this.range = range;
    this.dSpan = domain[1] - domain[0] || 1;
    this.rSpan = range[1] - range[0];
  }

  forward(value: number): number {
    return this.range[0] + ((value - this.domain[0]) / this.dSpan) * this.rSpan;
  }

  invert(pixel: number): number {
    if (this.rSpan === 0) return this.domain[0];
    return this.domain[0] + ((pixel - this.range[0]) / this.rSpan) * this.dSpan;
  }

  ticks(count = 6): ScaleTick[] {
    const [d0, d1] = this.domain;
    const lo = Math.min(d0, d1);
    const hi = Math.max(d0, d1);
    const span = hi - lo;
    if (!Number.isFinite(span) || span <= 0) {
      return [{ value: lo, label: formatNumericValue(lo), position: this.forward(lo), major: true }];
    }
    const step = niceStep(span, count);
    const start = Math.ceil((lo - step * 1e-9) / step) * step;
    const end = hi + step * 1e-9;
    const result: ScaleTick[] = [];
    const maxIter = Math.min(100, Math.ceil(span / step) + 3);
    for (let i = 0; i < maxIter; i++) {
      const v = start + i * step;
      if (v > end) break;
      const cleanV = Math.abs(v) < step * 1e-9 ? 0 : Number(v.toPrecision(12));
      result.push({
        value: cleanV,
        label: formatNumericValue(cleanV, step),
        position: this.forward(cleanV),
        major: true,
      });
    }
    return result;
  }

  format(value: number): string {
    return formatNumericValue(value);
  }

  withDomain(domain: readonly [number, number]): LinearScale {
    return new LinearScale(domain, this.range);
  }

  withRange(range: readonly [number, number]): LinearScale {
    return new LinearScale(this.domain, range);
  }
}

export class LogScale implements Scale {
  readonly type: ScaleType = 'log';
  readonly domain: readonly [number, number];
  readonly range: readonly [number, number];
  readonly base: number;
  private readonly logBase: number;
  private readonly l0: number;
  private readonly lSpan: number;
  private readonly rSpan: number;

  constructor(domain: readonly [number, number], range: readonly [number, number], base = 10) {
    const d0 = Number.isFinite(domain[0]) && domain[0] > 0 ? domain[0] : 1e-6;
    const d1 = Number.isFinite(domain[1]) && domain[1] > 0 ? domain[1] : Math.max(d0 * 10, 1);
    const safeBase = Number.isFinite(base) && base > 0 && base !== 1 ? base : 10;
    this.domain = [d0, d1];
    this.range = range;
    this.base = safeBase;
    this.logBase = Math.log(safeBase);
    this.l0 = Math.log(d0) / this.logBase;
    const l1 = Math.log(d1) / this.logBase;
    this.lSpan = l1 - this.l0 || 1;
    this.rSpan = range[1] - range[0];
  }

  forward(value: number): number {
    const minDom = Math.min(this.domain[0], this.domain[1]);
    const clamped = value > 0 ? value : minDom * 0.5;
    const lv = Math.log(clamped) / this.logBase;
    return this.range[0] + ((lv - this.l0) / this.lSpan) * this.rSpan;
  }

  invert(pixel: number): number {
    if (this.rSpan === 0) return this.domain[0];
    const lv = this.l0 + ((pixel - this.range[0]) / this.rSpan) * this.lSpan;
    return Math.pow(this.base, lv);
  }

  ticks(count = 6): ScaleTick[] {
    const [d0, d1] = this.domain;
    const lo = Math.min(d0, d1);
    const hi = Math.max(d0, d1);
    const eMin = Math.floor(Math.log(lo) / this.logBase);
    const eMax = Math.ceil(Math.log(hi) / this.logBase);
    const decades = Math.max(1, eMax - eMin);
    const expStep = Math.max(1, Math.ceil(decades / Math.max(1, count)));

    const result: ScaleTick[] = [];
    for (let e = eMin; e <= eMax; e += expStep) {
      const v = Math.pow(this.base, e);
      if (v >= lo * 0.999999 && v <= hi * 1.000001) {
        result.push({
          value: v,
          label: formatNumericValue(v),
          position: this.forward(v),
          major: true,
        });
      }
    }
    if (result.length < 2 && decades <= 2 && this.base === 10) {
      const mults = [1, 2, 5];
      result.length = 0;
      for (let e = eMin; e <= eMax; e++) {
        for (const m of mults) {
          const v = m * Math.pow(10, e);
          if (v >= lo * 0.999999 && v <= hi * 1.000001) {
            result.push({
              value: v,
              label: formatNumericValue(v),
              position: this.forward(v),
              major: m === 1,
            });
          }
        }
      }
    }
    return result;
  }

  format(value: number): string {
    return formatNumericValue(value);
  }

  withDomain(domain: readonly [number, number]): LogScale {
    return new LogScale(domain, this.range, this.base);
  }

  withRange(range: readonly [number, number]): LogScale {
    return new LogScale(this.domain, range, this.base);
  }
}

export class SymLogScale implements Scale {
  readonly type: ScaleType = 'symlog';
  readonly domain: readonly [number, number];
  readonly range: readonly [number, number];
  readonly constant: number;
  private readonly t0: number;
  private readonly tSpan: number;
  private readonly rSpan: number;

  constructor(domain: readonly [number, number], range: readonly [number, number], constant = 1) {
    this.domain = domain;
    this.range = range;
    this.constant = Math.max(1e-9, constant);
    this.t0 = this.transform(domain[0]);
    const t1 = this.transform(domain[1]);
    this.tSpan = t1 - this.t0 || 1;
    this.rSpan = range[1] - range[0];
  }

  private transform(v: number): number {
    return Math.asinh(v / this.constant);
  }

  private untransform(t: number): number {
    return Math.sinh(t) * this.constant;
  }

  forward(value: number): number {
    return this.range[0] + ((this.transform(value) - this.t0) / this.tSpan) * this.rSpan;
  }

  invert(pixel: number): number {
    if (this.rSpan === 0) return this.domain[0];
    const t = this.t0 + ((pixel - this.range[0]) / this.rSpan) * this.tSpan;
    return this.untransform(t);
  }

  ticks(count = 6): ScaleTick[] {
    const [d0, d1] = this.domain;
    const lo = Math.min(d0, d1);
    const hi = Math.max(d0, d1);
    const values = new Set<number>();
    if (lo <= 0 && hi >= 0) values.add(0);

    const twoSided = lo < 0 && hi > 0;
    const sideBudget = twoSided ? Math.max(2, Math.floor(count / 2)) : Math.max(2, count);
    const addSide = (maxAbs: number, sign: number) => {
      if (maxAbs <= 0) return;
      const eMax = Math.floor(Math.log10(maxAbs));
      const eMin = Math.floor(Math.log10(this.constant));
      const step = Math.max(1, Math.ceil((eMax - eMin + 1) / sideBudget));
      for (let e = eMin; e <= eMax; e += step) {
        const v = sign * Math.pow(10, e);
        if (v >= lo && v <= hi) values.add(v);
      }
    };
    addSide(hi, 1);
    addSide(-lo, -1);

    const sorted = Array.from(values).sort((a, b) => a - b);
    if (sorted.length < 2) {
      return new LinearScale(this.domain, this.range).ticks(count).map((t) => ({
        ...t,
        position: this.forward(t.value),
      }));
    }
    return sorted.map((v) => ({
      value: v,
      label: formatNumericValue(v),
      position: this.forward(v),
      major: true,
    }));
  }

  format(value: number): string {
    return formatNumericValue(value);
  }

  withDomain(domain: readonly [number, number]): SymLogScale {
    return new SymLogScale(domain, this.range, this.constant);
  }

  withRange(range: readonly [number, number]): SymLogScale {
    return new SymLogScale(this.domain, range, this.constant);
  }
}

// ============================================================================
// Calendar-Aware Multi-Resolution Time Scale
// ============================================================================

const MS = 1;
const SEC = 1000 * MS;
const MIN = 60 * SEC;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
const WEEK = 7 * DAY;
const MONTH = 30 * DAY;
const YEAR = 365.25 * DAY;

type TimeUnit = 'ms' | 'sec' | 'min' | 'hour' | 'day' | 'week' | 'month' | 'year';

interface TimeIntervalSpec {
  unit: TimeUnit;
  step: number;
  approxMs: number;
}

const TIME_INTERVALS: readonly TimeIntervalSpec[] = [
  { unit: 'ms', step: 1, approxMs: 1 },
  { unit: 'ms', step: 5, approxMs: 5 },
  { unit: 'ms', step: 10, approxMs: 10 },
  { unit: 'ms', step: 50, approxMs: 50 },
  { unit: 'ms', step: 100, approxMs: 100 },
  { unit: 'ms', step: 250, approxMs: 250 },
  { unit: 'ms', step: 500, approxMs: 500 },
  { unit: 'sec', step: 1, approxMs: 1 * SEC },
  { unit: 'sec', step: 5, approxMs: 5 * SEC },
  { unit: 'sec', step: 15, approxMs: 15 * SEC },
  { unit: 'sec', step: 30, approxMs: 30 * SEC },
  { unit: 'min', step: 1, approxMs: 1 * MIN },
  { unit: 'min', step: 5, approxMs: 5 * MIN },
  { unit: 'min', step: 15, approxMs: 15 * MIN },
  { unit: 'min', step: 30, approxMs: 30 * MIN },
  { unit: 'hour', step: 1, approxMs: 1 * HOUR },
  { unit: 'hour', step: 3, approxMs: 3 * HOUR },
  { unit: 'hour', step: 6, approxMs: 6 * HOUR },
  { unit: 'hour', step: 12, approxMs: 12 * HOUR },
  { unit: 'day', step: 1, approxMs: 1 * DAY },
  { unit: 'day', step: 2, approxMs: 2 * DAY },
  { unit: 'week', step: 1, approxMs: 1 * WEEK },
  { unit: 'month', step: 1, approxMs: 1 * MONTH },
  { unit: 'month', step: 3, approxMs: 3 * MONTH },
  { unit: 'month', step: 6, approxMs: 6 * MONTH },
  { unit: 'year', step: 1, approxMs: 1 * YEAR },
  { unit: 'year', step: 2, approxMs: 2 * YEAR },
  { unit: 'year', step: 5, approxMs: 5 * YEAR },
  { unit: 'year', step: 10, approxMs: 10 * YEAR },
  { unit: 'year', step: 25, approxMs: 25 * YEAR },
  { unit: 'year', step: 50, approxMs: 50 * YEAR },
  { unit: 'year', step: 100, approxMs: 100 * YEAR },
];

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

function pad3(n: number): string {
  return n < 10 ? `00${n}` : n < 100 ? `0${n}` : `${n}`;
}

function getDateParts(ts: number, utc: boolean) {
  const d = new Date(ts);
  if (utc) {
    return {
      year: d.getUTCFullYear(),
      month: d.getUTCMonth(),
      day: d.getUTCDate(),
      dow: d.getUTCDay(),
      hour: d.getUTCHours(),
      min: d.getUTCMinutes(),
      sec: d.getUTCSeconds(),
      ms: d.getUTCMilliseconds(),
    };
  }
  return {
    year: d.getFullYear(),
    month: d.getMonth(),
    day: d.getDate(),
    dow: d.getDay(),
    hour: d.getHours(),
    min: d.getMinutes(),
    sec: d.getSeconds(),
    ms: d.getMilliseconds(),
  };
}

function makeTimestamp(
  utc: boolean,
  year: number,
  month: number,
  day: number,
  hour = 0,
  min = 0,
  sec = 0,
  ms = 0
): number {
  if (utc) {
    const d = new Date(Date.UTC(year, month, day, hour, min, sec, ms));
    if (year >= 0 && year < 100) d.setUTCFullYear(year);
    return d.getTime();
  }
  const d = new Date(year, month, day, hour, min, sec, ms);
  if (year >= 0 && year < 100) d.setFullYear(year);
  return d.getTime();
}

export function formatTimeAdaptive(ts: number, unit: TimeUnit, utc: boolean): string {
  const p = getDateParts(ts, utc);
  switch (unit) {
    case 'ms':
      return `${pad2(p.hour)}:${pad2(p.min)}:${pad2(p.sec)}.${pad3(p.ms)}`;
    case 'sec':
      return `${pad2(p.hour)}:${pad2(p.min)}:${pad2(p.sec)}`;
    case 'min':
    case 'hour':
      if (p.hour === 0 && p.min === 0) {
        return `${SHORT_MONTHS[p.month]} ${p.day}`;
      }
      return `${pad2(p.hour)}:${pad2(p.min)}`;
    case 'day':
    case 'week':
      if (p.month === 0 && p.day === 1) {
        return `${p.year}`;
      }
      return `${SHORT_MONTHS[p.month]} ${p.day}`;
    case 'month':
      if (p.month === 0) return `${p.year}`;
      return `${SHORT_MONTHS[p.month]} ${p.year}`;
    case 'year':
      return `${p.year}`;
  }
}

export function formatTimestampFull(ts: number, utc = false): string {
  const p = getDateParts(ts, utc);
  const base = `${p.year}-${pad2(p.month + 1)}-${pad2(p.day)} ${pad2(p.hour)}:${pad2(p.min)}:${pad2(p.sec)}`;
  const suffix = utc ? ' UTC' : '';
  return p.ms ? `${base}.${pad3(p.ms)}${suffix}` : `${base}${suffix}`;
}

export class TimeScale implements Scale {
  readonly type: ScaleType = 'time';
  readonly domain: readonly [number, number];
  readonly range: readonly [number, number];
  readonly timezone: 'utc' | 'local';
  private readonly dSpan: number;
  private readonly rSpan: number;

  constructor(
    domain: readonly [number, number],
    range: readonly [number, number],
    timezone: 'utc' | 'local' = 'local'
  ) {
    this.domain = domain;
    this.range = range;
    this.timezone = timezone;
    this.dSpan = domain[1] - domain[0] || 1;
    this.rSpan = range[1] - range[0];
  }

  forward(value: number): number {
    return this.range[0] + ((value - this.domain[0]) / this.dSpan) * this.rSpan;
  }

  invert(pixel: number): number {
    if (this.rSpan === 0) return this.domain[0];
    return this.domain[0] + ((pixel - this.range[0]) / this.rSpan) * this.dSpan;
  }

  ticks(count = 6): ScaleTick[] {
    const [d0, d1] = this.domain;
    const lo = Math.min(d0, d1);
    const hi = Math.max(d0, d1);
    const span = hi - lo;
    if (!Number.isFinite(span) || span <= 0) {
      return [{ value: lo, label: formatTimestampFull(lo, this.timezone === 'utc'), position: this.forward(lo), major: true }];
    }

    const targetStep = span / Math.max(1, count);
    let chosen = TIME_INTERVALS[TIME_INTERVALS.length - 1];
    for (const spec of TIME_INTERVALS) {
      if (spec.approxMs >= targetStep * 0.85) {
        chosen = spec;
        break;
      }
    }

    const utc = this.timezone === 'utc';
    const values: number[] = [];
    const maxTicks = 80;

    if (chosen.unit === 'ms' || chosen.unit === 'sec' || chosen.unit === 'min' || (chosen.unit === 'hour' && utc)) {
      const stepMs = chosen.approxMs;
      const tzOffsetMs = utc ? 0 : new Date(lo).getTimezoneOffset() * MIN;
      const first = Math.ceil((lo - tzOffsetMs) / stepMs) * stepMs + tzOffsetMs;
      for (let t = first; t <= hi && values.length < maxTicks; t += stepMs) {
        values.push(t);
      }
    } else if (chosen.unit === 'hour') {
      // Calendar-aware local-time hour stepping preserves wall-clock boundaries across DST transitions
      const p = getDateParts(lo, false);
      let hour = Math.floor(p.hour / chosen.step) * chosen.step;
      let cur = makeTimestamp(false, p.year, p.month, p.day, hour);
      let iter = 0;
      while (cur < lo && iter < 400) {
        hour += chosen.step;
        cur = makeTimestamp(false, p.year, p.month, p.day, hour);
        iter++;
      }
      while (cur <= hi && values.length < maxTicks) {
        values.push(cur);
        hour += chosen.step;
        cur = makeTimestamp(false, p.year, p.month, p.day, hour);
      }
    } else if (chosen.unit === 'day' || chosen.unit === 'week') {
      const p = getDateParts(lo, utc);
      let cur = makeTimestamp(utc, p.year, p.month, p.day);
      if (chosen.unit === 'week') {
        const dow = getDateParts(cur, utc).dow;
        const daysToMonday = dow === 1 ? 0 : (8 - dow) % 7;
        cur = makeTimestamp(utc, p.year, p.month, p.day + daysToMonday);
      }
      const stepDays = chosen.unit === 'week' ? 7 : chosen.step;
      let iter = 0;
      while (cur < lo && iter < 400) {
        const cp = getDateParts(cur, utc);
        cur = makeTimestamp(utc, cp.year, cp.month, cp.day + stepDays);
        iter++;
      }
      while (cur <= hi && values.length < maxTicks) {
        values.push(cur);
        const cp = getDateParts(cur, utc);
        cur = makeTimestamp(utc, cp.year, cp.month, cp.day + stepDays);
      }
    } else if (chosen.unit === 'month') {
      const p = getDateParts(lo, utc);
      const year = p.year;
      let month = Math.floor(p.month / chosen.step) * chosen.step;
      let cur = makeTimestamp(utc, year, month, 1);
      let iter = 0;
      while (cur < lo && iter < 400) {
        month += chosen.step;
        cur = makeTimestamp(utc, year, month, 1);
        iter++;
      }
      while (cur <= hi && values.length < maxTicks) {
        values.push(cur);
        month += chosen.step;
        cur = makeTimestamp(utc, year, month, 1);
      }
    } else {
      const p = getDateParts(lo, utc);
      const yearSpan = span / YEAR;
      const yearStep =
        yearSpan / Math.max(1, count) > chosen.step
          ? Math.max(chosen.step, niceStep(yearSpan, count))
          : chosen.step;
      let year = Math.ceil(p.year / yearStep) * yearStep;
      let cur = makeTimestamp(utc, year, 0, 1);
      let iter = 0;
      while (cur < lo && iter < 400) {
        year += yearStep;
        cur = makeTimestamp(utc, year, 0, 1);
        iter++;
      }
      while (cur <= hi && values.length < maxTicks) {
        values.push(cur);
        year += yearStep;
        cur = makeTimestamp(utc, year, 0, 1);
      }
    }

    return values.map((v) => ({
      value: v,
      label: formatTimeAdaptive(v, chosen.unit, utc),
      position: this.forward(v),
      major: true,
    }));
  }

  format(value: number): string {
    return formatTimestampFull(value, this.timezone === 'utc');
  }

  withDomain(domain: readonly [number, number]): TimeScale {
    return new TimeScale(domain, this.range, this.timezone);
  }

  withRange(range: readonly [number, number]): TimeScale {
    return new TimeScale(this.domain, range, this.timezone);
  }
}

/**
 * Continuous-indexed BandScale so categorical bar charts and box plots
 * seamlessly support smooth zooming and panning across categories!
 * Category i sits centered at numeric coordinate i, spanning [i - 0.5, i + 0.5].
 */
export class BandScale implements Scale {
  readonly type: ScaleType = 'band';
  readonly domain: readonly [number, number];
  readonly range: readonly [number, number];
  readonly categories: readonly string[];
  readonly paddingInner: number;
  private readonly dSpan: number;
  private readonly rSpan: number;

  constructor(
    categories: readonly string[],
    range: readonly [number, number],
    options?: {
      domain?: readonly [number, number];
      paddingInner?: number;
      paddingOuter?: number;
    }
  ) {
    this.categories = categories;
    this.paddingInner = options?.paddingInner ?? 0.22;
    const padOuter = options?.paddingOuter ?? 0.5;
    const defaultDomain: [number, number] =
      categories.length > 0 ? [-padOuter, categories.length - 1 + padOuter] : [-0.5, 0.5];
    this.domain = options?.domain ?? defaultDomain;
    this.range = range;
    this.dSpan = this.domain[1] - this.domain[0] || 1;
    this.rSpan = range[1] - range[0];
  }

  forward(value: number): number {
    return this.range[0] + ((value - this.domain[0]) / this.dSpan) * this.rSpan;
  }

  invert(pixel: number): number {
    if (this.rSpan === 0) return this.domain[0];
    return this.domain[0] + ((pixel - this.range[0]) / this.rSpan) * this.dSpan;
  }

  bandwidth(): number {
    const unitPx = Math.abs(this.rSpan / this.dSpan);
    return Math.max(2, unitPx * (1 - this.paddingInner));
  }

  ticks(count = 12): ScaleTick[] {
    const lo = Math.max(0, Math.ceil(Math.min(this.domain[0], this.domain[1])));
    const hi = Math.min(this.categories.length - 1, Math.floor(Math.max(this.domain[0], this.domain[1])));
    const visibleCount = hi - lo + 1;
    if (visibleCount <= 0) return [];
    const stride = Math.max(1, Math.ceil(visibleCount / Math.max(1, count)));
    const result: ScaleTick[] = [];
    for (let i = lo; i <= hi; i += stride) {
      result.push({
        value: i,
        label: this.categories[i] ?? String(i),
        position: this.forward(i),
        major: true,
      });
    }
    return result;
  }

  format(value: number): string {
    const idx = Math.round(value);
    if (idx >= 0 && idx < this.categories.length) {
      return this.categories[idx];
    }
    return String(idx);
  }

  withDomain(domain: readonly [number, number]): BandScale {
    return new BandScale(this.categories, this.range, {
      domain,
      paddingInner: this.paddingInner,
    });
  }

  withRange(range: readonly [number, number]): BandScale {
    return new BandScale(this.categories, range, {
      domain: this.domain,
      paddingInner: this.paddingInner,
    });
  }
}

export function createScale(
  type: ScaleType,
  domain: readonly [number, number],
  range: readonly [number, number],
  options?: {
    timezone?: 'utc' | 'local';
    logBase?: number;
    symlogConstant?: number;
    categories?: readonly string[];
    paddingInner?: number;
    paddingOuter?: number;
  }
): Scale {
  switch (type) {
    case 'log':
      return new LogScale(domain, range, options?.logBase ?? 10);
    case 'symlog':
      return new SymLogScale(domain, range, options?.symlogConstant ?? 1);
    case 'time':
      return new TimeScale(domain, range, options?.timezone ?? 'local');
    case 'band':
      return new BandScale(options?.categories ?? [], range, {
        domain,
        paddingInner: options?.paddingInner,
        paddingOuter: options?.paddingOuter,
      });
    case 'linear':
    default:
      return new LinearScale(domain, range);
  }
}
