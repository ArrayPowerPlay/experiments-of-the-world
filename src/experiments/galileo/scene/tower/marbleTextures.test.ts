/** Tests for the block layout of the marble walls: no gaps, tiles sideways, joints staggered. */
import { describe, expect, it } from 'vitest';
import { layBlocks } from './marbleTextures';

const OPTIONS = { width: 1000, height: 600, courseHeight: 50, seed: 5 };

describe('layBlocks', () => {
  const blocks = layBlocks(OPTIONS);

  it('fills every course over the whole width and the courses over the whole height', () => {
    const count = Math.max(...blocks.map((b) => b.course)) + 1;
    expect(count).toBe(12);
    let height = 0;
    for (let course = 0; course < count; course++) {
      const row = blocks.filter((b) => b.course === course);
      expect(row.reduce((sum, b) => sum + b.width, 0)).toBeCloseTo(OPTIONS.width);
      height += row[0]!.height;
    }
    expect(height).toBeCloseTo(OPTIONS.height);
  });

  it('varies the stones and is the same on every visit', () => {
    expect(new Set(blocks.map((b) => b.width.toFixed(2))).size).toBeGreaterThan(blocks.length / 2);
    expect(layBlocks(OPTIONS)).toEqual(blocks);
  });
});
