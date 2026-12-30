/**
 * The store of the Newton lesson: what the visitor has chosen (React state) and the lab clock (NOT React state).
 * Follows the same pattern as `eratosthenes/state/labStore.ts`.
 */
import { createLabClock } from '../../../lab/clock';
import { createStoreHook } from '../../../lab/storeHook';
import { LIGHT_NM, TURN_RANGE } from '../layout';
import type { GlassId, NewtonState } from '../types';

export type { GlassId, NewtonState } from '../types';

/** Public shape of the Newton store. All methods can be passed around without `this`. */
export interface NewtonStore {
  getState: () => NewtonState;
  /** Calls `listener` after every change (never for clock ticks); returns the unsubscribe function. */
  subscribe: (listener: () => void) => () => void;
  /** Current lab time in seconds. */
  now: () => number;
  /** Moves the clock by one real frame. */
  advance: (realDeltaS: number) => void;
  /** Lab seconds per real second: always 1 in this lesson. */
  rate: () => number;
  setGlass: (glass: GlassId) => void;
  setTurn: (deg: number) => void;
  setBoard: (on: boolean) => void;
  setBoardNm: (nm: number) => void;
  setSecond: (on: boolean) => void;
  setImagined: (on: boolean) => void;
  /** Restores the initial state. The clock keeps going. */
  reset: () => void;
}

/** Initial set-up of the lesson: flint prism at minimum deviation, no board, no second prism, real world. */
const INITIAL: NewtonState = {
  glass: 'flint',
  prismTurnDeg: TURN_RANGE.start,
  board: false,
  boardNm: 540,
  second: false,
  imagined: false,
};

/** Clamps `value` to `[min, max]`. */
function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Red wavelength used when the aperture board is put up for the first time, matching the guess question. */
export const FIRST_BOARD_NM = 650;

/** Creates an independent Newton lesson store with its clock at 0. */
export function createNewtonStore(): NewtonStore {
  let state = INITIAL;
  let boardPlaced = false;
  const clock = createLabClock();
  const listeners = new Set<() => void>();

  /** Replaces state and notifies listeners only when at least one field changed. */
  const change = (part: Partial<NewtonState>): void => {
    const next = { ...state, ...part };
    if ((Object.keys(next) as (keyof NewtonState)[]).every((key) => Object.is(next[key], state[key]))) return;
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
    setGlass: (glass) => change({ glass }),
    setTurn: (deg) => {
      if (!Number.isFinite(deg)) return;
      change({ prismTurnDeg: clamp(deg, TURN_RANGE.min, TURN_RANGE.max) });
    },
    setBoard: (board) => {
      if (board && !boardPlaced) {
        boardPlaced = true;
        change({ board: true, boardNm: FIRST_BOARD_NM });
        return;
      }
      change({ board });
    },
    setBoardNm: (nm) => {
      if (!Number.isFinite(nm)) return;
      const clamped = clamp(nm, LIGHT_NM.violet, LIGHT_NM.red);
      if (clamped !== state.boardNm) boardPlaced = true;
      change({ boardNm: clamped });
    },
    setSecond: (second) => change({ second }),
    setImagined: (imagined) => change({ imagined }),
    reset: () => {
      boardPlaced = false;
      change(INITIAL);
    },
  };
}

/** The shared Newton lesson store. Outlives the page so returning keeps the visitor's set-up. */
export const newtonStore = createNewtonStore();

/** Reads part of the Newton state; re-renders only when that selected part changes. Never use for time. */
export const useNewton = createStoreHook(newtonStore);
