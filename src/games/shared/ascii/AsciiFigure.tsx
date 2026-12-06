'use client'

import React, { useMemo, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { AsciiGrid, GridContext } from './AsciiGrid';
import { canvasSize, type Canvas } from './canvas';
import { PROBE_TEXT, useFitFont } from './useFitFont';

/**
 * Fonts that carry the box-drawing characters themselves, so every cell of a
 * row comes from one font and the columns stay aligned.
 */
const GRID_FONT = "'Cascadia Mono', Consolas, 'SF Mono', Menlo, 'DejaVu Sans Mono', 'Liberation Mono', monospace";

/** Each row is this many em tall; overlays line up with the grid through it. */
export const LINE_HEIGHT_EM = 1.2;

interface AsciiFigureProps {
  canvas: Canvas;
  /** What the drawing shows, for screen readers. */
  label: string;
  /** Names the figure, ahead of the caption. */
  title: string;
  caption: ReactNode;
  /** Lets the figure take focus, for figures that answer the keyboard. */
  onKeyDown?: (event: React.KeyboardEvent) => void;
  /** Hides the pointer over the drawing; overlays can bring it back where they like. */
  hidePointer?: boolean;
  /** Overlays, positioned in cells with useCellStyle. */
  children?: ReactNode;
}

/**
 * The frame every ASCII figure shares: fits the font so the grid's columns
 * fill the width, lays overlays over the drawing, and adds a titled caption.
 */
export const AsciiFigure = ({
  canvas,
  label,
  title,
  caption,
  onKeyDown,
  hidePointer,
  children,
}: AsciiFigureProps): React.JSX.Element => {
  const { w, h } = canvasSize(canvas);
  const grid = useMemo(() => ({ w, h }), [w, h]);
  const { containerRef, probeRef, probeFontPx, fontSize } = useFitFont(w);

  return (
    <figure className="my-2 flex w-full flex-col items-center gap-2">
      <div ref={containerRef} className="w-full overflow-x-auto overflow-y-hidden scrollbar-ascii">
        <div
          tabIndex={onKeyDown ? 0 : undefined}
          onKeyDown={onKeyDown}
          className={cn(
            'relative mx-auto w-fit select-none rounded-sm outline-none focus-visible:ring-1 focus-visible:ring-ascii-live/60',
            hidePointer && 'cursor-none',
          )}
          style={{ fontFamily: GRID_FONT, fontSize: `${fontSize}px`, lineHeight: LINE_HEIGHT_EM }}
        >
          {/* Measures the grid font's character width; clipped so it never widens the scroll area. */}
          <span aria-hidden className="invisible absolute left-0 top-0 h-0 w-0 overflow-hidden">
            <span ref={probeRef} className="inline-block whitespace-pre" style={{ fontSize: `${probeFontPx}px` }}>
              {PROBE_TEXT}
            </span>
          </span>
          <AsciiGrid canvas={canvas} label={label} />
          <GridContext.Provider value={grid}>{children}</GridContext.Provider>
        </div>
      </div>
      <figcaption className="text-center text-xs text-ascii-label">
        <span className="font-semibold text-ascii-device">{title}:</span> {caption}
      </figcaption>
    </figure>
  );
};
