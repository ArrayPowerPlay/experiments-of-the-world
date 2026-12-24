/** Tests of the visitor's hands: weight, rest, the pull of noon, limits, and that store and picture always agree. */
import { describe, expect, it } from 'vitest';
import { DISTANCE_RANGE, SUN_RANGE } from '../../layout';
import { createEraStore } from '../../state/labStore';
import { readingsOf } from '../../state/readings';
import { createHands } from './hands';

/** Fresh hands on a fresh store; `run` plays real time in frames of 1/60 s. */
function setup({ calm = false } = {}) {
  const store = createEraStore();
  const kit = createHands(store, () => calm);
  /** Plays `seconds` of real time and returns the sun after every frame. */
  const run = (seconds: number): number[] => {
    const path: number[] = [];
    for (let i = 0; i < Math.round(seconds * 60); i++) {
      store.advance(1 / 60);
      kit.hands.step(1 / 60);
      path.push(kit.view.sunAngleDeg);
    }
    return path;
  };
  return { store, run, ...kit };
}

/** Largest step between two neighbours. */
const largestStep = (path: number[]) => Math.max(...path.slice(1).map((value, i) => Math.abs(value - path[i]!)));

describe('the sun in the hand', () => {
  it('follows with a little weight, without overshoot, and rests where it is let go', () => {
    const { hands, view, run } = setup();
    hands.grab('sun');
    hands.moveTo('sun', -10);
    const path = run(0.1);
    expect(path.at(-1)).toBeGreaterThan(-22);
    expect(path.at(-1)).toBeLessThan(-10);
    hands.letGo('sun');
    expect(Math.max(...run(1))).toBeLessThanOrEqual(-10);
    expect(view.sunAngleDeg).toBe(-10);
  });

  it('stands exactly at noon when let go close to it, on either side', () => {
    for (const near of [1, -1.2, 0.05]) {
      const { hands, view, store, run } = setup();
      hands.grab('sun');
      hands.moveTo('sun', near);
      run(1);
      hands.letGo('sun');
      run(3);
      expect(view.sunAngleDeg).toBe(0);
      expect(store.getState().sunAngleDeg).toBe(0);
      expect(store.getState().countFromS).not.toBeNull();
    }
  });

  it('is not pulled to noon from farther away', () => {
    const { hands, view, run } = setup();
    hands.grab('sun');
    hands.moveTo('sun', -1.3);
    hands.letGo('sun');
    run(2);
    expect(view.sunAngleDeg).toBe(-1.3);
  });

  it('can be taken in the middle of a glide and then stays in the hand', () => {
    const { hands, view, run } = setup();
    hands.goTo('sun', 5);
    run(0.1);
    const taken = view.sunAngleDeg;
    hands.grab('sun');
    run(0.5);
    expect(view.sunAngleDeg).toBeCloseTo(taken, 9);
    hands.goTo('sun', -30);
    run(0.5);
    expect(view.sunAngleDeg).toBeCloseTo(taken, 9);
  });

  it('ignores moves without a grip, nonsense, and values beyond the arc', () => {
    const { hands, view, run } = setup();
    hands.moveTo('sun', 3);
    run(0.5);
    expect(view.sunAngleDeg).toBe(SUN_RANGE.start);
    hands.grab('sun');
    hands.moveTo('sun', NaN);
    run(0.5);
    expect(view.sunAngleDeg).toBe(SUN_RANGE.start);
    hands.moveTo('sun', -200);
    run(2);
    expect(view.sunAngleDeg).toBe(SUN_RANGE.min);
  });
});

describe('sliders and keys', () => {
  it('lead the sun there softly; stepping onto 0 counts as success', () => {
    const { hands, store, view, run } = setup();
    hands.goTo('sun', 0);
    expect(hands.wanted('sun')).toBe(0);
    expect(largestStep(run(3))).toBeLessThan(5);
    expect(view.sunAngleDeg).toBe(0);
    expect(store.getState().countFromS).not.toBeNull();
  });

  it('do not count a noon that is only passed on the way to the other end', () => {
    const { hands, store, view, run } = setup();
    hands.goTo('sun', 10);
    run(3);
    expect(view.sunAngleDeg).toBe(10);
    expect(store.getState().countFromS).toBeNull();
  });
});

describe('the city in the hand', () => {
  it('slides along and settles on a full hundred', () => {
    const { hands, view, run } = setup();
    hands.grab('city');
    hands.moveTo('city', 6234);
    run(1);
    expect(view.distanceStadia).toBeCloseTo(6234, 3);
    hands.letGo('city');
    run(2);
    expect(view.distanceStadia).toBe(6200);
  });

  it('stays in its range', () => {
    const { hands, view, run } = setup();
    hands.goTo('city', 99);
    run(3);
    expect(view.distanceStadia).toBe(DISTANCE_RANGE.min);
  });
});

