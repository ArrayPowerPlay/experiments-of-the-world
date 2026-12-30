/**
 * Pure 2D ray optics helpers: Snell's law with total internal reflection, ray-segment and
 * ray-prism intersections, and tracing a single ray through an equilateral glass prism.
 */
import { PRISM } from '../layout';
import type { LightPoint } from '../types';
import { prismFaces, type PrismPose } from './geometry';

const EPS = 1e-6;

/** Normalizes a 2D vector to unit length. */
export function normalize(v: LightPoint): LightPoint {
  const len = Math.hypot(v.x, v.y);
  return len > 0 ? { x: v.x / len, y: v.y / len } : { x: 1, y: 0 };
}

/**
 * Applies Snell's law at a surface with unit `normal` pointing AGAINST `dir` (dot(dir, normal) < 0).
 * Returns the normalized refracted direction, or null on total internal reflection.
 */
export function refractRay(
  dir: LightPoint,
  normal: LightPoint,
  nFrom: number,
  nTo: number,
): LightPoint | null {
  const cosI = -(dir.x * normal.x + dir.y * normal.y);
  const eta = nFrom / nTo;
  const k = 1 - eta * eta * (1 - cosI * cosI);
  if (k < 0) return null;
  const cosT = Math.sqrt(k);
  return normalize({
    x: eta * dir.x + (eta * cosI - cosT) * normal.x,
    y: eta * dir.y + (eta * cosI - cosT) * normal.y,
  });
}

/** Result of intersecting a ray with a prism face. */
export interface PrismHit {
  point: LightPoint;
  /** Outward unit normal of the hit face. */
  normal: LightPoint;
  /** Distance along the ray from its origin. */
  t: number;
}

/**
 * Finds the nearest forward intersection (`t > EPS`) between a ray and a prism's faces.
 * When `wantEntering` is defined, keeps only faces where the ray enters (true) or exits (false).
 */
export function intersectRayPrism(
  origin: LightPoint,
  dir: LightPoint,
  pose: PrismPose,
  side = PRISM.side,
  wantEntering?: boolean,
): PrismHit | null {
  const faces = prismFaces(pose, side);
  let best: PrismHit | null = null;

  for (const face of faces) {
    const facing = dir.x * face.normal.x + dir.y * face.normal.y;
    if (wantEntering === true && facing >= -EPS) continue;
    if (wantEntering === false && facing <= EPS) continue;

    const ex = face.b.x - face.a.x;
    const ey = face.b.y - face.a.y;
    const denom = dir.x * ey - dir.y * ex;
    if (Math.abs(denom) < 1e-10) continue;

    const qx = face.a.x - origin.x;
    const qy = face.a.y - origin.y;
    const t = (qx * ey - qy * ex) / denom;
    const u = (qx * dir.y - qy * dir.x) / denom;
    if (t <= EPS || u < -EPS || u > 1 + EPS) continue;
    if (best === null || t < best.t) {
      best = {
        point: { x: origin.x + dir.x * t, y: origin.y + dir.y * t },
        normal: face.normal,
        t,
      };
    }
  }
  return best;
}

/** Result of tracing a single ray through a glass prism. */
export type PrismTrace =
  | { kind: 'miss' }
  | { kind: 'tir'; entry: LightPoint; end: LightPoint; insideDir: LightPoint }
  | { kind: 'ok'; entry: LightPoint; exit: LightPoint; insideDir: LightPoint; outDir: LightPoint };

/** Traces a ray from air (n = 1) into a prism of refractive index `n` and back out into air. */
export function traceThroughPrism(
  origin: LightPoint,
  dir: LightPoint,
  pose: PrismPose,
  n: number,
  side = PRISM.side,
): PrismTrace {
  const entryHit = intersectRayPrism(origin, dir, pose, side, true);
  if (!entryHit) return { kind: 'miss' };

  const insideDir = refractRay(dir, entryHit.normal, 1, n);
  if (!insideDir) {
    return { kind: 'tir', entry: entryHit.point, end: entryHit.point, insideDir: dir };
  }

  const exitHit = intersectRayPrism(entryHit.point, insideDir, pose, side, false);
  if (!exitHit) {
    return { kind: 'tir', entry: entryHit.point, end: entryHit.point, insideDir };
  }

  const inwardNormal = { x: -exitHit.normal.x, y: -exitHit.normal.y };
  const outDir = refractRay(insideDir, inwardNormal, n, 1);
  if (!outDir) {
    return { kind: 'tir', entry: entryHit.point, end: exitHit.point, insideDir };
  }

  return { kind: 'ok', entry: entryHit.point, exit: exitHit.point, insideDir, outDir };
}

/** Intersects a ray with the vertical line `x = targetX`; returns null if the ray does not go toward it. */
export function rayToX(origin: LightPoint, dir: LightPoint, targetX: number): LightPoint | null {
  if (Math.abs(dir.x) < EPS) return null;
  const t = (targetX - origin.x) / dir.x;
  if (t <= EPS) return null;
  return { x: targetX, y: origin.y + dir.y * t };
}
