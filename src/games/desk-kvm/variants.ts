import type { Tone } from '@/games/shared/ascii/canvas';
import {
  LAPTOP_NAMES,
  ROUTES,
  type DeskMode,
  type LaptopId,
  type MonitorId,
  type Route,
  type ScreenId,
  type ScreenLayouts,
} from './layout';
import type { PlacedWindow } from './windows';

/**
 * One version of the desk. The drawing is shared; a variant decides which
 * cables exist and when they are lit, which laptop each monitor shows, the
 * windows on every screen, and what flips the desk between its two states.
 */

export interface Cable {
  route: Route;
  kind: 'power' | 'video';
  /** States in which a video cable carries a picture (drawn solid and lit). Omitted: always. */
  liveIn?: readonly DeskMode[];
  /** States in which the cable is plugged in at all. Omitted: always. */
  presentIn?: readonly DeskMode[];
}

export type Trigger<M extends DeskMode = DeskMode> =
  /** Ctrl+Shift+Alt+M on the keyboard flips the desk. */
  | { kind: 'hotkey' }
  /** Moving the one USB-C cable: clicking a laptop plugs the monitors into it. */
  | { kind: 'replug'; modeFor: Readonly<Record<LaptopId, M>> }
  /** A setting rather than a key: clicking the state badge flips the desk. */
  | { kind: 'toggle' }
  /** A snapshot from the desk's history: it sits in its one state, unswitchable. */
  | { kind: 'static' };

export type TriggerKind = Trigger['kind'];

export interface TriggerTraits {
  /** Ctrl+Shift+Alt+M drives it: the keyboard draws the hotkeys as a button, and the figure listens for the chord. */
  usesHotkey: boolean;
  /** The state badge is the button, so it is drawn lit to read as the thing to click. */
  badgeTone: Tone;
  /** What the ports zoom writes between its laptops, and whether on the hotkeys' row or the one below. */
  portsHint?: { text: string; belowHotkeys: boolean };
}

/** What each kind of trigger means for the figures, so the desk and the zooms read it from one place. */
export const TRIGGER_TRAITS: Readonly<Record<TriggerKind, TriggerTraits>> = {
  hotkey: { usesHotkey: true, badgeTone: 'label', portsHint: { text: 'on L1: hands M2 over', belowHotkeys: true } },
  replug: { usesHotkey: false, badgeTone: 'label', portsHint: { text: 'click a laptop to move the cable', belowHotkeys: false } },
  toggle: { usesHotkey: false, badgeTone: 'live' },
  static: { usesHotkey: false, badgeTone: 'label' },
};

/**
 * A desk variant whose states are M. Methods take M, so a variant written for
 * its own two states can stand in for the general DeskVariant.
 */
export interface DeskVariant<M extends DeskMode = DeskMode> {
  /** The two states; the first is where the desk starts. A static variant names its one state twice. */
  modes: readonly [M, M];
  trigger: Trigger<M>;
  cables: readonly Cable[];
  owner(monitor: MonitorId, mode: M): LaptopId;
  windows: Readonly<Record<M, ScreenLayouts>>;
  /** Windows Windows still places on a screen that shows the other laptop, drawn over it at a fixed spot. */
  ghosts?: Readonly<Partial<Record<M, Partial<Record<ScreenId, readonly PlacedWindow[]>>>>>;
  /** Names the figure, ahead of the caption: which setup this is. */
  title: string;
  caption: string;
  describe(mode: M): string;
  /** Names the desk's state, drawn as a badge in the diagram's top-left corner. */
  stateLabel(mode: M): string;
}

/**
 * Checks a variant against its own states (every state has windows, the
 * replug targets are real states), then widens it for the figures. The figures
 * only ever hand a variant one of its own modes, so the widening is safe.
 */
function defineVariant<M extends DeskMode>(variant: DeskVariant<M>): DeskVariant {
  return variant as unknown as DeskVariant;
}

/** One moment of one desk: which variant, in which of its states. */
export interface DeskState {
  variant: DeskVariant;
  mode: DeskMode;
}

/** The name of the laptop a monitor is showing in this state. */
export const laptopShownOn = ({ variant, mode }: DeskState, monitor: MonitorId): string =>
  LAPTOP_NAMES[variant.owner(monitor, mode)];

const POWER: readonly Cable[] = [
  { route: ROUTES.m2Power, kind: 'power' },
  { route: ROUTES.m1Power, kind: 'power' },
  { route: ROUTES.loqPower, kind: 'power' },
];

