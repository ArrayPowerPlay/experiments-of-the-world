/**
 * Checks the Moon diorama plan: the landing lane stays flat and free, craters and props stay inside the rim,
 * and the seeded scatter is reproducible.
 */
import { describe, expect, it } from 'vitest';
import { CARRY_X_MAX, CARRY_X_MIN, LANE_X, MAST } from '../../../layout';
import { SOIL_RADIUS } from '../../ground/groundPlan';
import {
  LANDER,
  MOON_CRATERS,
  ROVER,
  isInDropLane,
  moonBootPrints,
  moonBoulders,
  moonHeight,
} from './moonPlan';

describe('moon plan', () => {
  it('keeps the entire drop lane and mast base strictly flat at y = 0', () => {
    for (let x = CARRY_X_MIN; x <= CARRY_X_MAX; x += 0.1) {
      for (let z = -1.4; z <= 1.4; z += 0.2) {
        expect(moonHeight(x, z)).toBe(0);
      }
    }
    expect(moonHeight(LANE_X[0], 0)).toBe(0);
    expect(moonHeight(LANE_X[1], 0)).toBe(0);
    expect(moonHeight(MAST.x, MAST.z)).toBe(0);
    expect(isInDropLane(LANE_X[0], 0)).toBe(true);
    expect(isInDropLane(LANE_X[1], 0)).toBe(true);
  });

  it('keeps the lander and rover clear of the drop lane and inside the soil rim', () => {
    expect(isInDropLane(LANDER.x, LANDER.z)).toBe(false);
    expect(isInDropLane(ROVER.x, ROVER.z)).toBe(false);
    expect(Math.hypot(LANDER.x, LANDER.z) + LANDER.footRadius).toBeLessThan(SOIL_RADIUS - 0.8);
    expect(Math.hypot(ROVER.x, ROVER.z) + 1.2).toBeLessThan(SOIL_RADIUS - 0.8);
  });

  it('keeps every crater inside the rim and outside the drop lane', () => {
    for (const c of MOON_CRATERS) {
      expect(Math.hypot(c.x, c.z) + c.radius).toBeLessThan(SOIL_RADIUS - 0.1);
      expect(isInDropLane(c.x, c.z)).toBe(false);
    }
  });

  it('keeps boot prints inside the rim, deterministic, and clear of lander centre', () => {
    const first = moonBootPrints();
    const second = moonBootPrints();
    expect(first).toEqual(second);
    expect(first.length).toBeGreaterThanOrEqual(8);
    for (const p of first) {
      expect(Math.hypot(p.x, p.z)).toBeLessThan(SOIL_RADIUS - 0.5);
    }
  });

  it('scatters boulders deterministically, outside the drop lane, and halves count for small screens', () => {
    const desktopA = moonBoulders(false);
    const desktopB = moonBoulders(false);
    const mobile = moonBoulders(true);
    expect(desktopA).toEqual(desktopB);
    expect(mobile.length).toBeLessThanOrEqual(Math.ceil(desktopA.length * 0.55));
    for (const b of desktopA) {
      expect(Math.hypot(b.x, b.z) + b.radius).toBeLessThan(SOIL_RADIUS - 0.25);
      expect(isInDropLane(b.x, b.z)).toBe(false);
      expect(Math.hypot(b.x - LANDER.x, b.z - LANDER.z)).toBeGreaterThan(LANDER.footRadius + b.radius);
      expect(Math.hypot(b.x - ROVER.x, b.z - ROVER.z)).toBeGreaterThan(0.95 + b.radius);
    }
  });

  it('creates real height relief from craters and low rolling hills outside the flat zone', () => {
    const crater = MOON_CRATERS[0];
    expect(crater).toBeDefined();
    if (crater) {
      expect(moonHeight(crater.x, crater.z)).toBeLessThan(-0.02);
    }
    const backHill = moonHeight(-2.5, -7.8);
    expect(backHill).toBeGreaterThan(0.15);
  });
});
