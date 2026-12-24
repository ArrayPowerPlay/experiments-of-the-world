/**
 * The store of the Eratosthenes lesson: what the visitor has chosen (React state) and the lab clock (deliberately NOT React state).
 * Sun and distance are written once per frame by scene/hands/hands.ts and by nobody else; `reset` is the one exception, and the
 * hands then lead the model back softly. Tools and keyboard ask the hands, never this store, to move something.
 */
import { createLabClock } from '../../../lab/clock';
import { createStoreHook } from '../../../lab/storeHook';
import { DISTANCE_RANGE, SUN_RANGE } from '../layout';
import { COUNT_RISE_S } from './readings';
import type { EraState } from './types';

export type { EraState } from './types';

/** Closer to straight above than this counts as "the well has no shadow", degrees. */
export const NOON_DEG = 0.3;

/** Public shape of the store. All methods can be passed around without `this`. */
export interface EraStore {
  getState: () => EraState;
  /** Calls `listener` after every change (never for clock ticks); returns the unsubscribe function. */
  subscribe: (listener: () => void) => () => void;
  /** Current lab time in seconds. */
  now: () => number;
  /** Moves the clock by one real frame. */
  advance: (realDeltaS: number) => void;
  /** Lab seconds per real second: always 1 in this lesson. */
  rate: () => number;
  /**
   * Places the sun, limited to its arc. The first time it stands above the well starts the count around the Earth, unless
   * `passing` says that it is only on its way to somewhere else and nobody is holding it there.
   */
  setSun: (deg: number, passing?: boolean) => void;
  /** Places Alexandria, limited to its range. After success a new distance counts again. */
  setDistance: (stadia: number) => void;
  /** Shows the flat world instead of the round Earth on the back stage. */
  setFlat: (on: boolean) => void;
  setThird: (on: boolean) => void;
  /** Everything as at the first visit. The clock goes on. */
  reset: () => void;
}

/** The first moment of the lesson. */
const INITIAL: EraState = {
  sunAngleDeg: SUN_RANGE.start, distanceStadia: DISTANCE_RANGE.start, flat: false, third: false, countFromS: null,
};

/** Limits a value to a range. */
function limit(value: number, { min, max }: { min: number; max: number }): number {
  return Math.min(max, Math.max(min, value));
}

/** Creates an independent lesson, with its clock at 0. */
export function createEraStore(): EraStore {
  let state = INITIAL;
  const clock = createLabClock();
  const listeners = new Set<() => void>();

  /** Changes some values; tells listeners only when something is really different. */
  const change = (part: Partial<EraState>): void => {
    const next = { ...state, ...part };
    if ((Object.keys(next) as (keyof EraState)[]).every((key) => Object.is(next[key], state[key]))) return;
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
    setSun: (deg, passing = false) => {
      if (!Number.isFinite(deg)) return;
      const sunAngleDeg = limit(deg, SUN_RANGE);
      const found = state.countFromS === null && !passing && Math.abs(sunAngleDeg) <= NOON_DEG;
      change(found ? { sunAngleDeg, countFromS: clock.now() } : { sunAngleDeg });
    },
    setDistance: (stadia) => {
      if (!Number.isFinite(stadia)) return;
      const distanceStadia = limit(stadia, DISTANCE_RANGE);
      if (distanceStadia === state.distanceStadia) return;
      // Back to the moment when the disc has just risen: it stays up, and only the slices are counted again.
      const countFromS = state.countFromS === null ? null : Math.max(state.countFromS, clock.now() - COUNT_RISE_S);
      change({ distanceStadia, countFromS });
    },
    setFlat: (flat) => change({ flat }),
    setThird: (third) => change({ third }),
    reset: () => change(INITIAL),
  };
}

/** The lesson shown on the Eratosthenes page. It outlives the page, so the lesson goes on where the visitor left it. */
export const eraStore = createEraStore();

/** Reads part of the state; the component re-renders only when that part changes. Never use it for time. */
export const useEra = createStoreHook(eraStore);
