/**
 * Unit tests for pure Mendelian genetics calculations and animation helpers (`glide.ts`).
 */
import { describe, expect, it } from 'vitest';
import {
  canonicalGenotype,
  crossOnce,
  expectedRatios,
  MENDEL_HISTORICAL,
  phenotypeOf,
  podOpenProgress,
  pollenProgress,
  runCross,
  seedDropPose,
  seedTraySlot,
  yellowToGreenRatio,
} from './index';
import { POD_OPEN_DURATION_S, POD_POS, POLLEN_ARC_DURATION_S, TRAY, TRAY_POS } from '../layout';

describe('canonicalGenotype', () => {
  it('always places dominant Y before recessive y', () => {
    expect(canonicalGenotype('Y', 'Y')).toBe('YY');
    expect(canonicalGenotype('Y', 'y')).toBe('Yy');
    expect(canonicalGenotype('y', 'Y')).toBe('Yy');
    expect(canonicalGenotype('y', 'y')).toBe('yy');
  });
});

describe('phenotypeOf', () => {
  it('expresses dominance in real genetics mode', () => {
    expect(phenotypeOf('YY', false)).toBe('yellow');
    expect(phenotypeOf('Yy', false)).toBe('yellow');
    expect(phenotypeOf('yy', false)).toBe('green');
  });

  it('blends heterozygotes in imagined blending-paint mode', () => {
    expect(phenotypeOf('YY', true)).toBe('yellow');
    expect(phenotypeOf('Yy', true)).toBe('blended');
    expect(phenotypeOf('yy', true)).toBe('green');
  });
});

describe('crossOnce', () => {
  it('picks one allele from each parent according to rng', () => {
    expect(crossOnce('YY', 'yy', () => 0.1)).toBe('Yy');
    expect(crossOnce('Yy', 'Yy', () => 0.1)).toBe('YY');
    expect(crossOnce('Yy', 'Yy', () => 0.9)).toBe('yy');
  });
});

describe('expectedRatios', () => {
  it('returns 100% yellow for YY x yy in real mode and 100% blended when imagined', () => {
    expect(expectedRatios('YY', 'yy', false)).toEqual({ yellow: 1, green: 0, blended: 0 });
    expect(expectedRatios('YY', 'yy', true)).toEqual({ yellow: 0, green: 0, blended: 1 });
  });

  it('returns 3:1 for Yy x Yy in real mode and 1:2:1 when imagined', () => {
    expect(expectedRatios('Yy', 'Yy', false)).toEqual({ yellow: 0.75, green: 0.25, blended: 0 });
    expect(expectedRatios('Yy', 'Yy', true)).toEqual({ yellow: 0.25, green: 0.25, blended: 0.5 });
  });
});

describe('runCross', () => {
  it('is strictly deterministic for the same seed', () => {
    const a = runCross('Yy', 'Yy', 64, 1865, false);
    const b = runCross('Yy', 'Yy', 64, 1865, false);
    expect(a).toEqual(b);
    expect(a.counts.total).toBe(64);
    expect(a.counts.yellow + a.counts.green + a.counts.blended).toBe(64);
    expect(a.genotypeCounts.YY + a.genotypeCounts.Yy + a.genotypeCounts.yy).toBe(64);
  });

  it('produces only yellow F1 seeds in YY x yy real mode', () => {
    const res = runCross('YY', 'yy', 200, 1865, false);
    expect(res.counts.yellow).toBe(200);
    expect(res.counts.green).toBe(0);
    expect(res.counts.blended).toBe(0);
    expect(res.genotypeCounts.Yy).toBe(200);
    expect(yellowToGreenRatio(res.counts)).toBeNull();
  });

  it('reproduces ~3:1 yellow-to-green ratio in large F2 crosses (Yy x Yy)', () => {
    const res = runCross('Yy', 'Yy', 8000, 1865, false);
    const ratio = yellowToGreenRatio(res.counts);
    expect(ratio).not.toBeNull();
    expect(ratio!).toBeGreaterThan(2.75);
    expect(ratio!).toBeLessThan(3.25);
  });

  it('records Mendel historical counts accurately', () => {
    expect(MENDEL_HISTORICAL.yellow).toBe(6022);
    expect(MENDEL_HISTORICAL.green).toBe(2001);
    expect(MENDEL_HISTORICAL.total).toBe(8023);
    expect(MENDEL_HISTORICAL.ratio).toBeCloseTo(6022 / 2001, 6);
    expect(MENDEL_HISTORICAL.round).toBe(5474);
    expect(MENDEL_HISTORICAL.wrinkled).toBe(1850);
  });
});

describe('glide animation helpers', () => {
  it('clamps pollenProgress and podOpenProgress smoothly to [0, 1]', () => {
    expect(pollenProgress(-1)).toBe(0);
    expect(pollenProgress(0)).toBe(0);
    expect(pollenProgress(NaN)).toBe(0);
    expect(pollenProgress(POLLEN_ARC_DURATION_S * 0.5)).toBeCloseTo(0.5, 4);
    expect(pollenProgress(POLLEN_ARC_DURATION_S)).toBe(1);
    expect(pollenProgress(10)).toBe(1);

    expect(podOpenProgress(-0.5)).toBe(0);
    expect(podOpenProgress(0)).toBe(0);
    expect(podOpenProgress(NaN)).toBe(0);
    expect(podOpenProgress(POD_OPEN_DURATION_S * 0.5)).toBeGreaterThan(0.5);
    expect(podOpenProgress(POD_OPEN_DURATION_S)).toBe(1);
    expect(podOpenProgress(10)).toBe(1);
  });

  it('places yellow seeds left and green seeds right inside the sorting tray', () => {
    const yellowSlot = seedTraySlot(0, 16, 'yellow');
    const greenSlot = seedTraySlot(0, 16, 'green');
    expect(yellowSlot.x).toBeLessThan(TRAY_POS[0]);
    expect(greenSlot.x).toBeGreaterThan(TRAY_POS[0]);
    expect(Math.abs(yellowSlot.x - TRAY_POS[0])).toBeLessThan(TRAY.width * 0.5);
    expect(Math.abs(greenSlot.x - TRAY_POS[0])).toBeLessThan(TRAY.width * 0.5);
  });

  it('produces finite seedDropPose values from pod to tray with no NaN', () => {
    const before = seedDropPose(0, 16, 'yellow', 0);
    expect(before.scale).toBe(0);
    expect(before.y).toBe(POD_POS[1]);

    const mid = seedDropPose(0, 16, 'yellow', 0.4);
    expect(Number.isFinite(mid.x)).toBe(true);
    expect(Number.isFinite(mid.y)).toBe(true);
    expect(Number.isFinite(mid.z)).toBe(true);
    expect(mid.scale).toBeGreaterThan(0);

    const settled = seedDropPose(0, 16, 'green', 5);
    const slot = seedTraySlot(0, 16, 'green');
    expect(settled.x).toBeCloseTo(slot.x, 5);
    expect(settled.y).toBeCloseTo(slot.y, 5);
    expect(settled.z).toBeCloseTo(slot.z, 5);

    const bad = seedDropPose(NaN, NaN, 'yellow', NaN);
    expect(Number.isFinite(bad.x)).toBe(true);
    expect(Number.isFinite(bad.y)).toBe(true);
    expect(Number.isFinite(bad.z)).toBe(true);
    expect(Number.isFinite(bad.scale)).toBe(true);
  });
});
