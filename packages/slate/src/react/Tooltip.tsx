import React, { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { formatNumericValue } from '../core/math/scales.js';
import type { HoverItem, HoverState } from '../core/types.js';
import { useChartEngine } from './context.js';
import { useChartTheme, useHover } from './hooks.js';

export interface TooltipRenderContext extends HoverState {
  pin: () => void;
  unpin: () => void;
  togglePin: () => void;
  clear: () => void;
  formatX: (value: number) => string;
  formatY: (value: number) => string;
  formatYRight: (value: number) => string;
}

export interface TooltipProps {
  /** Custom React renderer — may include interactive buttons, forms, and Slate hooks */
  render?: (context: TooltipRenderContext) => React.ReactNode;
  /** Allow hovering & clicking inside the tooltip without dismissing or panning the chart */
  interactive?: boolean;
  /** Click a data point to pin/unpin the tooltip in place */
  pinnable?: boolean;
  /** Pixel offset from cursor / datum */
  offset?: number;
  /** Max items shown in the default tooltip list */
  maxItems?: number;
  /** Preferred tooltip placement relative to the hovered datum (default 'auto') */
  placement?: 'auto' | 'top' | 'bottom' | 'left' | 'right';
  /** Format Y values in the default tooltip */
  valueFormatter?: (value: number, item: HoverItem) => string;
  /** Format the header X value in the default tooltip */
  xFormatter?: (value: number, item: HoverItem) => string;
  /** Display a computed Total row when hovering stacked series or multi-item crosshairs */
  showTotal?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

function SeriesSwatch({
  color,
  type,
  shape,
}: {
  color: string;
  type: HoverItem['seriesType'];
  shape?: HoverItem['shape'];
}) {
  if (shape === 'diamond') {
    return (
      <span
        style={{
          width: 7,
          height: 7,
          background: color,
          transform: 'rotate(45deg)',
          display: 'inline-block',
          flexShrink: 0,
        }}
      />
    );
  }
  if (shape === 'circle' || (type === 'scatter' && !shape)) {
    return (
      <span
        style={{
          width: 7,
          height: 7,
          borderRadius: '50%',
          background: color,
          display: 'inline-block',
          flexShrink: 0,
        }}
      />
    );
  }
  if (type === 'line') {
    return (
      <span
        style={{
          width: 11,
          height: 2,
          background: color,
          display: 'inline-block',
          flexShrink: 0,
        }}
      />
    );
  }
  return (
    <span
      style={{
        width: 7,
        height: 7,
        background: color,
        display: 'inline-block',
        flexShrink: 0,
      }}
    />
  );
}

function DefaultTooltipContent({
  ctx,
  maxItems,
  theme,
  formatItemValue,
  formatHeaderX,
  showTotal,
}: {
  ctx: TooltipRenderContext;
  maxItems: number;
  theme: ReturnType<ReturnType<typeof useChartEngine>['getTheme']>;
  formatItemValue: (item: HoverItem) => string;
  formatHeaderX: (item: HoverItem) => string;
  showTotal: boolean;
}) {
  const primary = ctx.nearest;
  if (!primary) return null;

  const numStyle: React.CSSProperties = {
    textAlign: 'right',
    fontFamily: theme.monoFontFamily,
    fontVariantNumeric: 'tabular-nums',
  };

  // Box plot outlier or full 5-number summary view
  if (primary.seriesType === 'boxplot' && primary.box) {
    const b = primary.box;
    return (
      <div style={{ minWidth: 192 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            marginBottom: 6,
            paddingBottom: 5,
            borderBottom: `1px solid ${theme.gridLine}`,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 600, fontSize: 12 }}>
            <SeriesSwatch color={primary.color} type={primary.seriesType} />
            <span>{primary.xLabel ?? primary.seriesName}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {primary.outlier && (
              <span
                style={{
                  fontSize: 9.5,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  padding: '1px 5px',
                  border: '1px solid #c83e32',
                  color: '#c83e32',
                  fontWeight: 700,
                }}
              >
                Outlier
              </span>
            )}
            {ctx.pinned && (
              <button
                type="button"
                aria-label="Unpin tooltip"
                onClick={ctx.unpin}
                style={{
                  border: 'none',
                  background: 'transparent',
                  color: theme.textMuted,
                  cursor: 'pointer',
                  fontSize: 11,
                  padding: 0,
                }}
              >
                ✕
              </button>
            )}
          </div>
        </div>
        {primary.outlier ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '3px 14px', fontSize: 11 }}>
            <span style={{ color: theme.textMuted }}>Value</span>
            <strong style={numStyle}>{formatNumericValue(primary.outlier.value)}</strong>
            <span style={{ color: theme.textMuted }}>Sample #</span>
            <span style={numStyle}>{primary.outlier.index}</span>
            <span style={{ color: theme.textMuted }}>Group Median</span>
            <span style={numStyle}>{formatNumericValue(b.median)}</span>
            <span style={{ color: theme.textMuted }}>IQR</span>
            <span style={numStyle}>{formatNumericValue(b.iqr)}</span>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '3px 16px', fontSize: 11 }}>
            <span style={{ color: theme.textMuted }}>Max / Whisker Hi</span>
            <span style={numStyle}>
              {formatNumericValue(b.max)} / {formatNumericValue(b.whiskerHigh)}
            </span>
            <span style={{ color: theme.textMuted }}>Q3 (75%)</span>
            <span style={numStyle}>{formatNumericValue(b.q3)}</span>
            <span style={{ color: theme.textMuted }}>Median</span>
            <strong style={numStyle}>{formatNumericValue(b.median)}</strong>
            <span style={{ color: theme.textMuted }}>Mean</span>
            <span style={numStyle}>{formatNumericValue(b.mean)}</span>
            <span style={{ color: theme.textMuted }}>Q1 (25%)</span>
            <span style={numStyle}>{formatNumericValue(b.q1)}</span>
            <span style={{ color: theme.textMuted }}>Min / Whisker Lo</span>
            <span style={numStyle}>
              {formatNumericValue(b.min)} / {formatNumericValue(b.whiskerLow)}
            </span>
            <span style={{ color: theme.textMuted }}>N / Outliers</span>
            <span style={numStyle}>
              {b.count} / {b.outliers.length}
            </span>
          </div>
        )}
      </div>
    );
  }

  // Histogram / Stacked Histogram bin view
  if (primary.seriesType === 'histogram' && primary.bin) {
    const shown = ctx.items.slice(0, maxItems);
    return (
      <div style={{ minWidth: 192 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            fontWeight: 600,
            marginBottom: 6,
            paddingBottom: 5,
            borderBottom: `1px solid ${theme.gridLine}`,
            fontSize: 10.5,
            letterSpacing: '0.04em',
            textTransform: 'uppercase',
            color: theme.textMuted,
            fontFamily: theme.monoFontFamily,
          }}
        >
          <span>Bin {primary.xLabel}</span>
          {ctx.pinned && (
            <button
              type="button"
              aria-label="Unpin tooltip"
              onClick={ctx.unpin}
              style={{
                border: 'none',
                background: 'transparent',
                color: theme.textMuted,
                cursor: 'pointer',
                fontSize: 11,
                padding: 0,
              }}
            >
              ✕
            </button>
          )}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {shown.map((item) => (
            <div
              key={`${item.seriesId}-${item.index}`}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 14,
                fontSize: 11.5,
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <SeriesSwatch color={item.color} type={item.seriesType} />
                <span>{item.seriesName}</span>
              </span>
              <span style={{ ...numStyle, fontWeight: 600 }}>
                {item.bin
                  ? `${item.bin.count} (${(item.bin.probability * 100).toFixed(1)}%)`
                  : formatNumericValue(item.y)}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // General Line / Area / Scatter / Bar / Stacked Bar view
  const shown: HoverItem[] = ctx.items.length > 0 ? ctx.items.slice(0, maxItems) : [primary];
  const header = formatHeaderX(primary);
  const totalValue =
    showTotal && shown.length > 1
      ? shown.reduce((acc, it) => acc + (it.bar ? it.bar.value : Number.isFinite(it.y) ? it.y : 0), 0)
      : null;

  return (
    <div style={{ minWidth: 170 }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          marginBottom: 6,
          paddingBottom: 5,
          borderBottom: `1px solid ${theme.gridLine}`,
          fontSize: 10.5,
          letterSpacing: '0.03em',
          color: theme.textMuted,
        }}
      >
        <span style={{ fontFamily: theme.monoFontFamily, fontWeight: 600 }}>{header}</span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {primary.clamped && (
            <span
              style={{
                fontSize: 9,
                letterSpacing: '0.07em',
                textTransform: 'uppercase',
                padding: '1px 5px',
                border: `1px solid ${primary.color}`,
                color: primary.color,
                fontFamily: theme.monoFontFamily,
                fontWeight: 700,
              }}
            >
              ↗ Off-scale
            </span>
          )}
          {ctx.pinned && (
            <button
              type="button"
              onClick={ctx.unpin}
              style={{
                border: 'none',
                background: 'transparent',
                color: theme.textMuted,
                cursor: 'pointer',
                fontSize: 11,
                padding: 0,
              }}
            >
              ✕
            </button>
          )}
        </span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        {shown.map((item) => (
          <div
            key={`${item.seriesId}-${item.index}`}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 16,
              fontSize: 11.5,
            }}
          >
            <span
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 7,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                maxWidth: 185,
              }}
            >
              <SeriesSwatch color={item.color} type={item.seriesType} shape={item.shape} />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.seriesName}</span>
            </span>
            <span style={{ ...numStyle, fontWeight: 600, flexShrink: 0 }}>
              {formatItemValue(item)}
            </span>
          </div>
        ))}
        {totalValue !== null && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 16,
              marginTop: 3,
              paddingTop: 5,
              borderTop: `1px solid ${theme.gridLine}`,
              fontSize: 11.5,
              fontWeight: 700,
            }}
          >
            <span style={{ color: theme.textMuted, textTransform: 'uppercase', fontSize: 10, letterSpacing: '0.06em' }}>
              Total
            </span>
            <span style={numStyle}>{formatNumericValue(totalValue)}</span>
          </div>
        )}
        {ctx.totalMatched > shown.length && (
          <div
            style={{
              fontSize: 10,
              color: theme.textMuted,
              marginTop: 3,
              paddingTop: 4,
              borderTop: `1px solid ${theme.gridLine}`,
              fontFamily: theme.monoFontFamily,
            }}
          >
            +{(ctx.totalMatched - shown.length).toLocaleString()} additional series
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Interactive, collision-aware editorial React Tooltip component.
 * Sharp architectural geometry, tabular numeric typography, zero glassmorphism bloat.
 * Subscribes ONLY to hover updates — moving the cursor never re-renders the rest of the chart.
 */
export function Tooltip({
  render,
  interactive = false,
  pinnable = false,
  offset = 14,
  maxItems = 8,
  placement = 'auto',
  valueFormatter,
  xFormatter,
  showTotal = false,
  className,
  style,
}: TooltipProps) {
  const engine = useChartEngine();
  const theme = useChartTheme();
  const hover = useHover();
  const tipRef = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState({ w: 200, h: 80 });

  // Only subscribe to layout/viewport updates while tooltip is actively displayed (zero re-renders during pan/zoom when hidden!)
  const subscribeLayoutWhenActive = useCallback(
    (cb: () => void) => {
      if (!hover.active) return () => {};
      const u1 = engine.subscribe('layout', cb);
      const u2 = engine.subscribe('viewport', cb);
      return () => {
        u1();
        u2();
      };
    },
    [engine, hover.active]
  );
  const viewport = useSyncExternalStore(
    subscribeLayoutWhenActive,
    engine.getViewportSnapshot,
    engine.getViewportSnapshot
  );

  // Click-to-pin support
  useEffect(() => {
    if (!pinnable) return;
    return engine.onPlotClick((evt) => {
      if (hover.pinned) {
        engine.unpinTooltip();
      } else if (evt.nearest) {
        engine.updateHoverAtPixel(evt.pointer.x, evt.pointer.y);
        engine.pinTooltip();
      }
    });
  }, [engine, pinnable, hover.pinned]);

  useLayoutEffect(() => {
    if (!tipRef.current || !hover.active) return;
    const rect = tipRef.current.getBoundingClientRect();
    if (Math.abs(rect.width - size.w) > 2 || Math.abs(rect.height - size.h) > 2) {
      setSize({ w: rect.width, h: rect.height });
    }
  }, [hover.active, hover.nearest, hover.items, hover.pinned, size.w, size.h]);

  if (!hover.active || (!hover.nearest && !render)) {
    return null;
  }

  const anchorX = hover.nearest ? hover.nearest.pixelX : hover.pointer?.x ?? 0;
  const anchorY = hover.nearest ? hover.nearest.pixelY : hover.pointer?.y ?? 0;

  // Collision-aware placement inside chart container
  const pad = 8;
  let left = anchorX + offset;
  let top = anchorY - size.h * 0.5;

  if (placement === 'top') {
    left = anchorX - size.w * 0.5;
    top = anchorY - size.h - offset;
    if (top < pad) top = anchorY + offset;
  } else if (placement === 'bottom') {
    left = anchorX - size.w * 0.5;
    top = anchorY + offset;
    if (top + size.h > viewport.height - pad) top = anchorY - size.h - offset;
  } else if (placement === 'left') {
    left = anchorX - size.w - offset;
    if (left < pad) left = anchorX + offset;
  } else if (placement === 'right' || placement === 'auto') {
    left = anchorX + offset;
    if (left + size.w > viewport.width - pad) {
      left = anchorX - size.w - offset;
    }
  }
  left = Math.max(pad, Math.min(viewport.width - size.w - pad, left));
  top = Math.max(pad, Math.min(viewport.height - size.h - pad, top));

  const scales = engine.getScales();
  const axesCfg = engine.getAxesConfig();
  const compiledSeries = engine.getCompiledDataset().series;

  const formatX = (v: number) =>
    axesCfg.x?.tooltipFormat
      ? axesCfg.x.tooltipFormat(v)
      : axesCfg.x?.tickFormat
      ? axesCfg.x.tickFormat(v, 0)
      : scales.x.format(v);

  const formatY = (v: number) =>
    axesCfg.y?.tooltipFormat
      ? axesCfg.y.tooltipFormat(v)
      : axesCfg.y?.tickFormat
      ? axesCfg.y.tickFormat(v, 0)
      : scales.y.format(v);

  const formatYRight = (v: number) =>
    axesCfg.yRight?.tooltipFormat
      ? axesCfg.yRight.tooltipFormat(v)
      : axesCfg.yRight?.tickFormat
      ? axesCfg.yRight.tickFormat(v, 0)
      : scales.yRight
      ? scales.yRight.format(v)
      : formatNumericValue(v);

  const formatHeaderX = (item: HoverItem) => {
    if (xFormatter) return xFormatter(item.x, item);
    return item.xLabel ?? formatX(item.x);
  };

  const formatItemValue = (item: HoverItem) => {
    const rawVal = item.bar ? item.bar.value : item.y;
    if (valueFormatter) {
      const base = valueFormatter(rawVal, item);
      return item.bar?.percent !== undefined ? `${base} (${item.bar.percent.toFixed(1)}%)` : base;
    }
    const ser = compiledSeries.find((s) => s.id === item.seriesId);
    if (ser?.config.valueFormatter) {
      const base = ser.config.valueFormatter(rawVal, item);
      return item.bar?.percent !== undefined ? `${base} (${item.bar.percent.toFixed(1)}%)` : base;
    }
    const axisCfg = ser?.yAxisId === 'right' ? axesCfg.yRight : axesCfg.y;
    const base = axisCfg?.tooltipFormat
      ? axisCfg.tooltipFormat(rawVal)
      : axisCfg?.tickFormat && !ser?.isPercentStacked
      ? axisCfg.tickFormat(rawVal, 0)
      : formatNumericValue(rawVal);
    return item.bar?.percent !== undefined ? `${base} (${item.bar.percent.toFixed(1)}%)` : base;
  };

  const ctx: TooltipRenderContext = {
    ...hover,
    formatX,
    formatY,
    formatYRight,
  };

  const content = render ? (
    render(ctx)
  ) : (
    <DefaultTooltipContent
      ctx={ctx}
      maxItems={maxItems}
      theme={theme}
      formatItemValue={formatItemValue}
      formatHeaderX={formatHeaderX}
      showTotal={showTotal}
    />
  );
  if (content === null || content === undefined) return null;

  const allowPointer = interactive || hover.pinned;

  return (
    <div
      ref={tipRef}
      data-slate-interactive={allowPointer ? 'true' : undefined}
      className={className}
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        transform: `translate3d(${Math.round(left)}px, ${Math.round(top)}px, 0)`,
        pointerEvents: allowPointer ? 'auto' : 'none',
        zIndex: 30,
        background: theme.tooltipBackground,
        color: theme.tooltipText,
        border: `1px solid ${hover.pinned ? theme.selectionStroke : theme.tooltipBorder}`,
        borderRadius: theme.tooltipRadius ?? 0,
        padding: '8px 11px',
        boxShadow: theme.tooltipShadow,
        fontFamily: theme.fontFamily,
        fontSize: 12,
        lineHeight: 1.38,
        fontVariantNumeric: 'tabular-nums',
        transition: hover.pinned ? 'none' : 'transform 35ms linear',
        ...style,
      }}
    >
      {content}
    </div>
  );
}
