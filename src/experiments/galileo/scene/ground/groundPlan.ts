/**
 * The ground plan of the Galileo diorama: where the paving, the path and the lawn are.
 * Pure functions of (x, z) in scene units, shared by the ground meshes, their textures and whoever plants grass.
 */
import { LANE_X, TOWER } from '../../layout';

/** Radius of the visible soil and grass; the turned-wood rim lies outside it. */
export const SOIL_RADIUS = 10.62;

/** The paved plaza is the smooth hull of two circles: one around the tower, one around the drop area. */
export const PLAZA = {
  tower: { x: TOWER.x, z: TOWER.z, radius: 3.75 },
  drop: { x: (LANE_X[0] + LANE_X[1]) / 2, z: 0, radius: 3.05 },
} as const;

/** Centre line of the earth path, from the plaza to the rim (front right), as x and z of a few points. */
export const PATH_POINTS: readonly (readonly [number, number])[] = [
  [2.7, 2.6],
  [3.5, 4.3],
  [3.4, 6.1],
  [4.1, 8.0],
  [5.6, 9.9],
];

/** Half the width of the path. */
export const PATH_HALF_WIDTH = 0.62;

/** Item of a list counted in a circle: -1 is the last one, `length` is the first one again. The list must not be empty. */
export function itemAt<T>(list: readonly T[], index: number): T {
  const item = list[((index % list.length) + list.length) % list.length];
  if (item === undefined) throw new RangeError('itemAt needs a list with items');
  return item;
}

/** Limits a number to the range 0..1. */
function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/** Smooth 0 to 1 step between two edges. */
export function smoothstep(from: number, to: number, value: number): number {
  const t = clamp01((value - from) / (to - from));
  return t * t * (3 - 2 * t);
}

/** Distance from a point to a line segment, and how far along it (0..1) the nearest point lies. */
export function segmentDistance(
  px: number, pz: number, ax: number, az: number, bx: number, bz: number,
): { distance: number; along: number } {
  const dx = bx - ax;
  const dz = bz - az;
  const along = clamp01(((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz));
  return { distance: Math.hypot(px - ax - dx * along, pz - az - dz * along), along };
}

/**
 * Signed distance to the edge of the plaza: negative on the paving, positive outside.
 * It is the hull of two circles whose radius changes evenly from one centre to the other.
 */
export function plazaDistance(x: number, z: number): number {
  const { tower, drop } = PLAZA;
  const { distance, along } = segmentDistance(x, z, tower.x, tower.z, drop.x, drop.z);
  return distance - (tower.radius + (drop.radius - tower.radius) * along);
}

/** Signed distance to the edge of the path: negative on the path, positive outside. */
export function pathDistance(x: number, z: number): number {
  let nearest = Infinity;
  for (let i = 1; i < PATH_POINTS.length; i++) {
    const [ax, az] = itemAt(PATH_POINTS, i - 1);
    const [bx, bz] = itemAt(PATH_POINTS, i);
    nearest = Math.min(nearest, segmentDistance(x, z, ax, az, bx, bz).distance);
  }
  return nearest - PATH_HALF_WIDTH;
}

/**
 * How much lawn there is at a point: 0 on the paving, the path and outside the soil, 1 in full grass, smooth in between.
 * Multiply grass density and height by this.
 */
export function lawnAmount(x: number, z: number): number {
  const offPaving = smoothstep(0.02, 0.5, plazaDistance(x, z));
  const offPath = smoothstep(-0.08, 0.4, pathDistance(x, z));
  const inside = 1 - smoothstep(SOIL_RADIUS - 0.16, SOIL_RADIUS - 0.02, Math.hypot(x, z));
  return offPaving * offPath * inside;
}
