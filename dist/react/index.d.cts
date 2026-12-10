import React from 'react';
import { C as ChartConfig, p as ChartEngine, s as ChartSyncGroup, b as AnnotationConfig, t as ChartTheme, aG as XValue, af as Scale, a5 as PlotClickEvent, K as ExportImageOptions, W as ImageExportResult, N as ExportSVGOptions, ad as RenderMetrics, q as ChartPlugin, as as StateHistorySnapshot, r as ChartSavedState, V as HoverState, _ as LegendSnapshot, an as SeriesStyleOverride, ak as SelectionState, aF as ViewportSnapshot, aE as ViewportDomain, X as InteractionMode, a6 as PlotContextMenuEvent, d as AreaSeriesConfig, f as BarSeriesConfig, m as BoxPlotSeriesConfig, T as HistogramSeriesConfig, $ as LineSeriesConfig, ai as ScatterSeriesConfig, e as AxisConfig, U as HoverItem, a9 as PointAnnotationConfig, aa as ReferenceBandAnnotation, ab as ReferenceBoxAnnotation, ac as ReferenceLineAnnotation, aA as TextAnnotationConfig, a8 as PluginDrawContext } from '../engine-hbsb8GJm.cjs';

interface ChartProviderProps extends ChartConfig {
    engine?: ChartEngine;
    syncGroup?: ChartSyncGroup | null;
    children: React.ReactNode;
}
declare function ChartProvider({ engine: externalEngine, syncGroup, children, ...config }: ChartProviderProps): React.JSX.Element;
declare function useChartEngine(): ChartEngine;

declare function useChartTheme(): ChartTheme;
declare function useChart(): {
    engine: ChartEngine;
    theme: ChartTheme;
    dataToPixel: (x: XValue, y: number, yAxisId?: "left" | "right") => {
        x: number;
        y: number;
    };
    pixelToData: (px: number, py: number) => {
        x: number;
        y: number;
        yRight?: number;
    };
    getScales: () => {
        x: Scale;
        y: Scale;
        yRight: Scale | null;
    };
    getVisibleData: (seriesId: string) => {
        x: Float64Array;
        y: Float64Array;
        startIndex: number;
        endIndex: number;
    } | null;
    onPlotClick: (handler: (event: PlotClickEvent) => void) => () => void;
};
declare function useViewport(): ViewportSnapshot & {
    zoomIn: (factor?: number) => void;
    zoomOut: (factor?: number) => void;
    zoomTo: (domain: Partial<ViewportDomain>) => void;
    zoomToSeries: (seriesId: string, padRatio?: number) => void;
    panByPixels: (dx: number, dy: number) => void;
    resetZoom: () => void;
    setInteractionMode: (mode: InteractionMode) => void;
};
declare function useHover(): HoverState & {
    pin: () => void;
    unpin: () => void;
    togglePin: () => void;
    clear: () => void;
};
declare function useSelection(): SelectionState & {
    selectPoint: ChartEngine['selectPoint'];
    selectSeries: ChartEngine['selectSeries'];
    setBrushSelection: (range: {
        x?: [number, number];
        y?: [number, number];
    } | null) => void;
    clearSelection: () => void;
};
declare function useLegend(): LegendSnapshot & {
    toggle: (seriesId: string) => void;
    setVisible: (seriesId: string, visible: boolean) => void;
    solo: (seriesId: string | null) => void;
    showAll: () => void;
    hideAll: () => void;
    highlight: (seriesId: string | null) => void;
    setOverride: (seriesId: string, override: SeriesStyleOverride | null) => void;
};
declare function useAnnotations(): {
    annotations: readonly AnnotationConfig[];
    addAnnotation: (a: AnnotationConfig) => void;
    updateAnnotation: (id: string, patch: Partial<AnnotationConfig>) => void;
    removeAnnotation: (id: string) => void;
    setAnnotations: (list: readonly AnnotationConfig[]) => void;
    clearAnnotations: () => void;
};
declare function useChartState(): StateHistorySnapshot & {
    exportState: () => ChartSavedState;
    exportJSON: (pretty?: boolean) => string;
    importState: (state: Partial<ChartSavedState>) => void;
    importJSON: (json: string) => boolean;
    resetState: () => void;
    undo: () => boolean;
    redo: () => boolean;
};
declare function useChartExport(): {
    exportImage: (opts?: ExportImageOptions) => Promise<ImageExportResult>;
    downloadImage: (filename?: string, opts?: ExportImageOptions) => Promise<void>;
    exportSVG: (opts?: ExportSVGOptions) => string;
    downloadSVG: (filename?: string, opts?: ExportSVGOptions) => void;
    exportCSV: () => string;
    downloadCSV: (filename?: string) => void;
};
declare function useChartMetrics(): RenderMetrics;
declare function useChartSync(group: ChartSyncGroup | null | undefined): void;
/**
 * Register a custom Canvas 2D drawing plugin (runs live and in high-DPI exports).
 */
declare function useChartPlugin(plugin: ChartPlugin | null | undefined): void;

