import { useLayoutEffect, useRef, useState, type RefObject } from 'react';

const MIN_FONT_PX = 6;
const MAX_FONT_PX = 13;
const PROBE_FONT_PX = 100;
export const PROBE_TEXT = '──────────';

interface FitFont {
  containerRef: RefObject<HTMLDivElement | null>;
  /** Render PROBE_TEXT in this, at PROBE_FONT_PX, in the grid's font. */
  probeRef: RefObject<HTMLSpanElement | null>;
  probeFontPx: number;
  fontSize: number;
}

/**
 * Picks the font size that fits `columns` characters across the container.
 * Below MIN_FONT_PX the drawing stops shrinking and scrolls sideways instead.
 */
export function useFitFont(columns: number): FitFont {
  const containerRef = useRef<HTMLDivElement>(null);
  const probeRef = useRef<HTMLSpanElement>(null);
  const [fontSize, setFontSize] = useState(11);

  useLayoutEffect(() => {
    const container = containerRef.current;
    const probe = probeRef.current;
    if (!container || !probe) return;

    const fit = () => {
      const charPerPx = probe.getBoundingClientRect().width / PROBE_TEXT.length / PROBE_FONT_PX;
      if (!charPerPx) return;
      const ideal = container.clientWidth / (columns * charPerPx);
      setFontSize(Math.min(MAX_FONT_PX, Math.max(MIN_FONT_PX, Math.floor(ideal * 10) / 10)));
    };

    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(container);
    document.fonts?.ready.then(fit).catch(() => undefined);
    return () => observer.disconnect();
  }, [columns]);

  return { containerRef, probeRef, probeFontPx: PROBE_FONT_PX, fontSize };
}
