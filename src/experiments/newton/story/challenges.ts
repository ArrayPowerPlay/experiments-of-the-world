/**
 * Pure challenge detectors for the Newton prism lesson.
 * Each function evaluates whether a set-up satisfies a small discovery task without side effects.
 */
import type { LightTrace, NewtonState } from '../types';

/** Identifiers of the three challenges, in the order shown to the visitor. */
export type ChallengeId = 'white' | 'single' | 'minDev';

/** How close to 0° (least deviation) counts as finding the lowest band position. */
export const MIN_DEV_TOLERANCE_DEG = 1.5;

/** How far from 0° the visitor must turn first before returning to least deviation counts as found. */
export const MIN_DEV_AWAY_DEG = 5;

/** True when all colours pass through the second prism and rejoin into white light in the real world. */
export function isWhiteAgainChallenge(state: NewtonState, trace: LightTrace): boolean {
  return !state.imagined && !state.board && state.second && trace.wall === 'white';
}

/** True when one colour goes through the board and second prism and stays the same single colour. */
export function isSingleColourChallenge(state: NewtonState, trace: LightTrace): boolean {
  return !state.imagined && state.board && state.second && trace.wall === 'single';
}

/**
 * True when the visitor has turned the prism away from 0° and then returned to within
 * `MIN_DEV_TOLERANCE_DEG` of least deviation (where the band stands lowest on the wall).
 */
export function isLeastDeviationChallenge(
  state: NewtonState,
  _trace: LightTrace,
  hasTurnedAway: boolean,
): boolean {
  return (
    hasTurnedAway &&
    !state.imagined &&
    Math.abs(state.prismTurnDeg) <= MIN_DEV_TOLERANCE_DEG
  );
}

/** Returns the list of challenge ids currently satisfied by the given set-up. */
export function detectChallenges(
  state: NewtonState,
  trace: LightTrace,
  hasTurnedAway: boolean,
): ChallengeId[] {
  const found: ChallengeId[] = [];
  if (isWhiteAgainChallenge(state, trace)) found.push('white');
  if (isSingleColourChallenge(state, trace)) found.push('single');
  if (isLeastDeviationChallenge(state, trace, hasTurnedAway)) found.push('minDev');
  return found;
}
