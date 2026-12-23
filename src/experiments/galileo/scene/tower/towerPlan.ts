/**
 * The plan of the Leaning Tower of Pisa: storeys, counts, radii and the lean. Pure numbers and functions.
 * Lengths are scene units (1 unit = 4 m) along the tower's own axis, before it leans.
 *
 * Counts: 15 half-columns below and 30 columns in each of the six galleries (latorredipisa.it, italia.it).
 * Belfry: sources disagree (12 or 16 columns). We follow photographs: six broad bays with a large bell opening alternate
 * with six narrow bays with a small high one, 12 columns between them. A broad bay carries two small arches, a narrow bay one.
 * Heights: 56 m in all; one gallery is 5.82 m (it.wikipedia.org), which leaves 11 m for the ground storey and 10 m on top.
 */
import { TOWER } from '../../layout';

/** Number of blind arches (and half-columns) around the ground storey. */
export const GROUND_BAYS = 15;
/** Number of arches (and columns) around each open gallery. */
export const GALLERY_BAYS = 30;
/** Number of small arches around the belfry: two per broad bay, one per narrow bay. */
export const BELFRY_ARCHES = 18;
/** Number of broad bays of the belfry; there are as many narrow ones. */
export const BELFRY_PAIRS = 6;

const GALLERY_HEIGHT = 1.455;
const GROUND_HEIGHT = 2.75;

/** Ground storey: solid wall behind half-columns. */
export const GROUND = {
  floor: 0, top: GROUND_HEIGHT, wallRadius: 1.73, columnRadius: 1.8, faceRadius: 1.85, springY: 1.98, slabTop: 2.57,
} as const;

/** Heights inside one gallery, measured from its floor, and its radii before `scale`. */
export const GALLERY = {
  height: GALLERY_HEIGHT, wallRadius: 1.5, columnRadius: 1.8, springY: 0.99, slabTop: 1.29, corniceRadius: 1.95,
} as const;

/** One open gallery: floor and top height, and how much slimmer it is than the lowest one. */
export interface GalleryLevel { readonly floor: number; readonly top: number; readonly scale: number }

/** The six open galleries, from the lowest up; each is a touch slimmer than the one below. */
export const GALLERIES: readonly GalleryLevel[] = Array.from({ length: 6 }, (_, i) => ({
  floor: GROUND_HEIGHT + i * GALLERY_HEIGHT,
  top: GROUND_HEIGHT + (i + 1) * GALLERY_HEIGHT,
  scale: 1 - 0.007 * i,
}));

/** The narrower bell chamber. Heights other than `floor` and `top` are measured from its floor. */
export const BELFRY = {
  floor: GROUND_HEIGHT + 6 * GALLERY_HEIGHT, top: TOWER.height, wallRadius: 1.2, faceRadius: 1.27, columnRadius: 1.27,
  innerRadius: 0.93, springY: 1.52, slabTop: 1.92, corniceRadius: 1.47,
} as const;

/** Angle of the middle of a bay around the axis: 0 faces the camera (+z), growing towards +x. */
export function bayAngle(index: number, bays: number): number {
  return (index / bays) * Math.PI * 2;
}

/** Angle of the column that stands between bay `index` and the next one. */
export function columnAngle(index: number, bays: number): number {
  return bayAngle(index + 0.5, bays);
}

/** Moves a point from the tower's upright frame (y along the axis) to the scene, leaning towards +x. */
export function leanPoint(x: number, y: number, z: number): [number, number, number] {
  const cos = Math.cos(TOWER.leanRad);
  const sin = Math.sin(TOWER.leanRad);
  return [TOWER.x + x * cos + y * sin, y * cos - x * sin, TOWER.z + z];
}

/** The farthest scene x any part of the leaning tower reaches; must stay clear of the timber mast. */
export function widestReachX(): number {
  const galleries = GALLERIES.map((g) => leanPoint(GALLERY.corniceRadius * g.scale, g.top, 0)[0]);
  return Math.max(...galleries, leanPoint(BELFRY.corniceRadius, BELFRY.top, 0)[0]);
}