const LAYOUT_NOTE =
  'A desk drawn in box characters: two monitors above two laptops, L2 (the LOQ) on the left and L1 (the ROG) on the right, with a keyboard and mouse on a mat between them.';

/** Today's desk: both laptops wired in, and a hotkey on the ROG hands M2 between them. */
const KVM: DeskVariant = defineVariant<'sharing' | 'rogBoth'>({
  modes: ['sharing', 'rogBoth'],
  trigger: { kind: 'hotkey' },
  cables: [
    ...POWER,
    { route: ROUTES.chain, kind: 'video', liveIn: ['rogBoth'] },
    { route: ROUTES.m2ToLoq, kind: 'video', liveIn: ['sharing'] },
    { route: ROUTES.m1ToRog, kind: 'video' },
  ],
  owner: (monitor, mode) => (monitor === 'm2' && mode === 'sharing' ? 'loq' : 'rog'),
  windows: {
    sharing: {
      m2: [{ id: 'github', title: 'github', w: 37 }],
      m1: [
        { id: 'vscode', title: 'vs code', w: 22 },
        { id: 'terminal', title: 'terminal', w: 14 },
      ],
      loq: [{ id: 'slack', title: 'slack', w: 23 }],
      rog: [{ id: 'pi', title: 'pi', w: 19 }],
    },
    rogBoth: {
      m2: [
        { id: 'localhost', title: 'localhost:3000', w: 22 },
        { id: 'terminal', title: 'terminal', w: 14 },
      ],
      m1: [{ id: 'vscode', title: 'vs code', w: 37 }],
      loq: [{ id: 'github', title: 'github', w: 23 }],
      rog: [{ id: 'pi', title: 'pi', w: 19 }],
    },
  },
  title: 'Setup now',
  caption:
    'ctrl + shift + alt + m on the ROG switches M2’s input: USB-C from the LOQ, or DisplayPort from the ROG through M1. M1 always stays on the ROG. the keyboard and mouse stay on the ROG; Mouse Without Borders carries them to the LOQ over wi-fi — the one link not drawn, to keep the desk uncrowded. solid cables carry a picture; dashed ones are connected but not selected.',
  describe: (mode) =>
    `${LAYOUT_NOTE} The left monitor, M2, is showing ${laptopShownOn({ variant: KVM, mode }, 'm2')}.`,
  stateLabel: (mode) => (mode === 'sharing' ? 'sharing' : 'ROG-both'),
});

/** The desk before: one USB-C cable from M1, moved by hand to whichever laptop needed the monitors. */
const ORIGINAL: DeskVariant = defineVariant<'onRog' | 'onLoq'>({
  modes: ['onRog', 'onLoq'],
  trigger: { kind: 'replug', modeFor: { rog: 'onRog', loq: 'onLoq' } },
  cables: [
    ...POWER,
    { route: ROUTES.chain, kind: 'video' },
    { route: ROUTES.m1ToRog, kind: 'video', presentIn: ['onRog'] },
    { route: ROUTES.m1ToLoq, kind: 'video', presentIn: ['onLoq'] },
  ],
  owner: (_monitor, mode) => (mode === 'onRog' ? 'rog' : 'loq'),
  windows: {
    onRog: {
      m2: [
        { id: 'localhost', title: 'localhost:3000', w: 22 },
        { id: 'terminal', title: 'terminal', w: 14 },
      ],
      m1: [{ id: 'vscode', title: 'vs code', w: 37 }],
      loq: [{ id: 'github', title: 'github', w: 23 }],
      rog: [{ id: 'pi', title: 'pi', w: 19 }],
    },
    onLoq: {
      m2: [{ id: 'github', title: 'github', w: 37 }],
      m1: [{ id: 'slack', title: 'slack', w: 37 }],
      loq: [{ id: 'docs', title: 'docs', w: 23 }],
      rog: [{ id: 'vscode', title: 'vs code', w: 19 }],
    },
  },
  title: 'Setup then',
  caption:
    'one USB-C cable from M1 ran the whole desk: M1 showed the laptop it was plugged into and passed a second picture to M2 over DisplayPort. switching laptops meant unplugging that cable and plugging it into the other one.',
  describe: (mode) =>
    `${LAYOUT_NOTE} One USB-C cable runs from M1 to ${laptopShownOn({ variant: ORIGINAL, mode }, 'm1')}, and both monitors show it.`,
  stateLabel: (mode) => (mode === 'onRog' ? 'ROG has both' : 'LOQ has both'),
});

