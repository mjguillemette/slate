import React, { useEffect, useId, useRef } from 'react';
import type {
  PointAnnotationConfig,
  ReferenceBandAnnotation,
  ReferenceBoxAnnotation,
  ReferenceLineAnnotation,
  TextAnnotationConfig,
  XValue,
} from '../core/types.js';
import { useChartEngine } from './context.js';
import { useViewport } from './hooks.js';

function shallowEqualObj(a: Record<string, unknown> | null, b: Record<string, unknown>): boolean {
  if (!a) return false;
  const ka = Object.keys(a);
  const kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  for (let i = 0; i < ka.length; i++) {
    const k = ka[i];
    if (!Object.is(a[k], b[k])) return false;
  }
  return true;
}

function useRegisterAnnotation(
  id: string,
  ann:
    | ReferenceLineAnnotation
    | ReferenceBandAnnotation
    | ReferenceBoxAnnotation
    | PointAnnotationConfig
    | TextAnnotationConfig
) {
  const engine = useChartEngine();
  const prevRef = useRef<Record<string, unknown> | null>(null);
  useEffect(() => {
    const rec = ann as unknown as Record<string, unknown>;
    if (!shallowEqualObj(prevRef.current, rec)) {
      prevRef.current = rec;
      engine.upsertDeclarativeAnnotation(id, ann);
    }
  });
  useEffect(() => {
    return () => {
      prevRef.current = null;
      engine.removeDeclarativeAnnotation(id);
    };
  }, [engine, id]);
}

export type ReferenceLineProps = Omit<ReferenceLineAnnotation, 'type' | 'id'> & { id?: string };
export function ReferenceLine(props: ReferenceLineProps) {
  const fallbackId = useId();
  const id = props.id ?? fallbackId;
  useRegisterAnnotation(id, { ...props, id, type: 'line' });
  return null;
}

export type ReferenceBandProps = Omit<ReferenceBandAnnotation, 'type' | 'id'> & { id?: string };
export function ReferenceBand(props: ReferenceBandProps) {
  const fallbackId = useId();
  const id = props.id ?? fallbackId;
  useRegisterAnnotation(id, { ...props, id, type: 'band' });
  return null;
}

export type ReferenceBoxProps = Omit<ReferenceBoxAnnotation, 'type' | 'id'> & { id?: string };
/**
 * 2D quadrant or rectangular zone annotation (`[xMin, xMax] × [yMin, yMax]`).
 * Renders strictly BEHIND gridlines so opaque pastel fills (`opacity={1}`) keep gridlines sharp,
 * while corner labels render crisp on top with automatic collision reservation.
 */
export function ReferenceBox(props: ReferenceBoxProps) {
  const fallbackId = useId();
  const id = props.id ?? fallbackId;
  useRegisterAnnotation(id, { ...props, id, type: 'box' });
  return null;
}

export type PointAnnotationProps = Omit<PointAnnotationConfig, 'type' | 'id'> & { id?: string };
export function PointAnnotation(props: PointAnnotationProps) {
  const fallbackId = useId();
  const id = props.id ?? fallbackId;
  useRegisterAnnotation(id, { ...props, id, type: 'point' });
  return null;
}

export type TextAnnotationProps = Omit<TextAnnotationConfig, 'type' | 'id'> & { id?: string };
export function TextAnnotation(props: TextAnnotationProps) {
  const fallbackId = useId();
  const id = props.id ?? fallbackId;
  useRegisterAnnotation(id, { ...props, id, type: 'text' });
  return null;
}

export interface CustomAnnotationProps {
  /** Data-space X coordinate */
  x: XValue;
  /** Data-space Y coordinate */
  y: number;
  yAxisId?: 'left' | 'right';
  /** Pixel offset relative to projected coordinate */
  offsetX?: number;
  offsetY?: number;
  /** Anchor alignment around projected coordinate */
  anchor?: 'center' | 'top-left' | 'top-center' | 'bottom-center';
  /** Hide automatically if projected outside the plot area */
  clipToPlot?: boolean;
  /** Enable dragging the annotation in data coordinates */
  draggable?: boolean;
  onDrag?: (nextCoords: { x: number; y: number }) => void;
  onDragEnd?: (nextCoords: { x: number; y: number }) => void;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}

/**
 * Renders ANY custom React JSX anchored to data-space coordinates (x, y).
 * Tracks zoom & pan automatically and supports optional drag-to-reposition!
 */
export function CustomAnnotation({
  x,
  y,
  yAxisId = 'left',
  offsetX = 0,
  offsetY = 0,
  anchor = 'bottom-center',
  clipToPlot = true,
  draggable = false,
  onDrag,
  onDragEnd,
  className,
  style,
  children,
}: CustomAnnotationProps) {
  const engine = useChartEngine();
  const viewport = useViewport();
  const draggingRef = useRef(false);
  const cleanupDragRef = useRef<(() => void) | null>(null);
  const callbacksRef = useRef({ onDrag, onDragEnd, yAxisId });
  callbacksRef.current = { onDrag, onDragEnd, yAxisId };

  useEffect(() => {
    return () => {
      cleanupDragRef.current?.();
      cleanupDragRef.current = null;
    };
  }, []);

  const pos = engine.dataToPixel(x, y, yAxisId);
  const px = pos.x + offsetX;
  const py = pos.y + offsetY;

  if (!Number.isFinite(px) || !Number.isFinite(py)) return null;
  if (
    clipToPlot &&
    !draggingRef.current &&
    (pos.x < viewport.plot.x - 4 ||
      pos.x > viewport.plot.x + viewport.plot.width + 4 ||
      pos.y < viewport.plot.y - 4 ||
      pos.y > viewport.plot.y + viewport.plot.height + 4)
  ) {
    return null;
  }

  const anchorTransform =
    anchor === 'center'
      ? 'translate(-50%, -50%)'
      : anchor === 'top-center'
      ? 'translate(-50%, 0%)'
      : anchor === 'bottom-center'
      ? 'translate(-50%, -100%)'
      : 'translate(0%, 0%)';

  const handlePointerDown = (e: React.PointerEvent) => {
    if (!draggable) return;
    e.stopPropagation();
    cleanupDragRef.current?.();
    draggingRef.current = true;
    const container = engine.getContainerElement();
    if (!container) return;

    const projectEvent = (ev: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      const plot = engine.getPlotRect();
      const lx = Math.max(plot.x, Math.min(plot.x + plot.width, ev.clientX - rect.left));
      const ly = Math.max(plot.y, Math.min(plot.y + plot.height, ev.clientY - rect.top));
      const data = engine.pixelToData(lx, ly);
      const axisId = callbacksRef.current.yAxisId;
      return { x: data.x, y: axisId === 'right' && data.yRight !== undefined ? data.yRight : data.y };
    };

    const detach = () => {
      draggingRef.current = false;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      cleanupDragRef.current = null;
    };

    const onMove = (ev: PointerEvent) => {
      if (!draggingRef.current) return;
      callbacksRef.current.onDrag?.(projectEvent(ev));
    };

    const onUp = (ev: PointerEvent) => {
      detach();
      callbacksRef.current.onDragEnd?.(projectEvent(ev));
    };

    const onCancel = () => {
      detach();
    };

    cleanupDragRef.current = detach;
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
  };

  return (
    <div
      data-slate-interactive="true"
      onPointerDown={handlePointerDown}
      className={className}
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        transform: `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) ${anchorTransform}`,
        pointerEvents: 'auto',
        cursor: draggable ? 'grab' : 'default',
        zIndex: 20,
        ...style,
      }}
    >
      {children}
    </div>
  );
}
