/** Tests of reading a finished drop from the lab. */
import { describe, expect, it } from 'vitest';
import { DEFAULT_TUNING, EARTH, OBJECTS, WORLDS, fallTime, imaginedFallTime } from '../physics';
import { initialLabState } from '../state/labReducer';
import type { BodyState, LabState, Lane, ObjectId } from '../types';
import { TOGETHER_S, readOutcome } from './outcome';

/** A released body. */
function drop(lane: Lane, objectId: ObjectId, heightM = 40, releasedAtS = 5, tuning = DEFAULT_TUNING): BodyState {
  return { lane, objectId, mode: 'released', heightM, x: 1.4, releasedAtS, tuning };
}

/** The lab with these two bodies. */
const lab = (a: BodyState, b: BodyState): LabState => ({ ...initialLabState(), bodies: [a, b] });

/** The outcome long after both landings. */
function finished(a: BodyState, b: BodyState) {
  const outcome = readOutcome(lab(a, b), 1000);
  if (!outcome) throw new Error('both should have landed');
  return outcome;
}

describe('readOutcome', () => {
  it('is null until both have landed, and there from that very moment', () => {
    const state = lab(drop(0, 'cannonball'), drop(1, 'musketBall'));
    const heavyS = 5 + fallTime(OBJECTS.cannonball, EARTH, 40);
    const lightS = 5 + fallTime(OBJECTS.musketBall, EARTH, 40);
    expect(readOutcome(state, 5)).toBeNull();
    expect(readOutcome(state, (heavyS + lightS) / 2)).toBeNull();
    expect(readOutcome(state, lightS)).not.toBeNull();
  });

  it('is null while one still hangs or is held', () => {
    for (const mode of ['hanging', 'held'] as const) {
      expect(readOutcome(lab(drop(0, 'apple'), { ...drop(1, 'apple'), mode, releasedAtS: null }), 1000)).toBeNull();
    }
  });

  it('calls cannonball and musket ball from 40 m "together", with the exact numbers of the physics', () => {
    const outcome = finished(drop(0, 'cannonball'), drop(1, 'musketBall'));
    const heavyS = fallTime(OBJECTS.cannonball, EARTH, 40);
    const lightS = fallTime(OBJECTS.musketBall, EARTH, 40);
    expect(outcome).toMatchObject({ place: 'earth', kind: 'together', first: 'same' });
    expect(outcome.results).toEqual([
      { lane: 0, objectId: 'cannonball', massKg: 2.722, heightM: 40, fallS: heavyS, tuning: DEFAULT_TUNING },
      { lane: 1, objectId: 'musketBall', massKg: 0.03175, heightM: 40, fallS: lightS, tuning: DEFAULT_TUNING },
    ]);
    expect(outcome.gapS).toBeCloseTo(lightS - heavyS, 12);
    expect(outcome.massRatio).toBeCloseTo(85.73, 1);
    expect(outcome.imaginedFallS[0]).toBeCloseTo(heavyS, 12);
    expect(outcome.imaginedFallS[1]).toBeCloseTo(imaginedFallTime(OBJECTS.musketBall, OBJECTS.cannonball, EARTH, 40), 12);
    expect(outcome.imaginedSunkM).toBeCloseTo(0.47, 2);
  });

  it('says which lane was first when they land apart', () => {
    expect(finished(drop(0, 'cannonball', 10), drop(1, 'feather', 10))).toMatchObject({ kind: 'apart', first: 0 });
    const swapped = finished(drop(0, 'feather', 10), drop(1, 'cannonball', 10));
    expect(swapped).toMatchObject({ kind: 'apart', first: 1 });
    expect(swapped.gapS).toBeGreaterThan(TOGETHER_S);
    expect(swapped.massRatio).toBeCloseTo(5444, 0);
  });

  it('recognises the same object twice', () => {
    expect(finished(drop(0, 'feather'), drop(1, 'feather'))).toMatchObject({
      kind: 'sameObject', first: 'same', gapS: 0, massRatio: 1, imaginedSunkM: 40,
    });
  });

  it('calls other heights or other release times unfair, judged by fall time', () => {
    expect(finished(drop(0, 'cannonball', 40), drop(1, 'musketBall', 10))).toMatchObject({ kind: 'unfair', first: 1 });
    expect(finished(drop(0, 'cannonball', 40, 5), drop(1, 'musketBall', 40, 6))).toMatchObject({ kind: 'unfair', first: 'same' });
    expect(finished(drop(0, 'apple', 40, 5), drop(1, 'apple', 40, 6))).toMatchObject({ kind: 'unfair', first: 'same' });
    expect(finished(drop(0, 'apple', 40), drop(1, 'apple', 20))).toMatchObject({ kind: 'unfair', first: 1 });
  });

  it('does not call a difference unfair that nobody can see', () => {
    expect(finished(drop(0, 'cannonball', 40), drop(1, 'musketBall', 39.99)).kind).toBe('together');
  });

  it('stays finite when something is let go on the ground', () => {
    const grounded = finished(drop(0, 'cannonball', 0), drop(1, 'musketBall', 40));
    expect(grounded).toMatchObject({ kind: 'unfair', first: 0, imaginedSunkM: 0 });
    const both = finished(drop(0, 'cannonball', 0), drop(1, 'musketBall', 0));
    expect(both).toMatchObject({ kind: 'together', gapS: 0, imaginedSunkM: 0 });
    expect(finished(drop(0, 'cannonball', 40), drop(1, 'musketBall', 0)).imaginedSunkM).toBe(0);
  });

  it('uses tuned mass and size and the current world', () => {
    const state: LabState = {
      ...initialLabState(),
      world: WORLDS.moon,
      bodies: [drop(0, 'hammer', 20, 5, { mass: 2, size: 1 }), drop(1, 'feather', 20, 5, { mass: 1, size: 2 })],
    };
    const outcome = readOutcome(state, 1000);
    if (!outcome) throw new Error('both should have landed on the Moon');
    expect(outcome.place).toBe('moon');
    expect(outcome.kind).toBe('together');
    expect(outcome.results[0].tuning).toEqual({ mass: 2, size: 1 });
    expect(outcome.results[1].tuning).toEqual({ mass: 1, size: 2 });
    expect(outcome.results[0].massKg).toBeCloseTo(OBJECTS.hammer.massKg * 2, 12);
    expect(outcome.massRatio).toBeCloseTo((OBJECTS.hammer.massKg * 2) / OBJECTS.feather.massKg, 6);
  });
});
