import type { ChartTheme } from '../types.js';

export interface LabelBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface LabelPlaceOptions {
  /** 'dodge' nudges vertically to nearest open slot; 'hide' skips on collision; 'none' always places */
  mode?: 'dodge' | 'hide' | 'none';
  /** Constraining bounding box (typically plot rect or full chart canvas) */
  bounds?: LabelBox;
  /** Vertical nudge step in CSS px when dodging (defaults to box.height + 3) */
  stepY?: number;
  /** Maximum dodge offset attempts in each direction (default 8) */
  maxSteps?: number;
  /** Extra horizontal breathing clearance in CSS px (default 3) */
  padX?: number;
  /** Extra vertical breathing clearance in CSS px (default 2) */
  padY?: number;
}

export interface LabelPlaceResult {
  x: number;
  y: number;
  placed: boolean;
  shifted: boolean;
}

function boxesIntersect(a: LabelBox, b: LabelBox, padX: number, padY: number): boolean {
  return !(
    a.x + a.width + padX <= b.x ||
    b.x + b.width + padX <= a.x ||
    a.y + a.height + padY <= b.y ||
    b.y + b.height + padY <= a.y
  );
}

/**
 * Per-frame zero-dependency AABB label collision solver shared across
 * series data labels, built-in/custom plugins, and foreground annotations.
 */
export class LabelPlacer {
  private readonly placed: LabelBox[] = [];

  clear(): void {
    this.placed.length = 0;
  }

  get boxes(): readonly LabelBox[] {
    return this.placed;
  }

  overlaps(box: LabelBox, padX = 3, padY = 2): boolean {
    for (let i = 0; i < this.placed.length; i++) {
      if (boxesIntersect(box, this.placed[i], padX, padY)) return true;
    }
    return false;
  }

  /** Unconditionally reserve a bounding box (e.g. an axis title or pinned callout). */
  reserve(box: LabelBox): void {
    this.placed.push(box);
  }

  /**
   * Attempt to place a label box without overlapping any previously placed labels.
   * Supports 'dodge' (vertical relaxation within bounds), 'hide' (graceful omission), and 'none'.
   */
  place(box: LabelBox, options: LabelPlaceOptions = {}): LabelPlaceResult {
    const mode = options.mode ?? 'dodge';
    const padX = options.padX ?? 3;
    const padY = options.padY ?? 2;
    const bounds = options.bounds;

    const clampToBounds = (x: number, y: number): { x: number; y: number } => {
      if (!bounds) return { x, y };
      const maxX = bounds.x + Math.max(0, bounds.width - box.width);
      const maxY = bounds.y + Math.max(0, bounds.height - box.height);
      return {
        x: Math.max(bounds.x, Math.min(maxX, x)),
        y: Math.max(bounds.y, Math.min(maxY, y)),
      };
    };

    const base = clampToBounds(box.x, box.y);
    const baseBox: LabelBox = { x: base.x, y: base.y, width: box.width, height: box.height };

    if (mode === 'none') {
      this.placed.push(baseBox);
      return { x: baseBox.x, y: baseBox.y, placed: true, shifted: base.x !== box.x || base.y !== box.y };
    }

    if (!this.overlaps(baseBox, padX, padY)) {
      this.placed.push(baseBox);
      return { x: baseBox.x, y: baseBox.y, placed: true, shifted: base.x !== box.x || base.y !== box.y };
    }

    if (mode === 'hide') {
      return { x: baseBox.x, y: baseBox.y, placed: false, shifted: false };
    }

    // Dodge vertically upward and downward in increasing increments, choosing closest free slot
    const step = Math.max(4, options.stepY ?? Math.ceil(box.height + padY + 1));
    const maxSteps = options.maxSteps ?? 10;

    for (let k = 1; k <= maxSteps; k++) {
      const offsets = [-k * step, k * step];
      for (let d = 0; d < offsets.length; d++) {
        const candY = baseBox.y + offsets[d];
        if (bounds && (candY < bounds.y || candY + box.height > bounds.y + bounds.height)) {
          continue;
        }
        const cand: LabelBox = { x: baseBox.x, y: candY, width: box.width, height: box.height };
        if (!this.overlaps(cand, padX, padY)) {
          this.placed.push(cand);
          return { x: cand.x, y: cand.y, placed: true, shifted: true };
        }
      }
    }

    // Fallback: try slight horizontal shift inward (helpful for top-right / corner badges)
    const shiftLeftX = baseBox.x - box.width - 8;
    if (!bounds || shiftLeftX >= bounds.x) {
      const cand: LabelBox = { x: shiftLeftX, y: baseBox.y, width: box.width, height: box.height };
      if (!this.overlaps(cand, padX, padY)) {
        this.placed.push(cand);
        return { x: cand.x, y: cand.y, placed: true, shifted: true };
      }
    }

    return { x: baseBox.x, y: baseBox.y, placed: false, shifted: false };
  }
}

/**
 * Draws crisp text with a clean knockout halo in the surface ground color so gridlines,
 * dashed reference lines, and series strokes never slice through glyphs.
 */
export function drawHaloText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  fillColor: string,
  haloColor: string,
  haloWidth = 3.2
): void {
  if (haloWidth > 0) {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.miterLimit = 2;
    ctx.lineWidth = haloWidth;
    ctx.strokeStyle = haloColor;
    ctx.strokeText(text, x, y);
    ctx.restore();
  }
  ctx.fillStyle = fillColor;
  ctx.fillText(text, x, y);
}

/**
 * Draws a crisp Swiss-editorial high-contrast label badge with a solid tooltip surface,
 * hairline border, left series accent bar, and maximum-contrast `theme.text` ink.
 */
export function drawEditorialBadge(
  ctx: CanvasRenderingContext2D,
  text: string,
  bx: number,
  by: number,
  bw: number,
  bh: number,
  accentColor: string,
  theme: ChartTheme,
  dpr: number,
  textColor?: string
): void {
  const snapP = (p: number) => Math.round(p * dpr) / dpr;
  const dev1 = Math.max(1, Math.round(dpr));
  const snapS = (p: number) => ((dev1 & 1) === 1 ? (Math.floor(p * dpr) + 0.5) / dpr : Math.round(p * dpr) / dpr);
  const hairline = dev1 / dpr;

  const rx = snapP(bx);
  const ry = snapP(by);
  const rw = snapP(bw);
  const rh = snapP(bh);

  ctx.save();
  ctx.setLineDash([]);
  ctx.fillStyle = theme.tooltipBackground;
  ctx.fillRect(rx, ry, rw, rh);
  ctx.strokeStyle = theme.gridLine;
  ctx.lineWidth = hairline;
  ctx.strokeRect(snapS(rx), snapS(ry), rw, rh);
  ctx.fillStyle = accentColor;
  ctx.fillRect(rx, ry, 2.5, rh);

  ctx.fillStyle = textColor ?? theme.text;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, snapP(rx + 6.5), snapP(ry + rh * 0.5));
  ctx.restore();
}