/** The first wiring try: the LOQ's HDMI into M1, which mirrored instead of chaining. */
const MIRROR: DeskVariant = defineVariant<'mirrored'>({
  modes: ['mirrored', 'mirrored'],
  trigger: { kind: 'static' },
  cables: [
    ...POWER,
    // Live in the only sense a mirror is: the chain passes M1's picture along, same picture and all.
    { route: ROUTES.chain, kind: 'video' },
    { route: ROUTES.m1ToLoqHdmi, kind: 'video' },
  ],
  owner: () => 'loq',
  windows: {
    mirrored: {
      m2: [{ id: 'github', title: 'github', w: 37 }],
      m1: [{ id: 'github', title: 'github', w: 37 }],
      loq: [{ id: 'docs', title: 'docs', w: 23 }],
      rog: [{ id: 'vscode', title: 'vs code', w: 19 }],
    },
  },
  title: 'HDMI into M1',
  caption:
    'the first try: the LOQ’s HDMI into M1. the GW2485TC chains over DisplayPort only — on an HDMI input it mirrors its picture out of DP OUT instead of forwarding a second stream. both monitors showed the same thing, and Windows saw two screens where the design wanted three.',
  describe: () => `${LAYOUT_NOTE} Both monitors are showing the LOQ: the same picture, mirrored over the chain.`,
  stateLabel: () => 'mirrored',
});

/** The second try: the LOQ's HDMI moved to M2, the ROG keeping M1, M2's Input key doing the switching. */
const HDMI_AT_M2: DeskVariant = defineVariant<'sharing'>({
  modes: ['sharing', 'sharing'],
  trigger: { kind: 'static' },
  cables: [
    ...POWER,
    // The chain carries the ROG's second picture only when M2 picks DisplayPort; here it is idle.
    { route: ROUTES.chain, kind: 'video', liveIn: ['rogBoth'] },
    { route: ROUTES.m2ToLoqHdmi, kind: 'video' },
    { route: ROUTES.m1ToRog, kind: 'video' },
  ],
  owner: (monitor) => (monitor === 'm2' ? 'loq' : 'rog'),
  windows: {
    sharing: {
      m2: [{ id: 'github', title: 'github', w: 37 }],
      m1: [
        { id: 'vscode', title: 'vs code', w: 22 },
        { id: 'terminal', title: 'terminal', w: 14 },
      ],
      loq: [{ id: 'slack', title: 'slack', w: 23 }],
      rog: [{ id: 'pi', title: 'pi', w: 19 }],
    },
  },
  title: 'HDMI into M2',
  caption:
    'the HDMI cable moved to M2, the ROG keeping M1: M2’s Input key flipped between each laptop having a screen and the ROG having both, with the chain (dashed here) carrying the ROG’s second picture when M2 picked DisplayPort. swapping the HDMI for a USB-C cable brought DisplayPort 1.4 with it.',
  describe: () => `${LAYOUT_NOTE} M2 is showing the LOQ over HDMI while M1 shows the ROG.`,
  stateLabel: () => 'sharing',
});

/** The third wiring: the one DP cable run backwards, the LOQ at the head of the chain. */
const CHAIN_BACKWARDS: DeskVariant = defineVariant<'loqBoth'>({
  modes: ['loqBoth', 'loqBoth'],
  trigger: { kind: 'static' },
  cables: [
    ...POWER,
    { route: ROUTES.m2ToLoq, kind: 'video' },
    { route: ROUTES.chainBackwards, kind: 'video' },
    // The ROG stays in M1's USB-C, connected but not selected while M1 shows the chain.
    { route: ROUTES.m1ToRog, kind: 'video', liveIn: ['sharing'] },
  ],
  owner: () => 'loq',
  windows: {
    loqBoth: {
      m2: [{ id: 'github', title: 'github', w: 37 }],
      m1: [{ id: 'slack', title: 'slack', w: 37 }],
      loq: [{ id: 'docs', title: 'docs', w: 23 }],
      rog: [{ id: 'pi', title: 'pi', w: 19 }],
    },
  },
  title: 'The chain, reversed',
  caption:
    'the one DP cable run backwards, M2’s DP OUT into M1’s DP IN: the LOQ at the head of the chain, driving both monitors, with M1’s Input key doing the switching — sharing, or both screens on the LOQ. the ROG stays in M1’s USB-C, connected but not selected. flipping the cable forward again gave the wiring the desk still runs on.',
  describe: () =>
    `${LAYOUT_NOTE} Both monitors are showing the LOQ: M2 over USB-C, M1 through the reversed DisplayPort chain.`,
  stateLabel: () => 'LOQ-both',
});

