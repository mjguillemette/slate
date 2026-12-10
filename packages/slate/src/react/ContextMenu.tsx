import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { ChartEngine, PlotContextMenuEvent } from '../core/engine.js';
import { roundForAxisDomain } from '../core/math/scales.js';
import type { ExportImageOptions, InteractionMode } from '../core/types.js';
import { useChartEngine } from './context.js';
import { useChartTheme } from './hooks.js';

export interface ContextMenuContext {
  event: PlotContextMenuEvent;
  engine: ChartEngine;
  isZoomed: boolean;
  canUndo: boolean;
  canRedo: boolean;
  interactionMode: InteractionMode;
  formattedX: string;
  formattedY: string;
  close: () => void;
}

export interface ContextMenuItem {
  id: string;
  label?: string;
  /** Subtle right-aligned keyboard hint or format badge */
  hint?: string;
  /** Optional series color swatch rendered before label */
  swatchColor?: string;
  /** Render a horizontal divider line */
  separator?: boolean;
  disabled?: boolean;
  danger?: boolean;
  checked?: boolean;
  onSelect?: (ctx: ContextMenuContext) => void;
}

export interface ContextMenuProps {
  /** Enable or disable right-click menu handling (default true) */
  enabled?: boolean;
  /** Custom menu items appended to defaults (or used alone when showDefaults is false) */
  items?: readonly ContextMenuItem[];
  /** Dynamic builder receiving the right-click context and Slate's built-in defaults */
  getItems?: (ctx: ContextMenuContext, defaults: ContextMenuItem[]) => ContextMenuItem[];
  /** Include Slate's built-in contextual actions (default true) */
  showDefaults?: boolean;
  /** Include "Copy Point / Coordinates" action (default true) */
  allowCopyValue?: boolean;
  /** Include Solo / Hide hovered series & Show All actions (default true) */
  allowSeriesActions?: boolean;
  /** Include quick "Add Horizontal/Vertical Reference Line Here" actions (default true) */
  allowAnnotations?: boolean;
  /** Include zoom, interaction mode, and undo/redo actions (default true) */
  allowNavigation?: boolean;
  /** Include Copy PNG, Export PNG, Export SVG, and Export CSV actions (default true) */
  allowExport?: boolean;
  /** Base filename for exported PNG/SVG/CSV files (default 'slate-chart') */
  exportFilename?: string;
  exportOptions?: ExportImageOptions;
  onOpen?: (ctx: ContextMenuContext) => void;
  onClose?: () => void;
  className?: string;
  style?: React.CSSProperties;
}

function formatAxisReadout(
  engine: ChartEngine,
  axisSlot: 'x' | 'y',
  value: number,
  xLabel?: string
): string {
  if (axisSlot === 'x' && xLabel) return xLabel;
  const axes = engine.getAxesConfig();
  const scales = engine.getScales();
  const axisCfg = axisSlot === 'x' ? axes.x : axes.y;
  const scale = axisSlot === 'x' ? scales.x : scales.y;
  const cleanVal =
    scale.type === 'time' || scale.type === 'band'
      ? value
      : roundForAxisDomain(value, scale.domain);
  if (axisCfg?.tooltipFormat) return axisCfg.tooltipFormat(cleanVal);
  if (axisCfg?.tickFormat) return axisCfg.tickFormat(cleanVal, 0);
  return scale.format(cleanVal);
}

async function copyTextSafe(text: string): Promise<void> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {
      // fall through to textarea fallback
    }
  }
  if (typeof document !== 'undefined') {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
    } catch {
      // ignore
    }
    document.body.removeChild(ta);
  }
}

/**
 * Declarative Swiss-editorial right-click context menu for Slate charts.
 * Drop `<ContextMenu />` inside `<Chart>` or `<ChartCanvas>` for built-in point copy,
 * series solo/hide, cursor reference lines, zoom/mode controls, and PNG/SVG/CSV export —
 * or customize/replace items dynamically via `items` and `getItems(ctx, defaults)`.
 */
