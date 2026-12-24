/** Tests of the free part of the screen. How views fill it is tested with the start view of each experiment. */
import { describe, expect, it } from 'vitest';
import { insetsFor } from './framing';

/** Tools like those of the Galileo page. */
const TOOLS = { narrow: 233, wide: 127, low: 84 };

describe('room for the tools', () => {
  /** Space kept free at the lower edge while the story is folded. */
  const bottom = (width: number, height: number): number => insetsFor({ width, height }, false, TOOLS).bottom;

  it('is lower on phones held sideways, whose tools are 83 px high above the strip of 52 px', () => {
    for (const [width, height] of [[844, 390], [700, 360], [932, 430], [1200, 500]] as const) {
      expect(bottom(width, height)).toBeGreaterThanOrEqual(52 + 83);
      expect(bottom(width, height)).toBeLessThanOrEqual(52 + 83 + 12);
    }
  });

  it('stays as it was on every other window', () => {
    expect(insetsFor({ width: 1440, height: 900 }, true, TOOLS)).toEqual({ top: 62, right: 404, bottom: 137, left: 24 });
    expect(bottom(1440, 900)).toBe(137);
    expect(bottom(844, 501)).toBe(189);
    expect(bottom(768, 1024)).toBe(189);
    expect(bottom(699, 390)).toBe(295);
    expect(bottom(390, 844)).toBe(295);
    expect(insetsFor({ width: 844, height: 390 }, true, TOOLS).bottom).toBeCloseTo(390 * 0.52 + 10);
  });
});
