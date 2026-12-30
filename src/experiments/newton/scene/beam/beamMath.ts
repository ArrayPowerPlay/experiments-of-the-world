/**
 * Pure math helpers that interpret a `LightTrace` for the beam, colour fan, wall band,
 * board light, and dust motes. No Three.js dependencies and zero allocations in sampling paths.
 */
import { BEAM_WIDTH, BOARD, WALL_X } from '../../layout';
import type { LightPoint, LightTrace } from '../../types';
import { WARM_SUN_RGB, wavelengthToRgb, type Rgb } from './spectrum';

/** A straight 2D segment in the light plane (z = 0). */
export interface BeamSegment {
  start: LightPoint;
  end: LightPoint;
}

/** Incoming warm sunbeam and the faint beam travelling inside the first prism. */
export interface SunbeamSegments {
  incoming: BeamSegment | null;
  internal: BeamSegment | null;
}

/** Summary of light landing on the hole board at `BOARD.x`. */
export interface BoardHitSummary {
  active: boolean;
  x: number;
  yMin: number;
  yMax: number;
  holeY: number;
  hitCount: number;
  hits: readonly { y: number; nm: number }[];
}

/** Summary of light landing on the right wall at `WALL_X`. */
export interface WallSpotSummary {
  wall: LightTrace['wall'];
  x: number;
  yMin: number;
  yMax: number;
  centerY: number;
  redY: number;
  violetY: number;
  dominantNm: number;
  hitCount: number;
  hits: readonly { y: number; nm: number }[];
}

/** Picks the middle path in the trace (green light) as the reference spine. */
function middlePathIndex(trace: LightTrace): number {
  return trace.paths.length > 0 ? Math.floor(trace.paths.length / 2) : -1;
}

/**
 * Extracts the shared white sunbeam from the shutter hole to the first prism entry face,
 * plus the faint internal ray inside the first prism glass.
 */
export function extractSunbeamSegments(trace: LightTrace): SunbeamSegments {
  const midIdx = middlePathIndex(trace);
  if (midIdx < 0) return { incoming: null, internal: null };
  const path = trace.paths[midIdx];
  if (!path) return { incoming: null, internal: null };
  const p0 = path.points[0];
  const p1 = path.points[1];
  const p2 = path.points[2];
  const incoming = p0 && p1 ? { start: p0, end: p1 } : null;
  const internal = p1 && p2 ? { start: p1, end: p2 } : null;
  return { incoming, internal };
}

/** Returns the maximum number of straight segments after `splitsAt` across all paths. */
export function fanSegmentCount(trace: LightTrace): number {
  let maxSegs = 0;
  for (let i = 0; i < trace.paths.length; i++) {
    const p = trace.paths[i];
    if (!p) continue;
    const segs = Math.max(0, p.points.length - 1 - p.splitsAt);
    if (segs > maxSegs) maxSegs = segs;
  }
  return maxSegs;
}

/** True when the second prism recombines the spectrum back into a white beam on the wall. */
export function isJoinedWhiteTrace(trace: LightTrace): boolean {
  return trace.wall === 'white';
}

/**
 * Summarises rays stopped by the hole board at `BOARD.x`, along with the height of the hole
 * where passing rays slip through.
 */
export function extractBoardHits(trace: LightTrace): BoardHitSummary {
  let yMin = Infinity;
  let yMax = -Infinity;
  let hitCount = 0;
  let holeSum = 0;
  let holeCount = 0;
  const hits: { y: number; nm: number }[] = [];

  for (let i = 0; i < trace.paths.length; i++) {
    const p = trace.paths[i];
    if (!p) continue;
    if (p.endsOn === 'board' && p.points.length > 0) {
      const last = p.points[p.points.length - 1];
      if (!last) continue;
      if (last.y < yMin) yMin = last.y;
      if (last.y > yMax) yMax = last.y;
      hitCount++;
      hits.push({ y: last.y, nm: p.wavelengthNm });
      continue;
    }

    // For rays that pass through the board, find where their path crosses BOARD.x.
    if (p.points.length >= p.splitsAt + 2) {
      for (let s = p.splitsAt; s < p.points.length - 1; s++) {
        const a = p.points[s];
        const b = p.points[s + 1];
        if (!a || !b) continue;
        if ((a.x <= BOARD.x && b.x >= BOARD.x) || (a.x >= BOARD.x && b.x <= BOARD.x)) {
          const dx = b.x - a.x;
          const t = Math.abs(dx) > 1e-6 ? (BOARD.x - a.x) / dx : 0;
          const y = a.y + (b.y - a.y) * t;
          if (hitCount > 0 || p.points.length >= 5) {
            holeSum += y;
            holeCount++;
          }
          break;
        }
      }
    }
  }

  const active = hitCount > 0;
  const holeY =
    holeCount > 0 ? holeSum / holeCount : active ? (yMin + yMax) * 0.5 : 0;

  return {
    active,
    x: BOARD.x,
    yMin: active ? yMin : 0,
    yMax: active ? yMax : 0,
    holeY,
    hitCount,
    hits,
  };
}

