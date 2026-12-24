/**
 * The clock of an experiment: seconds of lab time, moved by real frames. Deliberately not React state.
 * This is the only place that knows how much of a real frame counts.
 */

/** Longest real frame that counts, seconds. Coming back to a hidden tab must not skip the experiment. */
const MAX_FRAME_S = 0.1;

/** Lab time that only moves forward. The methods can be passed around without `this`. */
export interface LabClock {
  /** Current lab time in seconds. */
  now: () => number;
  /** Adds one real frame times `rate` (lab seconds per real second); ignores rate 0 and bad numbers. */
  advance: (realDeltaS: number, rate: number) => void;
}

/** Creates a clock that stands at 0. */
export function createLabClock(): LabClock {
  let timeS = 0;
  return {
    now: () => timeS,
    advance: (realDeltaS, rate) => {
      if (!(realDeltaS > 0) || !(rate > 0) || rate === Infinity) return;
      timeS += Math.min(realDeltaS, MAX_FRAME_S) * rate;
    },
  };
}
