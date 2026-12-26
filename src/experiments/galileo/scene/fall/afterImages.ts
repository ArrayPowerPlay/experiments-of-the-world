/**
 * When and where after-images stand: one tick every 0.25 lab seconds since the release, always taken from `momentAt`.
 *
 * Quick objects get a full see-through copy at every tick. A feather needs about 30 s, which would be 120 overlapping
 * copies, so a slow object gets a copy only at every 2nd, 4th or 8th tick: the step is longer but still equal.
 * A copy that would overlap the object lying on the ground is left out too; its mark stays.
 * The small tick marks are never thinned out, so both lanes can always be compared at the same 0.25 s rhythm.
 */
import { HEIGHT_MAX_M, metresToUnits } from '../../layout';
import { fallTime, momentAt, objectOf } from '../../physics';
import type { BodyState, ObjectId, Tuning, World } from '../../types';

/** Lab seconds between two ticks. */
export const STEP_S = 0.25;
/** Most see-through copies shown for one object. */
export const MAX_COPIES = 24;
/** A tick this close to the landing is dropped: its copy would only hide inside the landed object. */
const LANDING_GAP_S = 0.04;

/** One moment of the fall that is marked in the scene. */
export interface Tick {
  sinceReleaseS: number;
  /** Lowest point, metres. */
  heightM: number;
  /** True when a see-through copy stands here, not only the small mark. */
  hasCopy: boolean;
}

/** Most ticks the body can ever need: a fall from the highest rig position. */
export function tickCapacity(body: { objectId: ObjectId; tuning: Tuning }, world: World): number {
  return Math.ceil(fallTime(objectOf(body), world, HEIGHT_MAX_M) / STEP_S) + 1;
}

/** A copy stands at every n-th tick; n is the smallest power of two that respects MAX_COPIES for this body. */
export function copyStride(body: { objectId: ObjectId; tuning: Tuning }, world: World): number {
  let stride = 1;
  while (tickCapacity(body, world) / stride > MAX_COPIES) stride *= 2;
  return stride;
}

/** All ticks of one fall, first one at the release itself; empty when the body is not released. */
export function planTicks(body: BodyState, world: World): Tick[] {
  if (body.mode !== 'released' || body.releasedAtS === null) return [];
  const object = objectOf(body);
  const duration = fallTime(object, world, body.heightM);
  const stride = copyStride(body, world);
  const lyingHeight = 2 * object.displayRadius;
  const ticks: Tick[] = [];
  for (let i = 0; i * STEP_S < duration - LANDING_GAP_S; i += 1) {
    const sinceReleaseS = i * STEP_S;
    const { heightM } = momentAt(body, world, body.releasedAtS + sinceReleaseS);
    ticks.push({ sinceReleaseS, heightM, hasCopy: i % stride === 0 && (i === 0 || metresToUnits(heightM) >= lyingHeight) });
  }
  return ticks;
}

/** How many of `total` ticks the object has already passed. */
export function countPassed(sinceReleaseS: number, total: number): number {
  if (sinceReleaseS < 0) return 0;
  return Math.min(total, Math.floor(sinceReleaseS / STEP_S + 1e-6) + 1);
}

/** True when both bodies were released at the same instant, so that equal ticks mean equal times. */
export function sameDrop(a: BodyState, b: BodyState): boolean {
  return a.releasedAtS !== null && b.releasedAtS !== null && Math.abs(a.releasedAtS - b.releasedAtS) < 1e-6;
}
