/**
 * Side-effect-only React component that drives Galileo WebAudio sound from the lab clock.
 * Renders nothing. Active only when the visitor turns sound on and the tab is visible;
 * completely silent and freed on unmount or when the tab is hidden.
 */
import { useEffect, useState } from 'react';
import { audioSession, useSound } from '../../../lab/sound';
import { labStore } from '../state/labStore';
import { createWebAudioBackend } from './backend';
import { createGalileoSoundController } from './controller';

/** Events that browsers accept as the visitor's own gesture. */
const GESTURES = ['pointerup', 'keydown'] as const;

/** Invisible component that plays Galileo sounds while sound is enabled. */
export function GalileoSound(): null {
  const { on } = useSound();
  /** Counts up when the first touch of the page has unlocked the sound that was left on at the last visit. */
  const [unlocks, setUnlocks] = useState(0);

  useEffect(() => {
    if (!on || audioSession.getContext()) return;
    // Browsers allow sound only after a gesture; pointerup and keydown count as one everywhere.
    const stop = (): void => GESTURES.forEach((type) => window.removeEventListener(type, unlock));
    const unlock = (): void => {
      stop();
      if (audioSession.unlock()) setUnlocks((count) => count + 1);
    };
    GESTURES.forEach((type) => window.addEventListener(type, unlock));
    return stop;
  }, [on]);

  useEffect(() => {
    if (!on) return;

    // Created only by a gesture: the click on the button, or the first touch of the page after a reload.
    const ctx = audioSession.getContext();
    const masterGain = audioSession.getMasterGain();
    if (!ctx || !masterGain) return;

    const backend = createWebAudioBackend(ctx as unknown as BaseAudioContext, masterGain);
    const controller = createGalileoSoundController({ lab: labStore, backend });

    const onVisibility = (): void => {
      const hidden = document.visibilityState === 'hidden';
      controller.setHidden(hidden);
      if (hidden) {
        audioSession.suspend();
      } else {
        audioSession.resume();
      }
    };

    controller.setHidden(document.visibilityState === 'hidden');
    document.addEventListener('visibilitychange', onVisibility);

    let rafId = 0;
    const loop = (): void => {
      controller.tick();
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibility);
      controller.dispose();
    };
  }, [on, unlocks]);

  return null;
}
