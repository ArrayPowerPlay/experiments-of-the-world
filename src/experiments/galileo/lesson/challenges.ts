/** Pure rule deciding which of the three lesson challenges a finished drop completes. */
import type { PlaceId } from '../types';
import type { Outcome } from './outcome';

/** The three challenges in the order shown to the visitor. */
export type ChallengeId = 'featherTogether' | 'lightBeatsHeavy' | 'apollo15';

/** Display order of the challenges. */
export const CHALLENGE_ORDER: readonly ChallengeId[] = ['featherTogether', 'lightBeatsHeavy', 'apollo15'];

/** Returns whether the two results contain both requested object ids in either lane order. */
function hasPair(outcome: Outcome, first: string, second: string): boolean {
  const [a, b] = outcome.results;
  return (a.objectId === first && b.objectId === second) || (a.objectId === second && b.objectId === first);
}

/** Returns every challenge completed by a real finished drop at `place`. */
export function challengesOf(outcome: Outcome, place: PlaceId): ChallengeId[] {
  const found: ChallengeId[] = [];
  const [a, b] = outcome.results;

  if (outcome.kind === 'together' && hasPair(outcome, 'feather', 'cannonball')) {
    found.push('featherTogether');
  }

  if (outcome.kind === 'apart' && a.massKg !== b.massKg) {
    const light = a.massKg < b.massKg ? a : b;
    if (outcome.first === light.lane) {
      found.push('lightBeatsHeavy');
    }
  }

  if (place === 'moon' && outcome.kind === 'together' && hasPair(outcome, 'hammer', 'feather')) {
    found.push('apollo15');
  }

  return found;
}
