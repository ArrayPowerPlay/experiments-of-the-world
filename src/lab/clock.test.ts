/** Tests of the lab clock: scaled real time, long frames cut short, nonsense ignored. */
import { describe, expect, it } from 'vitest';
import { createLabClock } from './clock';

describe('lab clock', () => {
  it('adds real frames times the rate', () => {
    const clock = createLabClock();
    expect(clock.now()).toBe(0);
    clock.advance(0.05, 1);
    clock.advance(0.05, 0.1);
    expect(clock.now()).toBeCloseTo(0.055, 12);
  });

  it('counts at most a tenth of a second per frame', () => {
    const clock = createLabClock();
    clock.advance(60, 0.5);
    expect(clock.now()).toBeCloseTo(0.05, 12);
  });

  it.each([[0.05, 0], [0.05, -1], [0.05, NaN], [0.05, Infinity], [0, 1], [-1, 1], [NaN, 1]])('ignores a frame of %d at rate %d', (deltaS, rate) => {
    const clock = createLabClock();
    clock.advance(deltaS, rate);
    expect(clock.now()).toBe(0);
  });
});
