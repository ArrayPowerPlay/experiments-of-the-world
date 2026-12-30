/**
 * Pure challenge detectors for the Rutherford gold-foil lesson.
 * Each function evaluates whether the visitor's apparatus history satisfies a discovery task.
 */
import type { RutherfordState } from '../types';

/** Identifiers of the three challenges, in display order. */
export type ChallengeId = 'bounce' | 'compare' | 'count';

/** Minimum total fired particles required to complete the counting challenge. */
export const COUNT_GOAL = 100;

/** True when at least one fired alpha particle bounced backward past 90°. */
export function isBounceChallenge(state: RutherfordState): boolean {
  return state.backscatterCount > 0 || (state.lastAngleDeg !== null && Math.abs(state.lastAngleDeg) > 90);
}

/** True when the visitor has fired particles in BOTH the nuclear model and the plum-pudding model. */
export function isCompareChallenge(state: RutherfordState): boolean {
  return state.totalShots > 0 && state.triedNuclear && state.triedPlum;
}

/** True when the visitor has fired at least 100 alpha particles total. */
export function isCountChallenge(state: RutherfordState): boolean {
  return state.totalShots >= COUNT_GOAL;
}

/** Returns the list of challenge ids currently satisfied by the given apparatus state. */
export function detectChallenges(state: RutherfordState): ChallengeId[] {
  const found: ChallengeId[] = [];
  if (isBounceChallenge(state)) found.push('bounce');
  if (isCompareChallenge(state)) found.push('compare');
  if (isCountChallenge(state)) found.push('count');
  return found;
}
