import { describe, expect, it } from 'vitest';
import { canvasSize, canvasToText, createCanvas, type Canvas } from '@/games/shared/ascii/canvas';
import { drawArrow } from '@/games/shared/ascii/flow';
import { ROUTES, SCREEN_IDS, SCREENS, type DeskMode } from '../layout';
import { drawDesk, type ScreenWindows } from '../scene';
import { chainOut, picturesSent, selectedInput } from '../signal';
import { DESK_VARIANTS, type DeskState, type DeskVariant } from '../variants';
import { placeWindows } from '../windows';
import { LINKS, linkLabel } from '../wiring';
import { drawHotkeyFlow, drawMwb } from '../zooms/flows';
import { drawPicker, PICKER_OPTIONS } from '../zooms/menus';
import { drawPorts, portColumn, PORTS_GRID } from '../zooms/ports';
import { drawUsbC } from '../zooms/usb-c';

const { kvm: KVM, original: ORIGINAL, mirror: MIRROR, ghost: GHOST } = DESK_VARIANTS;
const text = (canvas: Canvas): string => canvasToText(canvas);
const at = (variant: DeskVariant, mode: DeskMode): DeskState => ({ variant, mode });

function settledDesk(variant: DeskVariant, mode: DeskMode): Canvas {
  const windows = Object.fromEntries(
    SCREEN_IDS.map((id) => [id, placeWindows(variant.windows[mode][id], SCREENS[id].w)]),
  ) as unknown as ScreenWindows;
  return drawDesk({ variant, mode }, windows);
}

describe('shared arrows', () => {
  it('turns down and then on, with corners at the turn', () => {
    const canvas = createCanvas(6, 3);
    drawArrow(canvas, { from: { x: 0, y: 0 }, to: { x: 5, y: 2 }, turnAt: 2 });
    expect(text(canvas)).toBe('──╮   \n  │   \n  ╰──>');
  });
});

describe('wiring', () => {
  it('labels every desk cable from its link', () => {
    for (const route of Object.values(ROUTES)) {
      if (!('link' in route) || !route.link) continue;
      expect(route.labels[0].text).toBe(linkLabel(LINKS[route.link]));
    }
  });

  it('reads a chain from DP OUT to DP IN, whichever way it runs', () => {
    expect(linkLabel(LINKS.chain)).toBe('DP in <── DP out');
    expect(linkLabel(LINKS.chainBackwards)).toBe('DP out ──> DP in');
  });
});

describe('signal', () => {
  it("hands M2 between the LOQ's USB-C and the ROG's chain", () => {
    expect(selectedInput(at(KVM, 'sharing'), 'm2')?.link.to.port).toBe('usbC');
    expect(selectedInput(at(KVM, 'rogBoth'), 'm2')?.link.to.port).toBe('dpIn');
    expect(selectedInput(at(KVM, 'rogBoth'), 'm1')?.id).toBe('m1ToRog');
  });

  it('counts a second picture only when the chain forwards one', () => {
    expect(picturesSent(at(KVM, 'sharing'), 'rog')).toBe(1);
    expect(picturesSent(at(KVM, 'rogBoth'), 'rog')).toBe(2);
    expect(picturesSent(at(KVM, 'rogBoth'), 'loq')).toBe(0);
    expect(picturesSent(at(ORIGINAL, 'onLoq'), 'loq')).toBe(2);
  });

  it('mirrors over the chain when M1 is fed over HDMI', () => {
    expect(chainOut(at(MIRROR, 'mirrored'), 'm1')?.mirrors).toBe(true);
    expect(picturesSent(at(MIRROR, 'mirrored'), 'loq')).toBe(1);
  });
});

describe('ports zoom', () => {
  it('lights the input M2 is showing, and moves it with the hotkey', () => {
    const row = 5;
    const usbC = portColumn('m2', 'usbC');
    const dpIn = portColumn('m2', 'dpIn');
    expect(drawPorts(at(KVM, 'sharing'))[row][usbC].tone).toBe('live');
    expect(drawPorts(at(KVM, 'sharing'))[row][dpIn].tone).toBe('device');
    expect(drawPorts(at(KVM, 'rogBoth'))[row][dpIn].tone).toBe('live');
  });

  it('tells the MST story: two pictures out of the ROG, the second down the chain', () => {
    const rogBoth = text(drawPorts(at(KVM, 'rogBoth')));
    expect(rogBoth).toContain('sends 2 pictures');
    expect(rogBoth).toContain('carries picture #2');
    expect(rogBoth).toContain('shows L1 (ROG) · picture #2, chained');
    expect(rogBoth).toContain('plugged, not shown');
    expect(text(drawPorts(at(KVM, 'sharing')))).toContain('not selected');
  });

  it('follows the one cable in the original desk', () => {
    expect(text(drawPorts(at(ORIGINAL, 'onLoq')))).toContain('shows L2 (LOQ) · picture #1');
    expect(text(drawPorts(at(ORIGINAL, 'onRog')))).toContain('charged by M1 · 60W');
  });
});

describe('the other zooms', () => {
  it('draws every zoom on a full, even grid', () => {
    const canvases = [drawPorts(at(KVM, 'sharing')), drawUsbC(), drawHotkeyFlow('sharing'), drawMwb(), drawPicker(0)];
    for (const canvas of canvases) {
      const { w } = canvasSize(canvas);
      expect(w).toBe(PORTS_GRID.w);
      canvas.forEach((row) => expect(row).toHaveLength(w));
    }
  });

  it('charges only the ROG through its cable', () => {
    const usbC = text(drawUsbC());
    expect(usbC).toContain('60W charge');
    expect(usbC).toContain('wants 65W+, so it keeps its own brick');
  });

  it('flips the order of the two tools with the direction', () => {
    expect(text(drawHotkeyFlow('sharing'))).toContain('1. input → USB-C');
    expect(text(drawHotkeyFlow('sharing'))).toContain('M2: off');
    expect(text(drawHotkeyFlow('rogBoth'))).toContain('1. M2 on, wait 3 s');
    expect(text(drawHotkeyFlow('rogBoth'))).toContain('M2 input: DP IN');
  });

  it('switches the wrong monitor until the serial for M2 is picked', () => {
    expect(text(drawPicker(0))).toContain('wrong serial');
    const m2 = PICKER_OPTIONS.findIndex((option) => option.aside === 'M2');
    expect(text(drawPicker(m2))).toContain('M2 switches to DP');
  });
});

describe('ghost variant', () => {
  it('strands a dotted terminal on M2 until the new script moves it to M1', () => {
    const ghost = settledDesk(GHOST, 'ghost');
    expect(text(ghost)).toContain('L1 terminal');
    expect(text(ghost)).toContain('M2 · L2 (LOQ)');
    const at = SCREENS.m2;
    expect(ghost[at.y][at.x + 18]).toEqual({ ch: '┌', tone: 'buried' });
    expect(ghost[1][2]).toEqual({ ch: '[', tone: 'live' });
    const fixed = text(settledDesk(GHOST, 'fixed'));
    expect(fixed).not.toContain('L1 terminal');
    expect(fixed).toContain('terminal');
    expect(fixed).toContain('[new script]');
  });
});
