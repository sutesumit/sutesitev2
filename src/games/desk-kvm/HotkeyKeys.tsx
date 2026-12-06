import React, { useState } from 'react';
import { BracketLabel } from '@/games/shared/BracketLabel';
import { randomRgb } from '@/games/shared/utils';
import { useCellStyle } from '@/games/shared/ascii/AsciiGrid';
import type { Rect } from '@/games/shared/ascii/canvas';
import { cn } from '@/lib/utils';
import { HOTKEY_LABELS } from './layout';

interface HotkeyKeysProps {
  /** Where the keycaps sit, in cells; the drawing leaves this blank. */
  rect: Rect;
  isPressed: boolean;
  onPress: () => void;
}

/**
 * Ctrl, Shift, Alt and M. They are drawn as four keycaps but are one button,
 * so hovering or clicking any of them is hovering or clicking all four.
 */
export const HotkeyKeys = ({ rect, isPressed, onPress }: HotkeyKeysProps): React.JSX.Element => {
  const [hoverColor, setHoverColor] = useState('');
  const position = useCellStyle(rect);

  return (
    <button
      type="button"
      aria-label="Press Ctrl+Shift+Alt+M"
      onClick={onPress}
      onMouseEnter={() => setHoverColor(randomRgb())}
      onMouseLeave={() => setHoverColor('')}
      style={{ ...position, color: isPressed ? undefined : hoverColor }}
      className={cn(
        'cursor-pointer whitespace-pre p-0 text-left leading-[inherit] transition-colors',
        isPressed ? 'font-bold text-ascii-live-strong' : 'text-ascii-device',
      )}
    >
      {HOTKEY_LABELS.map((key) => (
        <BracketLabel key={key} label={`[${isPressed ? key.toUpperCase() : key}]`} />
      ))}
    </button>
  );
};
