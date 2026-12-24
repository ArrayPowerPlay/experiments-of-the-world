/** Tests of the shared test handle: exact times, and a clean hand-over from one experiment to the next. */
import type { RootState } from '@react-three/fiber';
import { afterEach, describe, expect, it } from 'vitest';
import { createLabClock } from './clock';
import { countFrame, installTestHandle, type BaseTestHandle, type TestedStore } from './testHandle';

const noScene = () => ({}) as RootState;

/** A store that is only a clock; `rate` can be changed. */
function clockStore(): TestedStore & { speed: number } {
  const clock = createLabClock();
  const store = { speed: 1, now: clock.now, advance: (deltaS: number) => clock.advance(deltaS, store.speed), rate: () => store.speed };
  return store;
}

/** Installs a handle with a name of its own. */
const install = (store: TestedStore, name = 'a') => installTestHandle(noScene, store, (base) => ({ ...base, name }));
/** The handle on the window; fails when there is none. */
function handle(): BaseTestHandle & { name?: string } {
  if (!window.__lab) throw new Error('no handle');
  return window.__lab;
}

afterEach(() => { delete window.__lab; });

describe('test handle', () => {
  it.each([1, 0.25])('moves the clock to an exact time at speed %d', (speed) => {
    const store = clockStore();
    store.speed = speed;
    install(store);
    handle().setLabTime(3.217);
    expect(store.now()).toBeCloseTo(3.217, 8);
    handle().setLabTime(1);
    expect(store.now()).toBeCloseTo(3.217, 8);
  });

  it('leaves a paused clock alone', () => {
    const store = clockStore();
    store.speed = 0;
    install(store);
    handle().setLabTime(2);
    expect(store.now()).toBe(0);
  });

  it('counts frames from the moment the scene appears and says when the clock is held', () => {
    countFrame();
    install(clockStore());
    expect(handle().frames()).toBe(0);
    expect(countFrame()).toBe(false);
    handle().freeze(true);
    expect(countFrame()).toBe(true);
    expect(handle().frames()).toBe(2);
  });

  it('removes itself and lets go of a held clock', () => {
    const remove = install(clockStore());
    handle().freeze(true);
    remove();
    expect(window.__lab).toBeUndefined();
    expect(countFrame()).toBe(false);
  });

  it('never removes the handle of the next experiment or releases its clock', () => {
    const removeFirst = install(clockStore(), 'first');
    install(clockStore(), 'second');
    handle().freeze(true);
    removeFirst();
    expect(handle().name).toBe('second');
    expect(countFrame()).toBe(true);
  });
});
