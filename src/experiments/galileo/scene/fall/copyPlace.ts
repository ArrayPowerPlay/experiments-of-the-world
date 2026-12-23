/**
 * Keeps see-through things from being cut by the live objects.
 * Two solid shapes in the same place cut each other along a hard line, and a flat dust puff cuts a ball in a circle.
 * So copies are drawn a little farther away (looking exactly the same), and dust learns where the balls are and fades there.
 */
import type { Vector3, Vector4 } from 'three';
import { OBJECTS, momentAt } from '../../physics';
import type { BodyState, World } from '../../types';
import { bodyPose, type BodyPose } from '../rig/pose';

const pose: BodyPose = { x: 0, y: 0, z: 0, roll: 0 };

/**
 * Moves `point` away from the camera along its line of sight by `depth`. Returns the scale that makes a thing there look
 * as large as before, so the picture does not change; only what is in front of what.
 */
export function pushBehind(point: Vector3, camera: Vector3, depth: number): number {
  const distance = point.distanceTo(camera);
  if (distance < 1e-6) return 1;
  const scale = (distance + depth) / distance;
  point.sub(camera).multiplyScalar(scale).add(camera);
  return scale;
}

/** Writes the middle (xyz) and radius (w) of both objects as drawn at `nowS`; radius 0 for the flat feather. */
export function roundObstacles(bodies: readonly BodyState[], world: World, nowS: number, out: readonly Vector4[]): void {
  bodies.forEach((body, i) => {
    bodyPose(body, momentAt(body, world, nowS), nowS, pose);
    out[i]?.set(pose.x, pose.y, pose.z, body.objectId === 'feather' ? 0 : OBJECTS[body.objectId].displayRadius);
  });
}
