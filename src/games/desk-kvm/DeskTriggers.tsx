import React from 'react';
import { CellButton } from '@/games/shared/ascii/CellButton';
import type { Rect } from '@/games/shared/ascii/canvas';
import { HotkeyKeys } from './HotkeyKeys';
import { LAPTOP_NAMES, type LaptopId } from './layout';
import type { DeskSwitch } from './useDeskSwitch';
import type { DeskVariant } from './variants';

/** Where a figure draws the things that flip the desk; a figure leaves out what it doesn't draw. */
export interface TriggerHitAreas {
  hotkeys?: Rect;
  badge?: Rect;
  laptops?: Readonly<Record<LaptopId, Rect>>;
}

interface DeskTriggersProps {
  variant: DeskVariant;
  deskSwitch: DeskSwitch;
  hitAreas: TriggerHitAreas;
}

/**
 * Whatever flips a desk variant between its two states, laid over the
 * figure: the hotkeys, the state badge, or the laptops to replug. The desk and
 * its zooms share these, so one press means the same thing in every figure.
 */
export const DeskTriggers = ({ variant, deskSwitch, hitAreas }: DeskTriggersProps): React.JSX.Element | null => {
  const { trigger } = variant;
  const { mode, goTo, isPressed, pressChord } = deskSwitch;

  if (trigger.kind === 'hotkey' && hitAreas.hotkeys) {
    return <HotkeyKeys rect={hitAreas.hotkeys} isPressed={isPressed} onPress={pressChord} />;
  }
  if (trigger.kind === 'toggle' && hitAreas.badge) {
    return (
      <CellButton
        rect={hitAreas.badge}
        label={`Switch from: ${variant.stateLabel(mode)}`}
        onClick={pressChord}
        className="ring-1 ring-ascii-live/50"
      />
    );
  }
  if (trigger.kind === 'replug' && hitAreas.laptops) {
    // The original desk had one USB-C cable from M1. Clicking the laptop that
    // doesn't have it moves the cable over, and both monitors follow.
    const laptops = hitAreas.laptops;
    return (
      <>
        {(Object.keys(laptops) as LaptopId[]).map((laptop) => {
          const isPlugged = trigger.modeFor[laptop] === mode;
          return (
            <CellButton
              key={laptop}
              rect={laptops[laptop]}
              label={isPlugged ? `${LAPTOP_NAMES[laptop]} has the monitors` : `Plug the monitors into ${LAPTOP_NAMES[laptop]}`}
              disabled={isPlugged}
              onClick={() => goTo(trigger.modeFor[laptop])}
            />
          );
        })}
      </>
    );
  }
  return null;
};
