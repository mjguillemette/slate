import { useEffect, useId, useRef } from 'react';
import type { ChartPlugin, HoverState, PluginDrawContext, SelectionState } from '../core/types.js';
import { useChartEngine } from './context.js';

export interface CustomLayerProps {
  id?: string;
  /**
   * Which pass of the rendering pipeline to draw into:
   * - `'before-grid'`: strictly behind gridlines & data (ideal for opaque pastel quadrants/zones)
   * - `'before-data'`: above gridlines, behind series marks
   * - `'after-data'`: above series marks
   * - `'overlay'`: fast interaction overlay canvas
   * Layers with `'before-grid'`, `'before-data'`, or `'after-data'` render natively in high-DPI PNG exports.
   */
  zOrder?: 'before-grid' | 'before-data' | 'after-data' | 'overlay';
  render: (
    ctx: PluginDrawContext & { hover?: HoverState; selection?: SelectionState }
  ) => void;
}

/**
 * Declarative custom Canvas 2D drawing layer inside `<Chart>` or `<ChartCanvas>`.
 * Ideal for opaque background quadrants (`before-grid`), confidence ribbons (`before-data`),
 * error bars/trendlines (`after-data`), or live interaction overlays (`overlay`).
 */
export function CustomLayer({ id, zOrder = 'after-data', render }: CustomLayerProps) {
  const engine = useChartEngine();
  const fallbackId = useId();
  const pluginId = id ?? `custom-layer-${fallbackId}`;
  const renderRef = useRef(render);
  renderRef.current = render;

  useEffect(() => {
    const plugin: ChartPlugin = {
      id: pluginId,
      beforeGrid: zOrder === 'before-grid' ? (ctx) => renderRef.current(ctx) : undefined,
      beforeData: zOrder === 'before-data' ? (ctx) => renderRef.current(ctx) : undefined,
      afterData: zOrder === 'after-data' ? (ctx) => renderRef.current(ctx) : undefined,
      afterOverlay: zOrder === 'overlay' ? (ctx) => renderRef.current(ctx) : undefined,
    };
    return engine.use(plugin);
  }, [engine, pluginId, zOrder]);

  return null;
}
