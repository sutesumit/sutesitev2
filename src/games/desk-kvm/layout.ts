import type { Rect } from '@/games/shared/ascii/canvas';
import { DEVICE_ORDER, LINKS, linkLabel, type DeviceId, type LaptopId, type LinkId, type MonitorId } from './wiring';

export type { LaptopId, MonitorId } from './wiring';

/**
 * Where everything sits on the desk, in character cells. One cell is roughly
 * 1.35 cm of real desk, so the BenQ monitors, the two laptops, the AULA F75
 * and the mouse keep their real proportions to each other.
 */

/**
 * Every desk state any variant uses. Each variant (see variants.ts) names its
 * own two from this list, so a misspelt state fails to compile.
 */
export type DeskMode = 'sharing' | 'rogBoth' | 'onRog' | 'onLoq' | 'mirrored' | 'loqBoth' | 'ghost' | 'fixed';
/** Every device has a screen: the two monitors and the two laptops' own displays. */
export type ScreenId = DeviceId;

export const DESK: Rect = { x: 0, y: 0, w: 95, h: 32 };

/** Where the desk's state badge is written, top-left inside the desk. */
export const BADGE_AT = { x: 2, y: 1 };

export interface MonitorSpec {
  id: MonitorId;
  rect: Rect;
}

/** What the diagram calls each monitor. */
export const MONITOR_NAMES: Readonly<Record<MonitorId, string>> = { m2: 'M2', m1: 'M1' };

/** M2 on the left, M1 on the right. M1's USB-C and DP out feed the DisplayPort chain into M2. */
export const MONITORS: readonly MonitorSpec[] = [
  { id: 'm2', rect: { x: 6, y: 4, w: 39, h: 12 } },
  { id: 'm1', rect: { x: 49, y: 4, w: 39, h: 12 } },
];

export interface LaptopSpec {
  id: LaptopId;
  rect: Rect;
}

/** rect covers the lid and the base below it; the label sits under the base. */
export const LAPTOPS: readonly LaptopSpec[] = [
  { id: 'loq', rect: { x: 3, y: 21, w: 27, h: 8 } },
  { id: 'rog', rect: { x: 69, y: 21, w: 23, h: 8 } },
];

/**
 * Rows of base below the lid. The lid's bottom edge doubles as the hinge,
 * so the base is just the hinge row widened plus this one row.
 */
export const LAPTOP_BASE_ROWS = 1;

export const MAT: Rect = { x: 31, y: 21, w: 37, h: 9 };
export const KEYBOARD: Rect = { x: 33, y: 23, w: 26, h: 5 };
export const MOUSE_POSITION = { x: 61, y: 23 };
/** As tall as the keyboard: thin buttons on top, the rest is palm. */
export const MOUSE_ART = ['╭─┬─╮', '├─┴─┤', '│   │', '│   │', '╰───╯'] as const;

const KEYS_WIDTH = KEYBOARD.w - 2;
/** Which of the keyboard's three rows holds the hotkeys. */
const HOTKEY_ROW = 1;
const BLANK_KEY = '[ ]';

/** Ctrl+Shift+Alt+M. They look like four keys but act as one: hover or click any and it's all four. */
export const HOTKEY_LABELS = ['ctrl', 'shift', 'alt', 'm'] as const;
const hotkeysWidth = HOTKEY_LABELS.reduce((sum, key) => sum + key.length + 2, 0);
/** The four hotkeys as text, for figures that draw them away from the keyboard. */
export const HOTKEYS_TEXT = HOTKEY_LABELS.map((key) => `[${key}]`).join('');
export const HOTKEYS_RECT: Rect = { x: KEYBOARD.x + 1, y: KEYBOARD.y + 1 + HOTKEY_ROW, w: hotkeysWidth, h: 1 };

const BLANK_ROW = BLANK_KEY.repeat(KEYS_WIDTH / BLANK_KEY.length);

/**
 * The blank keycaps drawn on the keyboard. With hotkeys, their row is left
 * empty where the four hotkeys sit, since those are a button laid over the grid.
 */
