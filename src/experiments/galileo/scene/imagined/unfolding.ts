/**
 * How the imagined world appears: the frame rises out of the ground, the parchment runs down, the copies are hung up.
 * It leaves in the reverse order. Runs on real time, because it answers the visitor's switch and not the experiment.
 */
import { stepSpring, type SpringState } from '../../../../scene/motion/dampedSpring';

/** Progress of the three stages, 0 (hidden) to 1 (there). The parchment may pass 1 a little: its soft bounce. */
export interface Unfolding {
  readonly frame: SpringState;
  readonly sheet: SpringState;
  readonly copies: SpringState;
  /** False when nothing at all needs to be drawn. */
  isShown: boolean;
}

/** Stiffness of each stage (rad/s). */
const OMEGA = { frame: 5.5, sheet: 4.6, copies: 9 };
/** The parchment is heavy and soft: it swings once past its end. */
const SHEET_DAMPING = 0.78;
/** The next stage begins once the one before has come this far. */
const FRAME_READY = 0.97;
const SHEET_READY = 0.8;
/** While leaving, the next stage begins once the one before is this small. */
const NEARLY_GONE = 0.06;
const GONE = 0.002;

/** Everything hidden. */
export function createUnfolding(): Unfolding {
  const rest = (): SpringState => ({ value: 0, velocity: 0 });
  return { frame: rest(), sheet: rest(), copies: rest(), isShown: false };
}

/** Moves all stages on by `deltaS` real seconds; `calm` jumps to the end instead. */
export function stepUnfolding(state: Unfolding, on: boolean, calm: boolean, deltaS: number): void {
  const { frame, sheet, copies } = state;
  if (calm) {
    for (const stage of [frame, sheet, copies]) {
      stage.value = on ? 1 : 0;
      stage.velocity = 0;
    }
    state.isShown = on;
    return;
  }
  const isUp = frame.value > FRAME_READY;
  const isOpen = isUp && sheet.value > SHEET_READY;
  stepSpring(copies, on && isOpen ? 1 : 0, OMEGA.copies, 1, deltaS);
  stepSpring(sheet, (on && isUp) || copies.value > NEARLY_GONE ? 1 : 0, OMEGA.sheet, SHEET_DAMPING, deltaS);
  stepSpring(frame, on || sheet.value > NEARLY_GONE ? 1 : 0, OMEGA.frame, 1, deltaS);
  // Neither the feet of the frame nor the copies may pass their place.
  frame.value = Math.min(1, frame.value);
  state.isShown = on || frame.value > GONE;
}
