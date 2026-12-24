/** Tests of the lab store: every action, the clock, and re-renders of useLab. */
import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CARRY_X_MAX, CARRY_X_MIN, HEIGHT_MAX_M, HEIGHT_MIN_M, HEIGHT_START_M, LANE_X } from '../layout';
import { momentAt } from '../physics';
import type { LabState, Lane } from '../types';
import { createLabStore, labStore, useLab, type LabStore } from './labStore';

/** Runs the clock for about `seconds` real seconds in 60 fps frames. */
function run(store: LabStore, seconds: number): void {
  for (let i = 0; i < Math.round(seconds * 60); i += 1) store.advance(1 / 60);
}

/** Current height of the body in `lane`. */
function height(store: LabStore, lane: Lane): number {
  const { bodies, world } = store.getState();
  return momentAt(bodies[lane], world, store.now()).heightM;
}

describe('clock', () => {
  it('runs with real time, scaled by speed', () => {
    const store = createLabStore();
    store.advance(0.05);
    expect(store.now()).toBeCloseTo(0.05, 12);
    store.setSpeed(0.1);
    store.advance(0.05);
    expect(store.now()).toBeCloseTo(0.055, 12);
  });

  it('never jumps when speed or pause changes in mid-fall', () => {
    const store = createLabStore();
    store.cutRopes([0, 1]);
    run(store, 1);
    for (const change of [() => store.setSpeed(0.1), () => store.togglePause(), () => store.setSpeed(0.5), () => store.togglePause()]) {
      const before = [store.now(), height(store, 0), height(store, 1)];
      change();
      expect([store.now(), height(store, 0), height(store, 1)]).toEqual(before);
    }
  });

  it('stands still while paused and carries on afterwards', () => {
    const store = createLabStore();
    store.togglePause();
    run(store, 1);
    expect(store.now()).toBe(0);
    store.togglePause();
    run(store, 1);
    expect(store.now()).toBeCloseTo(1, 9);
  });

  it('clamps long frames and ignores nonsense', () => {
    const store = createLabStore();
    store.advance(60);
    expect(store.now()).toBeCloseTo(0.1, 12);
    store.advance(-1);
    store.advance(Number.NaN);
    expect(store.now()).toBeCloseTo(0.1, 12);
  });
});

