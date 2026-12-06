import { describe, expect, it } from 'vitest';
import { box, canvasToText, createCanvas, put, toRuns } from '@/games/shared/ascii/canvas';
import { DESK, HOTKEYS_RECT, KEYBOARD, SCREEN_IDS, SCREENS, keyRows, type DeskMode } from '../layout';
import { drawDesk, type ScreenWindows } from '../scene';
import { DESK_VARIANTS, type DeskVariant } from '../variants';
import { blendWindows, placeWindows } from '../windows';

const KVM = DESK_VARIANTS.kvm;
const ORIGINAL = DESK_VARIANTS.original;
const WINDOW_LAYOUTS = KVM.windows;

function settled(mode: DeskMode, variant: DeskVariant = KVM): ScreenWindows {
  return Object.fromEntries(
    SCREEN_IDS.map((id) => [id, placeWindows(variant.windows[mode][id], SCREENS[id].w)]),
  ) as unknown as ScreenWindows;
}

/** Draws a variant at rest in one of its states. */
const draw = (mode: DeskMode, variant: DeskVariant = KVM) => drawDesk({ variant, mode }, settled(mode, variant));

describe('canvas primitives', () => {
  it('draws a box with the requested corners and clears its inside', () => {
    const canvas = createCanvas(5, 3);
    put(canvas, 0, 1, 'xxxxx', 'device');
    box(canvas, { x: 0, y: 0, w: 5, h: 3 }, 'round', 'device');
    expect(canvasToText(canvas)).toBe('╭───╮\n│   │\n╰───╯');
  });

  it('drops text that runs off the canvas', () => {
    const canvas = createCanvas(3, 1);
    put(canvas, 1, 0, 'abcd', 'label');
    put(canvas, 0, 5, 'zz', 'label');
    expect(canvasToText(canvas)).toBe(' ab');
  });

  it('groups a row into runs by tone, letting spaces join their neighbours', () => {
    const canvas = createCanvas(6, 1);
    put(canvas, 0, 0, '┆', 'power');
    put(canvas, 2, 0, '──', 'device');
    expect(toRuns(canvas[0])).toEqual([
      { text: '┆ ', tone: 'power' },
      { text: '──  ', tone: 'device' },
    ]);
  });
});

describe('window layouts', () => {
  it('fills every screen exactly once the switch has settled', () => {
    for (const variant of Object.values(DESK_VARIANTS)) {
      for (const mode of variant.modes) {
        for (const id of SCREEN_IDS) {
          const placed = placeWindows(variant.windows[mode][id], SCREENS[id].w);
          const last = placed[placed.length - 1];
          expect(last.x + last.w, `${mode}/${id}`).toBe(SCREENS[id].w);
        }
      }
    }
  });

  it('grows arriving windows from nothing and shrinks leaving ones away', () => {
    const from = WINDOW_LAYOUTS.sharing.m2;
    const to = WINDOW_LAYOUTS.rogBoth.m2;
    expect(blendWindows(from, to, 0).map((w) => [w.id, w.w])).toEqual([
      ['localhost', 0],
      ['terminal', 0],
      ['github', 37],
    ]);
    expect(blendWindows(from, to, 1).map((w) => [w.id, w.w])).toEqual([
      ['localhost', 22],
      ['terminal', 14],
      ['github', 0],
    ]);
  });

  it('never lets windows spill past the screen mid-switch', () => {
    for (let step = 0; step <= 20; step += 1) {
      const t = step / 20;
      for (const variant of Object.values(DESK_VARIANTS)) {
        const [from, to] = variant.modes;
        for (const id of SCREEN_IDS) {
          const blended = blendWindows(variant.windows[from][id], variant.windows[to][id], t);
          for (const win of placeWindows(blended, SCREENS[id].w)) {
            expect(win.x + win.w).toBeLessThanOrEqual(SCREENS[id].w);
          }
        }
      }
    }
  });
});

describe('drawDesk', () => {
  it('draws a desk of the declared size', () => {
    const canvas = draw('sharing');
    expect(canvas).toHaveLength(DESK.h);
    canvas.forEach((row) => expect(row).toHaveLength(DESK.w));
  });

  it('labels M2 with whichever laptop it is showing', () => {
    expect(canvasToText(draw('sharing'))).toContain('M2 · L2 (LOQ)');
    expect(canvasToText(draw('rogBoth'))).toContain('M2 · L1 (ROG)');
  });

  it('badges the desk with its state and draws no wi-fi link', () => {
    expect(canvasToText(draw('sharing'))).toContain('[sharing]');
    expect(canvasToText(draw('rogBoth'))).toContain('[ROG-both]');
    expect(canvasToText(draw('sharing'))).not.toContain('wi-fi · MWB');
    expect(canvasToText(draw('sharing'))).not.toContain('≈');
  });

  it("lights the cable carrying M2's picture and dots the idle one", () => {
    const chainAt = (mode: DeskMode) => draw(mode)[2].slice(35, 39);
    expect(chainAt('sharing').map((cell) => cell.ch).join('')).toBe('╌╌╌╌');
    expect(chainAt('rogBoth').map((cell) => cell.ch).join('')).toBe('────');
    expect(chainAt('rogBoth')[0].tone).toBe('live');
    const loqDrop = (mode: DeskMode) => draw(mode)[22][1].ch;
    expect(loqDrop('sharing')).toBe('│');
    expect(loqDrop('rogBoth')).toBe('╎');
  });

  it('labels every cable', () => {
    const text = canvasToText(draw('sharing'));
    expect(text).toContain('DP in <── DP out');
    expect(text.split('USB-C <──> USB-C')).toHaveLength(3);
    expect(text).toContain('USB-C <──> USB-C · 60W');
    expect(text.split('power')).toHaveLength(4);
  });

  it('fills every keyboard row edge to edge', () => {
    [true, false].forEach((withHotkeys) =>
      keyRows(withHotkeys).forEach((row) => expect(row).toHaveLength(KEYBOARD.w - 2)),
    );
  });

  it('leaves room on the keyboard for the four hotkeys', () => {
    const canvas = draw('sharing');
    const { x, y, w } = HOTKEYS_RECT;
    expect(x + w).toBeLessThan(KEYBOARD.x + KEYBOARD.w - 1);
    const under = canvas[y].slice(x, x + w).map((cell) => cell.ch).join('');
    expect(under.trim()).toBe('');
  });
});

