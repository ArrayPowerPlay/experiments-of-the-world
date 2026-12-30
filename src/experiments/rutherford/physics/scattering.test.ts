/**
 * Unit tests for pure Rutherford Coulomb and Thomson plum-pudding scattering physics
 * and lab-time flight/flash decay helpers.
 */
import { describe, expect, it } from 'vitest';
import {
  FLASH_DURATION_S,
  FLIGHT_DURATION_S,
  HISTORICAL_BACKSCATTER,
  classifyAngle,
  closestApproachD0,
  coulombDeflectionDeg,
  deflectionDeg,
  flashBrightness,
  particleProgress,
  plumPuddingDeflectionDeg,
  runBurst,
  sampleTrajectory,
} from './index';

describe('closestApproachD0', () => {
  it('computes ~41.36 fm for a 5.5 MeV alpha particle on gold (Z = 79)', () => {
    const d0 = closestApproachD0(5.5, 79);
    expect(d0).toBeCloseTo(41.3626, 2);
  });

  it('decreases inversely with alpha particle kinetic energy', () => {
    const low = closestApproachD0(4.0);
    const high = closestApproachD0(8.0);
    expect(low / high).toBeCloseTo(2, 6);
  });
});

describe('coulombDeflectionDeg', () => {
  it('returns 180 degrees for a head-on collision', () => {
    expect(coulombDeflectionDeg(0)).toBe(180);
  });

  it('returns exactly ±90 degrees when |b / d0| = 0.5', () => {
    expect(coulombDeflectionDeg(0.5)).toBeCloseTo(90, 6);
    expect(coulombDeflectionDeg(-0.5)).toBeCloseTo(-90, 6);
  });

  it('approaches zero deflection for large impact parameters', () => {
    expect(Math.abs(coulombDeflectionDeg(10))).toBeLessThan(6);
    expect(Math.abs(coulombDeflectionDeg(50))).toBeLessThan(1.5);
  });

  it('is odd symmetric for non-zero impact parameters', () => {
    expect(coulombDeflectionDeg(0.8)).toBeCloseTo(-coulombDeflectionDeg(-0.8), 6);
  });
});

describe('plumPuddingDeflectionDeg', () => {
  it('stays strictly below 0.9 degrees and never backscatters', () => {
    for (let b = -4; b <= 4; b += 0.25) {
      expect(Math.abs(plumPuddingDeflectionDeg(b))).toBeLessThan(0.9);
      expect(classifyAngle(plumPuddingDeflectionDeg(b))).toBe('straight');
    }
  });

  it('returns 0 at the centre', () => {
    expect(plumPuddingDeflectionDeg(0)).toBe(0);
  });
});

describe('deflectionDeg and classifyAngle', () => {
  it('dispatches correctly between nuclear and plum models', () => {
    expect(deflectionDeg(0, 'nuclear')).toBe(180);
    expect(deflectionDeg(0, 'plum')).toBe(0);
  });

  it('classifies straight, deflected, and backscatter angles accurately', () => {
    expect(classifyAngle(0)).toBe('straight');
    expect(classifyAngle(-14.9)).toBe('straight');
    expect(classifyAngle(15)).toBe('deflected');
    expect(classifyAngle(-90)).toBe('deflected');
    expect(classifyAngle(90.1)).toBe('backscatter');
    expect(classifyAngle(-180)).toBe('backscatter');
  });
});

describe('sampleTrajectory', () => {
  it('handles head-on nuclear collision cleanly by reversing along -x with no NaNs', () => {
    const pts = sampleTrajectory(0, 'nuclear');
    expect(pts.length).toBeGreaterThan(10);
    expect(pts.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y))).toBe(true);
    expect(pts[0]!.x).toBeLessThan(0);
    expect(pts[pts.length - 1]!.x).toBeLessThan(0);
    expect(Math.max(...pts.map((p) => p.x))).toBeLessThan(0);
    expect(pts.every((p) => p.y === 0)).toBe(true);
  });

  it('curves a b/d0 = 0.5 nuclear trajectory cleanly upward toward +y', () => {
    const pts = sampleTrajectory(0.5, 'nuclear');
    expect(pts.length).toBeGreaterThan(10);
    expect(pts.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y))).toBe(true);
    expect(pts[0]!.x).toBeLessThan(0);
    expect(pts[pts.length - 1]!.y).toBeGreaterThan(1.5);
  });

  it('produces a smooth nearly straight trajectory in plum-pudding mode', () => {
    const pts = sampleTrajectory(0.5, 'plum');
    expect(pts.length).toBeGreaterThan(10);
    expect(pts.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y))).toBe(true);
    expect(pts[0]!.x).toBeCloseTo(-2.2, 5);
    expect(pts[pts.length - 1]!.x).toBeCloseTo(2.2, 5);
    const dy = Math.abs(pts[pts.length - 1]!.y - pts[0]!.y);
    expect(dy).toBeLessThan(0.1);
  });
});

describe('runBurst', () => {
  it('is deterministic for the same seed', () => {
    const a = runBurst(50, 'nuclear', 1909);
    const b = runBurst(50, 'nuclear', 1909);
    expect(a).toEqual(b);
  });

  it('produces zero backscatters in plum-pudding mode', () => {
    const res = runBurst(200, 'plum', 1909);
    expect(res.count).toBe(200);
    expect(res.straight).toBe(200);
    expect(res.deflected).toBe(0);
    expect(res.backscatter).toBe(0);
  });

  it('records straight, deflected, and backscattered hits in nuclear mode', () => {
    const res = runBurst(200, 'nuclear', 1909);
    expect(res.straight + res.deflected + res.backscatter).toBe(200);
    expect(res.straight).toBeGreaterThan(0);
    expect(res.deflected).toBeGreaterThan(0);
    expect(res.backscatter).toBeGreaterThan(0);
  });

  it('exposes historical backscatter constants', () => {
    expect(HISTORICAL_BACKSCATTER.platinumRatio).toBeCloseTo(1 / 8000, 8);
  });
});

describe('particleProgress and flashBrightness', () => {
  it('progresses linearly from 0 to 1 over FLIGHT_DURATION_S', () => {
    expect(particleProgress(-1)).toBe(0);
    expect(particleProgress(0)).toBe(0);
    expect(particleProgress(FLIGHT_DURATION_S * 0.5)).toBeCloseTo(0.5, 6);
    expect(particleProgress(FLIGHT_DURATION_S)).toBe(1);
    expect(particleProgress(FLIGHT_DURATION_S + 2)).toBe(1);
  });

  it('peaks immediately at 1 and decays smoothly to 0 by FLASH_DURATION_S', () => {
    expect(flashBrightness(-0.1)).toBe(0);
    expect(flashBrightness(0)).toBeCloseTo(1, 6);
    expect(flashBrightness(0.5)).toBeGreaterThan(flashBrightness(1.2));
    expect(flashBrightness(FLASH_DURATION_S)).toBe(0);
    expect(flashBrightness(FLASH_DURATION_S + 1)).toBe(0);
  });
});
