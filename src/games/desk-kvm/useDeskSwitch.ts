import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { DeskMode } from './layout';
import { TRIGGER_TRAITS, type DeskVariant } from './variants';

/** How long the keys stay lit after the chord fires. */
const RELEASE_DELAY_MS = 350;

export interface DeskSwitch {
  mode: DeskMode;
  /** Moves the desk straight to a state, as replugging the cable does. */
  goTo: (mode: DeskMode) => void;
  isPressed: boolean;
  /** Presses Ctrl+Shift+Alt+M: lights the keys and hands M2 over. */
  pressChord: () => void;
  /** Lets the real Ctrl+Shift+Alt+M do the same while the desk has focus; only for a variant the hotkey drives. */
  onKeyDown?: (event: React.KeyboardEvent) => void;
}

/**
 * The desk's current state, flipped between the variant's two states by the
 * hotkey (Ctrl+Shift+Alt+M) or set directly when a cable is replugged.
 */
export function useDeskSwitch(variant: DeskVariant): DeskSwitch {
  const { modes } = variant;
  const [mode, setMode] = useState<DeskMode>(modes[0]);
  const [isPressed, setIsPressed] = useState(false);
  const releaseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (releaseTimerRef.current) clearTimeout(releaseTimerRef.current);
  }, []);

  const pressChord = useCallback(() => {
    setMode((current) => (current === modes[0] ? modes[1] : modes[0]));
    setIsPressed(true);
    if (releaseTimerRef.current) clearTimeout(releaseTimerRef.current);
    releaseTimerRef.current = setTimeout(() => setIsPressed(false), RELEASE_DELAY_MS);
  }, [modes]);

  const onKeyDown = useCallback(
    (event: React.KeyboardEvent) => {
      const isChord = event.ctrlKey && event.shiftKey && event.altKey && event.code === 'KeyM';
      if (!isChord) return;
      event.preventDefault();
      if (!event.repeat) pressChord();
    },
    [pressChord],
  );

  const usesHotkey = TRIGGER_TRAITS[variant.trigger.kind].usesHotkey;
  return { mode, goTo: setMode, isPressed, pressChord, onKeyDown: usesHotkey ? onKeyDown : undefined };
}
