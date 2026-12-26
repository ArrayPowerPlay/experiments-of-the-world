/**
 * Where the sepia copies, their threads and the small time marks are at one lab time. Pure functions of the lab state and time.
 * HEIGHTS always come from `imaginedMomentAt`. Turning, swaying and the feather's rocking are the same decoration as for the real
 * objects (`bodyPose`), only moved sideways into the lanes of the imagined world.
 */
import { LANE_X, metresToUnits, UNITS_PER_METRE } from '../../layout';
import { imaginedFallTime, imaginedMomentAt, momentAt, objectOf } from '../../physics';
import type { BodyState, Lane, World } from '../../types';
import { bodyPose, halfHeight, type BodyPose } from '../rig/pose';
import { COPY_X } from './places';

/** Both bodies of the lab. */
export type Pair = readonly [BodyState, BodyState];

/** A copy as drawn, and the lower end of its thread. */
export interface CopyPose extends BodyPose {
  threadY: number;
  /** Lab seconds since its release, or -1 while it hangs or is held. */
  sinceS: number;
}

/** Creates an empty pose to be reused every frame. */
export function createCopyPose(): CopyPose {
  return { x: 0, y: 0, z: 0, roll: 0, threadY: 0, sinceS: -1 };
}

/** Share of the real sideways drift: the parchment is narrow, and a feather is wide. */
const DRIFT = 0.35;

/** The thread of a feather is tied to its quill, which sags below the middle of the model like a shallow boat. */
const QUILL_TOP = -0.19;

/** Distance from the middle of an object up to the place where its thread is tied. */
export function tieHeight(body: Pick<BodyState, 'objectId' | 'tuning'>): number {
  return body.objectId === 'feather' ? QUILL_TOP * body.tuning.size : objectOf(body).displayRadius;
}

/** Writes the pose of the copy in `lane` at lab time `nowS` into `out` and returns it. */
export function copyPose(lane: Lane, bodies: Pair, world: World, nowS: number, out: CopyPose): CopyPose {
  const body = bodies[lane];
  // A carried object may be anywhere sideways; its copy always stays in its own lane.
  const own = body.x === LANE_X[lane] ? body : { ...body, x: LANE_X[lane] };
  const moment = imaginedMomentAt(own, bodies, world, nowS);
  bodyPose(own, moment, nowS, out);
  out.x = COPY_X[lane] + (out.x - LANE_X[lane]) * DRIFT;
  const tie = tieHeight(body);
  out.sinceS = body.mode === 'released' && body.releasedAtS !== null ? nowS - body.releasedAtS : -1;
  // The thread reaches the place where the object is tied, and stays where that was once the object has left.
  out.threadY = out.sinceS >= 0
    ? metresToUnits(body.heightM) + halfHeight(body.objectId, 0, body.tuning.size) + tie
    : out.y + tie * Math.cos(out.roll);
  return out;
}

/** The heavier body of a pair. */
function heavierOf(bodies: Pair): BodyState {
  const [a, b] = bodies;
  return objectOf(a).massKg >= objectOf(b).massKg ? a : b;
}

/** Lab seconds between two time marks, the same rhythm as the after-images of the real objects. */
export const MARK_STEP_S = 0.25;
/** Marks closer together than this (scene units) would melt into a bar, so they are left out. */
const MARK_GAP = 0.04;
/** Most marks one copy can ever need: the highest drop divided by the smallest gap. */
export const MARK_CAPACITY = 300;

/** Heights in scene units reached after every MARK_STEP_S, from the release down; empty while nothing falls or it is too slow. */
export function markHeights(lane: Lane, bodies: Pair, world: World): number[] {
  const body = bodies[lane];
  if (body.mode !== 'released' || body.heightM <= 0) return [];
  const duration = imaginedFallTime(objectOf(body), objectOf(heavierOf(bodies)), world, body.heightM);
  const gap = (metresToUnits(body.heightM) * MARK_STEP_S) / duration;
  if (gap < MARK_GAP) return [];
  const count = Math.min(MARK_CAPACITY, Math.ceil(duration / MARK_STEP_S - 1e-6));
  return Array.from({ length: count }, (_, i) => metresToUnits(body.heightM) - i * gap);
}

/** Lab seconds since the real object lies on the ground while its copy is still in the air; -1 when that is not so. */
export function waitingFor(lane: Lane, bodies: Pair, world: World, nowS: number): number {
  const real = momentAt(bodies[lane], world, nowS);
  if (!real.landed || real.landsAtS === null) return -1;
  return imaginedMomentAt(bodies[lane], bodies, world, nowS).landed ? -1 : nowS - real.landsAtS;
}

/** Metres between two heights in scene units, for checks and tests. */
export function unitsToMetres(units: number): number {
  return units / UNITS_PER_METRE;
}
