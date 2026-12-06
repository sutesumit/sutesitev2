import { badgeRect, createCanvas, drawBadge, put, type Canvas, type Rect } from '@/games/shared/ascii/canvas';
import { drawArrow, drawDownArrow, drawNode, type FlowNode } from '@/games/shared/ascii/flow';
import type { DeskMode } from '../layout';
import { selectedInput } from '../signal';
import { DESK_VARIANTS, laptopShownOn } from '../variants';
import { MONITOR_PORTS } from '../wiring';

/**
 * Two zooms that follow a signal instead of a cable: the hotkey's path from
 * keys to screen, and Mouse Without Borders' path from one laptop to the
 * other. Both drawn with the shared box-and-arrow helpers.
 */

export const FLOW_GRID = { w: 95, h: 17 };

// ── The hotkey, from keys to screen ─────────────────────────────────────────

const KVM = DESK_VARIANTS.kvm;
const HOTKEY_BADGE_AT = { x: 30, y: 1 };
const COLUMN_W = 26;
/** The keycaps sit on the first line of the first box; the overlay button draws them. */
export const FLOW_HOTKEYS: Rect = { x: 2, y: 1, w: 21, h: 1 };
export const hotkeyFlowBadgeRect = (label: string): Rect => badgeRect(HOTKEY_BADGE_AT.x, HOTKEY_BADGE_AT.y, label);

/**
 * The order the script works in, which depends on the direction: handing M2
 * to the LOQ flips the input first, then turns M2 off on the ROG; taking it
 * back turns M2 on, waits for the link, then flips the input.
 */
function steps(mode: DeskMode): { ddc: string; display: string } {
  return mode === 'sharing'
    ? { ddc: '1. input → USB-C', display: '2. M2 off on L1' }
    : { ddc: '2. input → DP', display: '1. M2 on, wait 3 s' };
}

export function drawHotkeyFlow(mode: DeskMode): Canvas {
  const canvas = createCanvas(FLOW_GRID.w, FLOW_GRID.h);
  drawBadge(canvas, HOTKEY_BADGE_AT.x, HOTKEY_BADGE_AT.y, KVM.stateLabel(mode));
  const step = steps(mode);
  const input = selectedInput({ variant: KVM, mode }, 'm2')?.link.to.port;
  const inputLabel = MONITOR_PORTS.find((port) => port.id === input)?.label ?? 'none';
  const m2On = mode === 'rogBoth';

  const nodes: FlowNode[] = [
    { x: 0, y: 0, w: COLUMN_W, lines: [' '.repeat(FLOW_HOTKEYS.w), { text: 'on L1 (ROG)', tone: 'label' }] },
    { x: 0, y: 6, w: COLUMN_W, lines: ['Start Menu shortcut', { text: '"Switch Monitor 2"', tone: 'label' }] },
    { x: 0, y: 12, w: COLUMN_W, lines: ['rog-toggle.bat', { text: "reads M2's input first", tone: 'label' }] },
    {
      x: 34,
      y: 4,
      w: COLUMN_W,
      lines: ['ControlMyMonitor', { text: 'DDC/CI, over the cable', tone: 'label' }, { text: step.ddc, tone: 'live' }],
    },
    {
      x: 34,
      y: 12,
      w: COLUMN_W,
      lines: ['MultiMonitorTool', { text: 'L1 Windows displays', tone: 'label' }, { text: step.display, tone: 'live' }],
    },
    {
      x: 68,
      y: 4,
      w: 27,
      title: 'the monitor',
      lines: [`M2 input: ${inputLabel}`, { text: `shows ${laptopShownOn({ variant: KVM, mode }, 'm2')}`, tone: 'live' }, ''],
    },
    {
      x: 68,
      y: 12,
      w: 27,
      title: 'Windows on L1',
      lines: [`M2: ${m2On ? 'on' : 'off'}`, { text: m2On ? 'L1 has both screens' : 'windows move to M1', tone: 'live' }, ''],
    },
  ];
  nodes.forEach((node) => drawNode(canvas, node));

  drawDownArrow(canvas, 12, 4, 5);
  drawDownArrow(canvas, 12, 10, 11);
  // rog-toggle.bat runs both tools: straight on to MultiMonitorTool, and up to ControlMyMonitor.
  drawArrow(canvas, { from: { x: 26, y: 13 }, to: { x: 33, y: 13 } });
  drawArrow(canvas, { from: { x: 29, y: 13 }, to: { x: 33, y: 5 }, turnAt: 29 });
  put(canvas, 29, 13, '┴', 'label');
  drawArrow(canvas, { from: { x: 60, y: 5 }, to: { x: 67, y: 5 }, tone: 'live' });
  drawArrow(canvas, { from: { x: 60, y: 13 }, to: { x: 67, y: 13 }, tone: 'live' });
  return canvas;
}

export const describeHotkeyFlow = (mode: DeskMode): string =>
  `The hotkey's path: Ctrl+Shift+Alt+M on L1 runs a Start Menu shortcut, which runs rog-toggle.bat, which runs ControlMyMonitor to switch M2's input and MultiMonitorTool to turn M2 ${mode === 'sharing' ? 'off' : 'on'} in L1's Windows. M2 now shows ${laptopShownOn({ variant: KVM, mode }, 'm2')}.`;

// ── Mouse Without Borders ───────────────────────────────────────────────────

export const MWB_GRID = { w: 95, h: 11 };

export function drawMwb(): Canvas {
  const canvas = createCanvas(MWB_GRID.w, MWB_GRID.h);
  const nodes: FlowNode[] = [
    { x: 0, y: 0, w: 18, lines: ['keyboard', { text: 'AULA F75', tone: 'label' }] },
    { x: 0, y: 5, w: 18, lines: ['mouse', { text: '2.4 GHz dongle', tone: 'label' }] },
    {
      x: 23,
      y: 2,
      w: 24,
      title: 'the captain',
      lines: ['L1 (ROG)', { text: 'catches every input', tone: 'label' }, { text: 'and sends it on', tone: 'label' }],
    },
    {
      x: 71,
      y: 2,
      w: 24,
      lines: ['L2 (LOQ)', { text: 'the cursor and keys', tone: 'label' }, { text: 'arrive here', tone: 'label' }],
    },
  ];
  nodes.forEach((node) => drawNode(canvas, node));

  drawArrow(canvas, { from: { x: 18, y: 1 }, to: { x: 22, y: 3 }, turnAt: 20 });
  drawArrow(canvas, { from: { x: 18, y: 6 }, to: { x: 22, y: 5 }, turnAt: 20 });
  drawArrow(canvas, { from: { x: 47, y: 4 }, to: { x: 70, y: 4 }, tone: 'live', both: true, line: { h: '═', v: '║' } });
  put(canvas, 50, 3, 'Wi-Fi · same subnet', 'label');
  put(canvas, 50, 5, 'paired by a key', 'label');
  put(canvas, 23, 8, 'clipboard and files (up to 100 MB a copy) go both ways', 'live');
  put(canvas, 23, 9, 'one network packet per mouse event, no batching: a beat behind on Wi-Fi', 'warn');
  return canvas;
}

export const MWB_DESCRIPTION =
  'Mouse Without Borders: the keyboard and mouse are attached to L1, the ROG, which captures their input and sends it over Wi-Fi to L2, the LOQ. The clipboard and files go both ways. Every mouse event is its own network packet, so the far cursor lags a little.';
