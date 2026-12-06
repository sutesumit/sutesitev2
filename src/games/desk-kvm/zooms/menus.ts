import { box, createCanvas, put, type Canvas, type Rect, type Tone } from '@/games/shared/ascii/canvas';

/**
 * A sketch of ControlMyMonitor's monitor picker. A sketch, not a screenshot:
 * it keeps the choice that mattered, drawn in the same grid as the desk.
 */

export const MENU_GRID = { w: 95, h: 10 };

// ── ControlMyMonitor's monitor picker ───────────────────────────────────────

export interface PickerOption {
  name: string;
  /** Who this really is; the names alone don't say. */
  aside: string;
  result: string;
  tone: Tone;
}

/** The two BenQs as the dropdown lists them: one model name twice, told apart only by serial. */
export const PICKER_OPTIONS: readonly PickerOption[] = [
  {
    name: 'BenQ GW2485TC · serial ·········',
    aside: 'M1',
    result: 'M1 switches: right model, wrong serial',
    tone: 'warn',
  },
  {
    name: 'BenQ GW2485TC · serial ·········',
    aside: 'M2',
    result: 'M2 switches to DP: L1 has both screens',
    tone: 'live',
  },
];

const PICKER: Rect = { x: 0, y: 0, w: 80, h: 9 };
const ASIDE_X = 52;
const FIRST_OPTION_Y = 4;

/** Where each option sits, so a click on its row picks it. */
export const pickerOptionRect = (index: number): Rect => ({ x: 1, y: FIRST_OPTION_Y + index, w: PICKER.w - 2, h: 1 });

export function drawPicker(selected: number): Canvas {
  const canvas = createCanvas(MENU_GRID.w, MENU_GRID.h);
  const choice = PICKER_OPTIONS[selected];
  box(canvas, PICKER, 'square', 'device');
  put(canvas, 2, 0, ' ControlMyMonitor ', 'device');
  put(canvas, 2, 1, 'Monitor:', 'label');
  put(canvas, 11, 1, `[ ${choice.name.padEnd(PICKER.w - 18)} v ]`, 'device');
  put(canvas, 2, 2, '─'.repeat(PICKER.w - 4), 'window');
  put(canvas, 2, 3, 'pick one:', 'label');
  PICKER_OPTIONS.forEach((option, i) => {
    const isSelected = i === selected;
    put(canvas, 2, FIRST_OPTION_Y + i, `${isSelected ? '►' : ' '} ${option.name}`, isSelected ? 'live' : 'device');
    put(canvas, ASIDE_X, FIRST_OPTION_Y + i, `<- ${option.aside}`, 'label');
  });
  put(canvas, 2, FIRST_OPTION_Y + PICKER_OPTIONS.length + 1, `set input 15 (DP) -> ${choice.result}`, choice.tone);
  return canvas;
}

export const describePicker = (selected: number): string =>
  `A sketch of ControlMyMonitor's monitor list: two BenQ monitors with the same name, told apart only by serial number. Selected: ${PICKER_OPTIONS[selected].aside}. ${PICKER_OPTIONS[selected].result}.`;