interface ChartCanvasProps {
    width?: number | string;
    /** Explicit CSS height (defaults to 380 unless `aspectRatio` is provided, in which case height is `'auto'`) */
    height?: number | string;
    /** Proportional CSS aspect-ratio (e.g. `2` or `'16 / 9'` or `'2 / 1'`) so the chart scales cleanly with width without a fixed height wrapper */
    aspectRatio?: number | string;
    className?: string;
    style?: React.CSSProperties;
    ariaLabel?: string;
    onPlotClick?: (event: PlotClickEvent) => void;
    onContextMenu?: (event: PlotContextMenuEvent) => void;
    children?: React.ReactNode;
}
/**
 * Renders the 4 layered Canvas 2D + WebGL2 chart surfaces with automatic
 * ResizeObserver responsiveness, proportional aspectRatio sizing, WAI-ARIA keyboard
 * navigation, optional per-point Tab buttons, and DOM overlay slots.
 */
declare function ChartCanvas({ width, height, aspectRatio, className, style, ariaLabel, onPlotClick, onContextMenu, children, }: ChartCanvasProps): React.JSX.Element;
interface ChartProps extends ChartConfig {
    width?: number | string;
    height?: number | string;
    /** Proportional CSS aspect-ratio (e.g. `2` or `'16 / 9'` or `'2 / 1'`) so the chart scales cleanly with width without a fixed height wrapper */
    aspectRatio?: number | string;
    className?: string;
    style?: React.CSSProperties;
    ariaLabel?: string;
    syncGroup?: ChartSyncGroup | null;
    onPlotClick?: (event: PlotClickEvent) => void;
    onContextMenu?: (event: PlotContextMenuEvent) => void;
    engineRef?: React.Ref<ChartEngine | null>;
    children?: React.ReactNode;
}
/**
 * Primary all-in-one Slate Chart component.
 * Supports BOTH direct `series={...}` config (for 1 to 50,000+ series with zero React fiber overhead)
 * AND declarative JSX children (<LineSeries />, <BarSeries />, <Tooltip />, <ReferenceLine />, etc.).
 */
declare function Chart({ width, height, aspectRatio, className, style, ariaLabel, syncGroup, onPlotClick, onContextMenu, engineRef, children, ...config }: ChartProps): React.JSX.Element;

type LineSeriesProps = Omit<LineSeriesConfig, 'type' | 'id'> & {
    id?: string;
};
declare function LineSeries(props: LineSeriesProps): null;
type AreaSeriesProps = Omit<AreaSeriesConfig, 'type' | 'id'> & {
    id?: string;
};
declare function AreaSeries(props: AreaSeriesProps): null;
type ScatterSeriesProps = Omit<ScatterSeriesConfig, 'type' | 'id'> & {
    id?: string;
};
declare function ScatterSeries(props: ScatterSeriesProps): null;
type BarSeriesProps = Omit<BarSeriesConfig, 'type' | 'id'> & {
    id?: string;
};
declare function BarSeries(props: BarSeriesProps): null;
type HistogramSeriesProps = Omit<HistogramSeriesConfig, 'type' | 'id'> & {
    id?: string;
};
declare function HistogramSeries(props: HistogramSeriesProps): null;
type BoxPlotSeriesProps = Omit<BoxPlotSeriesConfig, 'type' | 'id'> & {
    id?: string;
};
declare function BoxPlotSeries(props: BoxPlotSeriesProps): null;
type XAxisProps = AxisConfig;
declare function XAxis(props: XAxisProps): null;
interface YAxisProps extends AxisConfig {
    position?: 'left' | 'right';
}
declare function YAxis({ position, ...props }: YAxisProps): null;

