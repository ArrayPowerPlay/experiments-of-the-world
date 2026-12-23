/**
 * Decides when objects may be prepared in the background. One piece of that work is only a few milliseconds, so it is harmless
 * most of the time; it waits just for the moments that matter most to the eye.
 */
import { momentAt } from '../../physics';
import type { BodyState, LabState } from '../../types';

/** An impact with its dust and shake is left alone for this long, lab seconds. */
const IMPACT_S = 1;
/** Falling and bouncing are waited for at most this long after release, seconds as the visitor feels them. */
const PATIENCE_S = 4;

/** True while this body needs a perfectly smooth picture. */
function needsCalm(body: BodyState, state: LabState, nowS: number): boolean {
  if (body.mode === 'held') return true;
  if (body.mode === 'hanging' || body.releasedAtS === null || state.paused) return false;
  const { heightM, speedMps, landed, landsAtS } = momentAt(body, state.world, nowS);
  if (landed && landsAtS !== null && nowS - landsAtS < IMPACT_S) return true;
  const isMoving = heightM > 0 || speedMps > 0;
  return isMoving && (nowS - body.releasedAtS) / state.speed < PATIENCE_S;
}

/**
 * True while background work should wait: an object is held, falls or bounces (only the first few seconds, a feather would
 * block for half a minute), or has just hit the ground. An object lying at rest, or a paused fall, does not block.
 */
export function isBusy(state: LabState, nowS: number): boolean {
  return state.bodies.some((body) => needsCalm(body, state, nowS));
}
