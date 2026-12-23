/** Tests of momentAt: waiting, falling, first contact, bounces and rest. */
import { describe, expect, it } from 'vitest';
import type { BodyState, ObjectId } from '../types';
import { EARTH, OBJECTS, fallDistance, fallSpeed, fallTime, momentAt } from './index';

const IDS = Object.keys(OBJECTS) as ObjectId[];

/** A body released from `heightM` at lab time 10. */
function released(objectId: ObjectId, heightM = 45): BodyState {
  return { lane: 0, objectId, mode: 'released', heightM, x: 1.4, releasedAtS: 10 };
}

describe('momentAt', () => {
  it('keeps hanging and held bodies where they are', () => {
    for (const mode of ['hanging', 'held'] as const) {
      const body: BodyState = { ...released('apple', 12), mode, releasedAtS: null };
      expect(momentAt(body, EARTH, 99)).toEqual({ heightM: 12, speedMps: 0, landed: false, landsAtS: null });
    }
  });

  it('stays at the start height until the release', () => {
    expect(momentAt(released('apple'), EARTH, 9)).toMatchObject({ heightM: 45, speedMps: 0, landed: false });
    expect(momentAt(released('apple'), EARTH, 10)).toMatchObject({ heightM: 45, speedMps: 0, landed: false });
  });

  it('falls by the exact formula and knows the landing time in advance', () => {
    for (const id of IDS) {
      const moment = momentAt(released(id), EARTH, 11.5);
      expect(moment.heightM).toBeCloseTo(45 - fallDistance(OBJECTS[id], EARTH, 1.5), 10);
      expect(moment.speedMps).toBeCloseTo(fallSpeed(OBJECTS[id], EARTH, 1.5), 10);
      expect(moment.landsAtS).toBe(10 + fallTime(OBJECTS[id], EARTH, 45));
    }
  });

  it('first touches the ground exactly at fallTime', () => {
    for (const id of IDS) {
      const lands = 10 + fallTime(OBJECTS[id], EARTH, 45);
      expect(momentAt(released(id), EARTH, lands - 1e-6).landed).toBe(false);
      expect(momentAt(released(id), EARTH, lands)).toMatchObject({ heightM: 0, landed: true });
    }
  });

  it('is continuous, never underground, and comes to rest', () => {
    const step = 0.002;
    for (const id of IDS) {
      const body = released(id);
      const end = 10 + fallTime(OBJECTS[id], EARTH, 45) + 30;
      let previous = 45;
      let largestStep = 0;
      let lowest = Infinity;
      for (let t = 10; t < end; t += step) {
        const { heightM } = momentAt(body, EARTH, t);
        largestStep = Math.max(largestStep, Math.abs(heightM - previous));
        lowest = Math.min(lowest, heightM);
        previous = heightM;
      }
      expect(lowest).toBe(0);
      expect(largestStep).toBeLessThan(30 * step);
      expect(momentAt(body, EARTH, end)).toMatchObject({ heightM: 0, speedMps: 0, landed: true });
    }
  });

  it('bounces a basketball lower each time, a cannonball and a feather practically not', () => {
    const peaks = (id: ObjectId): number[] => {
      const found: number[] = [];
      const start = 10 + fallTime(OBJECTS[id], EARTH, 45);
      let [before, current] = [0, 0];
      for (let t = start; t < start + 30; t += 0.005) {
        const next = momentAt(released(id), EARTH, t).heightM;
        if (current > before && current >= next) found.push(current);
        [before, current] = [current, next];
      }
      return found;
    };
    const basketball = peaks('basketball');
    expect(basketball.length).toBeGreaterThan(2);
    expect(basketball).toEqual([...basketball].sort((a, b) => b - a));
    expect(basketball[0]).toBeLessThan(45);
    expect(Math.max(0, ...peaks('cannonball'))).toBeLessThan(0.05);
    expect(peaks('feather')).toEqual([]);
  });

  it('is already landed when dropped from the ground', () => {
    expect(momentAt(released('basketball', 0), EARTH, 10)).toEqual({ heightM: 0, speedMps: 0, landed: true, landsAtS: 10 });
  });
});
