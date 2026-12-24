/**
 * The imagined world of the old belief: a steady speed proportional to weight. Not physics, and always labelled as imagined.
 * The heavier of the two objects gets exactly its real fall time; the other one needs "mass ratio" times longer.
 */
import type { BodyMoment, BodyState, DropObject, World } from '../types';
import { fallTime } from './fall';
import { OBJECTS } from './objects';

/** Seconds needed to fall `heightM` in the imagined world, where `heaviest` is the heavier object of the pair. */
export function imaginedFallTime(object: DropObject, heaviest: DropObject, world: World, heightM: number): number {
  return (fallTime(heaviest, world, heightM) * heaviest.massKg) / object.massKg;
}

/** Like `momentAt`, but with steady speed proportional to weight and no bounce. `bodies` decides who is heaviest. */
export function imaginedMomentAt(body: BodyState, bodies: readonly [BodyState, BodyState], world: World, labTimeS: number): BodyMoment {
  if (body.mode !== 'released' || body.releasedAtS === null) {
    return { heightM: body.heightM, speedMps: 0, landed: false, landsAtS: null };
  }
  const first = OBJECTS[bodies[0].objectId];
  const second = OBJECTS[bodies[1].objectId];
  const heaviest = first.massKg >= second.massKg ? first : second;
  const duration = imaginedFallTime(OBJECTS[body.objectId], heaviest, world, body.heightM);
  const landsAtS = body.releasedAtS + duration;
  if (labTimeS >= landsAtS) return { heightM: 0, speedMps: 0, landed: true, landsAtS };
  const t = labTimeS - body.releasedAtS;
  if (t <= 0) return { heightM: body.heightM, speedMps: 0, landed: false, landsAtS };
  const speedMps = body.heightM / duration;
  return { heightM: Math.max(0, body.heightM - speedMps * t), speedMps, landed: false, landsAtS };
}
