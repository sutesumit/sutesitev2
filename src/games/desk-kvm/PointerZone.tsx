import React from 'react';
import { cn } from '@/lib/utils';
import { useCellStyle } from '@/games/shared/ascii/AsciiGrid';
import type { Rect } from '@/games/shared/ascii/canvas';

/**
 * The pointer is hidden across the desk drawing. Over a screen or the keyboard
 * it shows again, so moving across the desk it vanishes in the gaps and turns
 * up on the next screen, the way Mouse Without Borders carries one cursor
 * across two laptops. Screens also tint faintly on hover.
 */
export const PointerZone = ({ rect, isScreen = false }: { rect: Rect; isScreen?: boolean }): React.JSX.Element => (
  <div
    aria-hidden
    style={useCellStyle(rect)}
    className={cn('cursor-default', isScreen && 'transition-colors hover:bg-ascii-live/5')}
  />
);
