/**
 * Pure geometry for the dashed line along the front upper edge of the ground when the third city is shown:
 * from just west of Syene's well over Alexandria to the slab's left end, and on along the third block's tilted ground.
 * It breaks between the two blocks. The true ground there is left out (20,000 stadia, a sign says so), and a line
 * joining the two edges would have to climb, as if the Earth had a wave in it.
 */
import { SLAB, THIRD_PLACE, WELL } from '../../layout';
import { circleCentre, circleY, groundY, SLAB_PIECE, THIRD_PIECE, WELL_RING } from './earthShape';

/** A 3D sample along the front upper edge curve. */
export interface CurvePoint {
  x: number;
  y: number;
  z: number;
}

/** Sampled curve data with cumulative arc length for progressive drawing by `view.third`. */
export interface EarthCurveSamples {
  points: CurvePoint[];
  cumLength: number[];
  totalLength: number;
  /** Last point on the slab. */
  gapStartIndex: number;
  /** First point on the third block, the very next one. Nothing is drawn between the two. */
  gapEndIndex: number;
}

/** X where the curve starts: just west (left) of Syene's well ring so it never crosses the well. */
export const CURVE_START_X = WELL.x - WELL_RING - 0.06;

/** X where the curve ends: the left end of the third city's block. */
export const CURVE_END_X = THIRD_PIECE.xMin;

/** Z coordinate of the curve: sits cleanly just ahead of the torn rock bevel on the front upper edge. */
export const CURVE_Z = SLAB.zMax + 0.05;

/** Vertical lift above the exact mathematical circle so the line never z-fights with the sand bevel. */
export const CURVE_LIFT = 0.03;

/** Centre of the circle that the third city's tilted ground belongs to. */
const THIRD_CENTRE = circleCentre(THIRD_PLACE);

/**
 * Builds dense curve samples from Syene (right) across the slab and along the third city's block (left),
 * together with cumulative arc lengths starting at 0. The break between the blocks adds no length.
 */
export function buildEarthCurveSamples(
  slabSteps = 80,
  thirdSteps = 32,
): EarthCurveSamples {
  const points: CurvePoint[] = [];

  // 1. Main slab: true circle from CURVE_START_X to SLAB_PIECE.xMin.
  for (let i = 0; i <= slabSteps; i++) {
    const t = i / slabSteps;
    const x = CURVE_START_X + (SLAB_PIECE.xMin - CURVE_START_X) * t;
    points.push({ x, y: groundY(x), z: CURVE_Z });
  }
  const gapStartIndex = points.length - 1;

  // 2. Third block: true tilted circle from THIRD_PIECE.xMax to CURVE_END_X.
  const gapEndIndex = points.length;
  for (let i = 0; i <= thirdSteps; i++) {
    const t = i / thirdSteps;
    const x = THIRD_PIECE.xMax + (CURVE_END_X - THIRD_PIECE.xMax) * t;
    points.push({ x, y: circleY(THIRD_CENTRE, x), z: CURVE_Z });
  }

  const cumLength: number[] = [0];
  let totalLength = 0;
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1]!;
    const curr = points[i]!;
    if (i !== gapEndIndex) totalLength += Math.hypot(curr.x - prev.x, curr.y - prev.y, curr.z - prev.z);
    cumLength.push(totalLength);
  }

  return { points, cumLength, totalLength, gapStartIndex, gapEndIndex };
}

/**
 * Returns how many leading curve samples lie within `progress` (0..1) of the total arc length.
 * Returns 0 when `progress <= 0`, and all points when `progress >= 1`.
 */
export function visibleCurveCount(cumLength: readonly number[], progress: number): number {
  if (progress <= 0 || cumLength.length === 0) return 0;
  const total = cumLength.at(-1) ?? 0;
  if (progress >= 1 || total <= 0) return cumLength.length;
  const target = progress * total;
  let count = 0;
  for (let i = 0; i < cumLength.length; i++) {
    if (cumLength[i]! <= target) count = i + 1;
    else break;
  }
  return count;
}
