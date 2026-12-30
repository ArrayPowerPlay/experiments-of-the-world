/**
 * Unit tests for Young double-slit optical calculations and spring-smoothed bench setup.
 */
import { describe, expect, it } from 'vitest';
import {
  SCREEN,
  SCREEN_DISTANCE_M,
  SCREEN_REAL_HALF_WIDTH_MM,
  SEPARATION_RANGE_UM,
  SLIT_DRAWN_SPAN,
  SLIT_WIDTH_UM,
  WAVE_DRAWN,
  WAVELENGTH_RANGE_NM,
} from '../layout';
import type { YoungState } from '../types';
import {
  doubleSlitFactor,
  drawnWaveLambda,
  firstMinMm,
  fringeSpacingMm,
  intensityAt,
  resetShownSetup,
  sampleScreen,
  screenMmToZ,
  shownSetup,
  singleSlitEnvelope,
  slitPositionsZ,
  stepShownSetup,
  summarizePattern,
  zToScreenMm,
} from './index';

/** Helper returning the default double-slit state with optional overrides. */
function makeState(overrides: Partial<YoungState> = {}): YoungState {
  return {
    wavelengthNm: 550,
    slitSeparationUm: 200,
    leftOpen: true,
    rightOpen: true,
    imagined: false,
    ...overrides,
  };
}

describe('singleSlitEnvelope', () => {
  it('returns 1 at y = 0 without NaN', () => {
    const val = singleSlitEnvelope(0, 550);
    expect(Number.isNaN(val)).toBe(false);
    expect(val).toBeCloseTo(1, 10);
  });

  it('stays smooth and finite very close to y = 0', () => {
    const val = singleSlitEnvelope(1e-9, 550);
    expect(Number.isFinite(val)).toBe(true);
    expect(val).toBeCloseTo(1, 10);
  });

  it('vanishes at the first single-slit minimum where a·sinθ = λ', () => {
    const lambdaM = 550 * 1e-9;
    const aM = SLIT_WIDTH_UM * 1e-6;
    const sinTheta = lambdaM / aM;
    const yExactMm = ((sinTheta * SCREEN_DISTANCE_M) / Math.sqrt(1 - sinTheta * sinTheta)) * 1e3;
    expect(singleSlitEnvelope(yExactMm, 550)).toBeCloseTo(0, 10);
    expect(singleSlitEnvelope(-yExactMm, 550)).toBeCloseTo(0, 10);
  });

  it('is symmetric around y = 0 and bounded in [0, 1]', () => {
    for (const y of [0.5, 2.5, 7, 13.75, 15]) {
      const pos = singleSlitEnvelope(y, 600);
      const neg = singleSlitEnvelope(-y, 600);
      expect(pos).toBeCloseTo(neg, 12);
      expect(pos).toBeGreaterThanOrEqual(0);
      expect(pos).toBeLessThanOrEqual(1);
    }
  });
});

describe('doubleSlitFactor', () => {
  it('equals 1 at the centre y = 0', () => {
    expect(doubleSlitFactor(0, 550, 200)).toBeCloseTo(1, 12);
  });

  it('vanishes at the first dark fringe near ±λL / (2d)', () => {
    const state = makeState({ wavelengthNm: 550, slitSeparationUm: 200 });
    const exactHalf = (state.wavelengthNm * 1e-9) / (2 * state.slitSeparationUm * 1e-6);
    const yDarkMm = ((exactHalf * SCREEN_DISTANCE_M) / Math.sqrt(1 - exactHalf * exactHalf)) * 1e3;
    expect(doubleSlitFactor(yDarkMm, state.wavelengthNm, state.slitSeparationUm)).toBeCloseTo(0, 10);
    expect(doubleSlitFactor(-yDarkMm, state.wavelengthNm, state.slitSeparationUm)).toBeCloseTo(0, 10);

    // Small-angle approximation ±λL/(2d) is also nearly zero.
    const approxDarkMm = (state.wavelengthNm * SCREEN_DISTANCE_M) / (2 * state.slitSeparationUm);
    expect(doubleSlitFactor(approxDarkMm, state.wavelengthNm, state.slitSeparationUm)).toBeLessThan(1e-6);
  });
});

describe('fringeSpacingMm and firstMinMm', () => {
  it('computes Δy = λL / d in millimetres', () => {
    expect(fringeSpacingMm(550, 200)).toBeCloseTo(2.75, 10);
  });

  it('halves fringe spacing when slit separation doubles', () => {
    const d1 = fringeSpacingMm(550, 150);
    const d2 = fringeSpacingMm(550, 300);
    expect(d2).toBeCloseTo(d1 / 2, 10);
  });

  it('gives wider fringes for red light than violet light', () => {
    const violet = fringeSpacingMm(400, 200);
    const red = fringeSpacingMm(700, 200);
    expect(red).toBeGreaterThan(violet);
    expect(red / violet).toBeCloseTo(700 / 400, 10);
  });

  it('computes first single-slit minimum λL / a in millimetres', () => {
    expect(firstMinMm(550)).toBeCloseTo((550 * SCREEN_DISTANCE_M) / SLIT_WIDTH_UM, 10);
    expect(firstMinMm(550)).toBeCloseTo(13.75, 10);
  });
});

