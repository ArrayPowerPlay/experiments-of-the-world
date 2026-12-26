/** Tests of the imagined world: steady speed proportional to weight, tied to the real fall time of the heavier object. */
import { describe, expect, it } from 'vitest';
import type { BodyState, Lane, ObjectId } from '../types';
import { DEFAULT_TUNING, EARTH, OBJECTS, fallTime, imaginedFallTime, imaginedMomentAt } from './index';

/** A body released at lab time 10. */
function released(lane: Lane, objectId: ObjectId, heightM = 40, releasedAtS = 10, tuning = DEFAULT_TUNING): BodyState {
  return { lane, objectId, mode: 'released', heightM, x: 1.4, releasedAtS, tuning };
}

const { cannonball, musketBall } = OBJECTS;
const PAIR = [released(0, 'cannonball'), released(1, 'musketBall')] as const;
const CANNONBALL_LANDS = 10 + fallTime(cannonball, EARTH, 40);

describe('imaginedFallTime', () => {
  it('gives the heaviest object exactly its real fall time', () => {
    expect(imaginedFallTime(cannonball, cannonball, EARTH, 40)).toBeCloseTo(fallTime(cannonball, EARTH, 40), 12);
  });

  it('makes the 86 times lighter musket ball need 86 times longer: about 4 minutes from 40 m', () => {
    const seconds = imaginedFallTime(musketBall, cannonball, EARTH, 40);
    expect(seconds / fallTime(cannonball, EARTH, 40)).toBeCloseTo(85.73, 1);
    expect(seconds / 60).toBeCloseTo(4.1, 1);
  });

  it('is 0 on the ground', () => {
    expect(imaginedFallTime(musketBall, cannonball, EARTH, 0)).toBe(0);
  });
});

describe('imaginedMomentAt', () => {
  it('lets the musket ball sink only 0.47 m while the cannonball falls all the way', () => {
    const heavy = imaginedMomentAt(PAIR[0], PAIR, EARTH, CANNONBALL_LANDS);
    const light = imaginedMomentAt(PAIR[1], PAIR, EARTH, CANNONBALL_LANDS);
    expect(heavy).toMatchObject({ heightM: 0, landed: true });
    expect(light.landed).toBe(false);
    expect(40 - light.heightM).toBeCloseTo(0.47, 2);
  });

  it('falls at a steady speed from the first moment on', () => {
    const early = imaginedMomentAt(PAIR[0], PAIR, EARTH, 10.5);
    const later = imaginedMomentAt(PAIR[0], PAIR, EARTH, 11.5);
    expect(early.speedMps).toBeCloseTo(40 / fallTime(cannonball, EARTH, 40), 10);
    expect(later.speedMps).toBe(early.speedMps);
    expect(early.heightM - later.heightM).toBeCloseTo(early.speedMps, 10);
    expect(early.landsAtS).toBeCloseTo(CANNONBALL_LANDS, 10);
  });

  it('finds the heavier one in either lane', () => {
    const swapped = [released(0, 'musketBall'), released(1, 'cannonball')] as const;
    expect(imaginedMomentAt(swapped[1], swapped, EARTH, 11)).toEqual(imaginedMomentAt(PAIR[0], PAIR, EARTH, 11));
    expect(imaginedMomentAt(swapped[0], swapped, EARTH, 11)).toEqual(imaginedMomentAt(PAIR[1], PAIR, EARTH, 11));
  });

  it('treats equal weights alike', () => {
    const twins = [released(0, 'apple'), released(1, 'apple')] as const;
    const moment = imaginedMomentAt(twins[0], twins, EARTH, 11);
    expect(imaginedMomentAt(twins[1], twins, EARTH, 11)).toEqual(moment);
    expect(moment.landsAtS).toBeCloseTo(10 + fallTime(OBJECTS.apple, EARTH, 40), 10);
  });

  it('keeps hanging and held bodies where they are, also when the other one falls', () => {
    for (const mode of ['hanging', 'held'] as const) {
      const waiting: BodyState = { ...released(1, 'musketBall', 12), mode, releasedAtS: null };
      expect(imaginedMomentAt(waiting, [PAIR[0], waiting], EARTH, 99)).toEqual({ heightM: 12, speedMps: 0, landed: false, landsAtS: null });
      expect(imaginedMomentAt(PAIR[0], [PAIR[0], waiting], EARTH, 11).speedMps).toBeGreaterThan(0);
    }
  });

  it('waits at the start height until the release', () => {
    for (const time of [9, 10]) {
      expect(imaginedMomentAt(PAIR[0], PAIR, EARTH, time)).toMatchObject({ heightM: 40, speedMps: 0, landed: false });
    }
  });

  it('lies still after the landing, without a bounce', () => {
    const ball = released(0, 'basketball');
    const moment = imaginedMomentAt(ball, [ball, released(1, 'feather')], EARTH, 13.5);
    expect(moment).toMatchObject({ heightM: 0, speedMps: 0, landed: true });
  });

  it('uses the own height and release time of each object', () => {
    const low = released(1, 'musketBall', 10, 12);
    const pair = [PAIR[0], low] as const;
    expect(imaginedMomentAt(PAIR[0], pair, EARTH, 11)).toEqual(imaginedMomentAt(PAIR[0], PAIR, EARTH, 11));
    expect(imaginedMomentAt(low, pair, EARTH, 12).heightM).toBe(10);
    expect(imaginedMomentAt(low, pair, EARTH, 13).landsAtS).toBeCloseTo(12 + imaginedFallTime(musketBall, cannonball, EARTH, 10), 10);
  });

  it('counts a body let go on the ground as landed at once', () => {
    const grounded = released(0, 'cannonball', 0);
    expect(imaginedMomentAt(grounded, [grounded, PAIR[1]], EARTH, 10)).toEqual({ heightM: 0, speedMps: 0, landed: true, landsAtS: 10 });
  });

  it('respects tuning mass when choosing the heavier body and scaling fall times', () => {
    const lightBall = released(0, 'cannonball', 40, 10, { mass: 0.1, size: 1 });
    const heavyApple = released(1, 'apple', 40, 10, { mass: 10, size: 1 });
    const pair = [lightBall, heavyApple] as const;
    const heavyTime = imaginedMomentAt(heavyApple, pair, EARTH, 11).landsAtS! - 10;
    const lightTime = imaginedMomentAt(lightBall, pair, EARTH, 11).landsAtS! - 10;
    expect(lightTime / heavyTime).toBeCloseTo((OBJECTS.apple.massKg * 10) / (OBJECTS.cannonball.massKg * 0.1), 10);
  });
});
