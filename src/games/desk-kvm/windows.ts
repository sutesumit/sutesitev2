import type { WindowSpec } from './layout';

/** Narrower than this, a window has no room for its outline and title, so it is not drawn. */
export const MIN_WINDOW_WIDTH = 5;
const WINDOW_GAP = 1;

export interface PlacedWindow extends WindowSpec {
  /** Column offset from the left edge of the screen. */
  x: number;
}

/**
 * Blends one screen's windows between two layouts. t runs 0 → 1. Windows only
 * in `to` grow from nothing, windows only in `from` shrink away, and windows
 * in both resize. Widths stay whole cells so the outlines stay on the grid.
 */
export function blendWindows(
  from: readonly WindowSpec[],
  to: readonly WindowSpec[],
  t: number,
): WindowSpec[] {
  const progress = Math.min(1, Math.max(0, t));
  const fromById = new Map(from.map((win) => [win.id, win]));
  const toIds = new Set(to.map((win) => win.id));
  const leaving = from.filter((win) => !toIds.has(win.id));

  const arriving = to.map((win) => {
    const start = fromById.get(win.id)?.w ?? 0;
    return { ...win, w: Math.round(start + (win.w - start) * progress) };
  });
  const shrinking = leaving.map((win) => ({ ...win, w: Math.round(win.w * (1 - progress)) }));

  return [...arriving, ...shrinking];
}

/**
 * Lays windows out left to right on a screen of the given width, dropping the
 * ones too narrow to draw and trimming the widest if the row would overflow.
 */
export function placeWindows(windows: readonly WindowSpec[], screenWidth: number): PlacedWindow[] {
  const visible = windows.filter((win) => win.w >= MIN_WINDOW_WIDTH).map((win) => ({ ...win }));
  const used = () =>
    visible.reduce((sum, win) => sum + win.w, 0) + WINDOW_GAP * Math.max(0, visible.length - 1);

  let overflow = used() - screenWidth;
  while (overflow > 0 && visible.length > 0) {
    const widest = visible.reduce((a, b) => (b.w > a.w ? b : a));
    const trim = Math.min(overflow, widest.w - MIN_WINDOW_WIDTH);
    if (trim <= 0) {
      visible.splice(visible.indexOf(widest), 1);
    } else {
      widest.w -= trim;
    }
    overflow = used() - screenWidth;
  }

  let x = 0;
  return visible.map((win) => {
    const placed = { ...win, x };
    x += win.w + WINDOW_GAP;
    return placed;
  });
}
