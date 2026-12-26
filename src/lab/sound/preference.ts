/**
 * Remembered sound on/off preference (default: off) and the `useSound` hook.
 * Toggling sound ON calls `audioSession.unlock()` directly inside the click handler
 * so the AudioContext is only ever created by the visitor's own gesture.
 */
import { useCallback } from 'react';
import { createPreference } from '../../lib/preference';
import { audioSession } from './audioSession';

export const SOUND_STORAGE_KEY = 'eotw-sound';

const SOUND_VALUES = ['off', 'on'] as const;
export type SoundSetting = (typeof SOUND_VALUES)[number];

/** Persisted sound preference stored in localStorage, defaulting to 'off'. */
export const soundPreference = createPreference<SoundSetting>({
  key: SOUND_STORAGE_KEY,
  values: SOUND_VALUES,
  detect: () => 'off',
});

/** Hook exposing whether sound is currently enabled and a toggle function safe for click handlers. */
export function useSound(): { on: boolean; toggle: () => void } {
  const setting = soundPreference.use();
  const on = setting === 'on';

  const toggle = useCallback(() => {
    const next: SoundSetting = soundPreference.get() === 'on' ? 'off' : 'on';
    if (next === 'on') {
      audioSession.unlock();
    }
    soundPreference.set(next);
  }, []);

  return { on, toggle };
}
