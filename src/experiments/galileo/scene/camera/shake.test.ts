/** Tests of the impact shake: starts at rest, stays small, ends completely, follows the impact strength. */
import { describe, expect, it } from 'vitest';
import { SHAKE_LIFE_S, SHAKE_LIMIT, shakeAt } from './shake';

/** Size of the shake at one moment. */
function size(t: number, strength: number): number {
  const { x, y } = shakeAt(t, strength, { x: 0, y: 0 });
  return Math.hypot(x, y);
}

/** Largest shake over the whole life. */
function peak(strength: number): number {
  let best = 0;
  for (let t = 0; t <= SHAKE_LIFE_S; t += 0.002) best = Math.max(best, size(t, strength));
  return best;
}

describe('impact shake', () => {
  it('is zero before, at the very start and after the end', () => {
    for (const t of [-1, 0, SHAKE_LIFE_S, 10]) expect(size(t, 1)).toBe(0);
  });

  it('never exceeds the limit, and is felt for a cannonball', () => {
    expect(peak(1)).toBeLessThanOrEqual(SHAKE_LIMIT);
    expect(peak(1)).toBeGreaterThan(SHAKE_LIMIT * 0.3);
  });

  it('grows with the strength and is nothing for a feather', () => {
    expect(peak(0.4)).toBeLessThan(peak(1));
    expect(peak(0.01)).toBeLessThan(0.0002);
  });

  it('fades: the second half is much weaker than the first', () => {
    let late = 0;
    for (let t = SHAKE_LIFE_S / 2; t <= SHAKE_LIFE_S; t += 0.002) late = Math.max(late, size(t, 1));
    expect(late).toBeLessThan(peak(1) * 0.3);
  });
});
