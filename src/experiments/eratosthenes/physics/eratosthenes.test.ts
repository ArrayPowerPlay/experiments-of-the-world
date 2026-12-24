/**
 * Tests for the pure Eratosthenes geometry and well-lighting calculations.
 * Covers the historical stadia conversion, round vs. flat Earth models,
 * well illumination, and numerical edge cases.
 */
import { describe, expect, it } from 'vitest';
import {
  DISTANCE_STADIA,
  REAL_CIRCUMFERENCE_KM,
  STADION_M,
  circumferenceFrom,
  flatSunHeight,
  shadowAngleFlat,
  shadowAngleRound,
  shadowLength,
  stadiaToKm,
  wellBottomLitShare,
  wellLitDepth,
} from './index';

describe('constants and stadia conversion', () => {
  it('exposes the historical and modern reference values', () => {
    expect(DISTANCE_STADIA).toBe(5000);
    expect(STADION_M).toEqual({ short: 157.5, long: 185 });
    expect(REAL_CIRCUMFERENCE_KM).toBe(40007.863);
  });

  it('converts 250000 stadia to 39375 km (short) and 46250 km (long)', () => {
    expect(stadiaToKm(250000, STADION_M.short)).toBeCloseTo(39375, 6);
    expect(stadiaToKm(250000, STADION_M.long)).toBeCloseTo(46250, 6);
  });

  it('handles zero and negative stadia values', () => {
    expect(stadiaToKm(0, STADION_M.short)).toBe(0);
    expect(stadiaToKm(-5000, STADION_M.long)).toBeCloseTo(-925, 6);
  });
});

describe('circumferenceFrom', () => {
  it('gives 250000 stadia for 5000 stadia and 7.2 degrees', () => {
    expect(circumferenceFrom(DISTANCE_STADIA, 7.2)).toBeCloseTo(250000, 6);
  });

  it('gives the same positive circumference for negative distances and angles', () => {
    expect(circumferenceFrom(-DISTANCE_STADIA, 7.2)).toBeCloseTo(250000, 6);
    expect(circumferenceFrom(DISTANCE_STADIA, -7.2)).toBeCloseTo(250000, 6);
    expect(circumferenceFrom(-DISTANCE_STADIA, -7.2)).toBeCloseTo(250000, 6);
  });

  it('returns null when the angle difference is too close to 0', () => {
    expect(circumferenceFrom(DISTANCE_STADIA, 0)).toBeNull();
    expect(circumferenceFrom(DISTANCE_STADIA, 1e-6)).toBeNull();
    expect(circumferenceFrom(DISTANCE_STADIA, -1e-6)).toBeNull();
    expect(circumferenceFrom(DISTANCE_STADIA, 0.005)).toBeNull();
  });

  it('returns a finite value just outside the near-zero cutoff', () => {
    const result = circumferenceFrom(800, 0.01);
    expect(result).not.toBeNull();
    expect(Number.isFinite(result)).toBe(true);
    expect(result).toBeCloseTo(800 * 360 / 0.01, 6);
  });
});

describe('shadowAngleRound', () => {
  it('matches 360 * distance / circumference - sunAngle', () => {
    expect(shadowAngleRound(0, 40000, 0)).toBe(0);
    expect(shadowAngleRound(800, 40000, 0)).toBeCloseTo(7.2, 10);
    expect(shadowAngleRound(4000, 40000, 0)).toBeCloseTo(36, 10);
    expect(shadowAngleRound(800, 40000, 2)).toBeCloseTo(5.2, 10);
    expect(shadowAngleRound(800, 40000, -2)).toBeCloseTo(9.2, 10);
  });

  it('handles negative distances (south of Syene) and sun north of Syene', () => {
    expect(shadowAngleRound(-800, 40000, 0)).toBeCloseTo(-7.2, 10);
    expect(shadowAngleRound(0, 40000, 15)).toBeCloseTo(-15, 10);
  });
});

describe('shadowLength', () => {
  it('computes signed shadow length from stick height and angle', () => {
    expect(shadowLength(10, 0)).toBe(0);
    expect(shadowLength(10, 45)).toBeCloseTo(10, 10);
    expect(shadowLength(10, -45)).toBeCloseTo(-10, 10);
    expect(shadowLength(1, 7.2)).toBeCloseTo(Math.tan((7.2 * Math.PI) / 180), 10);
  });

  it('returns signed Infinity when the sun is at or below the horizon', () => {
    expect(shadowLength(10, 90)).toBe(Infinity);
    expect(shadowLength(10, -90)).toBe(-Infinity);
    expect(shadowLength(10, 120)).toBe(Infinity);
    expect(shadowLength(10, -120)).toBe(-Infinity);
  });

  it('returns 0 for a zero-height stick even at the horizon', () => {
    expect(shadowLength(0, 90)).toBe(0);
    expect(shadowLength(0, -90)).toBe(0);
    expect(shadowLength(0, 30)).toBe(0);
  });
});

