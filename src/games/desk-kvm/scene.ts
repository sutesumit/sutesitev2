import { box, createCanvas, drawBadge, put, vline, type Canvas, type Rect, type Tone } from '@/games/shared/ascii/canvas';
import {
  BADGE_AT,
  DESK,
  KEYBOARD,
  LAPTOPS,
  MAT,
  MONITORS,
  MOUSE_ART,
  MOUSE_POSITION,
  MONITOR_NAMES,
  SCREEN_IDS,
  SCREENS,
  keyRows,
  laptopLid,
  LAPTOP_NAMES,
  type DeskMode,
  type Stroke,
  type LaptopSpec,
  type MonitorSpec,
  type ScreenId,
} from './layout';
import { TRIGGER_TRAITS, laptopShownOn, type Cable, type DeskState } from './variants';
import type { PlacedWindow } from './windows';

export type ScreenWindows = Readonly<Record<ScreenId, readonly PlacedWindow[]>>;

/**
 * A window on a screen. A ghost window is one Windows still places on a
 * monitor that is showing the other laptop: outlined in dots and faded, a
 * layer buried under whatever the glass really shows.
 */
function drawWindow(canvas: Canvas, screen: Rect, win: PlacedWindow): void {
  const x = screen.x + win.x;
  const tone: Tone = win.ghost ? 'buried' : 'window';
  box(canvas, { x, y: screen.y, w: win.w, h: screen.h }, win.ghost ? 'dotted' : 'square', tone);
  const room = win.w - 4;
  if (room > 0) put(canvas, x + 1, screen.y, ` ${win.title.slice(0, room)} `, tone);
}

function drawMonitor(canvas: Canvas, monitor: MonitorSpec, desk: DeskState): void {
  const { x, y, w, h } = monitor.rect;
  box(canvas, monitor.rect, 'round', 'device');
  // A short neck flaring straight into a rounded foot, centred under the frame.
  const neck = x + Math.floor(w / 2) - 2;
  put(canvas, neck, y + h - 1, '┬───┬', 'device');
  put(canvas, neck - 4, y + h, '╭───╯   ╰───╮', 'device');
  put(canvas, neck - 4, y + h + 1, '╰───────────╯', 'device');
  const label = `${MONITOR_NAMES[monitor.id]} · ${laptopShownOn(desk, monitor.id)}`;
  put(canvas, x + Math.floor((w - label.length) / 2), y + h + 2, label, 'label');
}

function drawLaptop(canvas: Canvas, laptop: LaptopSpec): void {
  const { x, y, w, h } = laptop.rect;
  const lid = laptopLid(laptop.rect);
  box(canvas, lid, 'round', 'device');
  // The lid's bottom edge becomes the hinge, flared out to the base's full width.
  put(canvas, x, y + lid.h - 1, `╭╧${'═'.repeat(w - 4)}╧╮`, 'device');
  put(canvas, x, y + lid.h, `╰${'─'.repeat(w - 2)}╯`, 'device');
  const name = LAPTOP_NAMES[laptop.id];
  put(canvas, x + Math.floor((w - name.length) / 2), y + h, name, 'label');
}

/** An idle video cable keeps its route but turns its straight runs to dashes. */
const IDLE_CHARS: Readonly<Record<string, string>> = { '─': '╌', '│': '╎' };
const toIdle = (text: string): string => [...text].map((ch) => IDLE_CHARS[ch] ?? ch).join('');

export function drawStrokes(canvas: Canvas, strokes: readonly Stroke[], tone: Tone, style: (text: string) => string): void {
  for (const stroke of strokes) {
    if (stroke.kind === 'text') put(canvas, stroke.x, stroke.y, style(stroke.text), tone);
    else vline(canvas, stroke.x, stroke.y1, stroke.y2, style(stroke.ch), tone);
  }
}

export const isPresent = (cable: Cable, mode: DeskMode): boolean => !cable.presentIn || cable.presentIn.includes(mode);
export const isLive = (cable: Cable, mode: DeskMode): boolean =>
  isPresent(cable, mode) && (cable.kind === 'power' || !cable.liveIn || cable.liveIn.includes(mode));

export interface CableLook {
  tone: Tone;
  style: (text: string) => string;
}

/** How a cable looks in a state: lit and solid when it carries a picture, grey and dashed when idle, red for power. */
export function cableLook(cable: Cable, mode: DeskMode): CableLook {
  const live = isLive(cable, mode);
  return {
    tone: cable.kind === 'power' ? 'power' : live ? 'live' : 'data',
    style: live ? (text: string) => text : toIdle,
  };
}

function drawCable(canvas: Canvas, cable: Cable, mode: DeskMode): void {
  if (!isPresent(cable, mode)) return;
  const { tone, style } = cableLook(cable, mode);
  drawStrokes(canvas, cable.route.strokes, tone, style);
  // A cable that also charges its laptop turns the power colour where it plugs in.
  drawStrokes(canvas, cable.route.powerStrokes ?? [], 'power', style);
  cable.route.labels.forEach((label) => put(canvas, label.x, label.y, label.text, 'label'));
}

/**
 * Draws the whole desk for one moment. Where the variant has hotkeys, they are
 * left blank on the keyboard: they are one real button laid over the grid.
 */
export function drawDesk(desk: DeskState, windows: ScreenWindows): Canvas {
  const { variant, mode } = desk;
  const traits = TRIGGER_TRAITS[variant.trigger.kind];
  const canvas = createCanvas(DESK.w, DESK.h);
  box(canvas, DESK, 'round', 'desk');
  // The desk's state, named in the corner, so a reader always knows what they are looking at.
  // A badge that flips the desk is lit, so it reads as the thing to click.
  drawBadge(canvas, BADGE_AT.x, BADGE_AT.y, variant.stateLabel(mode), traits.badgeTone);

  MONITORS.forEach((monitor) => drawMonitor(canvas, monitor, desk));
  LAPTOPS.forEach((laptop) => drawLaptop(canvas, laptop));

  box(canvas, MAT, 'dotted', 'mat');
  box(canvas, KEYBOARD, 'round', 'device');
  keyRows(traits.usesHotkey).forEach((row, i) => put(canvas, KEYBOARD.x + 1, KEYBOARD.y + 1 + i, row, 'window'));
  MOUSE_ART.forEach((line, i) => put(canvas, MOUSE_POSITION.x, MOUSE_POSITION.y + i, line, 'device'));

  SCREEN_IDS.forEach((id) =>
    windows[id].forEach((win) => drawWindow(canvas, SCREENS[id], win)),
  );
  // Ghosts last, over the real windows: they sit on the glass only as far as Windows believes.
  const ghosts = variant.ghosts?.[mode] ?? {};
  (Object.keys(ghosts) as ScreenId[]).forEach((id) =>
    ghosts[id]?.forEach((win) => drawWindow(canvas, SCREENS[id], { ...win, ghost: true })),
  );

  // Cables go last: their plugs sit on top of the device edges they enter.
  variant.cables.forEach((cable) => drawCable(canvas, cable, mode));
  return canvas;
}
