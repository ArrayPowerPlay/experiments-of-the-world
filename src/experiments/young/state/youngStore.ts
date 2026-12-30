/**
 * The store of the Young double-slit lesson: visitor-controlled settings (React state)
 * and the lab clock (NOT React state). Follows the same pattern as `newton/state/newtonStore.ts`.
 */
import { createLabClock } from '../../../lab/clock';
import { createStoreHook } from '../../../lab/storeHook';
import { SEPARATION_RANGE_UM, WAVELENGTH_RANGE_NM } from '../layout';
import type { YoungState } from '../types';

export type { YoungState } from '../types';

/** Public shape of the Young store. All methods can be passed around without `this`. */
export interface YoungStore {
  getState: () => YoungState;
  /** Calls `listener` after every state change (never for clock ticks); returns the unsubscribe function. */
  subscribe: (listener: () => void) => () => void;
  /** Current lab time in seconds. */
  now: () => number;
  /** Moves the clock by one real frame. */
  advance: (realDeltaS: number) => void;
  /** Lab seconds per real second: always 1 in this lesson. */
  rate: () => number;
  /** Sets the light wavelength in nanometres, clamped to `WAVELENGTH_RANGE_NM`. Ignores NaN/Infinity. */
  setWavelength: (nm: number) => void;
  /** Sets the centre-to-centre slit separation in micrometres, clamped to `SEPARATION_RANGE_UM`. Ignores NaN/Infinity. */
  setSlitSeparation: (um: number) => void;
  /** Opens or closes the left slit shutter. */
  setLeftOpen: (open: boolean) => void;
  /** Opens or closes the right slit shutter. */
  setRightOpen: (open: boolean) => void;
  /** Switches between real waves (`false`) and imagined particle/corpuscle streams (`true`). */
  setImagined: (imagined: boolean) => void;
  /** Restores the initial bench settings. The clock keeps going. */
  reset: () => void;
}

/** Initial bench set-up: 550 nm green light, 200 µm slit separation, both slits open, real wave world. */
const INITIAL: YoungState = {
  wavelengthNm: WAVELENGTH_RANGE_NM.start,
  slitSeparationUm: SEPARATION_RANGE_UM.start,
  leftOpen: true,
  rightOpen: true,
  imagined: false,
};

/** Clamps `value` to `[min, max]`. */
function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Creates an independent Young lesson store with its lab clock at 0. */
export function createYoungStore(): YoungStore {
  let state: YoungState = INITIAL;
  const clock = createLabClock();
  const listeners = new Set<() => void>();

  /** Replaces state and notifies listeners only when at least one field changed. */
  const change = (part: Partial<YoungState>): void => {
    const next = { ...state, ...part };
    if ((Object.keys(next) as (keyof YoungState)[]).every((key) => Object.is(next[key], state[key]))) return;
    state = next;
    listeners.forEach((listener) => listener());
  };

  return {
    getState: () => state,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    now: clock.now,
    advance: (realDeltaS) => clock.advance(realDeltaS, 1),
    rate: () => 1,
    setWavelength: (nm) => {
      if (!Number.isFinite(nm)) return;
      change({ wavelengthNm: clamp(nm, WAVELENGTH_RANGE_NM.min, WAVELENGTH_RANGE_NM.max) });
    },
    setSlitSeparation: (um) => {
      if (!Number.isFinite(um)) return;
      change({ slitSeparationUm: clamp(um, SEPARATION_RANGE_UM.min, SEPARATION_RANGE_UM.max) });
    },
    setLeftOpen: (leftOpen) => change({ leftOpen }),
    setRightOpen: (rightOpen) => change({ rightOpen }),
    setImagined: (imagined) => change({ imagined }),
    reset: () => change(INITIAL),
  };
}

/** The shared Young lesson store. Outlives the page so returning keeps the visitor's set-up. */
export const youngStore = createYoungStore();

/** Reads part of the Young state; re-renders only when that selected part changes. Never use for time. */
export const useYoung = createStoreHook(youngStore);
