/**
 * Remembers what happened to each rope: whole, cut (where, when, by which stroke) or unhooked by hand.
 * It only listens to the lab store, so it is right however the change was made: blade, button or keyboard.
 */
import type { LabStore } from '../../state/labStore';
import type { BodyState, Lane } from '../../types';

/** Where a rope parts when nobody swiped (HUD button, keyboard). */
const DEFAULT_CUT = 0.45;
/** A blade crossing at the very end of the rope still leaves a visible piece on both sides. */
const CUT_MIN = 0.12;
const CUT_MAX = 0.85;

/** History of one rope. */
export interface RopeRecord {
  state: 'whole' | 'cut' | 'unhooked';
  /** Lab time of the cut or unhooking, seconds. */
  atS: number;
  /** Where it was cut, 0 = at the beam, 1 = at the object. */
  fraction: number;
  /** Direction of the stroke: 1 to the right, -1 to the left. */
  side: number;
  /** Real time (ms) at which the object was last hung back on its rope; -Infinity = has hung since the start. */
  rehungAtMs: number;
}

/** The tracker of both ropes. */
export interface RopeTracker {
  readonly ropes: readonly [RopeRecord, RopeRecord];
  /** Tells where the blade crosses a rope, just before the cut is carried out. */
  aim: (lane: Lane, fraction: number, side: number) => void;
  /** Stops listening to the store. */
  dispose: () => void;
}

/** Creates a tracker for `store`; `nowMs` is the real-time clock (replaced in tests). */
export function createRopeTracker(store: LabStore, nowMs: () => number = () => performance.now()): RopeTracker {
  /** A rope that has hung there since the beginning. */
  const whole = (side: number): RopeRecord => ({ state: 'whole', atS: 0, fraction: DEFAULT_CUT, side, rehungAtMs: -Infinity });
  const ropes: [RopeRecord, RopeRecord] = [whole(-1), whole(1)];
  const aims: [{ fraction: number; side: number } | null, { fraction: number; side: number } | null] = [null, null];
  let before = store.getState().bodies;

  /** Updates one rope after its body changed from `was` to `is`. */
  const follow = (was: BodyState, is: BodyState): void => {
    if (was.mode === is.mode) return;
    const rope = ropes[is.lane];
    if (is.mode === 'hanging') {
      rope.state = 'whole';
      rope.rehungAtMs = nowMs();
    } else if (was.mode === 'hanging') {
      const aimed = aims[is.lane];
      rope.state = is.mode === 'released' ? 'cut' : 'unhooked';
      rope.atS = is.releasedAtS ?? store.now();
      rope.fraction = aimed?.fraction ?? DEFAULT_CUT;
      rope.side = aimed?.side ?? (is.lane === 0 ? -1 : 1);
    }
    aims[is.lane] = null;
  };

  const dispose = store.subscribe(() => {
    const now = store.getState().bodies;
    follow(before[0], now[0]);
    follow(before[1], now[1]);
    before = now;
  });
  return {
    ropes,
    aim: (lane, fraction, side) => {
      aims[lane] = { fraction: Math.min(CUT_MAX, Math.max(CUT_MIN, fraction)), side: side < 0 ? -1 : 1 };
    },
    dispose,
  };
}