describe('intensityAt', () => {
  it('has central peak = 1 when both slits are open in real mode', () => {
    expect(intensityAt(0, makeState())).toBeCloseTo(1, 10);
  });

  it('has central peak = 0.25 when only one slit is open in real mode', () => {
    const leftOnly = makeState({ leftOpen: true, rightOpen: false });
    const rightOnly = makeState({ leftOpen: false, rightOpen: true });
    expect(intensityAt(0, leftOnly)).toBeCloseTo(0.25, 10);
    expect(intensityAt(0, rightOnly)).toBeCloseTo(0.25, 10);
    expect(intensityAt(3.5, leftOnly)).toBeCloseTo(intensityAt(3.5, rightOnly), 12);
  });

  it('returns 0 everywhere when both slits are closed', () => {
    const closedReal = makeState({ leftOpen: false, rightOpen: false, imagined: false });
    const closedImagined = makeState({ leftOpen: false, rightOpen: false, imagined: true });
    for (const y of [-10, -2, 0, 2, 10]) {
      expect(intensityAt(y, closedReal)).toBe(0);
      expect(intensityAt(y, closedImagined)).toBe(0);
    }
  });

  it('shows two bright corpuscle stripes aligned with drawn slit positions in imagined mode', () => {
    const imagined = makeState({ imagined: true, slitSeparationUm: 300 });
    const { leftZ, rightZ } = slitPositionsZ(imagined.slitSeparationUm);
    const leftMm = zToScreenMm(leftZ);
    const rightMm = zToScreenMm(rightZ);

    expect(intensityAt(leftMm, imagined)).toBeCloseTo(1, 3);
    expect(intensityAt(rightMm, imagined)).toBeCloseTo(1, 3);
    expect(intensityAt(0, imagined)).toBeLessThan(0.05);

    // Closing the right slit leaves only the left stripe.
    const leftOnlyImagined = makeState({ imagined: true, slitSeparationUm: 300, rightOpen: false });
    expect(intensityAt(leftMm, leftOnlyImagined)).toBeCloseTo(1, 3);
    expect(intensityAt(rightMm, leftOnlyImagined)).toBeLessThan(0.01);
  });

  it('differs clearly between imagined stripes and real interference fringes', () => {
    const real = makeState({ imagined: false });
    const imagined = makeState({ imagined: true });
    expect(intensityAt(0, real)).toBeCloseTo(1, 6);
    expect(intensityAt(0, imagined)).toBeLessThan(0.1);
  });
});

describe('summarizePattern and sampleScreen', () => {
  it('summarizes dark, single, fringes, and stripes correctly', () => {
    expect(summarizePattern(makeState({ leftOpen: false, rightOpen: false }))).toEqual({
      openSlits: 0,
      fringeSpacingMm: null,
      firstMinMm: null,
      peakIntensity: 0,
      kind: 'dark',
    });

    const single = summarizePattern(makeState({ rightOpen: false }));
    expect(single.openSlits).toBe(1);
    expect(single.kind).toBe('single');
    expect(single.fringeSpacingMm).toBeNull();
    expect(single.firstMinMm).toBeCloseTo(13.75, 10);
    expect(single.peakIntensity).toBeCloseTo(0.25, 10);

    const fringes = summarizePattern(makeState());
    expect(fringes.openSlits).toBe(2);
    expect(fringes.kind).toBe('fringes');
    expect(fringes.fringeSpacingMm).toBeCloseTo(2.75, 10);
    expect(fringes.firstMinMm).toBeCloseTo(13.75, 10);
    expect(fringes.peakIntensity).toBeCloseTo(1, 10);

    const stripes = summarizePattern(makeState({ imagined: true }));
    expect(stripes.openSlits).toBe(2);
    expect(stripes.kind).toBe('stripes');
    expect(stripes.fringeSpacingMm).toBeNull();
    expect(stripes.firstMinMm).toBeNull();
    expect(stripes.peakIntensity).toBeCloseTo(1, 10);
  });

  it('samples evenly from -SCREEN_REAL_HALF_WIDTH_MM to +SCREEN_REAL_HALF_WIDTH_MM', () => {
    const samples = sampleScreen(makeState(), 5);
    expect(samples).toHaveLength(5);
    expect(samples[0]?.yMm).toBeCloseTo(-SCREEN_REAL_HALF_WIDTH_MM, 10);
    expect(samples[2]?.yMm).toBeCloseTo(0, 10);
    expect(samples[2]?.intensity).toBeCloseTo(1, 10);
    expect(samples[4]?.yMm).toBeCloseTo(SCREEN_REAL_HALF_WIDTH_MM, 10);
  });

  it('handles edge sample counts safely', () => {
    expect(sampleScreen(makeState(), 0)).toEqual([]);
    const one = sampleScreen(makeState(), 1);
    expect(one).toHaveLength(1);
    expect(one[0]?.yMm).toBe(0);
  });
});

