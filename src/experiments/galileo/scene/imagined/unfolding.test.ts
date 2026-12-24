/** Tests of the order in which the imagined world appears and leaves. */
import { describe, expect, it } from 'vitest';
import { createUnfolding, stepUnfolding, type Unfolding } from './unfolding';

/** Steps for some seconds at 60 frames per second and calls `check` after every frame. */
function run(state: Unfolding, on: boolean, seconds: number, check: (state: Unfolding) => void = () => undefined): void {
  for (let i = 0; i < seconds * 60; i += 1) {
    stepUnfolding(state, on, false, 1 / 60);
    check(state);
  }
}

describe('unfolding', () => {
  it('starts hidden and stays hidden while it is off', () => {
    const state = createUnfolding();
    run(state, false, 1);
    expect(state.isShown).toBe(false);
  });

  it('raises the frame, then unrolls the parchment, then hangs up the copies, all within 3.5 seconds', () => {
    const state = createUnfolding();
    run(state, true, 3.5, ({ frame, sheet, copies }) => {
      if (sheet.value > 0.001) expect(frame.value).toBeGreaterThan(0.95);
      if (copies.value > 0.001) expect(sheet.value).toBeGreaterThan(0.75);
      // The feet of the frame never leave the ground.
      expect(frame.value).toBeLessThanOrEqual(1);
    });
    expect(state.frame.value).toBeCloseTo(1, 2);
    expect(state.sheet.value).toBeCloseTo(1, 2);
    expect(state.copies.value).toBeCloseTo(1, 1);
  });

  it('leaves in the reverse order and ends hidden', () => {
    const state = createUnfolding();
    run(state, true, 4);
    run(state, false, 5, ({ frame, sheet, copies }) => {
      if (sheet.value < 0.9) expect(copies.value).toBeLessThan(0.1);
      if (frame.value < 0.9) expect(sheet.value).toBeLessThan(0.1);
    });
    expect(state.isShown).toBe(false);
  });

  it('can be turned round halfway without a jump', () => {
    const state = createUnfolding();
    run(state, true, 1);
    const before = state.frame.value;
    stepUnfolding(state, false, false, 1 / 60);
    expect(Math.abs(state.frame.value - before)).toBeLessThan(0.05);
  });

  it('appears and leaves at once for visitors who prefer less motion', () => {
    const state = createUnfolding();
    stepUnfolding(state, true, true, 1 / 60);
    expect([state.frame.value, state.sheet.value, state.copies.value, state.isShown]).toEqual([1, 1, 1, true]);
    stepUnfolding(state, false, true, 1 / 60);
    expect(state.isShown).toBe(false);
  });
});
