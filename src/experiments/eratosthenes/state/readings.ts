/**
 * Derived readings and disc-counting animation state for the Eratosthenes lesson.
 * This pure module is the single source of truth for numbers displayed by the scene,
 * labels, and tools.
 */
import { EARTH_STADIA, FLAT_SUN_HEIGHT_STADIA, THIRD_STADIA, WELL } from '../layout';
import {
  circumferenceFrom,
  shadowAngleFlat,
  shadowAngleRound,
  shadowLength,
  wellBottomLitShare,
  wellLitDepth,
} from '../physics';
import type { EraState } from './types';

/** Timing constants (seconds) for the Earth-disc rise and slice counting animation. */
const COUNT_TIMING = {
  riseS: 1.0,
  firstSliceS: 0.9,
  restS: 3.2,
} as const;

/** Seconds until the disc has risen and the first slice begins: a new distance counts again from here. */
export const COUNT_RISE_S = COUNT_TIMING.riseS;

const FIRST_SLICE_END_S = COUNT_TIMING.riseS + COUNT_TIMING.firstSliceS;
const TOTAL_COUNT_S = FIRST_SLICE_END_S + COUNT_TIMING.restS;

/** Smoothly eases `t` in [0, 1] with zero slope at both ends. */
function smoothstep(t: number): number {
  const clamped = Math.min(1, Math.max(0, t));
  return clamped * clamped * (3 - 2 * clamped);
}

/** All shadow angles, well illumination shares, and circumference values for a state. */
export interface Readings {
  alexandriaDeg: number;
  /** Length of Alexandria's shadow as a share of its stick, never negative. */
  alexandriaShadowShare: number;
  syeneDeg: number;
  thirdDeg: number;
  flatAlexandriaDeg: number;
  flatThirdDeg: number;
  wellLitShare: number;
  wellBottomShare: number;
  differenceDeg: number;
  slices: number;
  circumferenceStadia: number;
}

/** Computes all derived readings from the current sun angle and city distance. */
export function readingsOf(state: Pick<EraState, 'sunAngleDeg' | 'distanceStadia'>): Readings {
  const { sunAngleDeg, distanceStadia } = state;
  const alexandriaDeg = shadowAngleRound(distanceStadia, EARTH_STADIA, sunAngleDeg);
  const syeneDeg = shadowAngleRound(0, EARTH_STADIA, sunAngleDeg);
  const thirdDeg = shadowAngleRound(THIRD_STADIA, EARTH_STADIA, sunAngleDeg);
  const flatAlexandriaDeg = shadowAngleFlat(distanceStadia, FLAT_SUN_HEIGHT_STADIA, sunAngleDeg);
  const flatThirdDeg = shadowAngleFlat(THIRD_STADIA, FLAT_SUN_HEIGHT_STADIA, sunAngleDeg);
  const wellLitShare = wellLitDepth(WELL.depth, WELL.width, syeneDeg) / WELL.depth;
  const wellBottomShare = wellBottomLitShare(WELL.depth, WELL.width, syeneDeg);
  const differenceDeg = alexandriaDeg - syeneDeg;
  const circumferenceStadia = circumferenceFrom(distanceStadia, differenceDeg) ?? 0;
  const slices = differenceDeg === 0 ? 0 : 360 / differenceDeg;

  return {
    alexandriaDeg,
    alexandriaShadowShare: Math.abs(shadowLength(1, alexandriaDeg)),
    syeneDeg,
    thirdDeg,
    flatAlexandriaDeg,
    flatThirdDeg,
    wellLitShare,
    wellBottomShare,
    differenceDeg,
    slices,
    circumferenceStadia,
  };
}

/** Animation progress of the Earth disc rising and copying slices around the rim. */
export interface CountMoment {
  /** Disc rise progress from 0 (hidden) to 1 (fully raised). */
  rise: number;
  /** Number of slices shown around the disc rim from 0 to `totalSlices` (fractional allowed). */
  slices: number;
  /** True once the full animation has finished. */
  done: boolean;
}

/**
 * Computes the disc-rise and slice-count progress at `sinceS` seconds after success.
 * Uses smooth easing: rise over 1.0 s, first slice alone over 0.9 s, remaining slices over 3.2 s.
 */
export function countAt(sinceS: number, totalSlices: number): CountMoment {
  if (totalSlices <= 0) {
    return { rise: sinceS >= COUNT_TIMING.riseS ? 1 : 0, slices: 0, done: sinceS >= TOTAL_COUNT_S };
  }
  if (sinceS <= 0) {
    return { rise: 0, slices: 0, done: false };
  }
  if (sinceS < COUNT_TIMING.riseS) {
    return { rise: smoothstep(sinceS / COUNT_TIMING.riseS), slices: 0, done: false };
  }
  const firstTarget = Math.min(1, totalSlices);
  if (sinceS < FIRST_SLICE_END_S) {
    const t = (sinceS - COUNT_TIMING.riseS) / COUNT_TIMING.firstSliceS;
    return { rise: 1, slices: firstTarget * smoothstep(t), done: false };
  }
  if (sinceS < TOTAL_COUNT_S) {
    if (totalSlices <= 1) {
      return { rise: 1, slices: totalSlices, done: false };
    }
    const t = (sinceS - FIRST_SLICE_END_S) / COUNT_TIMING.restS;
    return { rise: 1, slices: 1 + (totalSlices - 1) * smoothstep(t), done: false };
  }
  return { rise: 1, slices: totalSlices, done: true };
}