export function ContextMenu({
  enabled = true,
  items,
  getItems,
  showDefaults = true,
  allowCopyValue = true,
  allowSeriesActions = true,
  allowAnnotations = true,
  allowNavigation = true,
  allowExport = true,
  exportFilename = 'slate-chart',
  exportOptions,
  onOpen,
  onClose,
  className,
  style,
}: ContextMenuProps) {
  const engine = useChartEngine();
  const theme = useChartTheme();
  const [menuEvent, setMenuEvent] = useState<PlotContextMenuEvent | null>(null);
  const [pos, setPos] = useState<{ left: number; top: number }>({ left: 0, top: 0 });
  const [activeIdx, setActiveIdx] = useState<number>(-1);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const callbacksRef = useRef({ onOpen, onClose, items, getItems });
  callbacksRef.current = { onOpen, onClose, items, getItems };

  const close = useCallback(() => {
    setMenuEvent((prev) => {
      if (prev !== null) callbacksRef.current.onClose?.();
      return null;
    });
    setActiveIdx(-1);
  }, []);

  const buildContext = useCallback(
    (ev: PlotContextMenuEvent): ContextMenuContext => {
      const vp = engine.getViewportSnapshot();
      const hist = engine.getHistorySnapshot();
      const nearest = ev.nearest;
      const xVal = nearest ? nearest.x : ev.dataCoords.x;
      const yVal = nearest ? nearest.y : ev.dataCoords.y;
      return {
        event: ev,
        engine,
        isZoomed: vp.isZoomed,
        canUndo: hist.canUndo,
        canRedo: hist.canRedo,
        interactionMode: vp.interactionMode,
        formattedX: formatAxisReadout(engine, 'x', xVal, nearest?.xLabel),
        formattedY: formatAxisReadout(engine, 'y', yVal),
        close,
      };
    },
    [engine, close]
  );

  useEffect(() => {
    if (!enabled) {
      close();
      return;
    }
    return engine.onContextMenu((ev) => {
      // Dismiss any unpinned hover tooltip so the context menu stands cleanly on its own
      if (!engine.getHoverSnapshot().pinned) {
        engine.clearHover();
      }
      setPos({ left: ev.clientX, top: ev.clientY });
      setMenuEvent(ev);
      setActiveIdx(-1);
      callbacksRef.current.onOpen?.(buildContext(ev));
    });
  }, [engine, enabled, close, buildContext]);

  // Clamp menu cleanly inside viewport bounds once rendered
  useLayoutEffect(() => {
    if (!menuEvent || !menuRef.current) return;
    const rect = menuRef.current.getBoundingClientRect();
    const pad = 8;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let left = menuEvent.clientX;
    let top = menuEvent.clientY;
    if (left + rect.width + pad > vw) {
      left = Math.max(pad, menuEvent.clientX - rect.width);
    }
    if (top + rect.height + pad > vh) {
      top = Math.max(pad, menuEvent.clientY - rect.height);
    }
    setPos({ left, top });
  }, [menuEvent]);

  const menuCtx = menuEvent ? buildContext(menuEvent) : null;

  const resolvedItems = React.useMemo<ContextMenuItem[]>(() => {
    if (!menuCtx) return [];
    const defaults: ContextMenuItem[] = [];
    const { event, isZoomed, canUndo, canRedo, interactionMode, formattedX, formattedY } = menuCtx;
    const nearest = event.nearest;
    const legendSnap = engine.getLegendSnapshot();
    const hasHidden = legendSnap.hiddenIds.size > 0 || legendSnap.soloSeriesId !== null;

    if (showDefaults) {
      // 1. Copy point / cursor coordinates
      if (allowCopyValue && event.inPlot) {
        if (nearest) {
          defaults.push({
            id: 'copy-point',
            label: `Copy Point (${formattedX}, ${formattedY})`,
            hint: 'COPY',
            swatchColor: nearest.color,
            onSelect: () => {
              const payload = nearest.bin
                ? `${nearest.seriesName}: [${nearest.bin.x0}, ${nearest.bin.x1}] count=${nearest.bin.count}`
                : `${nearest.seriesName}: (${formattedX}, ${formattedY})`;
              void copyTextSafe(payload);
            },
          });
        } else {
          defaults.push({
            id: 'copy-coords',
            label: `Copy Coordinates (${formattedX}, ${formattedY})`,
            hint: 'COPY',
            onSelect: () => {
              void copyTextSafe(`(${formattedX}, ${formattedY})`);
            },
          });
        }
      }

      // 2. Series actions (Solo / Hide / Show All)
      if (allowSeriesActions && (nearest || hasHidden)) {
        if (defaults.length > 0) defaults.push({ id: 'sep-series', separator: true });
        if (nearest) {
          const isSolo = legendSnap.soloSeriesId === nearest.seriesId;
          defaults.push({
            id: 'solo-series',
            label: isSolo ? `Unsolo “${nearest.seriesName}”` : `Solo “${nearest.seriesName}”`,
            swatchColor: nearest.color,
            checked: isSolo,
            onSelect: () => engine.soloSeries(nearest.seriesId),
          });
          defaults.push({
            id: 'hide-series',
            label: `Hide “${nearest.seriesName}”`,
            onSelect: () => engine.setSeriesVisible(nearest.seriesId, false),
          });
        }
        if (hasHidden) {
          defaults.push({
            id: 'show-all',
            label: 'Show All Series',
            onSelect: () => engine.showAllSeries(),
          });
        }
      }

      // 3. Quick reference line annotations at cursor
      if (allowAnnotations && event.inPlot) {
        if (defaults.length > 0) defaults.push({ id: 'sep-ann', separator: true });
        const yVal = event.dataCoords.y;
        const xVal = event.dataCoords.x;
        const yLabel = formatAxisReadout(engine, 'y', yVal);
        const xLabel = formatAxisReadout(engine, 'x', xVal);
        defaults.push({
          id: 'add-ref-y',
          label: `Add Horizontal Line at ${yLabel}`,
          onSelect: () =>
            engine.addAnnotation({
              id: `ctx-ref-y-${Date.now()}`,
              type: 'line',
              axis: 'y',
              value: yVal,
              label: `Y = ${yLabel}`,
              labelPosition: 'start',
            }),
        });
        defaults.push({
          id: 'add-ref-x',
          label: `Add Vertical Line at ${xLabel}`,
          onSelect: () =>
            engine.addAnnotation({
              id: `ctx-ref-x-${Date.now()}`,
              type: 'line',
              axis: 'x',
              value: xVal,
              label: `X = ${xLabel}`,
            }),
        });
      }

      // 4. Navigation, interaction modes, and history
      if (allowNavigation) {
        if (defaults.length > 0) defaults.push({ id: 'sep-nav', separator: true });
        defaults.push({
          id: 'zoom-in',
          label: 'Zoom In',
          hint: '+',
          onSelect: () => engine.zoomIn(),
        });
        defaults.push({
          id: 'zoom-out',
          label: 'Zoom Out',
          hint: '−',
          onSelect: () => engine.zoomOut(),
        });
        defaults.push({
          id: 'reset-zoom',
          label: 'Reset Zoom',
          hint: '0',
          disabled: !isZoomed,
          onSelect: () => engine.resetZoom(),
        });
        defaults.push({ id: 'sep-mode', separator: true });
        const modes: Array<{ mode: InteractionMode; label: string }> = [
          { mode: 'pan', label: 'Mode: Pan' },
          { mode: 'brush-zoom', label: 'Mode: Zoom Box' },
          { mode: 'brush-select', label: 'Mode: Brush Select' },
        ];
        for (const m of modes) {
          defaults.push({
            id: `mode-${m.mode}`,
            label: m.label,
            checked: interactionMode === m.mode,
            onSelect: () => engine.setInteractionMode(m.mode),
          });
        }
        if (canUndo || canRedo) {
          defaults.push({ id: 'sep-hist', separator: true });
          defaults.push({
            id: 'undo',
            label: 'Undo',
            disabled: !canUndo,
            onSelect: () => engine.undo(),
          });
          defaults.push({
            id: 'redo',
            label: 'Redo',
            disabled: !canRedo,
            onSelect: () => engine.redo(),
          });
        }
      }

      // 5. Export & Clipboard
      if (allowExport) {
        if (defaults.length > 0) defaults.push({ id: 'sep-export', separator: true });
        defaults.push({
          id: 'copy-png',
          label: 'Copy Chart Image (PNG)',
          hint: '2×',
          onSelect: async () => {
            try {
              const res = await engine.exportImage({
                format: 'png',
                pixelRatio: 2,
                includeLegend: true,
                ...exportOptions,
              });
              if (res.blob && typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
                await navigator.clipboard.write([new ClipboardItem({ 'image/png': res.blob })]);
              } else {
                await engine.downloadImage(`${exportFilename}.png`, {
                  format: 'png',
                  pixelRatio: 2,
                  includeLegend: true,
                  ...exportOptions,
                });
              }
            } catch {
              await engine.downloadImage(`${exportFilename}.png`, {
                format: 'png',
                pixelRatio: 2,
                includeLegend: true,
                ...exportOptions,
              });
            }
          },
        });
        defaults.push({
          id: 'export-png',
          label: 'Download PNG (2×)',
          hint: 'PNG',
          onSelect: () =>
            void engine.downloadImage(`${exportFilename}.png`, {
              format: 'png',
              pixelRatio: 2,
              includeLegend: true,
              ...exportOptions,
            }),
        });
        defaults.push({
          id: 'export-svg',
          label: 'Download Vector SVG',
          hint: 'SVG',
          onSelect: () =>
            engine.downloadSVG(`${exportFilename}.svg`, {
              includeLegend: true,
              title: exportOptions?.title,
              subtitle: exportOptions?.subtitle,
              footer: exportOptions?.footer,
            }),
        });
        defaults.push({
          id: 'export-csv',
          label: 'Download CSV Data',
          hint: 'CSV',
          onSelect: () => engine.downloadCSV(`${exportFilename}.csv`),
        });
      }
    }

    const customList = callbacksRef.current.items ?? [];
    const merged =
      showDefaults && customList.length > 0
        ? [...defaults, { id: 'sep-custom', separator: true }, ...customList]
        : showDefaults
        ? defaults
        : [...customList];

    const finalItems = callbacksRef.current.getItems
      ? callbacksRef.current.getItems(menuCtx, merged)
      : merged;

    // Trim leading/trailing/consecutive separators cleanly
    const cleaned: ContextMenuItem[] = [];
    for (let i = 0; i < finalItems.length; i++) {
      const it = finalItems[i];
      if (it.separator) {
        if (cleaned.length === 0 || cleaned[cleaned.length - 1].separator) continue;
      }
      cleaned.push(it);
    }
    while (cleaned.length > 0 && cleaned[cleaned.length - 1].separator) {
      cleaned.pop();
    }
    return cleaned;
  }, [
    menuCtx,
    engine,
    showDefaults,
    allowCopyValue,
    allowSeriesActions,
    allowAnnotations,
    allowNavigation,
    allowExport,
    exportFilename,
    exportOptions,
  ]);

  // Dismiss on outside click, Escape, keyboard navigation, scroll, or resize
  useEffect(() => {
    if (!menuEvent) return;
    const onPointerDown = (e: PointerEvent) => {
      if (menuRef.current && menuRef.current.contains(e.target as Node)) return;
      close();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        close();
        return;
      }
      const actionable: number[] = [];
      for (let i = 0; i < resolvedItems.length; i++) {
        if (!resolvedItems[i].separator && !resolvedItems[i].disabled) actionable.push(i);
      }
      if (actionable.length === 0) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        const curPos = actionable.indexOf(activeIdx);
        setActiveIdx(actionable[(curPos + 1) % actionable.length]);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        const curPos = actionable.indexOf(activeIdx);
        setActiveIdx(actionable[curPos <= 0 ? actionable.length - 1 : curPos - 1]);
      } else if (e.key === 'Home') {
        e.preventDefault();
        setActiveIdx(actionable[0]);
      } else if (e.key === 'End') {
        e.preventDefault();
        setActiveIdx(actionable[actionable.length - 1]);
      } else if ((e.key === 'Enter' || e.key === ' ') && activeIdx >= 0 && menuCtx) {
        const target = resolvedItems[activeIdx];
        if (target && !target.disabled && !target.separator) {
          e.preventDefault();
          target.onSelect?.(menuCtx);
          close();
        }
      }
    };
    const onWindowChange = () => close();

    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('resize', onWindowChange);
    window.addEventListener('scroll', onWindowChange, true);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('resize', onWindowChange);
      window.removeEventListener('scroll', onWindowChange, true);
    };
  }, [menuEvent, resolvedItems, activeIdx, menuCtx, close]);

  if (!menuEvent || !menuCtx || resolvedItems.length === 0) return null;

  const isDarkSurface =
    theme.name === 'dark' || theme.name === 'financial' || theme.name === 'blueprint';
  const hoverBg = isDarkSurface ? 'rgba(255, 255, 255, 0.08)' : 'rgba(17, 18, 20, 0.06)';
  const dangerColor = isDarkSurface ? '#f87171' : '#c83e32';

  const menuNode = (
    <div
      ref={menuRef}
      role="menu"
      aria-label="Chart context menu"
      data-slate-interactive="true"
      onContextMenu={(e) => e.preventDefault()}
      className={className}
      style={{
        position: 'fixed',
        left: pos.left,
        top: pos.top,
        zIndex: 9999,
        minWidth: 224,
        maxWidth: 310,
        background: theme.tooltipBackground,
        color: theme.tooltipText,
        border: `1px solid ${theme.tooltipBorder}`,
        borderRadius: theme.tooltipRadius ?? 0,
        boxShadow: theme.tooltipShadow,
        fontFamily: theme.fontFamily,
        fontSize: 12,
        padding: '4px 0',
        userSelect: 'none',
        ...style,
      }}
    >
      {/* Contextual coordinate / hit header */}
      {menuCtx.event.inPlot && (
        <div
          style={{
            padding: '5px 11px 6px',
            borderBottom: `1px solid ${theme.gridLine}`,
            marginBottom: 3,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            fontSize: 10.5,
            fontFamily: theme.monoFontFamily,
            color: theme.textMuted,
          }}
        >
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {menuCtx.event.nearest ? menuCtx.event.nearest.seriesName : 'PLOT CURSOR'}
          </span>
          <span style={{ color: theme.text, fontWeight: 600, flexShrink: 0 }}>
            {menuCtx.formattedX}, {menuCtx.formattedY}
          </span>
        </div>
      )}

      {resolvedItems.map((item, idx) => {
        if (item.separator) {
          return (
            <div
              key={item.id}
              role="separator"
              style={{
                height: 1,
                background: theme.gridLine,
                margin: '4px 0',
              }}
            />
          );
        }
        const isActive = idx === activeIdx && !item.disabled;
        return (
          <button
            key={item.id}
            type="button"
            role="menuitem"
            disabled={item.disabled}
            onMouseEnter={() => setActiveIdx(item.disabled ? -1 : idx)}
            onMouseLeave={() => setActiveIdx(-1)}
            onClick={(e) => {
              e.stopPropagation();
              if (item.disabled) return;
              item.onSelect?.(menuCtx);
              close();
            }}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              padding: '6px 11px',
              background: isActive ? hoverBg : 'transparent',
              color: item.disabled
                ? theme.textMuted
                : item.danger
                ? dangerColor
                : theme.tooltipText,
              opacity: item.disabled ? 0.45 : 1,
              border: 'none',
              textAlign: 'left',
              cursor: item.disabled ? 'default' : 'pointer',
              fontFamily: theme.fontFamily,
              fontSize: 12,
              fontWeight: item.checked ? 600 : 400,
              lineHeight: 1.25,
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
              {item.swatchColor ? (
                <span
                  style={{
                    width: 8,
                    height: 8,
                    background: item.swatchColor,
                    display: 'inline-block',
                    flexShrink: 0,
                  }}
                />
              ) : item.checked !== undefined ? (
                <span
                  style={{
                    width: 10,
                    display: 'inline-block',
                    fontFamily: theme.monoFontFamily,
                    fontSize: 11,
                    color: item.checked ? theme.text : 'transparent',
                    flexShrink: 0,
                  }}
                >
                  ✓
                </span>
              ) : null}
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {item.label}
              </span>
            </span>
            {item.hint && (
              <span
                style={{
                  fontFamily: theme.monoFontFamily,
                  fontSize: 10,
                  color: theme.textMuted,
                  flexShrink: 0,
                }}
              >
                {item.hint}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(menuNode, document.body);
  }
  return menuNode;
}
