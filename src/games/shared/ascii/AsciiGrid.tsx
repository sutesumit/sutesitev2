'use client'

import React, { createContext, memo, useContext, type CSSProperties } from 'react';
import { toRuns, type Canvas, type Rect, type Tone } from './canvas';

/** Each tone's colour, from the --ascii-* variables in globals.css. */
const TONE_CLASS: Record<Tone, string> = {
  desk: 'text-ascii-desk',
  device: 'text-ascii-device',
  window: 'text-ascii-window',
  power: 'text-ascii-power dark:text-ascii-power/80',
  data: 'text-ascii-window',
  live: 'text-ascii-live',
  mat: 'text-ascii-mat',
  label: 'text-ascii-label',
  warn: 'text-ascii-warn',
  /** Something present but hidden under what is drawn over it. */
  buried: 'text-ascii-label/30',
};

export interface GridSize {
  w: number;
  h: number;
}

/** The size of the grid an overlay sits on, provided by AsciiFigure. */
export const GridContext = createContext<GridSize>({ w: 1, h: 1 });

const percent = (part: number, whole: number): string => `${(part / whole) * 100}%`;

/**
 * Absolute position of a rect of cells, as percentages of the whole grid, so
 * overlays line up with the drawing whatever the font size.
 */
export function cellStyle(rect: Rect, grid: GridSize): CSSProperties {
  return {
    position: 'absolute',
    left: percent(rect.x, grid.w),
    top: percent(rect.y, grid.h),
    width: percent(rect.w, grid.w),
    height: percent(rect.h, grid.h),
  };
}

/** cellStyle against the grid of the figure the overlay is rendered in. */
export function useCellStyle(rect: Rect): CSSProperties {
  return cellStyle(rect, useContext(GridContext));
}

/** The drawing itself: one line per canvas row, coloured by tone. */
export const AsciiGrid = memo(function AsciiGrid({ canvas, label }: { canvas: Canvas; label: string }): React.JSX.Element {
  return (
    <div role="img" aria-label={label} className="whitespace-pre">
      {canvas.map((row, y) => (
        <div key={y}>
          {toRuns(row).map((run, i) => (
            <span key={i} className={TONE_CLASS[run.tone]}>
              {run.text}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
});