/** The open future: a second DP cable makes the chain bidirectional. */
const FUTURE: DeskVariant = defineVariant<'loqBoth'>({
  modes: ['loqBoth', 'loqBoth'],
  trigger: { kind: 'static' },
  cables: [
    ...POWER,
    { route: ROUTES.chain, kind: 'video', liveIn: ['rogBoth'] },
    { route: ROUTES.m2ToLoq, kind: 'video' },
    { route: ROUTES.chainBackwards, kind: 'video' },
    { route: ROUTES.m1ToRog, kind: 'video', liveIn: ['sharing'] },
  ],
  owner: () => 'loq',
  windows: {
    loqBoth: {
      m2: [{ id: 'github', title: 'github', w: 37 }],
      m1: [{ id: 'slack', title: 'slack', w: 37 }],
      loq: [{ id: 'docs', title: 'docs', w: 23 }],
      rog: [{ id: 'pi', title: 'pi', w: 19 }],
    },
  },
  title: 'The next cable',
  caption:
    'what a second DP cable would buy: M2’s DP OUT into M1’s DP IN, the chain bidirectional, either laptop able to hold both monitors at two presses per handover. a USB-C-to-DP cable into M1’s spare input would let the LOQ reach that screen too, one press on M1 flipping both at once.',
  describe: () =>
    `${LAYOUT_NOTE} Both monitors are showing the LOQ: M2 over USB-C, M1 through a second, reversed DisplayPort cable.`,
  stateLabel: () => 'LOQ-both',
});

/**
 * The ghost screen. M2 shows the LOQ, but the ROG's link to M2 stays up, so
 * Windows on the ROG still puts windows there. The old script only flipped
 * M2's input; the hotkey's script also turns M2 off in the ROG's Windows,
 * which moves the stranded window back to a screen the ROG can show.
 */
const GHOST: DeskVariant = defineVariant<'ghost' | 'fixed'>({
  modes: ['ghost', 'fixed'],
  trigger: { kind: 'toggle' },
  // Today's three cables, settled in sharing: M2 on the LOQ's USB-C, the chain connected but not selected.
  cables: [
    ...POWER,
    { route: ROUTES.chain, kind: 'video', liveIn: [] },
    { route: ROUTES.m2ToLoq, kind: 'video' },
    { route: ROUTES.m1ToRog, kind: 'video' },
  ],
  owner: (monitor) => (monitor === 'm2' ? 'loq' : 'rog'),
  windows: {
    ghost: {
      m2: [{ id: 'github', title: 'github', w: 37 }],
      m1: [{ id: 'vscode', title: 'vs code', w: 37 }],
      loq: [{ id: 'slack', title: 'slack', w: 23 }],
      rog: [{ id: 'pi', title: 'pi', w: 19 }],
    },
    fixed: {
      m2: [{ id: 'github', title: 'github', w: 37 }],
      m1: [
        { id: 'vscode', title: 'vs code', w: 22 },
        { id: 'terminal', title: 'terminal', w: 14 },
      ],
      loq: [{ id: 'slack', title: 'slack', w: 23 }],
      rog: [{ id: 'pi', title: 'pi', w: 19 }],
    },
  },
  ghosts: {
    ghost: { m2: [{ id: 'terminal', title: 'L1 terminal', w: 17, x: 18 }] },
    fixed: {},
  },
  title: 'The ghost screen',
  caption:
    'click the highlighted [old script] badge in the top-left corner to swap in the [new script], and click [new script] to go back. M2 is showing the LOQ, but the ROG’s DisplayPort link to M2 (dashed) stays up, so Windows on the ROG still counts M2 as its screen and parks a terminal there, faded here because it sits buried under the LOQ’s picture, out of sight and out of reach. MultiMonitorTool turns M2 off in the ROG’s Windows, and the terminal moves home to M1.',
  describe: (mode) =>
    mode === 'ghost'
      ? `${LAYOUT_NOTE} M2 shows the LOQ, while the ROG still places a terminal window on M2, where it can't be seen.`
      : `${LAYOUT_NOTE} M2 shows the LOQ, and the ROG's terminal has moved to M1, because M2 is turned off in the ROG's Windows.`,
  stateLabel: (mode) => (mode === 'ghost' ? 'old script' : 'new script'),
});

export const DESK_VARIANTS = {
  kvm: KVM,
  original: ORIGINAL,
  mirror: MIRROR,
  hdmiAtM2: HDMI_AT_M2,
  chainBackwards: CHAIN_BACKWARDS,
  future: FUTURE,
  ghost: GHOST,
} as const;
export type DeskVariantId = keyof typeof DESK_VARIANTS;