describe('coordinate and scale mappings', () => {
  it('maps slit separation linearly to symmetric left/right z positions', () => {
    const min = slitPositionsZ(SEPARATION_RANGE_UM.min);
    const max = slitPositionsZ(SEPARATION_RANGE_UM.max);
    expect(min.leftZ).toBeCloseTo(-SLIT_DRAWN_SPAN.minHalfZ, 10);
    expect(min.rightZ).toBeCloseTo(SLIT_DRAWN_SPAN.minHalfZ, 10);
    expect(max.leftZ).toBeCloseTo(-SLIT_DRAWN_SPAN.maxHalfZ, 10);
    expect(max.rightZ).toBeCloseTo(SLIT_DRAWN_SPAN.maxHalfZ, 10);
  });

  it('maps wavelength linearly to drawn wave lambda', () => {
    expect(drawnWaveLambda(WAVELENGTH_RANGE_NM.min)).toBeCloseTo(WAVE_DRAWN.minLambda, 10);
    expect(drawnWaveLambda(WAVELENGTH_RANGE_NM.max)).toBeCloseTo(WAVE_DRAWN.maxLambda, 10);
  });

  it('round-trips screenMmToZ and zToScreenMm', () => {
    expect(screenMmToZ(SCREEN_REAL_HALF_WIDTH_MM)).toBeCloseTo(SCREEN.halfWidth, 10);
    expect(screenMmToZ(-SCREEN_REAL_HALF_WIDTH_MM)).toBeCloseTo(-SCREEN.halfWidth, 10);
    expect(zToScreenMm(screenMmToZ(6.25))).toBeCloseTo(6.25, 10);
  });
});

describe('glide (shownSetup)', () => {
  it('snaps immediately on resetShownSetup and when reducedMotion is true', () => {
    const target = makeState({ wavelengthNm: 680, slitSeparationUm: 450, leftOpen: false, imagined: true });
    resetShownSetup(target);
    expect(shownSetup.wavelengthNm).toBe(680);
    expect(shownSetup.slitSeparationUm).toBe(450);
    expect(shownSetup.leftOpenness).toBe(0);
    expect(shownSetup.rightOpenness).toBe(1);
    expect(shownSetup.imaginedBlend).toBe(1);

    const next = makeState({ wavelengthNm: 420, leftOpen: true, imagined: false });
    stepShownSetup(next, 1 / 60, true);
    expect(shownSetup.wavelengthNm).toBe(420);
    expect(shownSetup.leftOpenness).toBe(1);
    expect(shownSetup.imaginedBlend).toBe(0);
  });

  it('moves smoothly without overshoot when reducedMotion is false', () => {
    const start = makeState({ wavelengthNm: 450, slitSeparationUm: 150, leftOpen: false, rightOpen: true, imagined: false });
    resetShownSetup(start);

    const goal = makeState({ wavelengthNm: 650, slitSeparationUm: 450, leftOpen: true, rightOpen: false, imagined: true });
    for (let i = 0; i < 120; i += 1) {
      stepShownSetup(goal, 1 / 60, false);
      expect(shownSetup.wavelengthNm).toBeLessThanOrEqual(650 + 1e-6);
      expect(shownSetup.slitSeparationUm).toBeLessThanOrEqual(450 + 1e-6);
      expect(shownSetup.leftOpenness).toBeGreaterThanOrEqual(0);
      expect(shownSetup.leftOpenness).toBeLessThanOrEqual(1);
      expect(shownSetup.rightOpenness).toBeGreaterThanOrEqual(0);
      expect(shownSetup.rightOpenness).toBeLessThanOrEqual(1);
      expect(shownSetup.imaginedBlend).toBeGreaterThanOrEqual(0);
      expect(shownSetup.imaginedBlend).toBeLessThanOrEqual(1);
    }

    expect(shownSetup.wavelengthNm).toBeCloseTo(650, 1);
    expect(shownSetup.slitSeparationUm).toBeCloseTo(450, 1);
    expect(shownSetup.leftOpenness).toBeCloseTo(1, 2);
    expect(shownSetup.rightOpenness).toBeCloseTo(0, 2);
    expect(shownSetup.imaginedBlend).toBeCloseTo(1, 2);
  });
});
