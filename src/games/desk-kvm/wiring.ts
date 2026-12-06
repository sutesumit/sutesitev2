/**
 * What is plugged into what, and what each cable carries. The desk drawing
 * and every zoom read their cable facts from here, so a plug or a wattage is
 * written down once. Where a cable runs on the drawing is layout.ts's job;
 * when it is plugged in or lit is each variant's.
 */

export type LaptopId = 'loq' | 'rog';
export type MonitorId = 'm2' | 'm1';
export type DeviceId = LaptopId | MonitorId;
export type MonitorPort = 'usbC' | 'hdmi' | 'dpIn' | 'dpOut' | 'jack';
export type PlugKind = 'usbC' | 'hdmi' | 'dp';

/** Devices left to right as they sit on the desk: L2, M2, M1, L1. */
export const DEVICE_ORDER: readonly DeviceId[] = ['loq', 'm2', 'm1', 'rog'];

/** The GW2485TC's video and audio ports, as the zooms label them. */
export const MONITOR_PORTS: readonly { id: MonitorPort; label: string }[] = [
  { id: 'usbC', label: 'USB-C' },
  { id: 'hdmi', label: 'HDMI' },
  { id: 'dpIn', label: 'DP IN' },
  { id: 'dpOut', label: 'DP OUT' },
  { id: 'jack', label: 'jack' },
];

/** The most a GW2485TC's USB-C port delivers to a laptop. */
export const MONITOR_USB_C_WATTS = 60;
/** The least a laptop will charge from, where that is more than a monitor gives: the LOQ keeps its own brick. */
export const LAPTOP_MIN_WATTS: Partial<Record<LaptopId, number>> = { loq: 65 };

export interface End {
  device: DeviceId;
  /** For a monitor, which of its ports; a laptop has the one USB-C or HDMI port in play. */
  port?: MonitorPort;
}

export interface Link {
  kind: PlugKind;
  /** The picture's source end. */
  from: End;
  /** The end that shows (or passes on) the picture. */
  to: End;
  /** Watts the monitor sends back up the cable to charge the laptop, if any. */
  chargeWatts?: number;
}

const LINK_TABLE = {
  /** The ROG into M1's USB-C: its picture up, 60 W of charge down. */
  m1ToRog: { kind: 'usbC', from: { device: 'rog' }, to: { device: 'm1', port: 'usbC' }, chargeWatts: MONITOR_USB_C_WATTS },
  /** The LOQ into M2's USB-C: picture only. */
  m2ToLoq: { kind: 'usbC', from: { device: 'loq' }, to: { device: 'm2', port: 'usbC' } },
  /** The original single cable, moved to the LOQ: M1's USB-C to the LOQ. */
  m1ToLoq: { kind: 'usbC', from: { device: 'loq' }, to: { device: 'm1', port: 'usbC' } },
  /** The DisplayPort chain: M1's DP OUT passes its second picture to M2's DP IN. */
  chain: { kind: 'dp', from: { device: 'm1', port: 'dpOut' }, to: { device: 'm2', port: 'dpIn' } },
  /** The chain reversed: M2's DP OUT into M1's DP IN. */
  chainBackwards: { kind: 'dp', from: { device: 'm2', port: 'dpOut' }, to: { device: 'm1', port: 'dpIn' } },
  /** The first try: the LOQ's HDMI into M1. */
  m1ToLoqHdmi: { kind: 'hdmi', from: { device: 'loq' }, to: { device: 'm1', port: 'hdmi' } },
  /** The second try: the LOQ's HDMI into M2. */
  m2ToLoqHdmi: { kind: 'hdmi', from: { device: 'loq' }, to: { device: 'm2', port: 'hdmi' } },
} as const satisfies Record<string, Link>;

export type LinkId = keyof typeof LINK_TABLE;
export const LINKS: Readonly<Record<LinkId, Link>> = LINK_TABLE;

const PLUG_NAMES: Readonly<Record<PlugKind, string>> = { usbC: 'USB-C', hdmi: 'HDMI', dp: 'DP' };

const isLeftOf = (a: DeviceId, b: DeviceId): boolean => DEVICE_ORDER.indexOf(a) < DEVICE_ORDER.indexOf(b);

/**
 * A cable's label as the desk draws it, read left to right. A DisplayPort
 * chain is one-way, so its arrow points from DP OUT to DP IN; USB-C and HDMI
 * read as plain plug-to-plug, plus the charge if the cable carries one.
 */
export function linkLabel(link: Link): string {
  if (link.kind === 'dp') {
    return isLeftOf(link.from.device, link.to.device) ? 'DP out ──> DP in' : 'DP in <── DP out';
  }
  const plug = PLUG_NAMES[link.kind];
  const base = `${plug} <──> ${plug}`;
  return link.chargeWatts ? `${base} · ${link.chargeWatts}W` : base;
}

export const plugName = (kind: PlugKind): string => PLUG_NAMES[kind];
