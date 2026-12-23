/** Checks the ground plan: the drop area is paved, grass stays off paving and path, and the path reaches the rim. */
import { describe, expect, it } from 'vitest';
import { CARRY_X_MAX, CARRY_X_MIN, TOWER } from '../../layout';
import { PATH_POINTS, SOIL_RADIUS, itemAt, lawnAmount, pathDistance, plazaDistance, segmentDistance } from './groundPlan';

describe('ground plan', () => {
  it('measures the distance to a segment and past its ends', () => {
    expect(segmentDistance(1, 2, 0, 0, 4, 0)).toEqual({ distance: 2, along: 0.25 });
    expect(segmentDistance(7, 4, 0, 0, 4, 0)).toEqual({ distance: 5, along: 1 });
  });

  it('paves everywhere an object can land, and all around the tower', () => {
    for (let x = CARRY_X_MIN; x <= CARRY_X_MAX; x += 0.1) expect(plazaDistance(x, 0)).toBeLessThan(-0.4);
    for (let a = 0; a < 6.28; a += 0.3) {
      const r = TOWER.radius + 0.8;
      expect(plazaDistance(TOWER.x + r * Math.cos(a), TOWER.z + r * Math.sin(a))).toBeLessThan(0);
    }
  });

  it('grows no grass on the paving, on the path or beyond the soil, and full grass on the lawn', () => {
    expect(lawnAmount(2, 0)).toBe(0);
    for (const [x, z] of PATH_POINTS) expect(lawnAmount(x, z)).toBe(0);
    expect(lawnAmount(0, SOIL_RADIUS)).toBe(0);
    expect(lawnAmount(-6, 6)).toBe(1);
  });

  it('leads the path from the plaza to the rim', () => {
    const [startX, startZ] = itemAt(PATH_POINTS, 0);
    const [endX, endZ] = itemAt(PATH_POINTS, -1);
    expect(plazaDistance(startX, startZ)).toBeLessThan(0);
    expect(Math.hypot(endX, endZ)).toBeGreaterThan(SOIL_RADIUS);
    expect(pathDistance(startX, startZ)).toBeLessThan(0);
  });
});
