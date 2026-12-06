import { badgeRect, box, createCanvas, drawBadge, put, type Canvas, type Rect } from '@/games/shared/ascii/canvas';
import { LAPTOP_NAMES, MONITOR_NAMES, type LaptopId, type MonitorId, type Stroke } from '../layout';
import { cableLook, drawStrokes } from '../scene';
import { chainOut, chargeFor, picturesSent, presentLinks, selectedInput, type PlacedLink } from '../signal';
import { TRIGGER_TRAITS, laptopShownOn, type DeskState } from '../variants';
import { MONITOR_PORTS, linkLabel, type LinkId, type MonitorPort } from '../wiring';

/**
 * The zoom behind the monitors: each one's port panel, what is plugged into
 * which port, which input it is showing, and how many pictures each laptop
 * sends. Drawn from the same variant as the desk, so the two figures agree in
 * every state, and the same hotkey or replug drives both.
 */

export const PORTS_GRID = { w: 95, h: 18 };
const BADGE_AT = { x: 2, y: 0 };

const PANELS: Readonly<Record<MonitorId, Rect>> = {
  m2: { x: 4, y: 4, w: 42, h: 5 },
  m1: { x: 49, y: 4, w: 42, h: 5 },
};

export const PORTS_LAPTOPS: Readonly<Record<LaptopId, Rect>> = {
  loq: { x: 2, y: 13, w: 24, h: 5 },
  rog: { x: 69, y: 13, w: 24, h: 5 },
};

const HOTKEYS_WIDTH = 21;
export const PORTS_HOTKEYS: Rect = { x: Math.floor((PORTS_GRID.w - HOTKEYS_WIDTH) / 2), y: 14, w: HOTKEYS_WIDTH, h: 1 };

/** The row each cable runs along: chains over the top, laptop cables underneath, each in its own lane. */
const LANES: Readonly<Record<LinkId, number>> = {
  chain: 2,
  chainBackwards: 1,
  m2ToLoq: 10,
  m2ToLoqHdmi: 10,
  m1ToRog: 10,
  m1ToLoq: 11,
  m1ToLoqHdmi: 11,
};

/** Where a port's label starts inside its panel, the labels written "[USB-C] [HDMI] …". */
function portStart(monitor: MonitorId, port: MonitorPort): number {
  let x = PANELS[monitor].x + 2;
  for (const { id, label } of MONITOR_PORTS) {
    if (id === port) return x;
    x += label.length + 3;
  }
  throw new Error(`Unknown port ${port}`);
}

const portLabel = (port: MonitorPort): string => MONITOR_PORTS.find((p) => p.id === port)?.label ?? port;

/** The column a cable plugs into: the middle of the port's label. */
export function portColumn(monitor: MonitorId, port: MonitorPort): number {
  return portStart(monitor, port) + Math.floor((portLabel(port).length + 2) / 2);
}

const laptopColumn = (laptop: LaptopId): number => PORTS_LAPTOPS[laptop].x + Math.floor(PORTS_LAPTOPS[laptop].w / 2);

/** A chain, out of one panel's top and into the other's. */
function chainStrokes(fromCol: number, toCol: number, lane: number): Stroke[] {
  const [left, right] = [Math.min(fromCol, toCol), Math.max(fromCol, toCol)];
  const top = PANELS.m2.y;
  return [
    { kind: 'text', x: left, y: lane, text: `╭${'─'.repeat(right - left - 1)}╮` },
    { kind: 'down', x: left, y1: lane + 1, y2: top - 1, ch: '│' },
    { kind: 'down', x: right, y1: lane + 1, y2: top - 1, ch: '│' },
    { kind: 'text', x: left, y: top, text: '┴' },
    { kind: 'text', x: right, y: top, text: '┴' },
  ];
}

/** A laptop cable, out of a panel's bottom, along its lane and down into the laptop. */
function laptopStrokes(portCol: number, laptopCol: number, lane: number): Stroke[] {
  const bottom = PANELS.m2.y + PANELS.m2.h - 1;
  const laptopTop = PORTS_LAPTOPS.loq.y;
  const strokes: Stroke[] = [
    { kind: 'text', x: portCol, y: bottom, text: '┬' },
    { kind: 'down', x: portCol, y1: bottom + 1, y2: lane - 1, ch: '│' },
    { kind: 'down', x: laptopCol, y1: lane + 1, y2: laptopTop - 1, ch: '│' },
  ];
  if (portCol === laptopCol) return [...strokes, { kind: 'down', x: portCol, y1: lane, y2: lane, ch: '│' }];
  const rightward = laptopCol > portCol;
  const [left, right] = [Math.min(portCol, laptopCol), Math.max(portCol, laptopCol)];
  const run = '─'.repeat(right - left - 1);
  return [...strokes, { kind: 'text', x: left, y: lane, text: rightward ? `╰${run}╮` : `╭${run}╯` }];
}

