import React, { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import type { LegendSnapshot } from '../core/engine.js';
import { formatNumericValue } from '../core/math/scales.js';
import type { HoverState } from '../core/types.js';
import { useChartEngine } from './context.js';
import { useChartTheme, useLegend } from './hooks.js';

export type LegendItemData = LegendSnapshot['items'][number];

export interface LegendItemRenderContext {
  item: LegendItemData;
  toggle: () => void;
  solo: () => void;
  highlight: (active: boolean) => void;
  hoverValue?: string;
}

export interface LegendProps {
  orientation?: 'horizontal' | 'vertical';
  /** Enable search filter box (auto-enabled when series > virtualizeThreshold) */
  searchable?: boolean;
  /** Enable virtualized list rendering above this count (default 40) */
  virtualizeThreshold?: number;
  /** Max height in px for vertical/virtualized legend */
  maxHeight?: number;
  /** Row height in px when virtualized */
  itemHeight?: number;
  /** Show quick actions (Show All / Clear Solo) */
  showActions?: boolean;
  /** Show point counts next to series names */
  showCounts?: boolean;
  /** Live-sync hovered series values inside the legend (like Grafana / Datadog) */
  showHoverValues?: boolean;
  /** Override swatch geometry ('auto' uses line/circle/square per series type) */
  swatchShape?: 'auto' | 'line' | 'square' | 'circle';
  /** Arrange non-virtualized items in an N-column CSS grid */
  columns?: number;
  /** Custom render function for each legend item */
  renderItem?: (ctx: LegendItemRenderContext) => React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

function LegendMark({
  color,
  type,
  swatchShape = 'auto',
}: {
  color: string;
  type: LegendItemData['type'];
  swatchShape?: 'auto' | 'line' | 'square' | 'circle';
}) {
  const effective = swatchShape === 'auto' ? (type === 'line' ? 'line' : type === 'scatter' ? 'circle' : 'square') : swatchShape;
  if (effective === 'line') {
    return (
      <span
        style={{
          width: 13,
          height: 2,
          background: color,
          display: 'inline-block',
          flexShrink: 0,
        }}
      />
    );
  }
  if (effective === 'circle') {
    return (
      <span
        style={{
          width: 7,
          height: 7,
          borderRadius: 99,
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
        width: 8,
        height: 8,
        background: color,
        display: 'inline-block',
        flexShrink: 0,
      }}
    />
  );
}

/**
 * Editorial, interactive Legend component with Bertin-faithful mark swatches:
 * - Click to toggle visibility
 * - Double-click or Alt+Click to solo/isolate a series
 * - Hover to emphasize series (dims other series instantaneously even at 10k+ series)
 * - Automatic search & virtual scrolling when series count is large
 */
export function Legend({
  orientation = 'horizontal',
  searchable,
  virtualizeThreshold = 40,
  maxHeight = 260,
  itemHeight = 26,
  showActions = true,
  showCounts = false,
  showHoverValues = false,
  swatchShape = 'auto',
  columns,
  renderItem,
  className,
  style,
}: LegendProps) {
  const engine = useChartEngine();
  const theme = useChartTheme();
  const legend = useLegend();
  const [query, setQuery] = useState('');
  const [scrollTop, setScrollTop] = useState(0);
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const clickTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const subscribeHoverIfEnabled = useCallback(
    (cb: () => void) => (showHoverValues ? engine.subscribe('hover', cb) : () => {}),
    [engine, showHoverValues]
  );
  const noopHoverRef = useRef<HoverState>({
    active: false,
    pointer: null,
    dataCoords: null,
    nearest: null,
    items: [],
    totalMatched: 0,
    pinned: false,
  });
  const getHoverIfEnabled = useCallback(
    () => (showHoverValues ? engine.getHoverSnapshot() : noopHoverRef.current),
    [engine, showHoverValues]
  );
  const hoverState = useSyncExternalStore(
    subscribeHoverIfEnabled,
    getHoverIfEnabled,
    getHoverIfEnabled
  );

  const hoverValueBySeries = useMemo(() => {
    if (!showHoverValues || !hoverState.active) return null;
    const map = new Map<string, string>();
    const compiled = engine.getCompiledDataset().series;
    const list = hoverState.items.length > 0 ? hoverState.items : hoverState.nearest ? [hoverState.nearest] : [];
    for (let i = 0; i < list.length; i++) {
      const it = list[i];
      if (map.has(it.seriesId)) continue;
      const val = it.bar ? it.bar.value : it.y;
      const ser = compiled.find((s) => s.id === it.seriesId);
      const formatted = ser?.config.valueFormatter ? ser.config.valueFormatter(val, it) : formatNumericValue(val);
      map.set(it.seriesId, formatted);
    }
    return map;
  }, [showHoverValues, hoverState, engine]);

  useEffect(() => {
    return () => {
      if (clickTimerRef.current !== null) {
        clearTimeout(clickTimerRef.current);
        clickTimerRef.current = null;
      }
    };
  }, []);

  const legendItems = useMemo(
    () => legend.items.filter((it) => it.showInLegend),
    [legend.items]
  );
  const visibleLegendCount = useMemo(
    () => legendItems.reduce((acc, it) => acc + (it.visible ? 1 : 0), 0),
    [legendItems]
  );

  const isVirtualized = legendItems.length > virtualizeThreshold;
  const showSearch = searchable ?? isVirtualized;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return legendItems;
    return legendItems.filter(
      (it) => it.name.toLowerCase().includes(q) || it.id.toLowerCase().includes(q)
    );
  }, [legendItems, query]);

  const handleItemClick = (e: React.MouseEvent, id: string) => {
    if (e.altKey || e.metaKey) {
      if (clickTimerRef.current !== null) {
        clearTimeout(clickTimerRef.current);
        clickTimerRef.current = null;
      }
      legend.solo(id);
      return;
    }
    // Disambiguate single-click toggle from double-click solo so double-clicking never fires 2 toggles + 1 solo
    if (clickTimerRef.current !== null) {
      clearTimeout(clickTimerRef.current);
      clickTimerRef.current = null;
      return;
    }
    clickTimerRef.current = setTimeout(() => {
      clickTimerRef.current = null;
      legend.toggle(id);
    }, 180);
  };

  const handleItemDoubleClick = (id: string) => {
    if (clickTimerRef.current !== null) {
      clearTimeout(clickTimerRef.current);
      clickTimerRef.current = null;
    }
    legend.solo(id);
  };

  const renderDefaultItem = (item: LegendItemData) => {
    const hoverValue = hoverValueBySeries?.get(item.id);
    const ctx: LegendItemRenderContext = {
      item,
      toggle: () => legend.toggle(item.id),
      solo: () => legend.solo(item.id),
      highlight: (active) => legend.highlight(active ? item.id : null),
      hoverValue,
    };
    if (renderItem) return renderItem(ctx);

    return (
      <button
        type="button"
        aria-pressed={item.visible}
        onClick={(e) => handleItemClick(e, item.id)}
        onDoubleClick={() => handleItemDoubleClick(item.id)}
        onMouseEnter={() => legend.highlight(item.id)}
        onMouseLeave={() => legend.highlight(null)}
        title={`${item.name} — Click to toggle, Alt+Click or Double-click to isolate`}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 7,
          padding: isVirtualized ? '2px 8px' : '3px 2px',
          marginRight: !isVirtualized && !columns && orientation === 'horizontal' ? 12 : 0,
          height: isVirtualized ? itemHeight : undefined,
          width: isVirtualized || orientation === 'vertical' || columns ? '100%' : undefined,
          borderRadius: 0,
          border: 'none',
          borderBottom: item.solo
            ? `2px solid ${item.color}`
            : item.highlighted
            ? `1px solid ${theme.text}`
            : '1px solid transparent',
          background: isVirtualized && item.highlighted ? theme.gridLine : 'transparent',
          color: item.visible ? theme.text : theme.textMuted,
          opacity: item.visible ? 1 : 0.4,
          cursor: 'pointer',
          fontSize: 11.5,
          fontWeight: item.solo || item.highlighted ? 600 : 400,
          fontFamily: theme.fontFamily,
          textAlign: 'left',
          textDecoration: item.visible ? 'none' : 'line-through',
          transition: 'opacity 100ms ease',
        }}
      >
        <LegendMark color={item.color} type={item.type} swatchShape={swatchShape} />
        <span
          style={{
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            flex: 1,
          }}
        >
          {item.name}
        </span>
        {hoverValue !== undefined && (
          <span
            style={{
              fontSize: 11,
              fontWeight: 600,
              color: theme.text,
              fontFamily: theme.monoFontFamily,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {hoverValue}
          </span>
        )}
        {item.solo && (
          <span
            style={{
              fontSize: 9,
              fontWeight: 700,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              padding: '1px 4px',
              border: `1px solid ${item.color}`,
              color: item.color,
            }}
          >
            Solo
          </span>
        )}
        {showCounts && (
          <span
            style={{
              fontSize: 10.5,
              color: theme.textMuted,
              fontFamily: theme.monoFontFamily,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {item.pointCount.toLocaleString()}
          </span>
        )}
      </button>
    );
  };

  if (legendItems.length === 0) return null;

  const overscan = 6;
  const totalHeight = filtered.length * itemHeight;
  const startIdx = isVirtualized ? Math.max(0, Math.floor(scrollTop / itemHeight) - overscan) : 0;
  const visibleRows = isVirtualized ? Math.ceil(maxHeight / itemHeight) + overscan * 2 : filtered.length;
  const endIdx = Math.min(filtered.length, startIdx + visibleRows);

  return (
    <div
      data-slate-interactive="true"
      className={className}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
        color: theme.text,
        fontFamily: theme.fontFamily,
        pointerEvents: 'auto',
        ...style,
      }}
    >
      {(showSearch || (showActions && (legend.hiddenIds.size > 0 || legend.soloSeriesId !== null || isVirtualized))) && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {showSearch && (
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setScrollTop(0);
                if (scrollerRef.current) scrollerRef.current.scrollTop = 0;
              }}
              placeholder={`Filter ${legendItems.length.toLocaleString()} series…`}
              style={{
                flex: 1,
                minWidth: 140,
                padding: '5px 8px',
                borderRadius: 0,
                border: 'none',
                borderBottom: `1px solid ${theme.axisLine}`,
                background: 'transparent',
                color: theme.text,
                fontFamily: theme.monoFontFamily,
                fontSize: 11.5,
                outlineOffset: -2,
              }}
            />
          )}
          {showActions && (legend.hiddenIds.size > 0 || legend.soloSeriesId !== null) && (
            <button
              type="button"
              onClick={legend.showAll}
              style={{
                padding: '3px 8px',
                borderRadius: 0,
                border: `1px solid ${theme.axisLine}`,
                background: 'transparent',
                color: theme.text,
                fontSize: 10.5,
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Show All ({visibleLegendCount}/{legendItems.length})
            </button>
          )}
          {isVirtualized && (
            <span
              style={{
                fontSize: 10.5,
                color: theme.textMuted,
                fontFamily: theme.monoFontFamily,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {filtered.length.toLocaleString()} matched
            </span>
          )}
        </div>
      )}

      {isVirtualized ? (
        <div
          ref={scrollerRef}
          onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
          style={{
            maxHeight,
            height: Math.min(maxHeight, Math.max(itemHeight * 2, totalHeight)),
            overflowY: 'auto',
            position: 'relative',
            borderTop: `1px solid ${theme.gridLine}`,
            borderBottom: `1px solid ${theme.gridLine}`,
            background: theme.plotBackground,
          }}
        >
          <div style={{ height: totalHeight, position: 'relative' }}>
            {filtered.slice(startIdx, endIdx).map((item, offsetIdx) => {
              const rowIdx = startIdx + offsetIdx;
              return (
                <div
                  key={item.id}
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    top: rowIdx * itemHeight,
                    height: itemHeight,
                  }}
                >
                  {renderDefaultItem(item)}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div
          style={
            columns && columns > 1
              ? {
                  display: 'grid',
                  gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
                  gap: '4px 14px',
                  maxHeight: orientation === 'vertical' ? maxHeight : undefined,
                  overflowY: orientation === 'vertical' ? 'auto' : undefined,
                }
              : {
                  display: 'flex',
                  flexDirection: orientation === 'vertical' ? 'column' : 'row',
                  flexWrap: orientation === 'vertical' ? 'nowrap' : 'wrap',
                  gap: orientation === 'vertical' ? 2 : 4,
                  maxHeight: orientation === 'vertical' ? maxHeight : undefined,
                  overflowY: orientation === 'vertical' ? 'auto' : undefined,
                }
          }
        >
          {filtered.map((item) => (
            <React.Fragment key={item.id}>{renderDefaultItem(item)}</React.Fragment>
          ))}
        </div>
      )}
    </div>
  );
}

export interface ColorScaleLegendProps {
  title?: string;
  minLabel: string;
  maxLabel: string;
  midLabel?: string;
  colors: readonly string[];
  width?: number;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Editorial continuous color-key ramp with sharp geometry and tabular labels.
 */
export function ColorScaleLegend({
  title,
  minLabel,
  maxLabel,
  midLabel,
  colors,
  width = 200,
  className,
  style,
}: ColorScaleLegendProps) {
  const theme = useChartTheme();
  const gradient = `linear-gradient(90deg, ${colors.join(', ')})`;

  return (
    <div
      className={className}
      style={{
        display: 'inline-flex',
        flexDirection: 'column',
        gap: 4,
        width,
        color: theme.text,
        fontFamily: theme.fontFamily,
        fontSize: 10.5,
        ...style,
      }}
    >
      {title && (
        <span
          style={{
            fontWeight: 600,
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
            fontSize: 9.5,
            color: theme.textMuted,
          }}
        >
          {title}
        </span>
      )}
      <div style={{ height: 7, borderRadius: 0, background: gradient }} />
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          color: theme.textMuted,
          fontFamily: theme.monoFontFamily,
          fontVariantNumeric: 'tabular-nums',
          fontSize: 10,
        }}
      >
        <span>{minLabel}</span>
        {midLabel && <span>{midLabel}</span>}
        <span>{maxLabel}</span>
      </div>
    </div>
  );
}
