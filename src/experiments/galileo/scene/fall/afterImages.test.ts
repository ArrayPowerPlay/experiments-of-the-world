/** Tests of the after-image times: equal steps, a sensible cap, and which copies are visible at a given moment. */
import { describe, expect, it } from 'vitest';
import { EARTH, OBJECTS, fallTime } from '../../physics';
import type { BodyState, ObjectId } from '../../types';
import { MAX_COPIES, STEP_S, copyStride, countPassed, planTicks, sameDrop, tickCapacity } from './afterImages';

/** A body released at lab time 10 s from `heightM`. */
function released(objectId: ObjectId, heightM = 40, releasedAtS = 10): BodyState {
  return { lane: 0, objectId, mode: 'released', heightM, x: 1.4, releasedAtS };
}

describe('after-image plan', () => {
  it('puts one tick every 0.25 s from the release to just before the landing', () => {
    const plan = planTicks(released('cannonball'), EARTH);
    const duration = fallTime(OBJECTS.cannonball, EARTH, 40);
    expect(plan.map((tick) => tick.sinceReleaseS)).toEqual(plan.map((_, i) => i * STEP_S));
    const last = plan.at(-1)?.sinceReleaseS ?? 0;
    expect(last).toBeLessThan(duration);
    expect(last + STEP_S).toBeGreaterThanOrEqual(duration - 0.05);
  });

  it('shows the acceleration: the gaps between ticks keep growing', () => {
    const heights = planTicks(released('cannonball'), EARTH).map((tick) => tick.heightM);
    const gaps = heights.slice(1).map((h, i) => (heights[i] ?? 0) - h);
    gaps.slice(1).forEach((gap, i) => expect(gap).toBeGreaterThan(gaps[i] ?? 0));
  });

  it('keeps every copy for quick objects and an equal, longer step for a feather', () => {
    expect(copyStride('cannonball')).toBe(1);
    expect(copyStride('basketball')).toBe(1);
    const stride = copyStride('feather');
    expect(stride).toBeGreaterThan(1);
    const copies = planTicks(released('feather', 45), EARTH).filter((tick) => tick.hasCopy);
    expect(copies.length).toBeLessThanOrEqual(MAX_COPIES);
    copies.forEach((tick, i) => expect(tick.sinceReleaseS).toBeCloseTo(i * stride * STEP_S));
  });

  it('never needs more ticks than the pool of the object holds', () => {
    for (const id of Object.keys(OBJECTS) as ObjectId[]) {
      expect(planTicks(released(id, 45), EARTH).length).toBeLessThanOrEqual(tickCapacity(id));
    }
  });

  it('plans nothing for a body that is not released', () => {
    expect(planTicks({ ...released('apple'), mode: 'hanging', releasedAtS: null }, EARTH)).toEqual([]);
  });

  it('shows a copy only once the object has passed it', () => {
    expect(countPassed(-1, 12)).toBe(0);
    expect(countPassed(0, 12)).toBe(1);
    expect(countPassed(0.24, 12)).toBe(1);
    expect(countPassed(0.25, 12)).toBe(2);
    expect(countPassed(99, 12)).toBe(12);
  });

  it('links two lanes only when both were released at the same instant', () => {
    expect(sameDrop(released('apple'), released('feather'))).toBe(true);
    expect(sameDrop(released('apple'), released('feather', 40, 10.3))).toBe(false);
    expect(sameDrop(released('apple'), { ...released('feather'), mode: 'held', releasedAtS: null })).toBe(false);
  });
});