export function keyRows(withHotkeys: boolean): readonly string[] {
  const hotkeyRow = withHotkeys
    ? ' '.repeat(hotkeysWidth) + BLANK_KEY.repeat((KEYS_WIDTH - hotkeysWidth) / BLANK_KEY.length)
    : BLANK_ROW;
  return [BLANK_ROW, hotkeyRow, `[ ][ ][${'_'.repeat(KEYS_WIDTH - 14)}][ ][ ]`];
}

/** A cable is drawn as a list of strokes; each stroke is a run of text or a vertical line. */
export type Stroke =
  | { kind: 'text'; x: number; y: number; text: string }
  | { kind: 'down'; x: number; y1: number; y2: number; ch: string };

/** A label is written in the cable's own row or column, never on top of the line itself. */
export interface CableLabel {
  x: number;
  y: number;
  text: string;
}

/** Where a cable runs and what it is called. Which cables a desk has, and when they are lit, is up to each variant. */
export interface Route {
  /** The cable's facts in wiring.ts; power leads have none. */
  link?: LinkId;
  strokes: readonly Stroke[];
  /** For a cable that also charges the laptop: the plug end, drawn in the power colour. */
  powerStrokes?: readonly Stroke[];
  labels: readonly CableLabel[];
}

/** A route for one of wiring.ts's links, labelled from the link itself. */
function linkRoute(link: LinkId, strokes: readonly Stroke[], at: { x: number; y: number }, powerStrokes?: readonly Stroke[]): Route {
  return { link, strokes, powerStrokes, labels: [{ ...at, text: linkLabel(LINKS[link]) }] };
}

/** The ROG charges from M1 over the same USB-C cable that carries its picture. */
const M1_TO_ROG_LABEL = linkLabel(LINKS.m1ToRog);

// USB-C: M2 down to the LOQ. The HDMI try at M2 used the same path with a different plug.
const M2_TO_LOQ_STROKES: readonly Stroke[] = [
  { kind: 'text', x: 8, y: 15, text: '┬' },
  { kind: 'down', x: 8, y1: 16, y2: 17, ch: '│' },
  { kind: 'text', x: 1, y: 18, text: '╭──────╯' },
  { kind: 'down', x: 1, y1: 19, y2: 26, ch: '│' },
  { kind: 'text', x: 1, y: 27, text: '╰╼' },
];

// USB-C: M1 all the way across to the LOQ, stepping under M2's label on the way.
const M1_TO_LOQ_STROKES: readonly Stroke[] = [
  { kind: 'text', x: 51, y: 15, text: '┬' },
  { kind: 'down', x: 51, y1: 16, y2: 17, ch: '│' },
  { kind: 'text', x: 33, y: 18, text: `╭${'─'.repeat(17)}╯` },
  { kind: 'text', x: 1, y: 19, text: `╭${'─'.repeat(31)}╯` },
  { kind: 'down', x: 1, y1: 20, y2: 26, ch: '│' },
  { kind: 'text', x: 1, y: 27, text: '╰╼' },
];