describe('flatSunHeight and shadowAngleFlat', () => {
  it('places the flat-Earth sun for 800 km and 7.2 degrees about 6333 km high', () => {
    const height = flatSunHeight(800, 7.2);
    expect(height).not.toBeNull();
    expect(height).toBeCloseTo(6332.6525, 2);
  });

  it('handles negative distance and angle in flatSunHeight', () => {
    expect(flatSunHeight(-800, 7.2)).toBeCloseTo(flatSunHeight(800, 7.2) ?? 0, 10);
    expect(flatSunHeight(800, -7.2)).toBeCloseTo(flatSunHeight(800, 7.2) ?? 0, 10);
  });

  it('returns null when the angle difference is too close to 0 or >= 90 degrees', () => {
    expect(flatSunHeight(800, 0)).toBeNull();
    expect(flatSunHeight(800, 1e-6)).toBeNull();
    expect(flatSunHeight(800, 90)).toBeNull();
    expect(flatSunHeight(800, -90)).toBeNull();
    expect(flatSunHeight(800, 120)).toBeNull();
  });

  it('distinguishes round and flat Earth at 4000 km: 36 vs 32.28 degrees', () => {
    const round = shadowAngleRound(4000, 40000, 0);
    const height = flatSunHeight(800, 7.2);
    expect(height).not.toBeNull();
    const flat = shadowAngleFlat(4000, height ?? 1, 0);
    expect(round).toBeCloseTo(36, 10);
    expect(flat).toBeCloseTo(32.28, 2);
  });

  it('matches -sunAngle at Syene (distance 0) and flips sign south of Syene', () => {
    expect(shadowAngleFlat(0, 6000, 0)).toBe(0);
    expect(shadowAngleFlat(0, 6000, 12)).toBeCloseTo(-12, 10);
    expect(shadowAngleFlat(0, 6000, -12)).toBeCloseTo(12, 10);
    expect(shadowAngleFlat(-800, 6000, 0)).toBeCloseTo(-shadowAngleFlat(800, 6000, 0), 10);
  });

  it('handles sun at the horizon on the flat model', () => {
    expect(shadowAngleFlat(800, 6000, 90)).toBe(-90);
    expect(shadowAngleFlat(800, 6000, -90)).toBe(90);
  });
});

describe('wellLitDepth and wellBottomLitShare', () => {
  const depth = 10;
  const width = 2;
  const limitDeg = (Math.atan(width / depth) * 180) / Math.PI;

  it('lights the entire depth and bottom at 0 degrees', () => {
    expect(wellLitDepth(depth, width, 0)).toBe(depth);
    expect(wellBottomLitShare(depth, width, 0)).toBe(1);
  });

  it('matches the limit angle where light just leaves the bottom', () => {
    expect(wellLitDepth(depth, width, limitDeg)).toBeCloseTo(depth, 8);
    expect(wellLitDepth(depth, width, -limitDeg)).toBeCloseTo(depth, 8);
    expect(wellBottomLitShare(depth, width, limitDeg)).toBeCloseTo(0, 8);
    expect(wellBottomLitShare(depth, width, -limitDeg)).toBeCloseTo(0, 8);
  });

  it('decreases lit depth and keeps bottom share at 0 beyond the limit', () => {
    const steeper = limitDeg + 15;
    const expectedDepth = width / Math.tan((steeper * Math.PI) / 180);
    expect(wellLitDepth(depth, width, steeper)).toBeCloseTo(expectedDepth, 8);
    expect(wellLitDepth(depth, width, -steeper)).toBeCloseTo(expectedDepth, 8);
    expect(wellBottomLitShare(depth, width, steeper)).toBe(0);
    expect(wellBottomLitShare(depth, width, -steeper)).toBe(0);
  });

  it('gives the expected circle-overlap share halfway to the limit', () => {
    const halfAngle = (Math.atan(0.5 * (width / depth)) * 180) / Math.PI;
    const expected = (2 / Math.PI) * (Math.acos(0.5) - 0.5 * Math.sqrt(1 - 0.25));
    expect(wellLitDepth(depth, width, halfAngle)).toBe(depth);
    expect(wellBottomLitShare(depth, width, halfAngle)).toBeCloseTo(expected, 8);
  });

  it('returns 0 depth and 0 share when the sun is at or below the horizon', () => {
    for (const angle of [90, -90, 135, -135]) {
      expect(wellLitDepth(depth, width, angle)).toBe(0);
      expect(wellBottomLitShare(depth, width, angle)).toBe(0);
    }
  });
});

describe('finite inputs never produce NaN', () => {
  it('never returns NaN across edge values', () => {
    const numbers = [-1e6, -90, -7.2, -0.001, -0, 0, 0.001, 7.2, 90, 1e6];
    for (const a of numbers) {
      for (const b of numbers) {
        expect(Number.isNaN(shadowLength(a, b))).toBe(false);
        expect(Number.isNaN(stadiaToKm(a, b))).toBe(false);
        const circ = circumferenceFrom(a, b);
        if (circ !== null) expect(Number.isNaN(circ)).toBe(false);
        const height = flatSunHeight(a, b);
        if (height !== null) expect(Number.isNaN(height)).toBe(false);
      }
      expect(Number.isNaN(shadowAngleRound(a, 0, 0))).toBe(false);
      expect(Number.isNaN(shadowAngleRound(0, a, 10))).toBe(false);
      expect(Number.isNaN(shadowAngleFlat(a, 0, 0))).toBe(false);
      expect(Number.isNaN(shadowAngleFlat(a, -100, 45))).toBe(false);
      expect(Number.isNaN(wellLitDepth(a, 2, 10))).toBe(false);
      expect(Number.isNaN(wellLitDepth(10, a, 10))).toBe(false);
      expect(Number.isNaN(wellLitDepth(10, 2, a))).toBe(false);
      expect(Number.isNaN(wellBottomLitShare(a, 2, 10))).toBe(false);
      expect(Number.isNaN(wellBottomLitShare(10, a, 10))).toBe(false);
      expect(Number.isNaN(wellBottomLitShare(10, 2, a))).toBe(false);
    }
  });
});
