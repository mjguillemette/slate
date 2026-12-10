'use strict';

// src/core/sync.ts
var ChartSyncGroup = class {
  options;
  participants = /* @__PURE__ */ new Set();
  broadcasting = false;
  constructor(options) {
    this.options = {
      syncHover: options?.syncHover ?? true,
      syncZoomPan: options?.syncZoomPan ?? "x",
      syncBrush: options?.syncBrush ?? true
    };
  }
  join(participant) {
    this.participants.add(participant);
    return () => {
      this.participants.delete(participant);
    };
  }
  emitHover(payload) {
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
  emitViewport(payload) {
    if (!this.options.syncZoomPan || this.broadcasting) return;
    const filtered = {};
    if (this.options.syncZoomPan === "x" || this.options.syncZoomPan === "xy") {
      if (payload.domain.x) filtered.x = payload.domain.x;
    }
    if (this.options.syncZoomPan === "y" || this.options.syncZoomPan === "xy") {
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
            isZoomed: payload.isZoomed
          });
        }
      }
    } finally {
      this.broadcasting = false;
    }
  }
  emitBrush(payload) {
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
};
function createSyncGroup(options) {
  return new ChartSyncGroup(options);
}

exports.ChartSyncGroup = ChartSyncGroup;
exports.createSyncGroup = createSyncGroup;
//# sourceMappingURL=chunk-QOIFOA64.cjs.map
//# sourceMappingURL=chunk-QOIFOA64.cjs.map