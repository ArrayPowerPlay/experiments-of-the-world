/**
 * Unit tests for the dashed ground curve over Syene, Alexandria and the third city's tilted block,
 * with a break where 20,000 stadia are left out.
 */
import { describe, expect, it } from 'vitest';
import { EARTH_RADIUS, SLAB, THIRD_PLACE, WELL, placeOnEarth } from '../../layout';
import { circleCentre, circleY, groundY, SLAB_PIECE, THIRD_PIECE, WELL_RING } from './earthShape';
import {
  buildEarthCurveSamples,
  CURVE_START_X,
  CURVE_END_X,
  visibleCurveCount,
} from './earthCurve';

describe('earthCurve', () => {
  const { points, cumLength, totalLength, gapStartIndex, gapEndIndex } = buildEarthCurveSamples();

  it('starts just west of the well ring and ends at the left end of the third block', () => {
    expect(CURVE_START_X).toBeLessThan(WELL.x - WELL_RING);
    expect(points[0]!.x).toBeCloseTo(CURVE_START_X, 6);
    expect(points[0]!.y).toBeCloseTo(groundY(CURVE_START_X), 5);
    expect(points.at(-1)!.x).toBeCloseTo(CURVE_END_X, 6);
    const thirdCentre = circleCentre(THIRD_PLACE);
    expect(points.at(-1)!.y).toBeCloseTo(circleY(thirdCentre, CURVE_END_X), 5);
  });

  it('runs along the front upper edge without crossing the well', () => {
    for (const p of points) {
      expect(p.x).toBeLessThan(WELL.x - WELL_RING);
      expect(p.z).toBeGreaterThanOrEqual(SLAB.zMax - 0.01);
    }
  });

  it('follows the true circle on the slab and the tilted circle on the third block', () => {
    for (let i = 0; i <= gapStartIndex; i++) {
      const p = points[i]!;
      expect(p.y).toBeCloseTo(groundY(p.x), 4);
    }
    const thirdCentre = circleCentre(THIRD_PLACE);
    for (let i = gapEndIndex; i < points.length; i++) {
      const p = points[i]!;
      expect(p.y).toBeCloseTo(circleY(thirdCentre, p.x), 4);
      expect(Math.hypot(p.x - thirdCentre.x, p.y - thirdCentre.y)).toBeCloseTo(EARTH_RADIUS, 3);
    }
  });

  it('passes directly over Alexandria on the slab', () => {
    const alex = placeOnEarth(5000);
    const nearest = points.reduce((best, p) => (Math.abs(p.x - alex.x) < Math.abs(best.x - alex.x) ? p : best), points[0]!);
    expect(Math.abs(nearest.x - alex.x)).toBeLessThan(0.1);
    expect(nearest.y).toBeCloseTo(groundY(nearest.x), 5);
    expect(groundY(alex.x)).toBeCloseTo(alex.y, 5);
  });

  it('breaks between the two blocks, so that no wave in the ground is drawn where land is left out', () => {
    expect(points[gapStartIndex]!.x).toBeCloseTo(SLAB_PIECE.xMin, 6);
    expect(gapEndIndex).toBe(gapStartIndex + 1);
    expect(points[gapEndIndex]!.x).toBeCloseTo(THIRD_PIECE.xMax, 6);
    // The break costs no length: the line goes on at once on the other block while it draws itself.
    expect(cumLength[gapEndIndex]).toBe(cumLength[gapStartIndex]);
  });

  it('progresses monotonically in arc length from Syene toward the third city', () => {
    expect(cumLength[0]).toBe(0);
    expect(cumLength.at(-1)).toBeCloseTo(totalLength, 6);
    for (let i = 1; i < cumLength.length; i++) {
      expect(cumLength[i]!).toBeGreaterThanOrEqual(cumLength[i - 1]!);
    }
    expect(visibleCurveCount(cumLength, 0)).toBe(0);
    expect(visibleCurveCount(cumLength, 1)).toBe(points.length);
    const mid = visibleCurveCount(cumLength, 0.5);
    expect(mid).toBeGreaterThan(1);
    expect(mid).toBeLessThan(points.length);
  });
});
