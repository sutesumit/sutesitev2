'use client'

import React from 'react';
import { cn } from '@/lib/utils';
import { useCellStyle } from './AsciiGrid';
import type { Rect } from './canvas';

interface CellButtonProps {
  /** The cells the button covers; the drawing underneath is its face. */
  rect: Rect;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  className?: string;
}

/** A see-through button laid over part of an ASCII drawing, so the drawn text is what gets clicked. */
export const CellButton = ({ rect, label, onClick, disabled = false, className }: CellButtonProps): React.JSX.Element => (
  <button
    type="button"
    aria-label={label}
    disabled={disabled}
    onClick={onClick}
    style={useCellStyle(rect)}
    className={cn(
      'rounded-sm p-0 transition-colors',
      disabled ? 'cursor-default' : 'cursor-pointer hover:bg-ascii-live/10',
      className,
    )}
  />
);
