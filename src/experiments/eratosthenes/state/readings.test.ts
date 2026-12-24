/**
 * Tests for Eratosthenes derived readings and Earth-disc slice counting animation.
 */
import { describe, expect, it } from 'vitest';
import { EARTH_STADIA, THIRD_STADIA, WELL } from '../layout';
import { wellBottomLitShare, wellLitDepth } from '../physics';
import { countAt, readingsOf } from './readings';

describe('readingsOf', () => {
  it('gives Alexandria 7.2° and Syene 0.0° at midsummer noon for 5,000 stadia', () => {
    const r = readingsOf({ sunAngleDeg: 0, distanceStadia: 5000 });
    expect(r.alexandriaDeg).toBeCloseTo(7.2, 10);
    expect(r.syeneDeg).toBe(0);
    expect(r.thirdDeg).toBeCloseTo(36, 10);
    expect(r.differenceDeg).toBeCloseTo(7.2, 10);
    expect(r.slices).toBeCloseTo(50, 10);
    expect(r.circumferenceStadia).toBeCloseTo(EARTH_STADIA, 6);
    expect(r.wellLitShare).toBe(1);
    expect(r.wellBottomShare).toBe(1);
  });

  it('tells how long Alexandria\'s shadow is as a share of its stick, whichever way it falls', () => {
    expect(readingsOf({ sunAngleDeg: 0, distanceStadia: 5000 }).alexandriaShadowShare).toBeCloseTo(Math.tan((7.2 * Math.PI) / 180), 10);
    expect(readingsOf({ sunAngleDeg: 10, distanceStadia: 5000 }).alexandriaShadowShare).toBeCloseTo(Math.tan((2.8 * Math.PI) / 180), 10);
  });

  it('gives flat Earth 7.2° at Alexandria and ~32.28° at the third city at noon', () => {
    const r = readingsOf({ sunAngleDeg: 0, distanceStadia: 5000 });
    expect(r.flatAlexandriaDeg).toBeCloseTo(7.2, 10);
    expect(r.flatThirdDeg).toBeCloseTo(32.28, 2);
    expect(r.thirdDeg).toBeCloseTo(36, 10);
  });

  it('keeps the angle difference independent of the sun angle', () => {
    for (const distance of [3000, 4500, 5000, 7000]) {
      const base = readingsOf({ sunAngleDeg: 0, distanceStadia: distance });
      for (const sun of [-30, -22, -7.2, 0, 7.2, 10]) {
        const r = readingsOf({ sunAngleDeg: sun, distanceStadia: distance });
        expect(r.differenceDeg).toBeCloseTo(base.differenceDeg, 10);
        expect(r.slices).toBeCloseTo(base.slices, 10);
        expect(r.circumferenceStadia).toBeCloseTo(EARTH_STADIA, 6);
      }
    }
  });

  it('matches well physics functions at every sun angle', () => {
    for (const sun of [-30, -22, -12, -7.2, -5, 0, 7.2, 10]) {
      const r = readingsOf({ sunAngleDeg: sun, distanceStadia: 5000 });
      expect(r.wellLitShare).toBeCloseTo(wellLitDepth(WELL.depth, WELL.width, r.syeneDeg) / WELL.depth, 10);
      expect(r.wellBottomShare).toBeCloseTo(wellBottomLitShare(WELL.depth, WELL.width, r.syeneDeg), 10);
    }
  });

  it('reports 29.2° and 22.0° at start sun -22° and about 28.9% bottom lit at 7.2°', () => {
    const start = readingsOf({ sunAngleDeg: -22, distanceStadia: 5000 });
    expect(start.alexandriaDeg).toBeCloseTo(29.2, 10);
    expect(start.syeneDeg).toBeCloseTo(22.0, 10);
    expect(start.wellBottomShare).toBe(0);

    const at72 = readingsOf({ sunAngleDeg: 7.2, distanceStadia: 5000 });
    expect(at72.alexandriaDeg).toBe(0);
    expect(at72.syeneDeg).toBeCloseTo(-7.2, 10);
    expect(at72.wellBottomShare).toBeGreaterThan(0.28);
    expect(at72.wellBottomShare).toBeLessThan(0.29);
  });

  it('uses THIRD_STADIA consistently', () => {
    const r = readingsOf({ sunAngleDeg: 0, distanceStadia: 5000 });
    expect(r.thirdDeg).toBeCloseTo((360 * THIRD_STADIA) / EARTH_STADIA, 10);
  });
});

describe('countAt', () => {
  it('starts at 0 and ends at the exact total with rise 1 and done true', () => {
    expect(countAt(-1, 50)).toEqual({ rise: 0, slices: 0, done: false });
    expect(countAt(0, 50)).toEqual({ rise: 0, slices: 0, done: false });
    expect(countAt(5.1, 50)).toEqual({ rise: 1, slices: 50, done: true });
    expect(countAt(10, 50)).toEqual({ rise: 1, slices: 50, done: true });
  });

  it('follows the plan timing: rise 1.0 s, first slice alone 0.9 s, rest 3.2 s', () => {
    // At end of rise (1.0 s): disc fully up, no slices yet.
    const atRiseEnd = countAt(1.0, 50);
    expect(atRiseEnd.rise).toBeCloseTo(1, 10);
    expect(atRiseEnd.slices).toBeCloseTo(0, 10);
    expect(atRiseEnd.done).toBe(false);

    // During rise (0.5 s): still rising, no slices yet.
    const midRise = countAt(0.5, 50);
    expect(midRise.rise).toBeGreaterThan(0);
    expect(midRise.rise).toBeLessThan(1);
    expect(midRise.slices).toBe(0);

    // At end of first slice (1.9 s): exactly 1 slice.
    const atFirstEnd = countAt(1.9, 50);
    expect(atFirstEnd.rise).toBe(1);
    expect(atFirstEnd.slices).toBeCloseTo(1, 10);
    expect(atFirstEnd.done).toBe(false);

    // During the rest (3.5 s): between 1 and 50.
    const midRest = countAt(3.5, 50);
    expect(midRest.slices).toBeGreaterThan(1);
    expect(midRest.slices).toBeLessThan(50);
    expect(midRest.done).toBe(false);
  });

  it('is continuous and non-decreasing across the full animation', () => {
    let prev = countAt(0, 50);
    for (let i = 1; i <= 520; i++) {
      const t = i / 100;
      const cur = countAt(t, 50);
      expect(cur.rise).toBeGreaterThanOrEqual(prev.rise);
      expect(cur.slices).toBeGreaterThanOrEqual(prev.slices);
      expect(cur.rise - prev.rise).toBeLessThan(0.05);
      expect(cur.slices - prev.slices).toBeLessThan(0.5);
      prev = cur;
    }
  });

  it('handles fractional slice totals like 3,000 and 7,000 stadia', () => {
    const total3000 = 250_000 / 3000;
    const total7000 = 250_000 / 7000;
    expect(countAt(5.1, total3000)).toEqual({ rise: 1, slices: total3000, done: true });
    expect(countAt(5.1, total7000)).toEqual({ rise: 1, slices: total7000, done: true });
  });
});
