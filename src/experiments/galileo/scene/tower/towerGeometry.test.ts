/** Tests for the assembled tower: triangle budget, number of repeated parts, healthy geometry, everything inside its outline. */
import type { BufferGeometry } from 'three';
import { describe, expect, it } from 'vitest';
import { TOWER } from '../../layout';
import {
  buildBasin, buildBelfryWall, buildBells, buildCarvedParts, buildGalleryArch, buildGalleryColumn, buildWalls,
  placeGalleryArches, placeGalleryColumns,
} from './towerGeometry';

const TRIANGLE_BUDGET = 120_000;
const triangles = (g: BufferGeometry) => g.getAttribute('position').count / 3;

describe('tower geometry', () => {
  const single = {
    walls: buildWalls(), belfry: buildBelfryWall(), carved: buildCarvedParts(), bells: buildBells(), basin: buildBasin(),
  };
  const arch = buildGalleryArch();
  const column = buildGalleryColumn();

  it('repeats 180 arches and 180 columns and stays inside the triangle budget', () => {
    expect(placeGalleryArches()).toHaveLength(180);
    expect(placeGalleryColumns()).toHaveLength(180);
    const total = Object.values(single).reduce((sum, g) => sum + triangles(g), 0) + 180 * (triangles(arch) + triangles(column));
    expect(total).toBeGreaterThan(40_000);
    expect(total).toBeLessThan(TRIANGLE_BUDGET);
  });

  it('has no broken numbers and stays inside the outline of the tower', () => {
    for (const [name, geometry] of Object.entries({ ...single, arch, column })) {
      for (const key of ['position', 'normal', 'uv', 'color']) {
        expect(Array.from(geometry.getAttribute(key).array).every(Number.isFinite), `${name} ${key}`).toBe(true);
      }
      geometry.computeBoundingBox();
      const { min, max } = geometry.boundingBox!;
      expect(max.y).toBeLessThanOrEqual(TOWER.height + 1e-4);
      expect(Math.max(max.x, -min.x)).toBeLessThan(name === 'basin' ? 2.6 : 2.1);
    }
  });
});
