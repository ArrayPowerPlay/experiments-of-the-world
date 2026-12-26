/** Tests of the pure challenge detection rule. */
import { describe, expect, it } from 'vitest';
import { DEFAULT_TUNING, WORLDS } from '../physics';
import { initialLabState } from '../state/labReducer';
import type { BodyState, ObjectId, PlaceId, Tuning } from '../types';
import { challengesOf } from './challenges';
import { readOutcome } from './outcome';

/** Builds a finished drop outcome at the requested place. */
function finish(
  place: PlaceId,
  a: ObjectId,
  b: ObjectId,
  options?: { heightA?: number; heightB?: number; laterS?: number; tuningA?: Tuning; tuningB?: Tuning },
) {
  const heightA = options?.heightA ?? 20;
  const heightB = options?.heightB ?? heightA;
  const laterS = options?.laterS ?? 0;
  const bodies: [BodyState, BodyState] = [
    { lane: 0, objectId: a, tuning: options?.tuningA ?? DEFAULT_TUNING, mode: 'released', heightM: heightA, x: 1.4, releasedAtS: 5 },
    { lane: 1, objectId: b, tuning: options?.tuningB ?? DEFAULT_TUNING, mode: 'released', heightM: heightB, x: 2.6, releasedAtS: 5 + laterS },
  ];
  const outcome = readOutcome({ ...initialLabState(), world: WORLDS[place], bodies }, 10_000);
  if (!outcome) throw new Error('expected finished outcome');
  return outcome;
}

describe('challengesOf', () => {
  it('awards featherTogether in any place with no air when the drop is fair', () => {
    expect(challengesOf(finish('vacuum', 'cannonball', 'feather', { heightA: 10 }), 'vacuum')).toEqual(['featherTogether']);
    expect(challengesOf(finish('moon', 'feather', 'cannonball', { heightA: 10 }), 'moon')).toEqual(['featherTogether']);
  });

  it('does not award featherTogether on Earth or for an unfair drop', () => {
    expect(challengesOf(finish('earth', 'cannonball', 'feather', { heightA: 10 }), 'earth')).toEqual([]);
    expect(challengesOf(finish('vacuum', 'cannonball', 'feather', { heightA: 10, heightB: 5 }), 'vacuum')).toEqual([]);
    expect(challengesOf(finish('moon', 'cannonball', 'feather', { heightA: 10, laterS: 1 }), 'moon')).toEqual([]);
  });

  it('awards lightBeatsHeavy when a strictly lighter object lands clearly first', () => {
    expect(challengesOf(finish('earth', 'musketBall', 'basketball', { heightA: 40 }), 'earth')).toEqual(['lightBeatsHeavy']);
    expect(challengesOf(finish('earth', 'basketball', 'musketBall', { heightA: 40 }), 'earth')).toEqual(['lightBeatsHeavy']);
    expect(challengesOf(finish('earth', 'apple', 'cannonball', { heightA: 40, tuningB: { mass: 1, size: 2 } }), 'earth')).toEqual([]);
  });

  it('does not award lightBeatsHeavy for unfair drops or equal masses', () => {
    expect(challengesOf(finish('earth', 'musketBall', 'basketball', { heightA: 10, heightB: 40 }), 'earth')).toEqual([]);
    expect(challengesOf(finish('earth', 'musketBall', 'feather', { heightA: 40, tuningA: { mass: 0.0005 / 0.03175, size: 1 } }), 'earth')).toEqual([]);
  });

  it('awards apollo15 only on the Moon for a fair hammer-and-feather drop', () => {
    expect(challengesOf(finish('moon', 'hammer', 'feather', { heightA: 2 }), 'moon')).toEqual(['apollo15']);
    expect(challengesOf(finish('moon', 'feather', 'hammer', { heightA: 10 }), 'moon')).toEqual(['apollo15']);
    expect(challengesOf(finish('vacuum', 'hammer', 'feather', { heightA: 2 }), 'vacuum')).toEqual([]);
    expect(challengesOf(finish('earth', 'hammer', 'feather', { heightA: 2 }), 'earth')).toEqual([]);
    expect(challengesOf(finish('moon', 'hammer', 'feather', { heightA: 2, laterS: 0.5 }), 'moon')).toEqual([]);
  });
});
