/** Tests for the four covered stop bases, hidden silhouettes and draped linen cloths. */
import { describe, expect, it } from 'vitest';
import type { StopId } from '../../catalogue';
import { buildCoveredStop, COVERED_STOP_IDS } from './coveredGeometry';
import { COVERED_BASE_HEIGHT, MAX_COVERED_HEIGHT, MAX_COVERED_WIDTH } from './shelfLayout';

describe('coveredGeometry', () => {
  it('defines the four covered stops', () => {
    expect(COVERED_STOP_IDS).toEqual(['newton', 'young', 'mendel', 'rutherford']);
  });

  it.each<StopId>(['newton', 'young', 'mendel', 'rutherford'])(
    'keeps %s grounded at y=0 and inside the size budget',
    (id) => {
      const parts = buildCoveredStop(id);
      parts.base.computeBoundingBox();
      parts.cloth.computeBoundingBox();
      parts.props.computeBoundingBox();

      const baseBox = parts.base.boundingBox!;
      const clothBox = parts.cloth.boundingBox!;
      const propsBox = parts.props.boundingBox!;

      // Base sits strictly on the table top (y = 0)
      expect(baseBox.min.y).toBeCloseTo(0, 3);
      expect(baseBox.max.y).toBeCloseTo(COVERED_BASE_HEIGHT, 2);

      // Width and height stay within the contract limits (at most ~14 wide, 12 high)
      const width = Math.max(baseBox.max.x - baseBox.min.x, clothBox.max.x - clothBox.min.x);
      const depth = Math.max(baseBox.max.z - baseBox.min.z, clothBox.max.z - clothBox.min.z);
      const height = Math.max(clothBox.max.y, propsBox.max.y);

      expect(width).toBeLessThanOrEqual(MAX_COVERED_WIDTH);
      expect(depth).toBeLessThanOrEqual(MAX_COVERED_WIDTH);
      expect(height).toBeLessThanOrEqual(MAX_COVERED_HEIGHT);
      expect(height).toBeGreaterThan(3.0);

      // Cloth rests near or above the base top and does not sink through the table
      expect(clothBox.min.y).toBeGreaterThanOrEqual(-0.02);

      // Cloth has vertex color AO and a breeze pin weight attribute
      expect(parts.cloth.getAttribute('color')).toBeDefined();
      expect(parts.cloth.getAttribute('aPin')).toBeDefined();
      expect(parts.cloth.getAttribute('normal')).toBeDefined();

      // Reasonable triangle budget for software WebGL
      const clothTris = (parts.cloth.index ? parts.cloth.index.count : parts.cloth.getAttribute('position').count) / 3;
      expect(clothTris).toBeLessThan(20000);

      parts.dispose();
    },
  );
});
