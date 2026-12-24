/**
 * The slices on the Earth disc. The first one grows between the two sticks, from the ground down to the middle. Every other is a copy
 * that comes loose from the one before, swings on by exactly one angle and clicks into its place. Pure functions of the count.
 */
import { DISTANCE_RANGE, EARTH_STADIA } from '../../layout';

/** Most slices that can ever be needed: the smallest distance. */
export const MAX_SLICES = Math.ceil(EARTH_STADIA / DISTANCE_RANGE.min);
/** Numbers per slice in the array of poses: start angle, width (both radians, towards the north), lift 0..1. */
export const POSE_SIZE = 3;

/** Accelerates softly and stops with a small click: passes the goal by about 5 % of the way. */
function click(t: number): number {
  const back = t - 1;
  return 1 + back * back * (2.2 * back + 1.2);
}

/**
 * Writes the poses of all slices into `poses`. `slices` is the count of this moment, `total` the count at the end; both may be
 * parts. Slices that are not there yet have width 0. At the end they cover exactly `total * angleRad`.
 */
export function poseSlices(poses: Float32Array, slices: number, total: number, angleRad: number): void {
  for (let i = 0; i < MAX_SLICES; i++) {
    const part = Math.min(1, total - i);
    const progress = part > 1e-6 ? Math.min(1, Math.max(0, (slices - i) / part)) : 0;
    const from = i === 0 || progress >= 1 ? i : i - 1 + click(progress);
    poses[i * POSE_SIZE] = from * angleRad;
    poses[i * POSE_SIZE + 1] = progress > 0 ? part * angleRad : 0;
    poses[i * POSE_SIZE + 2] = i === 0 || progress >= 1 ? 0 : Math.sin(Math.PI * progress);
  }
}

/** How many whole slices are there; the exact number, with its part, only once the count is done. */
export function countShown(slices: number, total: number, done: boolean): number {
  return done ? total : Math.floor(slices + 1e-6);
}