export const ROUTES = {
  // Wall power into the top of each monitor.
  m2Power: {
    strokes: [{ kind: 'down', x: 16, y1: 0, y2: 3, ch: '┆' }, { kind: 'text', x: 16, y: 4, text: '┴' }],
    labels: [{ x: 18, y: 2, text: 'power' }],
  },
  m1Power: {
    strokes: [{ kind: 'down', x: 78, y1: 0, y2: 3, ch: '┆' }, { kind: 'text', x: 78, y: 4, text: '┴' }],
    labels: [{ x: 72, y: 2, text: 'power' }],
  },
  // The LOQ's own charger, in from the left edge.
  loqPower: {
    strokes: [{ kind: 'text', x: 0, y: 28, text: '┄┄╼' }],
    labels: [{ x: 1, y: 29, text: 'power' }],
  },
  // DisplayPort chain over the top: M1's DP out passes its second picture to M2's DP in.
  chain: linkRoute(
    'chain',
    [
      { kind: 'text', x: 34, y: 2, text: `╭${'─'.repeat(25)}╮` },
      { kind: 'down', x: 34, y1: 3, y2: 3, ch: '│' },
      { kind: 'down', x: 60, y1: 3, y2: 3, ch: '│' },
      { kind: 'text', x: 34, y: 4, text: '┴' },
      { kind: 'text', x: 60, y: 4, text: '┴' },
    ],
    { x: 39, y: 3 },
  ),
  // DisplayPort chain in reverse: M2's DP out feeding M1's DP in, over the top and above the forward chain.
  chainBackwards: linkRoute(
    'chainBackwards',
    [
      { kind: 'text', x: 14, y: 1, text: `╭${'─'.repeat(22)}` },
      { kind: 'text', x: 53, y: 1, text: `${'─'.repeat(31)}╮` },
      { kind: 'down', x: 14, y1: 2, y2: 3, ch: '│' },
      { kind: 'down', x: 84, y1: 2, y2: 3, ch: '│' },
      { kind: 'text', x: 14, y: 4, text: '┴' },
      { kind: 'text', x: 84, y: 4, text: '┴' },
    ],
    { x: 37, y: 1 },
  ),
  // USB-C: M2 down to the LOQ.
  m2ToLoq: linkRoute('m2ToLoq', M2_TO_LOQ_STROKES, { x: 3, y: 19 }),
  // HDMI: the first try, the LOQ into M1, before the cable moved to M2.
  m1ToLoqHdmi: linkRoute('m1ToLoqHdmi', M1_TO_LOQ_STROKES, { x: 35, y: 19 }),
  // HDMI: the second try, the LOQ into M2, with the ROG keeping M1.
  m2ToLoqHdmi: linkRoute('m2ToLoqHdmi', M2_TO_LOQ_STROKES, { x: 3, y: 19 }),
  // USB-C: M1 down to the ROG, carrying its picture up and 60 W of power down.
  m1ToRog: linkRoute(
    'm1ToRog',
    [
      { kind: 'text', x: 86, y: 15, text: '┬' },
      { kind: 'down', x: 86, y1: 16, y2: 17, ch: '│' },
      { kind: 'text', x: 86, y: 18, text: '╰──────╮' },
      { kind: 'down', x: 93, y1: 19, y2: 26, ch: '│' },
    ],
    { x: 92 - M1_TO_ROG_LABEL.length, y: 19 },
    [{ kind: 'text', x: 92, y: 27, text: '╾╯' }],
  ),
  // USB-C: M1 all the way across to the LOQ, stepping under M2's label on the way.
  m1ToLoq: linkRoute('m1ToLoq', M1_TO_LOQ_STROKES, { x: 35, y: 19 }),
} satisfies Record<string, Route>;

/** The picture area of a monitor: everything inside its thin frame. */
export function monitorScreen(rect: Rect): Rect {
  return { x: rect.x + 1, y: rect.y + 1, w: rect.w - 2, h: rect.h - 2 };
}

/** A laptop's lid, inset one cell from the wider base it is hinged to. */
export function laptopLid(rect: Rect): Rect {
  return { x: rect.x + 1, y: rect.y, w: rect.w - 2, h: rect.h - LAPTOP_BASE_ROWS };
}

export function laptopScreen(rect: Rect): Rect {
  return monitorScreen(laptopLid(rect));
}

export const SCREENS: Readonly<Record<ScreenId, Rect>> = {
  m2: monitorScreen(MONITORS[0].rect),
  m1: monitorScreen(MONITORS[1].rect),
  loq: laptopScreen(LAPTOPS[0].rect),
  rog: laptopScreen(LAPTOPS[1].rect),
};

/** The screens left to right as they sit on the desk: one per device. */
export const SCREEN_IDS: readonly ScreenId[] = DEVICE_ORDER;

/** What the diagram calls each laptop: L1 is the ASUS ROG Zephyrus G14, L2 the Lenovo LOQ. */
export const LAPTOP_NAMES: Readonly<Record<LaptopId, string>> = { rog: 'L1 (ROG)', loq: 'L2 (LOQ)' };

export interface WindowSpec {
  id: string;
  title: string;
  w: number;
  /** A window Windows still places on a monitor that is showing the other laptop. */
  ghost?: boolean;
}

/** The windows on each screen, left to right, one cell apart; widths on a screen add up to its picture width. */
export type ScreenLayouts = Readonly<Record<ScreenId, readonly WindowSpec[]>>;
