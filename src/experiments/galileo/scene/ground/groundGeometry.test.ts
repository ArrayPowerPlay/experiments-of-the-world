/** Checks the built meshes: triangle budget, every face turned outwards, and nothing above the landing level. */
import { Vector3, type BufferGeometry } from 'three';
import { describe, expect, it } from 'vitest';
import {
  buildContactShade, buildPlate, buildRim, buildSoilEdge, buildSoilSurface, buildStones, roundCorners,
} from './groundGeometry';
import { TABLE_Y } from '../../layout';
import { buildTable } from '../../../../scene/table/tableGeometry';
import { layPaving } from './pavingLayout';

/** Number of triangles of an indexed or plain geometry. */
function triangles(geometry: BufferGeometry): number {
  return (geometry.index?.count ?? geometry.getAttribute('position').count) / 3;
}

/** Number of triangles whose winding disagrees with their stored normals (they would be invisible). */
function wrongFaces(geometry: BufferGeometry): number {
  const position = geometry.getAttribute('position');
  const normal = geometry.getAttribute('normal');
  const [a, b, c, n] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()];
  let wrong = 0;
  for (let i = 0; i < triangles(geometry); i++) {
    const [ia, ib, ic] = [0, 1, 2].map((k) => geometry.index?.getX(i * 3 + k) ?? i * 3 + k) as [number, number, number];
    a.fromBufferAttribute(position, ia);
    b.fromBufferAttribute(position, ib).sub(a);
    c.fromBufferAttribute(position, ic).sub(a);
    n.set(0, 0, 0);
    for (const k of [ia, ib, ic]) n.add(a.fromBufferAttribute(normal, k));
    if (b.cross(c).dot(n) < -1e-9) wrong++;
  }
  return wrong;
}

const shapes = {
  soil: buildSoilSurface(), edge: buildSoilEdge(), stones: buildStones(layPaving()), rim: buildRim(), plate: buildPlate(0),
  table: buildTable(TABLE_Y),
};

describe('ground meshes', () => {
  it('stay inside the triangle budget', () => {
    const counts = Object.entries({ ...shapes, shade: buildContactShade() }).map(([name, g]) => [name, triangles(g)] as const);
    const total = counts.reduce((sum, [, count]) => sum + count, 0);
    expect(total, JSON.stringify(counts)).toBeLessThan(60_000);
  });

  it('turn every face outwards', () => {
    for (const [name, geometry] of Object.entries(shapes)) expect(wrongFaces(geometry), name).toBe(0);
  });

  it('keep plaza stones level with or below the landing height', () => {
    const plaza = buildStones(layPaving().filter((stone) => stone.kind !== 'step'));
    plaza.computeBoundingBox();
    expect(plaza.boundingBox?.max.y).toBeLessThanOrEqual(0.004);
    expect(plaza.boundingBox?.max.y).toBeGreaterThanOrEqual(0);
  });

  it('rounds each corner with extra points and stays inside the outline', () => {
    const rounded = roundCorners([[0, 0], [1, 0], [1, 1], [0, 1]], 0.1, 2);
    expect(rounded).toHaveLength(12);
    for (const [x, z] of rounded) expect(Math.min(x, z, 1 - x, 1 - z)).toBeGreaterThanOrEqual(0);
  });
});
