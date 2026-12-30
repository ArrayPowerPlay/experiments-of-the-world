/**
 * 2D triangle geometry for equilateral prisms in the light plane (z = 0).
 * Convention: `angleDeg = 0` places the apex pointing UP (+y) and the base horizontal at the bottom (-y).
 * Positive angles rotate counter-clockwise around +z.
 */
import { PRISM } from '../layout';
import type { LightPoint } from '../types';

const DEG = Math.PI / 180;

/** Position and orientation of a prism in the light plane. */
export interface PrismPose {
  x: number;
  y: number;
  /** Counter-clockwise angle in degrees; 0 = upright (apex up), 180 = inverted (apex down). */
  angleDeg: number;
}

/** One edge of a prism triangle with its outward unit normal. */
export interface PrismFace {
  a: LightPoint;
  b: LightPoint;
  normal: LightPoint;
}

/** Rotates and translates a local 2D point by `pose`. */
function toWorld(lx: number, ly: number, pose: PrismPose): LightPoint {
  const rad = pose.angleDeg * DEG;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return {
    x: pose.x + lx * cos - ly * sin,
    y: pose.y + lx * sin + ly * cos,
  };
}

/** Returns the 3 world-space corners of an equilateral prism in counter-clockwise order: apex, bottom-left, bottom-right. */
export function prismVertices(pose: PrismPose, side = PRISM.side): [LightPoint, LightPoint, LightPoint] {
  const circumR = side / Math.sqrt(3);
  const inR = circumR / 2;
  const half = side / 2;
  return [
    toWorld(0, circumR, pose),
    toWorld(-half, -inR, pose),
    toWorld(half, -inR, pose),
  ];
}

/** Returns the 3 faces of an equilateral prism with outward unit normals. */
export function prismFaces(pose: PrismPose, side = PRISM.side): [PrismFace, PrismFace, PrismFace] {
  const [v0, v1, v2] = prismVertices(pose, side);
  const makeFace = (a: LightPoint, b: LightPoint): PrismFace => {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    // Right-hand outward normal for counter-clockwise winding (a -> b).
    return { a, b, normal: { x: dy / len, y: -dx / len } };
  };
  return [makeFace(v0, v1), makeFace(v1, v2), makeFace(v2, v0)];
}
