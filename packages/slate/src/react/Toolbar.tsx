import React from 'react';
import type { ExportImageOptions, InteractionMode } from '../core/types.js';
import { useChartEngine } from './context.js';
import { useChartExport, useChartState, useChartTheme, useViewport } from './hooks.js';

export interface ChartToolbarProps {
  showModeToggle?: boolean;
  showHistory?: boolean;
  showExport?: boolean;
  exportFilename?: string;
  /** Custom default options passed to PNG/SVG toolbar export buttons */
  exportOptions?: Partial<ExportImageOptions>;
  /** Extra developer-provided controls appended to the toolbar */
  extraActions?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Precision Swiss-style technical toolbar wired to Slate hooks:
 * Zoom In / Out / Reset, Pan / Box-Zoom / Brush-Select, Undo / Redo, PNG / SVG / CSV Export.
 * Zero rounded pill tropes — crisp hairline dividers and clear typographic hierarchy.
 */
export function ChartToolbar({
  showModeToggle = true,
  showHistory = true,
  showExport = true,
  exportFilename = 'slate-chart',
  exportOptions,
  extraActions,
  className,
  style,
}: ChartToolbarProps) {
  const engine = useChartEngine();
  const theme = useChartTheme();
  const vp = useViewport();
  const state = useChartState();
  const exporter = useChartExport();
  const zp = engine.getConfig().zoomPan;
  const zoomEnabled = zp !== false && (typeof zp !== 'object' || (zp.enabled !== false && zp.axes !== 'none'));

  const groupStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    border: `1px solid ${theme.gridLine}`,
  };

  const btnStyle = (active = false, disabled = false, hasRightRule = false): React.CSSProperties => ({
    padding: '4px 8px',
    borderRadius: 0,
    border: 'none',
    borderRight: hasRightRule ? `1px solid ${theme.gridLine}` : 'none',
    background: active ? theme.text : 'transparent',
    color: active ? theme.background : disabled ? theme.textMuted : theme.text,
    opacity: disabled ? 0.35 : 1,
    fontSize: 10.5,
    fontWeight: active ? 600 : 500,
    letterSpacing: '0.04em',
    textTransform: 'uppercase',
    fontFamily: theme.fontFamily,
    cursor: disabled ? 'not-allowed' : 'pointer',
    lineHeight: 1.25,
  });

  const modes: Array<{ id: InteractionMode; label: string }> = [
    { id: 'pan', label: 'Pan' },
    { id: 'brush-zoom', label: 'Zoom Box' },
    { id: 'brush-select', label: 'Brush' },
  ];

  return (
    <div
      data-slate-interactive="true"
      className={className}
      style={{
        display: 'flex',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 8,
        pointerEvents: 'auto',
        ...style,
      }}
    >
      {showModeToggle && zoomEnabled && (
        <div style={groupStyle} role="group" aria-label="Interaction mode">
          {modes.map((m, i) => (
            <button
              key={m.id}
              type="button"
              aria-pressed={vp.interactionMode === m.id}
              onClick={() => vp.setInteractionMode(m.id)}
              style={btnStyle(vp.interactionMode === m.id, false, i < modes.length - 1)}
            >
              {m.label}
            </button>
          ))}
        </div>
      )}

      {zoomEnabled && (
        <div style={groupStyle} role="group" aria-label="Zoom controls">
          <button
            type="button"
            aria-label="Zoom in"
            onClick={() => vp.zoomIn()}
            style={btnStyle(false, false, true)}
            title="Zoom In (+)"
          >
            +
          </button>
          <button
            type="button"
            aria-label="Zoom out"
            onClick={() => vp.zoomOut()}
            style={btnStyle(false, false, true)}
            title="Zoom Out (-)"
          >
            −
          </button>
          <button
            type="button"
            onClick={vp.resetZoom}
            disabled={!vp.isZoomed}
            style={btnStyle(false, !vp.isZoomed, false)}
            title="Reset Zoom (0)"
          >
            Reset
          </button>
        </div>
      )}

      {showHistory && (
        <div style={groupStyle}>
          <button
            type="button"
            onClick={state.undo}
            disabled={!state.canUndo}
            style={btnStyle(false, !state.canUndo, true)}
            title="Undo"
          >
            Undo
          </button>
          <button
            type="button"
            onClick={state.redo}
            disabled={!state.canRedo}
            style={btnStyle(false, !state.canRedo, false)}
            title="Redo"
          >
            Redo
          </button>
        </div>
      )}

      {showExport && (
        <div style={groupStyle}>
          <button
            type="button"
            onClick={() =>
              exporter.downloadImage(`${exportFilename}.png`, {
                includeLegend: true,
                pixelRatio: 2,
                ...exportOptions,
              })
            }
            style={btnStyle(false, false, true)}
            title="Download 2x Retina PNG"
          >
            PNG
          </button>
          <button
            type="button"
            onClick={() =>
              exporter.downloadSVG(`${exportFilename}.svg`, {
                includeLegend: true,
                title: exportOptions?.title,
                subtitle: exportOptions?.subtitle,
                footer: exportOptions?.footer,
                width: exportOptions?.width,
                height: exportOptions?.height,
                backgroundColor: exportOptions?.backgroundColor,
              })
            }
            style={btnStyle(false, false, true)}
            title="Download Vector SVG"
          >
            SVG
          </button>
          <button
            type="button"
            onClick={() => exporter.downloadCSV(`${exportFilename}.csv`)}
            style={btnStyle(false, false, false)}
            title="Export CSV"
          >
            CSV
          </button>
        </div>
      )}

      {extraActions}
    </div>
  );
}
