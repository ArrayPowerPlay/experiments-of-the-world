/** Tests of the after-image times: equal steps, a sensible cap, and which copies are visible at a given moment. */
import { describe, expect, it } from 'vitest';
import { DEFAULT_TUNING, EARTH, OBJECTS, WORLDS, fallTime } from '../../physics';
import type { BodyState, ObjectId } from '../../types';
import { MAX_COPIES, STEP_S, copyStride, countPassed, planTicks, sameDrop, tickCapacity } from './afterImages';

/** A body released at lab time 10 s from `heightM`. */
function released(objectId: ObjectId, heightM = 40, releasedAtS = 10, tuning = DEFAULT_TUNING): BodyState {
  return { lane: 0, objectId, mode: 'released', heightM, x: 1.4, releasedAtS, tuning };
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
    expect(copyStride(released('cannonball'), EARTH)).toBe(1);
    expect(copyStride(released('basketball'), EARTH)).toBe(1);
    const feather = released('feather', 45);
    const stride = copyStride(feather, EARTH);
    expect(stride).toBeGreaterThan(1);
    const copies = planTicks(feather, EARTH).filter((tick) => tick.hasCopy);
    expect(copies.length).toBeLessThanOrEqual(MAX_COPIES);
    copies.forEach((tick, i) => expect(tick.sinceReleaseS).toBeCloseTo(i * stride * STEP_S));
  });

  it('never needs more ticks than the pool of the object holds across worlds and tuning', () => {
    for (const world of Object.values(WORLDS)) {
      for (const id of Object.keys(OBJECTS) as ObjectId[]) {
        const body = released(id, 45, 10, { mass: 0.5, size: 1.5 });
        expect(planTicks(body, world).length).toBeLessThanOrEqual(tickCapacity(body, world));
      }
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
