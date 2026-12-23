/** Checks the paving: stones never overlap, landing places are level and under the ropes, nothing sticks out of y = 0. */
import { describe, expect, it } from 'vitest';
import { LANE_X } from '../../layout';
import { itemAt, pathDistance } from './groundPlan';
import { clipPolygon, layPaving, polygonArea, type Point } from './pavingLayout';

/** Middle of a polygon's corners. */
function middle(outline: readonly Point[]): Point {
  const n = outline.length;
  return [outline.reduce((s, p) => s + p[0], 0) / n, outline.reduce((s, p) => s + p[1], 0) / n];
}

/** True when a point lies inside a convex counter-clockwise polygon. */
function contains(outline: readonly Point[], [x, z]: Point): boolean {
  return outline.every(([ax, az], i) => {
    const [bx, bz] = itemAt(outline, i + 1);
    return (bx - ax) * (z - az) - (bz - az) * (x - ax) > 0;
  });
}

const stones = layPaving();

describe('layPaving', () => {
  it('cuts a polygon along a line', () => {
    const square: Point[] = [[0, 0], [2, 0], [2, 2], [0, 2]];
    expect(polygonArea(clipPolygon(square, 1, 0, 0.5))).toBeCloseTo(1);
    expect(clipPolygon(square, 1, 0, 5)).toEqual(square);
    expect(clipPolygon(square, 1, 0, -1)).toEqual([]);
  });

  it('is the same every time', () => {
    expect(layPaving()).toEqual(stones);
  });

  it('puts one level, round landing stone under each rope', () => {
    const landings = stones.filter((s) => s.kind === 'landing');
    expect(landings).toHaveLength(2);
    landings.forEach((stone, lane) => {
      const [x, z] = middle(stone.outline);
      expect(x).toBeCloseTo(itemAt(LANE_X, lane), 1);
      expect(z).toBeCloseTo(0, 1);
      expect(stone.sink).toBe(0);
      for (const [px, pz] of stone.outline) expect(Math.hypot(px - itemAt(LANE_X, lane), pz)).toBeGreaterThan(0.33);
    });
  });

  it('keeps stones apart: no corner or middle of one stone lies in another', () => {
    const plaza = stones.filter((s) => s.kind !== 'step');
    expect(plaza.length).toBeGreaterThan(150);
    const overlaps: string[] = [];
    plaza.forEach((a, i) => {
      expect(polygonArea(a.outline)).toBeGreaterThan(0);
      const points = [...a.outline, middle(a.outline)];
      plaza.forEach((b, j) => {
        if (i !== j && points.some((p) => contains(b.outline, p))) overlaps.push(`${a.kind} ${i} in ${b.kind} ${j}`);
      });
    });
    expect(overlaps).toEqual([]);
  });

  it('never raises the plaza above the landing height and keeps stepping stones on the path', () => {
    for (const s of stones) {
      if (s.kind === 'step') expect(pathDistance(...middle(s.outline))).toBeLessThan(0);
      else expect(s.sink).toBeGreaterThanOrEqual(0);
    }
  });
});
