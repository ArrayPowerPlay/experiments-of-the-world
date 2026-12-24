/** Tests of the Eratosthenes store: limits, the moment of success, counting again, starting over. */
import { describe, expect, it, vi } from 'vitest';
import { DISTANCE_RANGE, SUN_RANGE } from '../layout';
import { createEraStore } from './labStore';
import { COUNT_RISE_S } from './readings';

/** A store whose clock already stands at `timeS`. */
function storeAt(timeS: number) {
  const store = createEraStore();
  for (let i = 0; i < Math.round(timeS * 10); i++) store.advance(0.1);
  return store;
}

describe('Eratosthenes store', () => {
  it('starts in winter with the historical distance and nothing found yet', () => {
    expect(createEraStore().getState()).toEqual({
      sunAngleDeg: SUN_RANGE.start, distanceStadia: DISTANCE_RANGE.start, flat: false, third: false, countFromS: null,
    });
  });

  it('limits sun and distance and ignores nonsense', () => {
    const store = createEraStore();
    store.setSun(-90);
    store.setDistance(1);
    expect(store.getState()).toMatchObject({ sunAngleDeg: SUN_RANGE.min, distanceStadia: DISTANCE_RANGE.min });
    store.setSun(90);
    store.setDistance(1e6);
    expect(store.getState()).toMatchObject({ sunAngleDeg: SUN_RANGE.max, distanceStadia: DISTANCE_RANGE.max });
    const before = store.getState();
    store.setSun(NaN);
    store.setDistance(Infinity);
    expect(store.getState()).toBe(before);
  });

  it('tells listeners only about real changes', () => {
    const store = createEraStore();
    const listener = vi.fn();
    const stop = store.subscribe(listener);
    store.setSun(SUN_RANGE.start);
    store.setFlat(false);
    store.advance(0.1);
    expect(listener).not.toHaveBeenCalled();
    store.setFlat(true);
    expect(listener).toHaveBeenCalledTimes(1);
    stop();
    store.setThird(true);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('remembers the first time the sun stands straight above the well, and only the first', () => {
    const store = storeAt(2);
    store.setSun(0.31);
    expect(store.getState().countFromS).toBeNull();
    store.setSun(-0.3);
    expect(store.getState().countFromS).toBeCloseTo(2, 9);
    store.advance(0.1);
    store.setSun(-9);
    store.setSun(0);
    expect(store.getState().countFromS).toBeCloseTo(2, 9);
  });

  it('does not count a sun that only passes by on its way', () => {
    const store = createEraStore();
    store.setSun(0, true);
    expect(store.getState()).toMatchObject({ sunAngleDeg: 0, countFromS: null });
    store.setSun(0);
    expect(store.getState().countFromS).toBe(0);
  });

  it('counts again after a new distance, without sending the risen disc down', () => {
    const store = storeAt(1);
    store.setDistance(4000);
    expect(store.getState().countFromS).toBeNull();
    store.setSun(0);
    for (let i = 0; i < 60; i++) store.advance(0.1);
    store.setDistance(6000);
    expect(store.getState().countFromS).toBeCloseTo(7 - COUNT_RISE_S, 9);
  });

  it('lets a disc that is still rising go on rising', () => {
    const store = storeAt(1);
    store.setSun(0);
    store.advance(0.1);
    store.setDistance(6000);
    expect(store.getState().countFromS).toBeCloseTo(1, 9);
  });

  it('starts over with everything but the clock', () => {
    const store = storeAt(3);
    store.setSun(0);
    store.setDistance(7000);
    store.setFlat(true);
    store.setThird(true);
    store.reset();
    expect(store.getState()).toEqual(createEraStore().getState());
    expect(store.now()).toBeCloseTo(3, 9);
    expect(store.rate()).toBe(1);
  });
});
