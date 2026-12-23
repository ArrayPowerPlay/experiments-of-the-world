/** A rope as a bendable tube: the chain of points may change every frame, the buffers are allocated once. */
import { BufferAttribute, BufferGeometry, DynamicDrawUsage } from 'three';
import { ROPE_PITCH } from './rigMaterials';
import { ROPE_POINTS, ROPE_RADIUS } from './ropeMotion';

/** Corners of the tube's cross-section. */
const SIDES = 10;

/** Dynamic tube along ROPE_POINTS points. */
export class RopeGeometry extends BufferGeometry {
  /** Chain of points (x, y, z, x, ...). Write into it, then call `update`. */
  readonly points = new Float32Array(ROPE_POINTS * 3);
  private readonly places = new Float32Array(ROPE_POINTS * (SIDES + 1) * 3);
  private readonly normals = new Float32Array(ROPE_POINTS * (SIDES + 1) * 3);
  private readonly uvs = new Float32Array(ROPE_POINTS * (SIDES + 1) * 2);
  private readonly radius: number;

  /** Creates a rope of the given half thickness. */
  constructor(radius = ROPE_RADIUS) {
    super();
    this.radius = radius;
    this.setAttribute('position', new BufferAttribute(this.places, 3).setUsage(DynamicDrawUsage));
    this.setAttribute('normal', new BufferAttribute(this.normals, 3).setUsage(DynamicDrawUsage));
    this.setAttribute('uv', new BufferAttribute(this.uvs, 2).setUsage(DynamicDrawUsage));
    const index: number[] = [];
    for (let ring = 0; ring < ROPE_POINTS - 1; ring++) {
      for (let side = 0; side < SIDES; side++) {
        const a = ring * (SIDES + 1) + side;
        const b = a + SIDES + 1;
        index.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
    this.setIndex(index);
  }

  /** Straight rope between two points of the plane z = `z`. */
  setLine(x0: number, y0: number, x1: number, y1: number, z: number): void {
    for (let i = 0; i < ROPE_POINTS; i++) {
      const u = i / (ROPE_POINTS - 1);
      this.points[i * 3] = x0 + (x1 - x0) * u;
      this.points[i * 3 + 1] = y0 + (y1 - y0) * u;
      this.points[i * 3 + 2] = z;
    }
  }

  /**
   * Rebuilds the tube around `points`. `offset` = rope length before the first point; it keeps the strands in place
   * when a rope is cut in two, and makes them travel when the rope runs over a pulley.
   */
  update(offset = 0): void {
    const { points, places, normals, uvs, radius } = this;
    // The reference direction is carried along the rope, so the tube never twists by itself.
    let nx = 0;
    let ny = 0;
    let nz = 1;
    let travelled = offset;
    for (let i = 0; i < ROPE_POINTS; i++) {
      const p = i * 3;
      const from = Math.max(0, i - 1) * 3;
      const to = Math.min(ROPE_POINTS - 1, i + 1) * 3;
      let tx = points[to]! - points[from]!;
      let ty = points[to + 1]! - points[from + 1]!;
      let tz = points[to + 2]! - points[from + 2]!;
      const tangent = Math.hypot(tx, ty, tz) || 1;
      tx /= tangent;
      ty /= tangent;
      tz /= tangent;
      const lean = nx * tx + ny * ty + nz * tz;
      nx -= lean * tx;
      ny -= lean * ty;
      nz -= lean * tz;
      const size = Math.hypot(nx, ny, nz) || 1;
      nx /= size;
      ny /= size;
      nz /= size;
      const bx = ty * nz - tz * ny;
      const by = tz * nx - tx * nz;
      const bz = tx * ny - ty * nx;
      if (i > 0) travelled += Math.hypot(points[p]! - points[p - 3]!, points[p + 1]! - points[p - 2]!, points[p + 2]! - points[p - 1]!);
      for (let side = 0; side <= SIDES; side++) {
        const angle = (side / SIDES) * Math.PI * 2;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const vertex = i * (SIDES + 1) + side;
        const v = vertex * 3;
        normals[v] = nx * cos + bx * sin;
        normals[v + 1] = ny * cos + by * sin;
        normals[v + 2] = nz * cos + bz * sin;
        places[v] = points[p]! + normals[v] * radius;
        places[v + 1] = points[p + 1]! + normals[v + 1]! * radius;
        places[v + 2] = points[p + 2]! + normals[v + 2]! * radius;
        uvs[vertex * 2] = side / SIDES;
        uvs[vertex * 2 + 1] = travelled / ROPE_PITCH;
      }
    }
    this.getAttribute('position').needsUpdate = true;
    this.getAttribute('normal').needsUpdate = true;
    this.getAttribute('uv').needsUpdate = true;
  }
}
