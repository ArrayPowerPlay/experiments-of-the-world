/**
 * How a body is drawn at one moment. The HEIGHT is physics: the lowest point of the object is always exactly
 * `momentAt(...).heightM`. Everything else here (turning, the feather's rocking and sideways drift, the slight sway on the
 * rope) is decoration, fades out where the body leaves or lands, and never changes the height or the time of a fall.
 */
import { LANE_X, metresToUnits, ROPE_LENGTH } from '../../layout';
import { OBJECTS, objectOf } from '../../physics';
import type { BodyMoment, BodyState } from '../../types';
import { objectParts } from '../objects/library';
import { smoothstep, swayAngle } from './ropeMotion';

/** Where the middle of an object is drawn, and its turn about the z axis (rad, counter-clockwise). */
export interface BodyPose {
  x: number;
  y: number;
  z: number;
  roll: number;
}

/** The feather glides level again below this height, metres. */
const FEATHER_LEVEL_M = 2.5;
/** How fast round objects turn while falling, rad/s, and how fast that dies out on the ground, 1/s. */
const TURN_RATE = 0.4;
const TURN_FADE = 4;

/** Turns (rad) covered by the feather table: from -LIMIT to +LIMIT in STEPS equal steps. */
const TABLE = { limit: 1, steps: 100 };
let featherTable: Float32Array | null = null;

/**
 * Measures, on the real model, how far the lowest point of the feather is below its middle for many turns.
 * The model has a great many vertices, but only the lowest one of each thin slice along the feather can ever touch the
 * ground, so those are picked out first; this keeps the measuring to a few milliseconds.
 */
function measureFeather(): Float32Array {
  const slices = 256;
  const reach = 2 * OBJECTS.feather.displayRadius;
  const lowX = new Float32Array(slices);
  const lowY = new Float32Array(slices).fill(Infinity);
  for (const { geometry } of objectParts('feather').solid) {
    const place = geometry.getAttribute('position');
    for (let i = 0; i < place.count; i++) {
      const x = place.getX(i);
      const y = place.getY(i);
      const slice = Math.min(slices - 1, Math.max(0, Math.floor((x / reach + 1) * (slices / 2))));
      if (y < lowY[slice]!) {
        lowX[slice] = x;
        lowY[slice] = y;
      }
    }
  }
  return Float32Array.from({ length: TABLE.steps + 1 }, (_, k) => {
    const roll = ((2 * k) / TABLE.steps - 1) * TABLE.limit;
    const sin = Math.sin(roll);
    const cos = Math.cos(roll);
    let deepest = 0;
    for (let i = 0; i < slices; i++) if (lowY[i] !== Infinity) deepest = Math.max(deepest, -(lowX[i]! * sin + lowY[i]! * cos));
    return deepest;
  });
}

/** Distance from the middle of the feather model down to its lowest point when turned by `roll`. It is long and flat, so this changes a lot. */
export function featherHalfHeight(roll: number): number {
  featherTable ??= measureFeather();
  const at = ((Math.min(TABLE.limit, Math.max(-TABLE.limit, roll)) / TABLE.limit + 1) / 2) * TABLE.steps;
  const low = Math.min(TABLE.steps - 1, Math.floor(at));
  return featherTable[low]! + (featherTable[low + 1]! - featherTable[low]!) * (at - low);
}

/** Distance from the lowest point to the middle for any object at any turn, scaled by `size`. */
export function halfHeight(objectId: BodyState['objectId'], roll: number, size = 1): number {
  return (objectId === 'feather' ? featherHalfHeight(roll) : OBJECTS[objectId].displayRadius) * size;
}

/** Pose of `body`, whose physical moment at lab time `nowS` is `moment`. Writes into `out` when given (no allocation). */
export function bodyPose(body: BodyState, moment: BodyMoment, nowS: number, out: BodyPose = { x: 0, y: 0, z: 0, roll: 0 }): BodyPose {
  let x = body.x;
  let roll = 0;
  const since = body.releasedAtS === null ? -1 : nowS - body.releasedAtS;
  if (body.mode !== 'held') {
    // On the rope the body swings with it; after the cut that small offset melts away.
    const sway = swayAngle(body.lane, since > 0 ? nowS - since : nowS) * (since > 0 ? Math.exp(-5 * since) : 1);
    // A body dropped from the hand is (practically) never at the exact lane position and starts without any sway.
    if (body.x === LANE_X[body.lane]) {
      roll = sway;
      x += sway * (ROPE_LENGTH + objectOf(body).displayRadius);
    }
  }
  if (since > 0) {
    if (body.objectId === 'feather') {
      const free = smoothstep(0, 1.2, since) * smoothstep(0, FEATHER_LEVEL_M, moment.heightM);
      roll += free * (0.3 * Math.sin(2.3 * since) + 0.1 * Math.sin(3.7 * since + 1));
      x += free * (0.24 * Math.sin(2.3 * since - 1.2) + 0.1 * Math.sin(1.1 * since));
    } else {
      const landsAfter = (moment.landsAtS ?? nowS) - (nowS - since);
      const falling = Math.min(since, landsAfter);
      const after = Math.max(0, since - landsAfter);
      // Start the turn gently: 0 speed at the cut, full speed after about half a second.
      const turned = falling - 0.3 * (1 - Math.exp(-falling / 0.3)) + (1 - Math.exp(-TURN_FADE * after)) / TURN_FADE;
      roll += (body.lane === 0 ? -1 : 1) * TURN_RATE * turned;
    }
  }
  out.x = x;
  out.y = metresToUnits(moment.heightM) + halfHeight(body.objectId, roll, body.tuning.size);
  out.z = 0;
  out.roll = roll;
  return out;
}
