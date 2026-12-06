/**
 * A tiny character canvas: a grid of cells, each holding one character and
 * a tone (which the renderer maps to a colour). Every ASCII figure is drawn
 * with the few primitives below, so each scene stays on one grid.
 */

export type Tone = 'desk' | 'device' | 'window' | 'power' | 'data' | 'live' | 'mat' | 'label' | 'warn' | 'buried';

export interface Cell {
  ch: string;
  tone: Tone;
}

export type Canvas = Cell[][];

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type BoxStyle = 'round' | 'square' | 'dotted';

/** Corner and edge characters per style: top-left, top-right, bottom-left, bottom-right, horizontal, vertical. */
const BOX_CHARS: Record<BoxStyle, readonly [string, string, string, string, string, string]> = {
  round: ['╭', '╮', '╰', '╯', '─', '│'],
  square: ['┌', '┐', '└', '┘', '─', '│'],
  dotted: ['┌', '┐', '└', '┘', '┄', '┆'],
};

export function createCanvas(width: number, height: number): Canvas {
  return Array.from({ length: height }, () =>
    Array.from({ length: width }, (): Cell => ({ ch: ' ', tone: 'desk' })),
  );
}

/** Writes text left to right from (x, y). Anything outside the canvas is dropped. */
export function put(canvas: Canvas, x: number, y: number, text: string, tone: Tone): void {
  const row = canvas[y];
  if (!row) return;
  [...text].forEach((ch, i) => {
    const col = x + i;
    if (col >= 0 && col < row.length) row[col] = { ch, tone };
  });
}

/** Draws one character down a column, from y1 to y2 inclusive. */
export function vline(canvas: Canvas, x: number, y1: number, y2: number, ch: string, tone: Tone): void {
  for (let y = y1; y <= y2; y += 1) put(canvas, x, y, ch, tone);
}

/** Draws a box outline and clears its inside, so it hides whatever was drawn behind it. */
export function box(canvas: Canvas, rect: Rect, style: BoxStyle, tone: Tone): void {
  const { x, y, w, h } = rect;
  const [tl, tr, bl, br, hz, vt] = BOX_CHARS[style];
  const span = hz.repeat(Math.max(0, w - 2));
  put(canvas, x, y, tl + span + tr, tone);
  put(canvas, x, y + h - 1, bl + span + br, tone);
  for (let row = y + 1; row < y + h - 1; row += 1) {
    put(canvas, x, row, vt, tone);
    put(canvas, x + 1, row, ' '.repeat(Math.max(0, w - 2)), tone);
    put(canvas, x + w - 1, row, vt, tone);
  }
}

export interface Run {
  text: string;
  tone: Tone;
}

/** Groups a row into runs of the same tone, so it renders as a handful of spans instead of one per cell. */
export function toRuns(row: readonly Cell[]): Run[] {
  const runs: Run[] = [];
  for (const cell of row) {
    const last = runs[runs.length - 1];
    // Spaces have no colour, so they join whatever run they sit next to.
    if (last && (last.tone === cell.tone || cell.ch === ' ')) {
      last.text += cell.ch;
    } else {
      runs.push({ text: cell.ch, tone: cell.tone });
    }
  }
  return runs;
}

export function canvasToText(canvas: Canvas): string {
  return canvas.map((row) => row.map((cell) => cell.ch).join('')).join('\n');
}

/** The grid size of a canvas, in cells. */
export function canvasSize(canvas: Canvas): { w: number; h: number } {
  return { w: canvas[0]?.length ?? 0, h: canvas.length };
}

/** Where a state badge like "[sharing]" sits when written at (x, y). */
export function badgeRect(x: number, y: number, label: string): Rect {
  return { x, y, w: [...label].length + 2, h: 1 };
}

/** Writes a state badge, "[label]", so a reader always knows which state a figure is in. A clickable badge is drawn lit. */
export function drawBadge(canvas: Canvas, x: number, y: number, label: string, tone: Tone = 'label'): void {
  put(canvas, x, y, `[${label}]`, tone);
}
