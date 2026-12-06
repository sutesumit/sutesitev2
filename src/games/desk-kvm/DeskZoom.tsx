'use client'

import React, { useMemo, useState } from 'react';
import { AsciiFigure } from '@/games/shared/ascii/AsciiFigure';
import { CellButton } from '@/games/shared/ascii/CellButton';
import type { Canvas } from '@/games/shared/ascii/canvas';
import { DeskTriggers } from './DeskTriggers';
import { useDeskSwitch } from './useDeskSwitch';
import { DESK_VARIANTS, type DeskVariantId } from './variants';
import { FLOW_HOTKEYS, MWB_DESCRIPTION, describeHotkeyFlow, drawHotkeyFlow, drawMwb, hotkeyFlowBadgeRect } from './zooms/flows';
import { PICKER_OPTIONS, describePicker, drawPicker, pickerOptionRect } from './zooms/menus';
import { PORTS_HOTKEYS, PORTS_LAPTOPS, describePorts, drawPorts, portsBadgeRect } from './zooms/ports';
import { USB_C_DESCRIPTION, drawUsbC } from './zooms/usb-c';

/**
 * Zoomed-in views of the desk. A zoom shows one part of the desk at a closer
 * level of detail rather than the drawing made bigger; the zooms tied to a
 * desk variant share its states and triggers, so they agree with the desk.
 */

const PORTS_TEXT: Partial<Record<DeskVariantId, { title: string; caption: string }>> = {
  original: {
    title: 'Behind the monitors, then',
    caption:
      'one USB-C cable carried two pictures: M1 showed the first and passed the second out of DP OUT into M2’s DP IN. that’s MST. click a laptop to move the cable.',
  },
  kvm: {
    title: 'Behind the monitors, now',
    caption:
      'three cables, none of them moving. M1 stays on the ROG’s USB-C; M2 picks between the LOQ’s USB-C and the chain from M1. press ctrl + shift + alt + m and watch M2’s input, and how many pictures the ROG sends.',
  },
};

const DEFAULT_PORTS_TEXT = { title: 'Behind the monitors', caption: 'each monitor’s ports, and what is plugged into them.' };

/** The port panels for a desk variant: same states, same hotkey or replug as the desk. */
const PortsZoom = ({ variantId }: { variantId: DeskVariantId }): React.JSX.Element => {
  const variant = DESK_VARIANTS[variantId];
  const deskSwitch = useDeskSwitch(variant);
  const { mode, onKeyDown } = deskSwitch;
  const desk = useMemo(() => ({ variant, mode }), [variant, mode]);
  const canvas = useMemo(() => drawPorts(desk), [desk]);
  const text = PORTS_TEXT[variantId] ?? DEFAULT_PORTS_TEXT;

  return (
    <AsciiFigure
      canvas={canvas}
      label={describePorts(desk)}
      title={text.title}
      caption={text.caption}
      onKeyDown={onKeyDown}
    >
      <DeskTriggers
        variant={variant}
        deskSwitch={deskSwitch}
        hitAreas={{ hotkeys: PORTS_HOTKEYS, badge: portsBadgeRect(variant.stateLabel(mode)), laptops: PORTS_LAPTOPS }}
      />
    </AsciiFigure>
  );
};

/** The hotkey's path from keys to screen, run by today's desk's hotkey. */
const HotkeyFlowZoom = (): React.JSX.Element => {
  const variant = DESK_VARIANTS.kvm;
  const deskSwitch = useDeskSwitch(variant);
  const { mode, onKeyDown } = deskSwitch;
  const canvas = useMemo(() => drawHotkeyFlow(mode), [mode]);

  return (
    <AsciiFigure
      canvas={canvas}
      label={describeHotkeyFlow(mode)}
      title="From keys to screen"
      caption="press the keys. one shortcut runs one batch file, which runs two tools: ControlMyMonitor tells the monitor which input to show, MultiMonitorTool tells Windows whether M2 exists. the order flips with the direction."
      onKeyDown={onKeyDown}
    >
      <DeskTriggers
        variant={variant}
        deskSwitch={deskSwitch}
        hitAreas={{ hotkeys: FLOW_HOTKEYS, badge: hotkeyFlowBadgeRect(variant.stateLabel(mode)) }}
      />
    </AsciiFigure>
  );
};

/** ControlMyMonitor's dropdown: pick a monitor, see what the command does to it. */
const PickerZoom = (): React.JSX.Element => {
  const [selected, setSelected] = useState(0);
  const canvas = useMemo(() => drawPicker(selected), [selected]);

  return (
    <AsciiFigure
      canvas={canvas}
      label={describePicker(selected)}
      title="Which monitor?"
      caption="a sketch of ControlMyMonitor’s monitor list. the two BenQs share a name, so only the serial number tells them apart, and the serials in my notes were swapped. pick one."
    >
      {PICKER_OPTIONS.map((option, i) => (
        <CellButton
          key={option.aside}
          rect={pickerOptionRect(i)}
          label={`Pick ${option.aside}`}
          disabled={i === selected}
          onClick={() => setSelected(i)}
        />
      ))}
    </AsciiFigure>
  );
};

interface StaticZoomProps {
  draw: () => Canvas;
  label: string;
  title: string;
  caption: string;
}

const StaticZoom = ({ draw, label, title, caption }: StaticZoomProps): React.JSX.Element => {
  const canvas = useMemo(draw, [draw]);
  return <AsciiFigure canvas={canvas} label={label} title={title} caption={caption} />;
};

export type DeskZoomView = 'ports' | 'usbC' | 'hotkeyFlow' | 'mwb' | 'monitorPicker';

interface DeskZoomProps {
  view: DeskZoomView;
  /** For the ports view: which desk to look behind. */
  variant?: DeskVariantId;
}

const DeskZoom = ({ view, variant = 'kvm' }: DeskZoomProps): React.JSX.Element => {
  switch (view) {
    case 'ports':
      return <PortsZoom variantId={variant} />;
    case 'hotkeyFlow':
      return <HotkeyFlowZoom />;
    case 'monitorPicker':
      return <PickerZoom />;
    case 'usbC':
      return (
        <StaticZoom
          draw={drawUsbC}
          label={USB_C_DESCRIPTION}
          title="Inside the USB-C cables"
          caption="the same plug, two different jobs. both cables carry a picture up to the monitor; only the ROG’s brings a charge back down."
        />
      );
    case 'mwb':
      return (
        <StaticZoom
          draw={drawMwb}
          label={MWB_DESCRIPTION}
          title="Mouse Without Borders"
          caption="the keyboard and mouse stay on the ROG. it catches every keystroke and mouse move and sends them over Wi-Fi to the LOQ when the cursor crosses over."
        />
      );
  }
};

export default DeskZoom;
