/** Tests of the damped spring used for carried objects and the beam. */
import { describe, expect, it } from 'vitest';
import { stepSpring, type SpringState } from './dampedSpring';

/** Runs a spring from 0 towards 10 with a fixed frame length and returns every position. */
function run(frameS: number, totalS: number, omega = 9, damping = 0.75): number[] {
  const s: SpringState = { value: 0, velocity: 0 };
  const path: number[] = [];
  for (let t = 0; t < totalS - 1e-9; t += frameS) {
    stepSpring(s, 10, omega, damping, frameS);
    path.push(s.value);
  }
  return path;
}

describe('stepSpring', () => {
  it('stays bounded and arrives, even with frames of half a second or more', () => {
    for (const frame of [0.004, 0.016, 0.1, 0.5, 3]) {
      const path = run(frame, 6, 25);
      expect(Math.max(...path)).toBeLessThan(11.5);
      expect(path.at(-1)).toBeCloseTo(10, 3);
    }
  });
  it('gives the same path for short and long frames', () => {
    expect(run(0.01, 0.4).at(-1)).toBeCloseTo(run(0.2, 0.4).at(-1)!, 6);
  });
  it('handles critical damping, zero time and rest', () => {
    expect(run(0.05, 3, 9, 1).at(-1)).toBeCloseTo(10, 3);
    const s = { value: 2, velocity: 1 };
    stepSpring(s, 5, 9, 0.8, 0);
    expect(s).toEqual({ value: 2, velocity: 1 });
  });
  it('a heavier (slower) spring lags more', () => {
    expect(run(0.02, 0.1, 7).at(-1)).toBeLessThan(run(0.02, 0.1, 20).at(-1)!);
  });
});
