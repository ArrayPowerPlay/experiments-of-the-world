/** Checks the shape of the scroll: no gaps, true length, and heights that agree with the metres painted on it. */
import { describe, expect, it } from 'vitest';
import { ROLLER, SHEET, SHEET_FOOT_Y, COPY_Z } from './places';
import { distanceAt, heightAt, OPEN_MAX, openLength, OVER_ROD, rollCentre, rollRadius, SHEET_LENGTH, sheetPoint } from './unroll';

describe('unrolling', () => {
  it('goes from closed to open and never below the rod', () => {
    expect(openLength(1)).toBeCloseTo(OPEN_MAX);
    expect(openLength(-0.1)).toBe(openLength(0));
    expect(openLength(0)).toBeGreaterThan(0);
  });

  it.each([0, 0.37, 1])('has no gap, tear or stretch anywhere at progress %s', (progress) => {
    const open = openLength(progress);
    const step = 0.004;
    let before = sheetPoint(0, open);
    let length = 0;
    for (let s = step; s <= SHEET_LENGTH; s += step) {
      const point = sheetPoint(s, open);
      const moved = Math.hypot(point.y - before.y, point.z - before.z);
      expect(moved).toBeLessThan(step * 1.25);
      expect(Math.hypot(point.ny, point.nz)).toBeCloseTo(1);
      // The normal turns smoothly too, so no crease shows in the light.
      expect(point.ny * before.ny + point.nz * before.nz).toBeGreaterThan(0.99);
      length += moved;
      before = point;
    }
    expect(length / SHEET_LENGTH).toBeGreaterThan(0.97);
    expect(length / SHEET_LENGTH).toBeLessThan(1.03);
  });

  it('gets thinner while it opens, and ends above the ground with a little left on the core', () => {
    expect(rollRadius(12)).toBeGreaterThan(rollRadius(1) * 2);
    const end = rollCentre(OPEN_MAX);
    expect(end.y).toBeCloseTo(SHEET_FOOT_Y);
    expect(end.y - end.z).toBeGreaterThan(0.1);
  });

  it('never reaches the copies once it is mostly open', () => {
    expect(SHEET.z + 2 * rollCentre(openLength(0.75)).z).toBeLessThan(COPY_Z - 0.02);
  });

  it('shows a painted height at exactly that height', () => {
    for (const y of [1, 5, 10, 12.5]) {
      expect(sheetPoint(distanceAt(y), OPEN_MAX).y).toBeCloseTo(y);
      expect(heightAt(distanceAt(y))).toBeCloseTo(y);
    }
    expect(heightAt(OVER_ROD)).toBe(ROLLER.y);
  });
});
