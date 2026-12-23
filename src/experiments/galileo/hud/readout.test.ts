/** Tests for the numbers on the two tags: they must be the physics, not an own calculation. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EARTH, OBJECTS, fallTime, momentAt } from '../physics';
import { createLabStore } from '../state/labStore';
import { createReadoutSource, READOUT_INTERVAL_MS } from './readout';

/** Advances a lab in steps of 0.1 s, the longest frame it accepts. */
function run(store: ReturnType<typeof createLabStore>, seconds: number) {
  for (let i = 0; i < Math.round(seconds * 10); i += 1) store.advance(0.1);
}

afterEach(() => vi.useRealTimers());

describe('readout', () => {
  it('shows the hanging height, no speed and no landing time before the drop', () => {
    const readout = createReadoutSource(createLabStore(), 0).get();
    expect(readout).toEqual({ heightM: 40, speedMps: 0, fallS: null });
  });

  it('follows momentAt while falling, and keeps the landing time secret', () => {
    const store = createLabStore();
    const source = createReadoutSource(store, 0);
    store.cutRopes([0, 1]);
    run(store, 1);
    const moment = momentAt(store.getState().bodies[0], EARTH, store.now());
    expect(source.get().heightM).toBeCloseTo(moment.heightM, 1);
    expect(source.get().speedMps).toBeCloseTo(moment.speedMps, 1);
    expect(source.get().fallS).toBeNull();
  });

  it('gives the fall time of the physics function after landing, also for a late release', () => {
    const store = createLabStore();
    run(store, 3);
    store.cutRopes([0]);
    run(store, 8);
    expect(createReadoutSource(store, 0).get().fallS).toBeCloseTo(fallTime(OBJECTS.cannonball, EARTH, 40), 2);
    expect(createReadoutSource(store, 1).get().fallS).toBeNull();
  });

  it('returns the same object while nothing visible changed, so React can skip the render', () => {
    const store = createLabStore();
    const source = createReadoutSource(store, 0);
    const first = source.get();
    run(store, 1);
    expect(source.get()).toBe(first);
  });

  it('checks only a few times per second, and at once when the visitor acts', () => {
    vi.useFakeTimers();
    const store = createLabStore();
    const listener = vi.fn();
    const stop = createReadoutSource(store, 0).subscribe(listener);
    vi.advanceTimersByTime(READOUT_INTERVAL_MS * 3);
    expect(listener).toHaveBeenCalledTimes(3);
    store.setRigHeight(10);
    expect(listener).toHaveBeenCalledTimes(4);
    stop();
    vi.advanceTimersByTime(1000);
    expect(listener).toHaveBeenCalledTimes(4);
  });
});