interface TooltipRenderContext extends HoverState {
    pin: () => void;
    unpin: () => void;
    togglePin: () => void;
    clear: () => void;
    formatX: (value: number) => string;
    formatY: (value: number) => string;
    formatYRight: (value: number) => string;
}
interface TooltipProps {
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
/**
 * Interactive, collision-aware editorial React Tooltip component.
 * Sharp architectural geometry, tabular numeric typography, zero glassmorphism bloat.
 * Subscribes ONLY to hover updates — moving the cursor never re-renders the rest of the chart.
 */
declare function Tooltip({ render, interactive, pinnable, offset, maxItems, placement, valueFormatter, xFormatter, showTotal, className, style, }: TooltipProps): React.JSX.Element | null;

type LegendItemData = LegendSnapshot['items'][number];
interface LegendItemRenderContext {
    item: LegendItemData;
    toggle: () => void;
    solo: () => void;
    highlight: (active: boolean) => void;
    hoverValue?: string;
}
interface LegendProps {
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
/**
 * Editorial, interactive Legend component with Bertin-faithful mark swatches:
 * - Click to toggle visibility
 * - Double-click or Alt+Click to solo/isolate a series
 * - Hover to emphasize series (dims other series instantaneously even at 10k+ series)
 * - Automatic search & virtual scrolling when series count is large
 */
declare function Legend({ orientation, searchable, virtualizeThreshold, maxHeight, itemHeight, showActions, showCounts, showHoverValues, swatchShape, columns, renderItem, className, style, }: LegendProps): React.JSX.Element | null;
interface ColorScaleLegendProps {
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
declare function ColorScaleLegend({ title, minLabel, maxLabel, midLabel, colors, width, className, style, }: ColorScaleLegendProps): React.JSX.Element;

type ReferenceLineProps = Omit<ReferenceLineAnnotation, 'type' | 'id'> & {
    id?: string;
};
declare function ReferenceLine(props: ReferenceLineProps): null;
type ReferenceBandProps = Omit<ReferenceBandAnnotation, 'type' | 'id'> & {
    id?: string;
};
declare function ReferenceBand(props: ReferenceBandProps): null;
type ReferenceBoxProps = Omit<ReferenceBoxAnnotation, 'type' | 'id'> & {
    id?: string;
};
/**
 * 2D quadrant or rectangular zone annotation (`[xMin, xMax] × [yMin, yMax]`).
 * Renders strictly BEHIND gridlines so opaque pastel fills (`opacity={1}`) keep gridlines sharp,
 * while corner labels render crisp on top with automatic collision reservation.
 */
declare function ReferenceBox(props: ReferenceBoxProps): null;
type PointAnnotationProps = Omit<PointAnnotationConfig, 'type' | 'id'> & {
    id?: string;
};
declare function PointAnnotation(props: PointAnnotationProps): null;
type TextAnnotationProps = Omit<TextAnnotationConfig, 'type' | 'id'> & {
    id?: string;
};
declare function TextAnnotation(props: TextAnnotationProps): null;
interface CustomAnnotationProps {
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
    onDrag?: (nextCoords: {
        x: number;
        y: number;
    }) => void;
    onDragEnd?: (nextCoords: {
        x: number;
        y: number;
    }) => void;
    className?: string;
    style?: React.CSSProperties;
    children: React.ReactNode;
}
/**
 * Renders ANY custom React JSX anchored to data-space coordinates (x, y).
 * Tracks zoom & pan automatically and supports optional drag-to-reposition!
 */
declare function CustomAnnotation({ x, y, yAxisId, offsetX, offsetY, anchor, clipToPlot, draggable, onDrag, onDragEnd, className, style, children, }: CustomAnnotationProps): React.JSX.Element | null;

interface CustomLayerProps {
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
    render: (ctx: PluginDrawContext & {
        hover?: HoverState;
        selection?: SelectionState;
    }) => void;
}
/**
 * Declarative custom Canvas 2D drawing layer inside `<Chart>` or `<ChartCanvas>`.
 * Ideal for opaque background quadrants (`before-grid`), confidence ribbons (`before-data`),
 * error bars/trendlines (`after-data`), or live interaction overlays (`overlay`).
 */
declare function CustomLayer({ id, zOrder, render }: CustomLayerProps): null;

interface ChartToolbarProps {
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
declare function ChartToolbar({ showModeToggle, showHistory, showExport, exportFilename, exportOptions, extraActions, className, style, }: ChartToolbarProps): React.JSX.Element;

interface ContextMenuContext {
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
interface ContextMenuItem {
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
interface ContextMenuProps {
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
/**
 * Declarative Swiss-editorial right-click context menu for Slate charts.
 * Drop `<ContextMenu />` inside `<Chart>` or `<ChartCanvas>` for built-in point copy,
 * series solo/hide, cursor reference lines, zoom/mode controls, and PNG/SVG/CSV export —
 * or customize/replace items dynamically via `items` and `getItems(ctx, defaults)`.
 */
declare function ContextMenu({ enabled, items, getItems, showDefaults, allowCopyValue, allowSeriesActions, allowAnnotations, allowNavigation, allowExport, exportFilename, exportOptions, onOpen, onClose, className, style, }: ContextMenuProps): React.JSX.Element | null;

export { AreaSeries, type AreaSeriesProps, BarSeries, type BarSeriesProps, BoxPlotSeries, type BoxPlotSeriesProps, Chart, ChartCanvas, type ChartCanvasProps, type ChartProps, ChartProvider, type ChartProviderProps, ChartToolbar, type ChartToolbarProps, ColorScaleLegend, type ColorScaleLegendProps, ContextMenu, type ContextMenuContext, type ContextMenuItem, type ContextMenuProps, CustomAnnotation, type CustomAnnotationProps, CustomLayer, type CustomLayerProps, HistogramSeries, type HistogramSeriesProps, Legend, type LegendItemData, type LegendItemRenderContext, type LegendProps, LineSeries, type LineSeriesProps, PointAnnotation, type PointAnnotationProps, ReferenceBand, type ReferenceBandProps, ReferenceBox, type ReferenceBoxProps, ReferenceLine, type ReferenceLineProps, ScatterSeries, type ScatterSeriesProps, TextAnnotation, type TextAnnotationProps, Tooltip, type TooltipProps, type TooltipRenderContext, XAxis, type XAxisProps, YAxis, type YAxisProps, useAnnotations, useChart, useChartEngine, useChartExport, useChartMetrics, useChartPlugin, useChartState, useChartSync, useChartTheme, useHover, useLegend, useSelection, useViewport };