function drawLink(canvas: Canvas, desk: DeskState, placed: PlacedLink): void {
  const { id, link, cable } = placed;
  const look = cableLook(cable, desk.mode);
  const lane = LANES[id];
  const labelTone = 'label';

  if (link.kind === 'dp') {
    const fromCol = portColumn(link.from.device as MonitorId, link.from.port ?? 'dpOut');
    const toCol = portColumn(link.to.device as MonitorId, link.to.port ?? 'dpIn');
    drawStrokes(canvas, chainStrokes(fromCol, toCol, lane), look.tone, look.style);
    const chain = chainOut(desk, link.from.device as MonitorId);
    const role = !chain ? 'not selected' : chain.mirrors ? `mirrors ${MONITOR_NAMES.m1}` : 'carries picture #2';
    const text = `${linkLabel(link)} · ${role}`;
    const left = Math.min(fromCol, toCol);
    const labelY = lane === LANES.chain ? lane + 1 : lane - 1;
    put(canvas, left + Math.floor((Math.abs(toCol - fromCol) - text.length) / 2), labelY, text, labelTone);
    return;
  }

  const monitor = link.to.device as MonitorId;
  const portCol = portColumn(monitor, link.to.port ?? 'usbC');
  const laptop = link.from.device as LaptopId;
  const laptopCol = laptopColumn(laptop);
  drawStrokes(canvas, laptopStrokes(portCol, laptopCol, lane), look.tone, look.style);
  // A cable that charges its laptop turns the power colour where it plugs in.
  put(canvas, laptopCol, PORTS_LAPTOPS[laptop].y, '┴', link.chargeWatts ? 'power' : look.tone);
  const bottom = PANELS[monitor].y + PANELS[monitor].h;
  put(canvas, portCol + 2, bottom, linkLabel(link), labelTone);
}

/** What a monitor is showing, written under its ports with a marker under the selected one. */
function showingLine(desk: DeskState, monitor: MonitorId): { col?: number; text: string } {
  const input = selectedInput(desk, monitor);
  if (!input) return { text: 'no picture' };
  const owner = laptopShownOn(desk, monitor);
  const col = portColumn(monitor, input.link.to.port ?? 'usbC');
  if (input.link.kind === 'dp') {
    const upstream = chainOut(desk, input.link.from.device as MonitorId);
    return { col, text: upstream?.mirrors ? `shows ${owner} · a mirror of M1` : `shows ${owner} · picture #2, chained` };
  }
  const sent = picturesSent(desk, desk.variant.owner(monitor, desk.mode));
  return { col, text: sent > 1 ? `shows ${owner} · picture #1` : `shows ${owner}` };
}

function drawPanel(canvas: Canvas, desk: DeskState, monitor: MonitorId, plugged: ReadonlySet<string>): void {
  const panel = PANELS[monitor];
  box(canvas, panel, 'round', 'device');
  put(canvas, panel.x + 2, panel.y, ` ${MONITOR_NAMES[monitor]} · back panel `, 'label');
  const showing = showingLine(desk, monitor);
  const selected = selectedInput(desk, monitor)?.link.to.port;
  MONITOR_PORTS.forEach(({ id, label }) => {
    const tone = id === selected ? 'live' : plugged.has(`${monitor}:${id}`) ? 'device' : 'window';
    put(canvas, portStart(monitor, id), panel.y + 1, `[${label}]`, tone);
  });
  if (showing.col !== undefined) put(canvas, showing.col, panel.y + 2, '▲', 'live');
  put(canvas, panel.x + 2, panel.y + 3, showing.text, showing.col === undefined ? 'window' : 'live');
}

function drawLaptopBox(canvas: Canvas, desk: DeskState, laptop: LaptopId): void {
  const rect = PORTS_LAPTOPS[laptop];
  box(canvas, rect, 'round', 'device');
  const sent = picturesSent(desk, laptop);
  const charge = chargeFor(desk, laptop);
  const plugged = presentLinks(desk).some(({ link }) => link.from.device === laptop);
  const status = sent ? `sends ${sent} picture${sent > 1 ? 's' : ''}` : plugged ? 'plugged, not shown' : 'not plugged in';
  put(canvas, rect.x + 2, rect.y + 1, LAPTOP_NAMES[laptop], 'device');
  put(canvas, rect.x + 2, rect.y + 2, status, sent ? 'live' : 'window');
  put(
    canvas,
    rect.x + 2,
    rect.y + 3,
    charge ? `charged by ${MONITOR_NAMES[charge.monitor]} · ${charge.watts}W` : 'own charger',
    charge ? 'power' : 'label',
  );
}

const centred = (canvas: Canvas, y: number, text: string): void =>
  put(canvas, Math.floor((PORTS_GRID.w - text.length) / 2), y, text, 'label');

export const portsBadgeRect = (label: string): Rect => badgeRect(BADGE_AT.x, BADGE_AT.y, label);

/** Draws both monitors' back panels and the laptops below them, for one state of a desk. */
export function drawPorts(desk: DeskState): Canvas {
  const { variant, mode } = desk;
  const canvas = createCanvas(PORTS_GRID.w, PORTS_GRID.h);
  drawBadge(canvas, BADGE_AT.x, BADGE_AT.y, variant.stateLabel(mode));

  const links = presentLinks(desk);
  const plugged = new Set(
    links.flatMap(({ link }) => [link.from, link.to].filter((end) => end.port).map((end) => `${end.device}:${end.port}`)),
  );

  (['m2', 'm1'] as const).forEach((monitor) => drawPanel(canvas, desk, monitor, plugged));
  (['loq', 'rog'] as const).forEach((laptop) => drawLaptopBox(canvas, desk, laptop));
  // Cables last: their plugs sit on top of the panel and laptop edges they enter.
  links.forEach((placed) => drawLink(canvas, desk, placed));

  const hint = TRIGGER_TRAITS[variant.trigger.kind].portsHint;
  if (hint) centred(canvas, PORTS_HOTKEYS.y + (hint.belowHotkeys ? 1 : 0), hint.text);
  return canvas;
}

/** A sentence for screen readers: what each monitor shows. */
export function describePorts(desk: DeskState): string {
  const lines = (['m2', 'm1'] as const).map((monitor) => {
    const input = selectedInput(desk, monitor);
    const port = input ? portLabel(input.link.to.port ?? 'usbC') : 'no input';
    return `${MONITOR_NAMES[monitor]} shows ${laptopShownOn(desk, monitor)} on its ${port} port.`;
  });
  return `The back panels of the two monitors and the cables into them. ${lines.join(' ')}`;
}
