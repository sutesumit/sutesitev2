import { box, put, vline, type BoxStyle, type Canvas, type Rect, type Tone } from './canvas';

/**
 * Boxes and arrows on a canvas, for figures that explain a flow rather than
 * draw a place. Positions are explicit: on a character grid, hand placement
 * reads better than any automatic layout, and the helpers keep the strokes
 * consistent.
 */

export interface FlowNode {
  x: number;
  y: number;
  w: number;
  /** Text lines inside the box; the box is as tall as they need. A line can carry its own tone. */
  lines: readonly (string | { text: string; tone: Tone })[];
  /** Written into the top border, like a window title. */
  title?: string;
  tone?: Tone;
  /** Tone of the text lines, if not the box's own. */
  textTone?: Tone;
  style?: BoxStyle;
}

export const nodeRect = (node: FlowNode): Rect => ({ x: node.x, y: node.y, w: node.w, h: node.lines.length + 2 });

export function drawNode(canvas: Canvas, node: FlowNode): void {
  const tone = node.tone ?? 'device';
  box(canvas, nodeRect(node), node.style ?? 'round', tone);
  if (node.title) put(canvas, node.x + 2, node.y, ` ${node.title} `, tone);
  node.lines.forEach((line, i) => {
    const { text, tone: lineTone } = typeof line === 'string' ? { text: line, tone: node.textTone ?? tone } : line;
    put(canvas, node.x + 2, node.y + 1 + i, text, lineTone);
  });
}

export interface Arrow {
  /** Where the arrow leaves, the cell just outside its source. */
  from: { x: number; y: number };
  /** Where the arrowhead lands, the cell just outside its target. */
  to: { x: number; y: number };
  tone?: Tone;
  /** Draws an arrowhead at the start too. */
  both?: boolean;
  /** For an arrow between rows: the column it turns at. Defaults to halfway. */
  turnAt?: number;
  /** Line characters, for a doubled or dashed arrow. */
  line?: { h: string; v: string };
}

/**
 * A left-to-right arrow (or right-to-left when `to` is left of `from`). An
 * arrow between two rows runs out, turns down or up, and runs on.
 */
export function drawArrow(canvas: Canvas, arrow: Arrow): void {
  const { from, to } = arrow;
  const tone = arrow.tone ?? 'label';
  const h = arrow.line?.h ?? '─';
  const v = arrow.line?.v ?? '│';
  const rightward = to.x >= from.x;
  const head = rightward ? '>' : '<';
  const tail = rightward ? '<' : '>';
  const run = (y: number, a: number, b: number) => put(canvas, Math.min(a, b), y, h.repeat(Math.abs(b - a) + 1), tone);

  if (from.y === to.y) {
    run(from.y, from.x, to.x);
  } else {
    const turn = arrow.turnAt ?? Math.floor((from.x + to.x) / 2);
    const down = to.y > from.y;
    run(from.y, from.x, turn);
    run(to.y, turn, to.x);
    vline(canvas, turn, Math.min(from.y, to.y) + 1, Math.max(from.y, to.y) - 1, v, tone);
    // Corners, for a rightward arrow: ╮ then ╰ going down, ╯ then ╭ going up.
    const [first, second] = rightward ? (down ? ['╮', '╰'] : ['╯', '╭']) : down ? ['╭', '╯'] : ['╰', '╮'];
    put(canvas, turn, from.y, first, tone);
    put(canvas, turn, to.y, second, tone);
  }
  put(canvas, to.x, to.y, head, tone);
  if (arrow.both) put(canvas, from.x, from.y, tail, tone);
}

/** A straight arrow down a column, from y1 to its head at y2. */
export function drawDownArrow(canvas: Canvas, x: number, y1: number, y2: number, tone: Tone = 'label'): void {
  vline(canvas, x, y1, y2 - 1, '│', tone);
  put(canvas, x, y2, 'v', tone);
}
