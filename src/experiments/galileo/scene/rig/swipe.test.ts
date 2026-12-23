/** Tests of the blade: which ropes a pointer movement cuts, and when the cut is carried out. */
import { describe, expect, it } from 'vitest';
import { createSwipe, crossRope, SWIPE_WAIT_MS } from './swipe';

const TOP = { x: 100, y: 50 };
const BOTTOM = { x: 100, y: 150 };

describe('crossRope', () => {
  it('finds where a fast sample pair jumps right over the rope', () => {
    expect(crossRope({ x: -900, y: 100 }, { x: 1100, y: 100 }, TOP, BOTTOM)).toBeCloseTo(0.5);
    expect(crossRope({ x: 90, y: 60 }, { x: 110, y: 80 }, TOP, BOTTOM)).toBeCloseTo(0.2);
  });
  it('works for a slanted rope and both directions', () => {
    expect(crossRope({ x: 80, y: 50 }, { x: 20, y: 50 }, { x: 0, y: 0 }, { x: 100, y: 100 })).toBeCloseTo(0.5);
  });
  it('misses beside, above and below', () => {
    expect(crossRope({ x: 0, y: 100 }, { x: 80, y: 100 }, TOP, BOTTOM)).toBeNull();
    expect(crossRope({ x: 0, y: 20 }, { x: 200, y: 20 }, TOP, BOTTOM)).toBeNull();
    expect(crossRope({ x: 0, y: 190 }, { x: 200, y: 190 }, TOP, BOTTOM)).toBeNull();
  });
  it('counts a movement that stops on the rope, because a rope has thickness', () => {
    expect(crossRope({ x: 80, y: 100 }, { x: 98, y: 100 }, TOP, BOTTOM)).toBeCloseTo(0.5);
  });
  it('is forgiving just above and below the rope, for fingers', () => {
    expect(crossRope({ x: 0, y: 160 }, { x: 200, y: 160 }, TOP, BOTTOM, 12)).toBe(1);
    expect(crossRope({ x: 0, y: 40 }, { x: 200, y: 40 }, TOP, BOTTOM, 12)).toBe(0);
    expect(crossRope({ x: 0, y: 100 }, { x: 200, y: 100 }, TOP, BOTTOM, 12)).toBeCloseTo(0.5);
    expect(crossRope({ x: 0, y: 180 }, { x: 200, y: 180 }, TOP, BOTTOM, 12)).toBeNull();
  });
  it('never returns NaN for a pointer that did not move or a rope seen end-on', () => {
    expect(crossRope({ x: 5, y: 5 }, { x: 5, y: 5 }, TOP, BOTTOM)).toBeNull();
    expect(crossRope({ x: 0, y: 50 }, { x: 200, y: 50 }, TOP, TOP)).toBe(0);
  });
});

describe('createSwipe', () => {
  /** A swipe that records each cut call. */
  function recorded() {
    const cuts: number[][] = [];
    return { cuts, swipe: createSwipe((lanes) => cuts.push([...lanes])) };
  }
  it('cuts both ropes in ONE call when the second is crossed within the wait', () => {
    const { cuts, swipe } = recorded();
    swipe.cross(1, 1000, 2);
    swipe.tick(1000 + SWIPE_WAIT_MS - 1);
    expect(cuts).toEqual([]);
    swipe.cross(0, 1000 + SWIPE_WAIT_MS - 1, 2);
    expect(cuts).toEqual([[1, 0]]);
  });
  it('cuts the first rope alone after the wait, and the second later on its own', () => {
    const { cuts, swipe } = recorded();
    swipe.cross(0, 0, 2);
    swipe.cross(1, SWIPE_WAIT_MS + 1, 1);
    expect(cuts).toEqual([[0], [1]]);
  });
  it('does not wait when no other rope is left, or when the finger is lifted', () => {
    const { cuts, swipe } = recorded();
    swipe.cross(0, 0, 1);
    swipe.cross(1, 500, 2);
    swipe.end();
    expect(cuts).toEqual([[0], [1]]);
  });
  it('ignores crossing the same rope twice and never cuts nothing', () => {
    const { cuts, swipe } = recorded();
    swipe.cross(0, 0, 2);
    swipe.cross(0, 50, 2);
    expect(swipe.isPending(0)).toBe(true);
    swipe.tick(SWIPE_WAIT_MS);
    swipe.end();
    swipe.tick(9999);
    expect(cuts).toEqual([[0]]);
    expect(swipe.isPending(0)).toBe(false);
  });
});
