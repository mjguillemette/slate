import React, { useEffect, useImperativeHandle, useRef } from 'react';
import type { ChartEngine, PlotClickEvent, PlotContextMenuEvent } from '../core/engine.js';
import type { ChartSyncGroup } from '../core/sync.js';
import type { ChartConfig } from '../core/types.js';
import { ChartProvider, useChartEngine } from './context.js';
import { useChartTheme } from './hooks.js';

export interface ChartCanvasProps {
  width?: number | string;
  height?: number | string;
  className?: string;
  style?: React.CSSProperties;
  ariaLabel?: string;
  onPlotClick?: (event: PlotClickEvent) => void;
  onContextMenu?: (event: PlotContextMenuEvent) => void;
  children?: React.ReactNode;
}

const LAYER_STYLE: React.CSSProperties = {
  position: 'absolute',
  inset: 0,
  width: '100%',
  height: '100%',
  display: 'block',
  pointerEvents: 'none',
};

/**
 * Renders the 4 layered Canvas 2D + WebGL2 chart surfaces with automatic
 * ResizeObserver responsiveness, keyboard accessibility, and DOM overlay slots.
 */
export function ChartCanvas({
  width = '100%',
  height = 380,
  className,
  style,
  ariaLabel,
  onPlotClick,
  onContextMenu,
  children,
}: ChartCanvasProps) {
  const engine = useChartEngine();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const bgRef = useRef<HTMLCanvasElement | null>(null);
  const webglRef = useRef<HTMLCanvasElement | null>(null);
  const dataRef = useRef<HTMLCanvasElement | null>(null);
  const overlayRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    const bg = bgRef.current;
    const webgl = webglRef.current;
    const data = dataRef.current;
    const overlay = overlayRef.current;
    if (!container || !bg || !webgl || !data || !overlay) return;

    const unmount = engine.mount(container, { bg, webgl, data, overlay });

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const rect = entry.target.getBoundingClientRect();
          const cssW = rect.width || entry.contentRect.width;
          const cssH = rect.height || entry.contentRect.height;
          if (cssW <= 0 || cssH <= 0) continue;

          // Use exact browser-reported physical device pixels when available (zero compositor resampling blur!)
          const dpBox = (entry as ResizeObserverEntry & {
            devicePixelContentBoxSize?: ReadonlyArray<{ inlineSize: number; blockSize: number }>;
          }).devicePixelContentBoxSize;

          if (dpBox && dpBox.length > 0 && dpBox[0].inlineSize > 0 && dpBox[0].blockSize > 0) {
            engine.resize(cssW, cssH, undefined, {
              width: dpBox[0].inlineSize,
              height: dpBox[0].blockSize,
            });
          } else {
            engine.resize(cssW, cssH);
          }
        }
      });
      try {
        ro.observe(container, { box: 'device-pixel-content-box' });
      } catch {
        ro.observe(container);
      }
    }

    // Track browser zoom & monitor DPI changes so charts stay razor-sharp
    let dprMql: MediaQueryList | null = null;
    let onDprChange: (() => void) | null = null;
    const watchDpr = () => {
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
      if (dprMql && onDprChange) {
        dprMql.removeEventListener('change', onDprChange);
      }
      dprMql = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
      onDprChange = () => {
        const rect = container.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          engine.resize(rect.width, rect.height, Math.min(window.devicePixelRatio || 1, 4));
        }
        watchDpr();
      };
      dprMql.addEventListener('change', onDprChange);
    };
    watchDpr();

    return () => {
      if (dprMql && onDprChange) {
        dprMql.removeEventListener('change', onDprChange);
      }
      ro?.disconnect();
      unmount();
    };
  }, [engine]);

  useEffect(() => {
    if (!onPlotClick) return;
    return engine.onPlotClick(onPlotClick);
  }, [engine, onPlotClick]);

  useEffect(() => {
    if (!onContextMenu) return;
    return engine.onContextMenu(onContextMenu);
  }, [engine, onContextMenu]);

  const theme = useChartTheme();

  return (
    <div
      ref={containerRef}
      role="figure"
      tabIndex={0}
      aria-label={ariaLabel ?? engine.getConfig().title ?? 'Interactive data visualization'}
      className={className}
      style={{
        position: 'relative',
        width,
        height,
        overflow: 'hidden',
        userSelect: 'none',
        touchAction: 'none',
        outlineOffset: 2,
        background: theme.background,
        fontFamily: theme.fontFamily,
        ...style,
      }}
    >
      <canvas ref={bgRef} style={LAYER_STYLE} />
      <canvas ref={webglRef} style={LAYER_STYLE} />
      <canvas ref={dataRef} style={LAYER_STYLE} />
      <canvas ref={overlayRef} style={LAYER_STYLE} />
      {/* Overlay layer for React Tooltips, CustomAnnotations, and declarative registration children */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          overflow: 'hidden',
        }}
      >
        {children}
      </div>
    </div>
  );
}

export interface ChartProps extends ChartConfig {
  width?: number | string;
  height?: number | string;
  className?: string;
  style?: React.CSSProperties;
  ariaLabel?: string;
  syncGroup?: ChartSyncGroup | null;
  onPlotClick?: (event: PlotClickEvent) => void;
  onContextMenu?: (event: PlotContextMenuEvent) => void;
  engineRef?: React.Ref<ChartEngine | null>;
  children?: React.ReactNode;
}

function EngineRefBridge({ engineRef }: { engineRef?: React.Ref<ChartEngine | null> }) {
  const engine = useChartEngine();
  useImperativeHandle(engineRef, () => engine, [engine]);
  return null;
}

/**
 * Primary all-in-one Slate Chart component.
 * Supports BOTH direct `series={...}` config (for 1 to 50,000+ series with zero React fiber overhead)
 * AND declarative JSX children (<LineSeries />, <BarSeries />, <Tooltip />, <ReferenceLine />, etc.).
 */
export function Chart({
  width = '100%',
  height = 380,
  className,
  style,
  ariaLabel,
  syncGroup,
  onPlotClick,
  onContextMenu,
  engineRef,
  children,
  ...config
}: ChartProps) {
  return (
    <ChartProvider syncGroup={syncGroup} {...config}>
      {engineRef && <EngineRefBridge engineRef={engineRef} />}
      <ChartCanvas
        width={width}
        height={height}
        className={className}
        style={style}
        ariaLabel={ariaLabel}
        onPlotClick={onPlotClick}
        onContextMenu={onContextMenu}
      >
        {children}
      </ChartCanvas>
    </ChartProvider>
  );
}
