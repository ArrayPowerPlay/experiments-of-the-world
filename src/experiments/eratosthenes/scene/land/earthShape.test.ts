/** Tests for the pieces of the Earth: true circle, faces that look outwards, room for the well, and the triangle budget. */
import type { BufferGeometry } from 'three';
import { describe, expect, it } from 'vitest';
import { EARTH_CENTER_Y, EARTH_RADIUS, FLOOR, SLAB, SYENE, THIRD_PLACE, WELL, placeOnEarth } from '../../layout';
import { buildEarth, circleCentre, groundY, riverZ, RIVER, ROAD, SLAB_PIECE, THIRD_PIECE, WELL_RING } from './earthShape';

/** Average normal of a geometry. */
function meanNormal(geometry: BufferGeometry): [number, number, number] {
  const n = geometry.getAttribute('normal');
  let [x, y, z] = [0, 0, 0];
  for (let i = 0; i < n.count; i++) {
    x += n.getX(i) / n.count;
    y += n.getY(i) / n.count;
    z += n.getZ(i) / n.count;
  }
  return [x, y, z];
}

describe('earth shape', () => {
  const slab = buildEarth(SLAB_PIECE);
  const third = buildEarth(THIRD_PIECE);

  it('runs through the foot of every stick', () => {
    for (const distance of [0, 3000, 5000, 7000]) {
      const { x, y } = placeOnEarth(distance);
      expect(groundY(x)).toBeCloseTo(y, 9);
    }
    const centre = circleCentre(THIRD_PLACE);
    expect(Math.hypot(THIRD_PLACE.x - centre.x, THIRD_PLACE.y - centre.y)).toBeCloseTo(EARTH_RADIUS, 9);
    expect(circleCentre(placeOnEarth(5000)).x).toBeCloseTo(SYENE.x, 9);
    expect(circleCentre(placeOnEarth(5000)).y).toBeCloseTo(EARTH_CENTER_Y, 9);
  });

  it('never lets sand rise above the true circle, and only the river goes deep', () => {
    const p = slab.top.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const below = groundY(p.getX(i)) - p.getY(i);
      expect(below).toBeGreaterThan(0);
      const x = p.getX(i);
      const z = p.getZ(i);
      if (z > -1.9 && z < SLAB.zMax - 0.06 && x > SLAB.xMin + 1 && x < SLAB.xMax - 0.5) expect(below).toBeLessThan(0.05);
    }
  });

  it('turns every face outwards', () => {
    for (const piece of [slab, third]) {
      expect(meanNormal(piece.top)[1]).toBeGreaterThan(0.7);
      expect(meanNormal(piece.front)[2]).toBeCloseTo(1, 5);
    }
  });

  it('stays inside the outline that the layout promises', () => {
    slab.top.computeBoundingBox();
    expect(slab.top.boundingBox?.min.x).toBeGreaterThanOrEqual(SLAB.xMin);
    expect(slab.top.boundingBox?.max.x).toBeLessThanOrEqual(SLAB.xMax + 1e-6);
    third.top.computeBoundingBox();
    expect(third.top.boundingBox?.max.x).toBeLessThan(SLAB.xMin - 0.2);
  });

  it('leaves the mouth of the well open', () => {
    const p = slab.top.getAttribute('position');
    const index = slab.top.getIndex();
    for (let i = 0; i < (index?.count ?? 0); i++) {
      const v = index?.getX(i) ?? 0;
      expect(Math.hypot(p.getX(v) - WELL.x, p.getZ(v) - WELL.z)).toBeGreaterThan(WELL.width / 2);
    }
  });

  it('keeps river and road away from the stone floors', () => {
    for (let x = SLAB.xMin; x < SLAB.xMax; x += 0.1) {
      expect(riverZ(x) + RIVER.halfWidth * 1.25).toBeLessThan(-2.2);
      expect(riverZ(x) - RIVER.halfWidth).toBeGreaterThan(SLAB.zMin);
    }
    expect(ROAD.z - ROAD.halfWidth).toBeGreaterThan(FLOOR.halfDepth);
    expect(ROAD.z + ROAD.halfWidth).toBeLessThan(WELL.z - WELL_RING + 0.2);
  });

  it('leaves no hole between the sand and the broken end', () => {
    for (const piece of [slab, third]) {
      // The first column of the sand is its left rim; the upper points of the first end must all lie on it.
      const rim = piece.top.getAttribute('position');
      const end = piece.sides.getAttribute('position');
      const left = Array.from({ length: 60 }, (_, i) => [rim.getX(i), rim.getY(i), rim.getZ(i)] as const);
      const rows = 45;
      expect(end.getX(0)).toBeLessThan(rim.getX(0) + 0.5);
      for (let i = rows - 1; end.getZ(i) < SLAB.zMax - 1e-6; i += rows) {
        const nearest = Math.min(...left.map(([x, y, z]) => Math.hypot(x - end.getX(i), y - end.getY(i), z - end.getZ(i))));
        expect(nearest).toBeLessThan(1e-5);
      }
    }
  });

  it('is cheap', () => {
    const triangles = [slab, third].flatMap((piece) => Object.values(piece) as BufferGeometry[])
      .reduce((sum, g) => sum + (g.getIndex()?.count ?? 0) / 3, 0);
    expect(triangles).toBeLessThan(45_000);
  });
});
