import type { ViewportDomain } from './types.js';

export interface SyncHoverPayload {
  sourceId: string;
  active: boolean;
  dataX: number | null;
  dataY: number | null;
}

export interface SyncViewportPayload {
  sourceId: string;
  domain: Partial<ViewportDomain>;
  isZoomed: boolean;
}

export interface SyncBrushPayload {
  sourceId: string;
  range: { x?: [number, number]; y?: [number, number] } | null;
}

export interface SyncParticipant {
  readonly id: string;
  onSyncHover(payload: SyncHoverPayload): void;
  onSyncViewport(payload: SyncViewportPayload): void;
  onSyncBrush(payload: SyncBrushPayload): void;
}

export interface SyncGroupOptions {
  syncHover?: boolean;
  syncZoomPan?: 'x' | 'y' | 'xy' | false;
  syncBrush?: boolean;
}

/**
 * Links multiple Slate charts for synchronized crosshairs/tooltips,
 * synchronized zoom & pan viewports, and synchronized brush selections.
 */
export class ChartSyncGroup {
  readonly options: Required<SyncGroupOptions>;
  private readonly participants = new Set<SyncParticipant>();
  private broadcasting = false;

  constructor(options?: SyncGroupOptions) {
    this.options = {
      syncHover: options?.syncHover ?? true,
      syncZoomPan: options?.syncZoomPan ?? 'x',
      syncBrush: options?.syncBrush ?? true,
    };
  }

  join(participant: SyncParticipant): () => void {
    this.participants.add(participant);
    return () => {
      this.participants.delete(participant);
    };
  }

  emitHover(payload: SyncHoverPayload): void {
    if (!this.options.syncHover || this.broadcasting) return;
    this.broadcasting = true;
    try {
      for (const p of this.participants) {
        if (p.id !== payload.sourceId) p.onSyncHover(payload);
      }
    } finally {
      this.broadcasting = false;
    }
  }

  emitViewport(payload: SyncViewportPayload): void {
    if (!this.options.syncZoomPan || this.broadcasting) return;
    const filtered: Partial<ViewportDomain> = {};
    if (this.options.syncZoomPan === 'x' || this.options.syncZoomPan === 'xy') {
      if (payload.domain.x) filtered.x = payload.domain.x;
    }
    if (this.options.syncZoomPan === 'y' || this.options.syncZoomPan === 'xy') {
      if (payload.domain.y) filtered.y = payload.domain.y;
      if (payload.domain.yRight) filtered.yRight = payload.domain.yRight;
    }
    if (payload.isZoomed && !filtered.x && !filtered.y && !filtered.yRight) {
      return;
    }
    this.broadcasting = true;
    try {
      for (const p of this.participants) {
        if (p.id !== payload.sourceId) {
          p.onSyncViewport({
            sourceId: payload.sourceId,
            domain: filtered,
            isZoomed: payload.isZoomed,
          });
        }
      }
    } finally {
      this.broadcasting = false;
    }
  }

  emitBrush(payload: SyncBrushPayload): void {
    if (!this.options.syncBrush || this.broadcasting) return;
    this.broadcasting = true;
    try {
      for (const p of this.participants) {
        if (p.id !== payload.sourceId) p.onSyncBrush(payload);
      }
    } finally {
      this.broadcasting = false;
    }
  }
}

export function createSyncGroup(options?: SyncGroupOptions): ChartSyncGroup {
  return new ChartSyncGroup(options);
}
