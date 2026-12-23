/** Tests for the plan of the tower: storeys, counts, places on a ring and the lean. */
import { describe, expect, it } from 'vitest';
import { MAST, TOWER } from '../../layout';
import {
  BELFRY, GALLERIES, GALLERY_BAYS, GROUND, GROUND_BAYS, bayAngle, columnAngle, leanPoint, widestReachX,
} from './towerPlan';

describe('towerPlan', () => {
  it('has 15 half-columns below, six galleries of 30 columns, and a belfry: eight storeys', () => {
    expect(GROUND_BAYS).toBe(15);
    expect(GALLERY_BAYS).toBe(30);
    expect(GALLERIES).toHaveLength(6);
  });

  it('stacks the storeys without gaps up to the height in the shared layout', () => {
    expect(GALLERIES[0]!.floor).toBeCloseTo(GROUND.top);
    for (let i = 1; i < GALLERIES.length; i++) expect(GALLERIES[i]!.floor).toBeCloseTo(GALLERIES[i - 1]!.top);
    expect(BELFRY.floor).toBeCloseTo(GALLERIES[5]!.top);
    expect(BELFRY.top).toBeCloseTo(TOWER.height);
  });

  it('puts bay 0 at the front and columns halfway between bays', () => {
    expect(bayAngle(0, 30)).toBe(0);
    expect(columnAngle(0, 30)).toBeCloseTo((6 * Math.PI) / 180);
    expect(bayAngle(15, 30)).toBeCloseTo(Math.PI);
  });

  it('leans the top towards +x around the centre of the foot', () => {
    expect(leanPoint(0, 0, 0)).toEqual([TOWER.x, 0, TOWER.z]);
    const [x, y, z] = leanPoint(0, TOWER.height, 0);
    expect(x - TOWER.x).toBeCloseTo(TOWER.height * Math.sin(TOWER.leanRad));
    expect(y).toBeCloseTo(TOWER.height * Math.cos(TOWER.leanRad));
    expect(z).toBe(TOWER.z);
    // The foot sinks on the low side (+x) and rises on the other one.
    expect(leanPoint(TOWER.radius, 0, 0)[1]).toBeLessThan(0);
    expect(leanPoint(-TOWER.radius, 0, 0)[1]).toBeGreaterThan(0);
  });

  it('never reaches the timber mast', () => {
    expect(widestReachX()).toBeLessThan(MAST.x - 0.2);
  });
});
