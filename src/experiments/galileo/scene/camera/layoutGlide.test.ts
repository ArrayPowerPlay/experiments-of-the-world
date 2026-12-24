/** Tests of the layout glide: the free area and the imagined world move softly, without overshoot or jumps. */
import { describe, expect, it } from 'vitest';
import type { Insets } from './framing';
import { LayoutGlide } from './layoutGlide';

const FOLDED: Insets = { top: 60, right: 60, bottom: 138, left: 24 };
const OPEN: Insets = { top: 60, right: 412, bottom: 138, left: 24 };

/** Steps the glide and returns every value of the right edge. */
function record(glide: LayoutGlide, seconds: number, fps: number): number[] {
  return Array.from({ length: Math.round(seconds * fps) }, () => {
    glide.step(1 / fps);
    return glide.insets.right;
  });
}

describe('layout glide', () => {
  it('stands at the first layout at once', () => {
    const glide = new LayoutGlide(FOLDED, false);
    expect(glide.insets).toEqual(FOLDED);
    expect(glide.step(1 / 60)).toBe(false);
  });

  it('starts softly, never jumps, never overshoots, and arrives exactly', () => {
    const glide = new LayoutGlide(FOLDED, false);
    glide.aim(OPEN, false);
    const path = [FOLDED.right, ...record(glide, 3, 60)];
    const steps = path.slice(1).map((x, i) => x - (path[i] ?? 0));
    expect(steps[0]).toBeLessThan(6);
    expect(Math.min(...steps)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...steps)).toBeLessThan(25);
    expect(glide.insets).toEqual(OPEN);
    expect(glide.step(1 / 60)).toBe(false);
  });

  it('turns round smoothly when the panel is folded again half way', () => {
    const glide = new LayoutGlide(FOLDED, false);
    glide.aim(OPEN, false);
    const before = record(glide, 0.3, 60);
    glide.aim(FOLDED, false);
    const path = [...before, ...record(glide, 3, 60)];
    const speeds = path.slice(1).map((x, i) => x - (path[i] ?? 0));
    for (let i = 1; i < speeds.length; i += 1) expect(Math.abs((speeds[i] ?? 0) - (speeds[i - 1] ?? 0))).toBeLessThan(6);
    expect(glide.insets).toEqual(FOLDED);
  });

  it('takes the same path at 20 and 120 frames per second', () => {
    const ends = [20, 120].map((fps) => {
      const glide = new LayoutGlide(FOLDED, false);
      glide.aim(OPEN, true);
      record(glide, 0.5, fps);
      return [glide.insets.right, glide.imagined];
    });
    expect(ends[0]?.[0]).toBeCloseTo(ends[1]?.[0] ?? NaN, 6);
    expect(ends[0]?.[1]).toBeCloseTo(ends[1]?.[1] ?? NaN, 6);
  });

  it('fades the imagined world in and out between 0 and 1', () => {
    const glide = new LayoutGlide(FOLDED, false);
    glide.aim(FOLDED, true);
    record(glide, 0.3, 60);
    expect(glide.imagined).toBeGreaterThan(0.1);
    expect(glide.imagined).toBeLessThan(0.9);
    record(glide, 4, 60);
    expect(glide.imagined).toBe(1);
  });

  it('arrives without a ride when asked to', () => {
    const glide = new LayoutGlide(FOLDED, false);
    glide.aim(OPEN, true);
    glide.finish();
    expect(glide.insets).toEqual(OPEN);
    expect(glide.imagined).toBe(1);
  });
});