describe('actions', () => {
  it('starts with both objects on their ropes', () => {
    const { bodies, rigHeightM, speed, paused } = createLabStore().getState();
    expect({ rigHeightM, speed, paused }).toEqual({ rigHeightM: HEIGHT_START_M, speed: 1, paused: false });
    expect(bodies.map((body) => body.objectId)).toEqual(['cannonball', 'musketBall']);
    bodies.forEach((body, lane) => {
      expect(body).toMatchObject({ lane, mode: 'hanging', heightM: HEIGHT_START_M, x: LANE_X[lane], releasedAtS: null });
    });
  });

  it('cuts both ropes at the identical instant', () => {
    const store = createLabStore();
    run(store, 0.7);
    store.cutRopes([1, 0]);
    const [a, b] = store.getState().bodies;
    expect(a.releasedAtS).toBe(store.now());
    expect(b.releasedAtS).toBe(a.releasedAtS);
  });

  it('cuts only the listed rope and never releases twice', () => {
    const store = createLabStore();
    store.cutRopes([0]);
    run(store, 0.5);
    const before = store.getState();
    expect(before.bodies[1].mode).toBe('hanging');
    store.cutRopes([0]);
    expect(store.getState()).toBe(before);
  });

  it('catches a falling object at its current height', () => {
    const store = createLabStore();
    store.cutRopes([0]);
    run(store, 1);
    const falling = height(store, 0);
    store.grab(0);
    expect(store.getState().bodies[0]).toMatchObject({ mode: 'held', heightM: falling, releasedAtS: null });
    run(store, 1);
    expect(height(store, 0)).toBe(falling);
  });

  it('picks a landed object up from the ground without a jump', () => {
    const store = createLabStore();
    store.cutRopes([0]);
    run(store, 10);
    store.grab(0);
    expect(height(store, 0)).toBe(0);
    store.carry(0, 0.5, 2);
    expect(height(store, 0)).toBe(0.5);
  });

  it('drops a held object from where it is held', () => {
    const store = createLabStore();
    store.grab(1);
    store.carry(1, 20, 3.5);
    run(store, 0.3);
    store.letGo(1);
    expect(store.getState().bodies[1]).toMatchObject({ mode: 'released', heightM: 20, x: 3.5, releasedAtS: store.now() });
    expect(height(store, 1)).toBe(20);
    run(store, 0.5);
    expect(height(store, 1)).toBeLessThan(20);
  });

  it('clamps carrying to the layout limits', () => {
    const store = createLabStore();
    store.grab(0);
    store.carry(0, 999, 999);
    expect(store.getState().bodies[0]).toMatchObject({ heightM: HEIGHT_MAX_M, x: CARRY_X_MAX });
    store.carry(0, -5, -5);
    expect(store.getState().bodies[0]).toMatchObject({ heightM: 0, x: CARRY_X_MIN });
  });

  it('ignores carry and letGo of an object nobody holds, and numbers that are not finite', () => {
    const store = createLabStore();
    const before = store.getState();
    store.carry(0, 10, 2);
    store.letGo(0);
    store.setRigHeight(Number.NaN);
    store.setSpeed(Number.NaN);
    expect(store.getState()).toBe(before);
    store.grab(0);
    const held = store.getState();
    store.carry(0, Number.NaN, 2);
    expect(store.getState()).toBe(held);
  });

  it('moves the rig within its limits and hangs released bodies back, but leaves a held one', () => {
    const store = createLabStore();
    store.cutRopes([0]);
    store.grab(1);
    store.setRigHeight(999);
    expect(store.getState().rigHeightM).toBe(HEIGHT_MAX_M);
    expect(store.getState().bodies[0]).toMatchObject({ mode: 'hanging', heightM: HEIGHT_MAX_M, releasedAtS: null });
    expect(store.getState().bodies[1]).toMatchObject({ mode: 'held', heightM: HEIGHT_START_M });
    store.setRigHeight(0);
    expect(store.getState().rigHeightM).toBe(HEIGHT_MIN_M);
    expect(store.getState().bodies[0].heightM).toBe(HEIGHT_MIN_M);
  });

  it('changes one object and hangs released bodies back', () => {
    const store = createLabStore();
    store.cutRopes([0, 1]);
    run(store, 1);
    store.setObject(0, 'apple');
    const [a, b] = store.getState().bodies;
    expect(a).toMatchObject({ objectId: 'apple', mode: 'hanging', heightM: HEIGHT_START_M });
    expect(b).toMatchObject({ objectId: 'musketBall', mode: 'hanging', heightM: HEIGHT_START_M });
  });

  it('resets bodies but keeps every choice', () => {
    const store = createLabStore();
    store.setObject(0, 'apple');
    store.setRigHeight(30);
    store.setSpeed(0.25);
    store.cutRopes([0]);
    store.grab(1);
    store.carry(1, 10, 4);
    store.reset();
    const state = store.getState();
    expect(state).toMatchObject({ rigHeightM: 30, speed: 0.25 });
    expect(state.bodies[0]).toMatchObject({ objectId: 'apple', mode: 'hanging', heightM: 30, x: LANE_X[0] });
    expect(state.bodies[1]).toMatchObject({ objectId: 'musketBall', mode: 'hanging', heightM: 30, x: LANE_X[1] });
  });

  it('keeps speed between 0.1 and 1', () => {
    const store = createLabStore();
    store.setSpeed(0);
    expect(store.getState().speed).toBe(0.1);
    store.setSpeed(5);
    expect(store.getState().speed).toBe(1);
  });

  it('tells listeners about real changes only', () => {
    const store = createLabStore();
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);
    store.advance(0.01);
    store.setSpeed(1);
    store.reset();
    expect(listener).not.toHaveBeenCalled();
    store.setSpeed(0.5);
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
    store.setSpeed(1);
    expect(listener).toHaveBeenCalledTimes(1);
  });
});

describe('useLab', () => {
  afterEach(() => {
    act(() => {
      labStore.reset();
      labStore.setRigHeight(HEIGHT_START_M);
      labStore.setSpeed(1);
    });
  });

  it('re-renders only when the selected part changes, also for selectors that build new objects', () => {
    let renders = 0;
    const { result } = renderHook(() => {
      renders += 1;
      return useLab((state: LabState) => ({ rig: state.rigHeightM }));
    });
    expect(renders).toBe(1);
    act(() => labStore.setSpeed(0.5));
    act(() => labStore.advance(0.05));
    expect(renders).toBe(1);
    act(() => labStore.setRigHeight(20));
    expect(renders).toBe(2);
    expect(result.current).toEqual({ rig: 20 });
  });
});

describe('onBothLanded', () => {
  it('calls once per drop, in the frame of the last landing', () => {
    const store = createLabStore();
    const landed = vi.fn();
    const stop = store.onBothLanded(landed);
    store.cutRopes([0]);
    run(store, 5);
    expect(landed).not.toHaveBeenCalled();
    store.cutRopes([1]);
    run(store, 2);
    expect(landed).not.toHaveBeenCalled();
    run(store, 5);
    expect(landed).toHaveBeenCalledTimes(1);
    store.reset();
    store.cutRopes([0, 1]);
    run(store, 5);
    expect(landed).toHaveBeenCalledTimes(2);
    stop();
    store.reset();
    store.cutRopes([0, 1]);
    run(store, 5);
    expect(landed).toHaveBeenCalledTimes(2);
  });
});
