/** Geometry helpers shared by the drop objects and their ties. */
import { BufferAttribute, BufferGeometry, Color, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

import { finish, type Steps } from './steps';

/** Writes the surface point for u (once round) and v (0 bottom .. 1 top) into `out`. */
export type SurfaceFunction = (u: number, v: number, out: Vector3) => void;

/**
 * Builds a closed skin from a surface function: `columns` steps round and `rows` steps up, uv laid out like SphereGeometry.
 * Normals come from the function itself, so there is no visible join where the skin closes. At v = 0 and v = 1 the function
 * must shrink to one point.
 */
export function wrappedGrid(columns: number, rows: number, surface: SurfaceFunction): BufferGeometry {
  return finish(wrappedGridSteps(columns, rows, surface));
}

/** The same as `wrappedGrid`, pausing after every row, for surface functions that take long. */
export function* wrappedGridSteps(columns: number, rows: number, surface: SurfaceFunction): Steps<BufferGeometry> {
  const positions: number[] = [], normals: number[] = [], uvs: number[] = [], indices: number[] = [];
  const p = new Vector3(), a = new Vector3(), b = new Vector3(), c = new Vector3(), d = new Vector3();
  const e = 1e-3;
  for (let row = 0; row <= rows; row += 1) {
    const v = row / rows;
    // At the poles the slope round the axis is undefined, so take it a hair away from them.
    const vn = Math.min(1 - 2 * e, Math.max(2 * e, v));
    for (let column = 0; column <= columns; column += 1) {
      const u = column / columns;
      surface(u, v, p);
      surface(u + e, vn, a); surface(u - e, vn, b); surface(u, vn + e, c); surface(u, vn - e, d);
      const n = a.sub(b).cross(c.sub(d)).normalize();
      positions.push(p.x, p.y, p.z); normals.push(n.x, n.y, n.z); uvs.push(u, v);
    }
    yield;
  }
  const stride = columns + 1;
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const i = row * stride + column;
      if (row > 0) indices.push(i, i + 1, i + stride + 1);
      if (row < rows - 1) indices.push(i, i + stride + 1, i + stride);
    }
  }
  return indexed(positions, normals, uvs, indices);
}

/** Assembles an indexed geometry from plain number lists. */
export function indexed(positions: number[], normals: number[], uvs: number[], indices: number[]): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normals), 3));
  geometry.setAttribute('uv', new BufferAttribute(new Float32Array(uvs), 2));
  geometry.setIndex(indices);
  return geometry;
}

/** Unit direction for u and v on a ball, matching SphereGeometry and `paintBall`. */
export function ballDirection(u: number, v: number, out: Vector3): Vector3 {
  const theta = Math.PI * (1 - v), phi = 2 * Math.PI * u;
  return out.set(-Math.cos(phi) * Math.sin(theta), Math.cos(theta), Math.sin(phi) * Math.sin(theta));
}

/** Gives every vertex the same colour (screen hex), for materials with vertex colours. Returns the geometry. */
export function painted(geometry: BufferGeometry, hex: string): BufferGeometry {
  const colour = new Color(hex);
  const count = geometry.getAttribute('position').count;
  const values = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) colour.toArray(values, i * 3);
  geometry.setAttribute('color', new BufferAttribute(values, 3));
  return geometry;
}

/** Joins geometries into one and frees the pieces. All must have the same attributes. */
export function merged(pieces: BufferGeometry[]): BufferGeometry {
  const whole = mergeGeometries(pieces);
  for (const piece of pieces) piece.dispose();
  return whole;
}

/** Lowest and highest y of several geometries together. */
export function verticalRange(geometries: readonly BufferGeometry[]): { min: number; max: number } {
  let min = Infinity, max = -Infinity;
  for (const geometry of geometries) {
    geometry.computeBoundingBox();
    min = Math.min(min, geometry.boundingBox?.min.y ?? Infinity);
    max = Math.max(max, geometry.boundingBox?.max.y ?? -Infinity);
  }
  return { min, max };
}

/** Scales and lifts geometries together so that their shared height runs exactly from -halfHeight to +halfHeight. */
export function fitHeight(geometries: readonly BufferGeometry[], halfHeight: number): void {
  const { min, max } = verticalRange(geometries);
  const scale = (2 * halfHeight) / (max - min);
  for (const geometry of geometries) {
    geometry.translate(0, -(min + max) / 2, 0).scale(scale, scale, scale);
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
  }
}

/** Number of triangles in a geometry. */
export function triangleCount(geometry: BufferGeometry): number {
  return (geometry.index?.count ?? geometry.getAttribute('position').count) / 3;
}
