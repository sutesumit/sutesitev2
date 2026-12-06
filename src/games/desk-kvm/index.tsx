'use client'

import React, { useMemo } from 'react';
import { AsciiFigure } from '@/games/shared/ascii/AsciiFigure';
import { badgeRect, type Rect } from '@/games/shared/ascii/canvas';
import { DeskTriggers } from './DeskTriggers';
import { BADGE_AT, HOTKEYS_RECT, KEYBOARD, LAPTOPS, SCREEN_IDS, SCREENS, type LaptopId } from './layout';
import { PointerZone } from './PointerZone';
import { drawDesk } from './scene';
import { useDeskSwitch } from './useDeskSwitch';
import { useWindowTween } from './useWindowTween';
import { DESK_VARIANTS, type DeskVariantId } from './variants';

const LAPTOP_RECTS = Object.fromEntries(LAPTOPS.map((laptop) => [laptop.id, laptop.rect])) as Record<LaptopId, Rect>;

interface DeskKvmProps {
  /**
   * kvm: today's desk, switched by a hotkey. original: one USB-C cable, moved by hand.
   * ghost: the ghost screen, before and after MultiMonitorTool.
   * mirror, hdmiAtM2, chainBackwards, future: static snapshots of the wiring's history and its open future.
   */
  variant?: DeskVariantId;
}

const DeskKvm = ({ variant: variantId = 'kvm' }: DeskKvmProps): React.JSX.Element => {
  const variant = DESK_VARIANTS[variantId];
  const deskSwitch = useDeskSwitch(variant);
  const { mode, onKeyDown } = deskSwitch;
  const windows = useWindowTween(mode, variant.windows);
  const canvas = useMemo(() => drawDesk({ variant, mode }, windows), [variant, mode, windows]);

  return (
    <AsciiFigure
      canvas={canvas}
      label={variant.describe(mode)}
      title={variant.title}
      caption={variant.caption}
      onKeyDown={onKeyDown}
      hidePointer
    >
      {SCREEN_IDS.map((id) => (
        <PointerZone key={id} rect={SCREENS[id]} isScreen />
      ))}
      <PointerZone rect={KEYBOARD} />
      <DeskTriggers
        variant={variant}
        deskSwitch={deskSwitch}
        hitAreas={{
          hotkeys: HOTKEYS_RECT,
          badge: badgeRect(BADGE_AT.x, BADGE_AT.y, variant.stateLabel(mode)),
          laptops: LAPTOP_RECTS,
        }}
      />
    </AsciiFigure>
  );
};

export default DeskKvm;
