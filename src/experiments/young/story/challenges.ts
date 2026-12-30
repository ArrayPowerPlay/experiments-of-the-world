/**
 * Pure challenge detectors for the Young double-slit lesson.
 * Each function evaluates whether the current bench setup satisfies a small discovery task without side effects.
 */
import { SEPARATION_RANGE_UM, WAVELENGTH_RANGE_NM } from '../layout';
import { computeFringeSpacingMm } from '../content/format';
import type { YoungState } from '../types';

/** Identifiers of the three challenges, in the order shown to the visitor. */
export type ChallengeId = 'vanish' | 'double' | 'widest';

/** Starting fringe spacing (550 nm green, 200 µm slits, 1.0 m screen -> 2.75 mm). */
export const START_FRINGE_SPACING_MM = computeFringeSpacingMm(
  WAVELENGTH_RANGE_NM.start,
  SEPARATION_RANGE_UM.start,
);

/** Tolerance in mm so floating-point rounding never misses an exact doubling. */
export const DOUBLE_TOLERANCE_MM = 0.05;

/** Wavelength threshold (nm) that counts as reddish light for the widest-fringes challenge. */
export const RED_MIN_NM = 630;

/** True when exactly one slit is open in real wave mode, causing the interference stripes to vanish. */
export function isVanishChallenge(state: YoungState): boolean {
  const openCount = Number(state.leftOpen) + Number(state.rightOpen);
  return !state.imagined && openCount === 1;
}

/** True when both slits are open in real mode and the fringe spacing is at least twice the starting spacing. */
export function isDoubleChallenge(state: YoungState): boolean {
  if (state.imagined || !state.leftOpen || !state.rightOpen) return false;
  const spacing = computeFringeSpacingMm(state.wavelengthNm, state.slitSeparationUm);
  return spacing >= 2 * START_FRINGE_SPACING_MM - DOUBLE_TOLERANCE_MM;
}

/** True when both slits are open in real mode with red-range light (λ >= 630 nm). */
export function isWidestChallenge(state: YoungState): boolean {
  return !state.imagined && state.leftOpen && state.rightOpen && state.wavelengthNm >= RED_MIN_NM;
}

/** Returns the list of challenge ids currently satisfied by the given bench state. */
export function detectChallenges(state: YoungState): ChallengeId[] {
  const found: ChallengeId[] = [];
  if (isVanishChallenge(state)) found.push('vanish');
  if (isDoubleChallenge(state)) found.push('double');
  if (isWidestChallenge(state)) found.push('widest');
  return found;
}
