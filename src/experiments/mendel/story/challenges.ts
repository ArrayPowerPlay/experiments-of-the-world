/**
 * Pure challenge detectors for the Mendel and the Peas lesson.
 * Evaluates whether the current garden bench state (or recorded harvest history)
 * satisfies each discovery challenge without side effects.
 */
import type { MendelState } from '../types';

/** Identifiers of the three challenges, in the order shown to the visitor. */
export type ChallengeId = 'disappear' | 'reappear' | 'ratio';

/** Minimum number of F2 seeds required to observe a reliable ~3:1 ratio. */
export const RATIO_MIN_SEEDS = 64;

/** True when `YY × yy` has been crossed in real mode and produced yellow F1 seeds with zero green. */
export function isDisappearChallenge(state: MendelState): boolean {
  if (!state.imagined && state.crossed && state.podOpen) {
    const isP =
      (state.parentA === 'YY' && state.parentB === 'yy') ||
      (state.parentA === 'yy' && state.parentB === 'YY');
    if (isP && state.counts.green === 0 && state.counts.yellow > 0) return true;
  }
  return state.history.some((entry) => {
    const isP =
      (entry.parentA === 'YY' && entry.parentB === 'yy') ||
      (entry.parentA === 'yy' && entry.parentB === 'YY');
    return isP && entry.blended === 0 && entry.green === 0 && entry.yellow > 0;
  });
}

/** True when `Yy × Yy` has been crossed in real mode and pure green reappeared alongside yellow in F2. */
export function isReappearChallenge(state: MendelState): boolean {
  if (!state.imagined && state.crossed && state.podOpen) {
    const isF1Self = state.parentA === 'Yy' && state.parentB === 'Yy';
    if (isF1Self && state.counts.green > 0 && state.counts.yellow > 0) return true;
  }
  return state.history.some(
    (entry) =>
      entry.parentA === 'Yy' &&
      entry.parentB === 'Yy' &&
      entry.blended === 0 &&
      entry.green > 0 &&
      entry.yellow > 0,
  );
}

/** True when `Yy × Yy` in real mode has produced at least 64 seeds with green > 0. */
export function isRatioChallenge(state: MendelState): boolean {
  if (!state.imagined && state.crossed && state.podOpen) {
    const isF1Self = state.parentA === 'Yy' && state.parentB === 'Yy';
    if (isF1Self && state.counts.total >= RATIO_MIN_SEEDS && state.counts.green > 0) return true;
  }
  return state.history.some(
    (entry) =>
      entry.parentA === 'Yy' &&
      entry.parentB === 'Yy' &&
      entry.blended === 0 &&
      entry.total >= RATIO_MIN_SEEDS &&
      entry.green > 0,
  );
}

/** Returns the list of challenge IDs currently satisfied by the given garden bench state. */
export function detectChallenges(state: MendelState): ChallengeId[] {
  const found: ChallengeId[] = [];
  if (isDisappearChallenge(state)) found.push('disappear');
  if (isReappearChallenge(state)) found.push('reappear');
  if (isRatioChallenge(state)) found.push('ratio');
  return found;
}