/** Summarises the light hitting the right wall (`WALL_X`). */
export function extractWallSpot(trace: LightTrace): WallSpotSummary {
  let yMin = Infinity;
  let yMax = -Infinity;
  let redY = 0;
  let violetY = 0;
  let nmSum = 0;
  let hitCount = 0;
  const hits: { y: number; nm: number }[] = [];

  for (let i = 0; i < trace.paths.length; i++) {
    const p = trace.paths[i];
    if (!p || p.endsOn !== 'wall' || p.points.length === 0) continue;
    const last = p.points[p.points.length - 1];
    if (!last) continue;
    if (last.y < yMin) yMin = last.y;
    if (last.y > yMax) yMax = last.y;
    if (hitCount === 0) redY = last.y;
    violetY = last.y;
    nmSum += p.wavelengthNm;
    hitCount++;
    hits.push({ y: last.y, nm: p.wavelengthNm });
  }

  if (hitCount === 0 || trace.wall === 'dark') {
    return {
      wall: 'dark',
      x: WALL_X,
      yMin: 0,
      yMax: 0,
      centerY: 0,
      redY: 0,
      violetY: 0,
      dominantNm: 540,
      hitCount: 0,
      hits: [],
    };
  }

  return {
    wall: trace.wall,
    x: WALL_X,
    yMin,
    yMax,
    centerY: (yMin + yMax) * 0.5,
    redY,
    violetY,
    dominantNm: nmSum / hitCount,
    hitCount,
    hits,
  };
}

/** Perpendicular distance squared from point (px, py) to segment AB; writes t in [0, 1] into `tOut`. */
function distSqToSegment(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
): number {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-8) {
    const ex = px - ax;
    const ey = py - ay;
    return ex * ex + ey * ey;
  }
  let t = ((px - ax) * dx + (py - ay) * dy) / lenSq;
  if (t < 0) t = 0;
  else if (t > 1) t = 1;
  const cx = ax + t * dx;
  const cy = ay + t * dy;
  const ex = px - cx;
  const ey = py - cy;
  return ex * ex + ey * ey;
}

const _tmpRgb: Rgb = [0, 0, 0];

/**
 * Samples the brightness [0..1] and colour of the light at 3D point `(x, y, z)`.
 * Zero-allocation helper used by `BeamDust` so motes sparkle strictly inside lit regions
 * and match the exact colour of the beam at that position.
 */
export function sampleLightAtPoint(
  trace: LightTrace,
  x: number,
  y: number,
  z: number,
  outRgb: Rgb,
): number {
  outRgb[0] = 0;
  outRgb[1] = 0;
  outRgb[2] = 0;

  const halfDepth = BEAM_WIDTH * 0.95;
  const zAbs = Math.abs(z);
  if (zAbs > halfDepth) return 0;
  const zFalloff = 1 - (zAbs / halfDepth) * (zAbs / halfDepth);

  // 1. Check incoming warm white sunbeam (shared before splitsAt).
  const { incoming } = extractSunbeamSegments(trace);
  if (incoming) {
    const radius = BEAM_WIDTH * 0.68;
    const dSq = distSqToSegment(x, y, incoming.start.x, incoming.start.y, incoming.end.x, incoming.end.y);
    if (dSq < radius * radius) {
      const k = (1 - dSq / (radius * radius)) * zFalloff;
      outRgb[0] = WARM_SUN_RGB[0];
      outRgb[1] = WARM_SUN_RGB[1];
      outRgb[2] = WARM_SUN_RGB[2];
      return Math.min(1.35, k * 1.3);
    }
  }

  // 2. Check dispersed colour paths (and joined white beam behind the second prism).
  let rAcc = 0;
  let gAcc = 0;
  let bAcc = 0;
  let wAcc = 0;
  let maxHit = 0;
  const rayRadius = BEAM_WIDTH * 0.68;
  const rayRadiusSq = rayRadius * rayRadius;
  const whiteMode = trace.wall === 'white';

  for (let i = 0; i < trace.paths.length; i++) {
    const p = trace.paths[i];
    if (!p) continue;
    const pts = p.points;
    for (let s = p.splitsAt; s < pts.length - 1; s++) {
      const a = pts[s];
      const b = pts[s + 1];
      if (!a || !b) continue;
      // Fast axis-aligned rejection before computing exact segment distance.
      const minX = a.x < b.x ? a.x : b.x;
      const maxX = a.x > b.x ? a.x : b.x;
      if (x < minX - rayRadius || x > maxX + rayRadius) continue;
      const minY = a.y < b.y ? a.y : b.y;
      const maxY = a.y > b.y ? a.y : b.y;
      if (y < minY - rayRadius || y > maxY + rayRadius) continue;

      const dSq = distSqToSegment(x, y, a.x, a.y, b.x, b.y);
      if (dSq >= rayRadiusSq) continue;

      const falloff = 1 - dSq / rayRadiusSq;
      const weight = falloff * falloff;
      // In white-recombined mode, the last segment after the second prism glows warm white.
      const isJoinedSeg = whiteMode && s >= pts.length - 2;
      if (isJoinedSeg) {
        rAcc += WARM_SUN_RGB[0] * weight;
        gAcc += WARM_SUN_RGB[1] * weight;
        bAcc += WARM_SUN_RGB[2] * weight;
      } else {
        wavelengthToRgb(p.wavelengthNm, _tmpRgb);
        rAcc += _tmpRgb[0] * weight;
        gAcc += _tmpRgb[1] * weight;
        bAcc += _tmpRgb[2] * weight;
      }
      wAcc += weight;
      if (falloff > maxHit) maxHit = falloff;
    }
  }

  if (wAcc <= 1e-5) return 0;
  outRgb[0] = rAcc / wAcc;
  outRgb[1] = gAcc / wAcc;
  outRgb[2] = bAcc / wAcc;
  return maxHit * zFalloff;
}