describe('what is drawn', () => {
  it('always shows the numbers of the store', () => {
    const { hands, store, view, run } = setup();
    hands.goTo('sun', -3);
    hands.goTo('city', 7000);
    for (let i = 0; i < 40; i++) {
      run(1 / 60);
      const state = store.getState();
      expect(view.sunAngleDeg).toBe(state.sunAngleDeg);
      expect(view.distanceStadia).toBe(state.distanceStadia);
      expect(view.readings).toEqual(readingsOf(state));
    }
  });

  it('raises the disc and counts the slices after success', () => {
    const { hands, view, run } = setup();
    expect(view.count).toEqual({ rise: 0, slices: 0, done: false });
    hands.put('sun', 0);
    run(0.5);
    expect(view.count.rise).toBeGreaterThan(0.2);
    expect(view.count.rise).toBeLessThan(0.9);
    run(6);
    expect(view.count.rise).toBe(1);
    expect(view.count.slices).toBeCloseTo(50, 9);
    expect(view.count.done).toBe(true);
  });

  it('starts over with a glide, sends the disc down and does not take the glide for a success', () => {
    const { hands, store, view, run } = setup();
    hands.put('sun', 4);
    hands.goTo('city', 7000);
    run(1);
    hands.goTo('sun', 0);
    run(8);
    store.reset();
    expect(hands.wanted('sun')).toBe(SUN_RANGE.start);
    const path = run(0.2);
    expect(largestStep([0, ...path])).toBeLessThan(2);
    expect(view.count.rise).toBeGreaterThan(0.1);
    run(5);
    expect(view.sunAngleDeg).toBe(SUN_RANGE.start);
    expect(view.distanceStadia).toBe(DISTANCE_RANGE.start);
    expect(view.count).toEqual({ rise: 0, slices: 0, done: false });
    expect(store.getState().countFromS).toBeNull();
  });

  it('starts over from the far side of noon without a success on the way', () => {
    const { hands, store, run } = setup();
    hands.put('sun', 8);
    store.reset();
    run(5);
    expect(store.getState()).toMatchObject({ sunAngleDeg: SUN_RANGE.start, countFromS: null });
  });

  it('lets go when the lesson starts over while something is held', () => {
    const { hands, store, view, run } = setup();
    hands.grab('sun');
    hands.moveTo('sun', -5);
    run(1);
    store.reset();
    hands.moveTo('sun', -4);
    run(5);
    expect(view.sunAngleDeg).toBe(SUN_RANGE.start);
  });
});

describe('the third city', () => {
  it('brings the sun softly into the range where its shadow fits on the block', () => {
    const { hands, store, view, run } = setup();
    store.setThird(true);
    expect(hands.wanted('sun')).toBe(SUN_RANGE.minWithThird);
    const path = run(4);
    expect(largestStep([SUN_RANGE.start, ...path])).toBeLessThan(2);
    expect(view.sunAngleDeg).toBe(SUN_RANGE.minWithThird);
    expect(view.third).toBe(1);
    hands.grab('sun');
    hands.moveTo('sun', -20);
    run(2);
    expect(view.sunAngleDeg).toBe(SUN_RANGE.minWithThird);
    store.setThird(false);
    run(4);
    expect(view.third).toBe(0);
  });
});

describe('glow', () => {
  it('follows mouse, grip and keyboard, and fades again', () => {
    const { hands, view, focus, run } = setup();
    focus.hover = 'sun';
    run(1);
    expect(view.glow.sun).toBeGreaterThan(0.4);
    expect(view.glow.city).toBe(0);
    focus.hover = null;
    focus.keyboard = 'city';
    run(1);
    expect(view.glow.sun).toBeLessThan(0.01);
    expect(view.glow.city).toBeGreaterThan(0.4);
    focus.keyboard = null;
    hands.grab('city');
    run(1);
    expect(view.glow.city).toBeGreaterThan(0.9);
  });
});

describe('visitors who asked for less motion', () => {
  it('see every result at once, the full count included', () => {
    const { hands, store, view, run } = setup({ calm: true });
    store.setThird(true);
    store.setFlat(true);
    hands.goTo('sun', 0);
    run(1 / 60);
    expect(view).toMatchObject({ sunAngleDeg: 0, third: 1, flat: 1 });
    expect(view.count).toMatchObject({ rise: 1, done: true });
    expect(view.count.slices).toBeCloseTo(50, 9);
    store.reset();
    run(1 / 60);
    expect(view).toMatchObject({ sunAngleDeg: SUN_RANGE.start, third: 0, flat: 0, count: { rise: 0 } });
  });
});
