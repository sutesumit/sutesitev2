import { createCanvas, put, type Canvas, type Tone } from '@/games/shared/ascii/canvas';
import { LAPTOP_NAMES, MONITOR_NAMES, type LaptopId, type MonitorId } from '../layout';
import { LAPTOP_MIN_WATTS, LINKS, MONITOR_USB_C_WATTS, type LinkId } from '../wiring';

/**
 * The zoom into the two USB-C cables: what travels each way inside them.
 * The picture goes up from the laptop; a charge comes back down only where
 * the monitor gives what the laptop asks for. All of it read from wiring.ts.
 */

export const USB_C_GRID = { w: 95, h: 9 };

/** The cables this zoom opens up, top to bottom. */
const CABLES: readonly LinkId[] = ['m1ToRog', 'm2ToLoq'];

const CABLE_START = 12;
const CABLE_END = 82;

/** An arrow across the cable's length with its label set into it, like "──── picture ────>". */
function lane(canvas: Canvas, y: number, label: string, tone: Tone, toMonitor: boolean): void {
  const length = CABLE_END - CABLE_START - 1;
  const lead = 4;
  const body = `${'─'.repeat(lead)} ${label} `.padEnd(length - 1, '─');
  put(canvas, CABLE_START + 1, y, toMonitor ? `${body}>` : `<${body}`, tone);
}

function drawCable(canvas: Canvas, id: LinkId, y: number): void {
  const link = LINKS[id];
  const laptop = link.from.device as LaptopId;
  const monitor = MONITOR_NAMES[link.to.device as MonitorId];
  put(canvas, 1, y, LAPTOP_NAMES[laptop], 'device');
  const span = CABLE_END - CABLE_START - 1;
  const name = ' USB-C ';
  const side = Math.floor((span - name.length) / 2);
  put(canvas, CABLE_START, y, `╞${'═'.repeat(side)}${name}${'═'.repeat(span - side - name.length)}╡`, 'device');
  put(canvas, CABLE_END + 2, y, monitor, 'device');

  lane(canvas, y + 1, 'picture: DisplayPort, carried over USB-C', 'live', true);
  const minWatts = LAPTOP_MIN_WATTS[laptop];
  if (link.chargeWatts) {
    lane(canvas, y + 2, `${link.chargeWatts}W charge, back down the same cable`, 'power', false);
  } else if (minWatts) {
    put(
      canvas,
      CABLE_START + 1,
      y + 2,
      `╳  no charge: ${monitor} gives ${MONITOR_USB_C_WATTS}W, ${LAPTOP_NAMES[laptop]} wants ${minWatts}W+, so it keeps its own brick`,
      'warn',
    );
  }
}

export function drawUsbC(): Canvas {
  const canvas = createCanvas(USB_C_GRID.w, USB_C_GRID.h);
  CABLES.forEach((id, i) => drawCable(canvas, id, 1 + i * 4));
  return canvas;
}

export const USB_C_DESCRIPTION =
  'Two USB-C cables opened up. L1 (the ROG) to M1 carries the picture up and a 60 watt charge back down. L2 (the LOQ) to M2 carries the picture only; the LOQ wants more than 60 watts, so it keeps its own charger.';
