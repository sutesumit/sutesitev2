import { useEffect, useMemo, useState } from 'react';
import { SCREEN_IDS, SCREENS, type DeskMode, type ScreenLayouts } from './layout';
import type { ScreenWindows } from './scene';
import { blendWindows, placeWindows } from './windows';

const SWITCH_DURATION_MS = 450;

const easeInOut = (t: number): number => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

interface Tween {
  from: DeskMode;
  to: DeskMode;
  t: number;
}

/**
 * The windows on every screen, resizing a cell at a time from the old desk
 * mode to the new one whenever the mode changes.
 */
export function useWindowTween(mode: DeskMode, layouts: Readonly<Record<DeskMode, ScreenLayouts>>): ScreenWindows {
  const [tween, setTween] = useState<Tween>({ from: mode, to: mode, t: 1 });

  if (tween.to !== mode) {
    // Start a new switch from wherever the last one was heading.
    setTween({ from: tween.to, to: mode, t: 0 });
  }

  const animating = tween.t < 1;
  useEffect(() => {
    if (!animating) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) {
      setTween((current) => ({ ...current, t: 1 }));
      return;
    }
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const t = Math.min(1, (now - start) / SWITCH_DURATION_MS);
      setTween((current) => ({ ...current, t }));
      if (t < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [animating, tween.to]);

  return useMemo(() => {
    const eased = easeInOut(tween.t);
    return Object.fromEntries(
      SCREEN_IDS.map((id) => [
        id,
        placeWindows(blendWindows(layouts[tween.from][id], layouts[tween.to][id], eased), SCREENS[id].w),
      ]),
    ) as unknown as ScreenWindows;
  }, [tween, layouts]);
}
