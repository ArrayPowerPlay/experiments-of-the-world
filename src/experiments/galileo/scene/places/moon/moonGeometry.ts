/**
 * Procedural geometries for the Moon diorama: sculpted regolith top with craters and hills,
 * cut rock rim wall, astronaut boot prints, and faceted lunar boulders.
 */
import { BufferGeometry, Float32BufferAttribute, IcosahedronGeometry } from 'three';
import { createRandom } from '../../../../../scene/random';
import { BASE_RADIUS } from '../../../layout';
import { SOIL_RADIUS } from '../../ground/groundPlan';
import { moonBootPrints, moonHeight } from './moonPlan';

/** Bottom of the visible rock wall where it meets the turned walnut rim. */
const EDGE_BOTTOM = -0.42;

/** Builds the round lunar surface with craters, low rolling hills, and a strictly flat drop lane. */
export function buildMoonSurface(compact = false): BufferGeometry {
  const rings = compact ? 34 : 56;
  const segments = compact ? 84 : 144;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let ring = 0; ring <= rings; ring++) {
    const last = ring === rings;
    const r = last ? SOIL_RADIUS : (SOIL_RADIUS - 0.04) * (ring / (rings - 1));
    for (let s = 0; s <= segments; s++) {
      const a = (s / segments) * Math.PI * 2;
      const x = r * Math.cos(a);
      const z = r * Math.sin(a);
      const y = moonHeight(x, z) - (last ? 0.045 : 0);
      positions.push(x, y, z);
      uvs.push(x / (BASE_RADIUS * 2) + 0.5, z / (BASE_RADIUS * 2) + 0.5);

      if (ring < rings && s < segments) {
        const i = ring * (segments + 1) + s;
        const outer = i + segments + 1;
        if (ring > 0) indices.push(i, i + 1, outer);
        indices.push(i + 1, outer + 1, outer);
      }
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/** Builds the vertical cut wall of lunar rock and regolith around the rim edge. */
export function buildMoonEdge(compact = false): BufferGeometry {
  const segments = compact ? 84 : 144;
  const rows = 3;
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let s = 0; s <= segments; s++) {
    const a = (s / segments) * Math.PI * 2;
    const nx = Math.cos(a);
    const nz = Math.sin(a);
    const x = SOIL_RADIUS * nx;
    const z = SOIL_RADIUS * nz;
    const top = moonHeight(x, z) - 0.045;
    for (let row = 0; row <= rows; row++) {
      const v = row / rows;
      const y = EDGE_BOTTOM + (top - EDGE_BOTTOM) * v;
      positions.push(x, y, z);
      normals.push(nx, 0, nz);
      uvs.push((s / segments) * 3, v);
      if (s < segments && row < rows) {
        const i = s * (rows + 1) + row;
        const next = i + rows + 1;
        indices.push(i, i + 1, next, i + 1, next + 1, next);
      }
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  return geometry;
}

/**
 * Builds a single merged mesh for all astronaut boot prints:
 * compact, shoe-shaped recessed dark soles (rounded toe, pinched arch, distinct heel) with no light rim.
 */
export function buildBootPrints(): BufferGeometry {
  const prints = moonBootPrints();
  const positions: number[] = [];
  const normals: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  const soleLength = 0.135;
  const soleWidth = 0.058;
  const segs = 16;

  for (const p of prints) {
    const baseY = moonHeight(p.x, p.z) + 0.005;
    const cos = Math.cos(p.angle);
    const sin = Math.sin(p.angle);
    const baseIndex = positions.length / 3;

    // Centre of the pressed-in dark boot sole.
    positions.push(p.x, baseY + 0.001, p.z);
    normals.push(0, 1, 0);
    colors.push(0.24, 0.24, 0.23);

    // Shoe-shaped contour: wider forefoot, pinched arch waist, smaller rounded heel.
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const sa = Math.sin(a);
      const ca = Math.cos(a);
      const forefoot = sa > 0.1 ? 1.12 : 1.0;
      const archPinch = Math.exp(-(((sa + 0.12) / 0.34) ** 2)) * 0.28;
      const heel = sa < -0.35 ? 0.88 : 1.0;
      const widthShape = forefoot * heel - archPinch;

      const lx = ca * soleWidth * widthShape;
      const lz = sa * soleLength;
      const wx = p.x + lx * cos + lz * sin;
      const wz = p.z - lx * sin + lz * cos;
      const wy = moonHeight(wx, wz) + 0.007;
      // Soft darker outer bevel that blends into the grey dust without any bright rim.
      positions.push(wx, wy, wz);
      normals.push(0, 1, 0);
      colors.push(0.42, 0.42, 0.40);

      // Inner recessed tread bed (with subtle cross-rib darkening).
      const rib = 0.85 + 0.15 * Math.sin(sa * 16.0);
      const ix = p.x + lx * 0.72 * cos + lz * 0.78 * sin;
      const iz = p.z - lx * 0.72 * sin + lz * 0.78 * cos;
      const iy = moonHeight(ix, iz) + 0.002;
      positions.push(ix, iy, iz);
      normals.push(0, 1, 0);
      colors.push(0.22 * rib, 0.22 * rib, 0.21 * rib);
    }

    for (let i = 0; i < segs; i++) {
      const outerA = baseIndex + 1 + i * 2;
      const innerA = outerA + 1;
      const outerB = baseIndex + 1 + (i + 1) * 2;
      const innerB = outerB + 1;
      // Counter-clockwise winding as viewed from +y so normals face upward.
      indices.push(baseIndex, innerB, innerA);
      indices.push(innerA, innerB, outerB, innerA, outerB, outerA);
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/** Builds one gently faceted, hand-chipped lunar rock shape suitable for instancing. */
export function buildBoulderShape(seed = 42, detail = 1): BufferGeometry {
  const rng = createRandom(seed);
  const geometry = new IcosahedronGeometry(1, detail);
  const pos = geometry.getAttribute('position');

  // Displace vertices deterministically while keeping seams watertight by hashing rounded positions.
  const offsets = new Map<string, number>();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const key = `${Math.round(x * 100)},${Math.round(y * 100)},${Math.round(z * 100)}`;
    let scale = offsets.get(key);
    if (scale === undefined) {
      scale = 0.78 + rng() * 0.36;
      offsets.set(key, scale);
    }
    // Flatten the underside slightly so boulders sit snugly in the regolith.
    const yFlatten = y < -0.15 ? y * 0.55 : y;
    pos.setXYZ(i, x * scale, yFlatten * scale, z * scale);
  }
  geometry.computeVertexNormals();
  return geometry;
}