describe('original variant', () => {
  it('puts both monitors on whichever laptop holds the cable', () => {
    const onRog = canvasToText(draw('onRog', ORIGINAL));
    expect(onRog).toContain('M2 · L1 (ROG)');
    expect(onRog).toContain('M1 · L1 (ROG)');
    expect(onRog).toContain('[ROG has both]');
    const onLoq = canvasToText(draw('onLoq', ORIGINAL));
    expect(onLoq).toContain('M2 · L2 (LOQ)');
    expect(onLoq).toContain('M1 · L2 (LOQ)');
    expect(onLoq).toContain('[LOQ has both]');
  });

  it('draws only the one USB-C cable, to the plugged laptop, with the chain always lit', () => {
    for (const mode of ORIGINAL.modes) {
      const text = canvasToText(draw(mode, ORIGINAL));
      expect(text.split('USB-C <──> USB-C')).toHaveLength(2);
      expect(draw(mode, ORIGINAL)[2][35].tone).toBe('live');
    }
    expect(draw('onRog', ORIGINAL)[22][93].ch).toBe('│');
    expect(draw('onRog', ORIGINAL)[22][1].ch).toBe(' ');
    expect(draw('onLoq', ORIGINAL)[22][1].ch).toBe('│');
    expect(draw('onLoq', ORIGINAL)[22][93].ch).toBe(' ');
  });

  it('has no hotkeys, so the keyboard is all blank keys', () => {
    const { x, y, w } = HOTKEYS_RECT;
    const row = draw('onRog', ORIGINAL)[y].slice(x, x + w).map((cell) => cell.ch).join('');
    expect(row.startsWith('[ ]')).toBe(true);
  });
});

describe('power over USB-C', () => {
  it('turns the ROG cable red where it plugs in, and only that cable', () => {
    for (const [variant, mode] of [[KVM, 'sharing'], [ORIGINAL, 'onRog']] as const) {
      const canvas = draw(mode, variant);
      expect(canvas[27][92]).toEqual({ ch: '╾', tone: 'power' });
      expect(canvas[27][93]).toEqual({ ch: '╯', tone: 'power' });
      expect(canvas[26][93].tone).toBe('live');
      expect(canvasToText(canvas)).toContain('· 60W');
    }
    const onLoq = draw('onLoq', ORIGINAL);
    expect(onLoq[27][2]).toEqual({ ch: '╼', tone: 'live' });
    expect(canvasToText(onLoq)).not.toContain('60W');
  });
});

describe('the history variants', () => {
  it('mirrors both monitors when the LOQ’s HDMI feeds M1', () => {
    const canvas = draw('mirrored', DESK_VARIANTS.mirror);
    const text = canvasToText(canvas);
    expect(text).toContain('M2 · L2 (LOQ)');
    expect(text).toContain('M1 · L2 (LOQ)');
    expect(text).toContain('[mirrored]');
    expect(text).toContain('HDMI <──> HDMI');
    // The mirror is what the chain is doing: it carries, lit, the same picture to M2.
    expect(canvas[2][35].tone).toBe('live');
  });

  it('brings the LOQ into M2 over HDMI with the chain idle', () => {
    const canvas = draw('sharing', DESK_VARIANTS.hdmiAtM2);
    const text = canvasToText(canvas);
    expect(text).toContain('M2 · L2 (LOQ)');
    expect(text).toContain('M1 · L1 (ROG)');
    expect(text).toContain('HDMI <──> HDMI');
    expect(canvas[2].slice(35, 39).map((cell) => cell.ch).join('')).toBe('╌╌╌╌');
  });

  it('puts the LOQ at the head of a reversed chain, the ROG’s link idle', () => {
    const canvas = draw('loqBoth', DESK_VARIANTS.chainBackwards);
    const text = canvasToText(canvas);
    expect(text).toContain('M1 · L2 (LOQ)');
    expect(text).toContain('M2 · L2 (LOQ)');
    expect(text).toContain('[LOQ-both]');
    expect(text).toContain('DP out ──> DP in');
    expect(canvas[2][14].ch).toBe('│');
    // The ROG stays in M1’s USB-C, connected but not selected.
    expect(canvas[19][93].ch).toBe('╎');
  });

  it('shows the bidirectional future with both chains and no wi-fi link', () => {
    const canvas = draw('loqBoth', DESK_VARIANTS.future);
    const text = canvasToText(canvas);
    expect(text).toContain('DP in <── DP out');
    expect(text).toContain('DP out ──> DP in');
    expect(text).not.toContain('wi-fi');
    expect(canvas[1][14].ch).toBe('╭');
    expect(canvas[2][14].ch).toBe('│');
    expect(canvas[2][35].tone).toBe('data');
  });
});
