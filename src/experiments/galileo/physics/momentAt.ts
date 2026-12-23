/**
 * Where a body is at a given lab time: hanging, held, falling, bouncing or at rest.
 * This is the only source of positions for the scene.
 */
import type { BodyMoment, BodyState, World } from '../types';
import { fallDistance, fallSpeed, fallTime } from './fall';
import { OBJECTS } from './objects';

/** Bounces that would start slower than this (m/s) are skipped; their hop would stay under 2 cm. */
const MIN_BOUNCE_SPEED = 0.6;

/**
 * Height and speed `t` seconds after first contact.
 * Each hop starts with `restitution` times the speed of the one before; drag is ignored during hops.
 * The hops shrink geometrically, so the loop is short and ends in rest.
 */
function bounceAt(impactSpeed: number, restitution: number, gravity: number, t: number): { heightM: number; speedMps: number } {
  let launch = impactSpeed * restitution;
  let left = t;
  while (launch >= MIN_BOUNCE_SPEED) {
    const duration = (2 * launch) / gravity;
    if (left < duration) {
      return { heightM: Math.max(0, left * (launch - 0.5 * gravity * left)), speedMps: Math.abs(launch - gravity * left) };
    }
    left -= duration;
    launch *= restitution;
  }
  return { heightM: 0, speedMps: 0 };
}

/** State of `body` at `labTimeS`. Before release (or for a lab time before it) the body rests at its own height. */
export function momentAt(body: BodyState, world: World, labTimeS: number): BodyMoment {
  if (body.mode !== 'released' || body.releasedAtS === null) {
    return { heightM: body.heightM, speedMps: 0, landed: false, landsAtS: null };
  }
  const object = OBJECTS[body.objectId];
  const duration = fallTime(object, world, body.heightM);
  const landsAtS = body.releasedAtS + duration;
  if (labTimeS < landsAtS) {
    const t = labTimeS - body.releasedAtS;
    const heightM = Math.max(0, body.heightM - fallDistance(object, world, t));
    return { heightM, speedMps: fallSpeed(object, world, t), landed: false, landsAtS };
  }
  const impactSpeed = fallSpeed(object, world, duration);
  return { ...bounceAt(impactSpeed, object.restitution, world.gravity, labTimeS - landsAtS), landed: true, landsAtS };
}
