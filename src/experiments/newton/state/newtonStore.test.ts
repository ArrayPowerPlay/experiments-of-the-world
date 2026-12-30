/**
 * Tests for the Newton lesson store and the spring-smoothed glide/liveTrace cache.
 */
import { describe, expect, it, vi } from 'vitest';
import { LIGHT_NM, TURN_RANGE } from '../layout';
import { createNewtonStore } from './newtonStore';
import { liveTrace, resetGlide, shownSetup, stepGlide } from '../physics/glide';

describe('newtonStore', () => {
  it('starts at flint, turn 0, no board, boardNm 540, no second, not imagined', () => {
    const store = createNewtonStore();
    expect(store.getState()).toEqual({
      glass: 'flint',
      prismTurnDeg: 0,
      board: false,
      boardNm: 540,
      second: false,
      imagined: false,
    });
    expect(store.now()).toBe(0);
    expect(store.rate()).toBe(1);
  });

  it('updates values, clamps ranges, ignores non-finite numbers, and notifies only on real changes', () => {
    const store = createNewtonStore();
    const listener = vi.fn();
    const unsub = store.subscribe(listener);

    store.setGlass('crown');
    expect(store.getState().glass).toBe('crown');
    expect(listener).toHaveBeenCalledTimes(1);

    // Setting same value does not notify.
    store.setGlass('crown');
    expect(listener).toHaveBeenCalledTimes(1);

    store.setTurn(999);
    expect(store.getState().prismTurnDeg).toBe(TURN_RANGE.max);
    store.setTurn(-999);
    expect(store.getState().prismTurnDeg).toBe(TURN_RANGE.min);
    store.setTurn(Number.NaN);
    expect(store.getState().prismTurnDeg).toBe(TURN_RANGE.min);

    store.setBoard(true);
    expect(store.getState().board).toBe(true);
    store.setBoardNm(999);
    expect(store.getState().boardNm).toBe(LIGHT_NM.red);
    store.setBoardNm(100);
    expect(store.getState().boardNm).toBe(LIGHT_NM.violet);
    store.setBoardNm(Number.POSITIVE_INFINITY);
    expect(store.getState().boardNm).toBe(LIGHT_NM.violet);

    store.setSecond(true);
    expect(store.getState().second).toBe(true);
    store.setImagined(true);
    expect(store.getState().imagined).toBe(true);

    store.reset();
    expect(store.getState()).toEqual({
      glass: 'flint',
      prismTurnDeg: 0,
      board: false,
      boardNm: 540,
      second: false,
      imagined: false,
    });

    unsub();
    const count = listener.mock.calls.length;
    store.setGlass('crown');
    expect(listener).toHaveBeenCalledTimes(count);
  });

  it('advances its lab clock without notifying state listeners', () => {
    const store = createNewtonStore();
    const listener = vi.fn();
    store.subscribe(listener);
    store.advance(0.05);
    expect(store.now()).toBeCloseTo(0.05, 6);
    expect(listener).not.toHaveBeenCalled();
  });

  it('starts the board at red (650 nm) when put up for the first time, then remembers choices until reset', () => {
    const store = createNewtonStore();
    expect(store.getState().boardNm).toBe(540);

    // Repeating the unchanged initial colour (like a resting frame tick) does not skip the first-time red default.
    store.setBoardNm(540);
    store.setBoard(true);
    expect(store.getState().board).toBe(true);
    expect(store.getState().boardNm).toBe(650);

    // Choosing another colour and toggling the board off/on keeps that chosen colour.
    store.setBoardNm(480);
    store.setBoard(false);
    store.setBoard(true);
    expect(store.getState().boardNm).toBe(480);

    // Resetting restores the initial state and re-arms the first-time red default.
    store.reset();
    expect(store.getState().boardNm).toBe(540);
    store.setBoard(true);
    expect(store.getState().boardNm).toBe(650);
  });
});

describe('glide and liveTrace', () => {
  it('smoothly glides shownSetup toward the store state and caches liveTrace between steps', () => {
    resetGlide();
    const t1 = liveTrace();
    const t2 = liveTrace();
    expect(t2).toBe(t1);

    stepGlide(0.016);
    expect(shownSetup.glass).toBe('flint');
    expect(Number.isFinite(shownSetup.turnDeg)).toBe(true);
    expect(shownSetup.board).toBeGreaterThanOrEqual(0);
    expect(shownSetup.board).toBeLessThanOrEqual(1);
    expect(shownSetup.second).toBeGreaterThanOrEqual(0);
    expect(shownSetup.second).toBeLessThanOrEqual(1);
  });
});
