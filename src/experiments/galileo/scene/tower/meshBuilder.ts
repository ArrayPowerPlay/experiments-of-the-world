/**
 * A small helper to model stone parts in code. A part is described in its own simple space (for example "along the wall,
 * up, outwards"), then every point is placed in 3D, coloured and given texture coordinates in one go.
 * Edges sharper than the crease angle stay crisp, all others are shaded round.
 */
import { BufferAttribute, BufferGeometry, Color, Vector3 } from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** A point in a part's own space, or in 3D. */
export type Point = readonly [number, number, number];

/** How the points of a part become a mesh. All functions receive the point in the part's own space. */
export interface BuilderOptions {
  /** Moves a point into 3D. */
  readonly place: (p: Point) => Point;
  /** Texture coordinates; by default the first two coordinates. */
  readonly uv?: (p: Point) => readonly [number, number];
  /** Baked light 0..1 (dirt and soft shadow in corners); by default 1. */
  readonly shade?: (p: Point) => number;
}

/** Collects quads and turns them into one geometry with position, normal, uv and colour. */
export class MeshBuilder {
  private readonly positions: number[] = [];
  private readonly uvs: number[] = [];
  private readonly colors: number[] = [];
  private readonly tone = new Color();

  /** @param options how to place, texture and shade each point */
  constructor(private readonly options: BuilderOptions) {}

  /** Adds a triangle, unless its corners fall together so that it has no area. */
  private triangle(corners: readonly [Point, Point, Point]): void {
    const [a, b, c] = corners.map((p) => new Vector3(...this.options.place(p))) as [Vector3, Vector3, Vector3];
    const area = new Vector3().subVectors(b, a).cross(new Vector3().subVectors(c, a)).length();
    if (area < 1e-9) return;
    [a, b, c].forEach((placed, i) => {
      const p = corners[i]!;
      this.positions.push(placed.x, placed.y, placed.z);
      const [u, v] = this.options.uv?.(p) ?? [p[0], p[1]];
      this.uvs.push(u, v);
      // Dark corners turn slightly warmer, like light bounced off sunlit stone.
      const light = this.options.shade?.(p) ?? 1;
      this.colors.push(this.tone.r * light, this.tone.g * light ** 1.06, this.tone.b * light ** 1.16);
    });
  }

  /** Adds a four-sided face; corners go counter-clockwise seen from outside. Two equal corners make a triangle. */
  quad(a: Point, b: Point, c: Point, d: Point, color: string): void {
    this.tone.set(color);
    this.triangle([a, b, c]);
    this.triangle([a, c, d]);
  }

  /** Stretches a skin over rows of points (all of equal length). `color` gets the row and the step along the row. */
  skin(rows: readonly (readonly Point[])[], color: (row: number, step: number) => string): void {
    for (let r = 0; r + 1 < rows.length; r++) {
      const near = rows[r]!;
      const far = rows[r + 1]!;
      for (let i = 0; i + 1 < near.length; i++) this.quad(near[i]!, near[i + 1]!, far[i + 1]!, far[i]!, color(r, i));
    }
  }

  /**
   * Finishes the geometry (without an index).
   * @param creaseAngle edges bent more than this many radians stay sharp
   */
  build(creaseAngle = 0.6): BufferGeometry {
    const flat = new BufferGeometry();
    flat.setAttribute('position', new BufferAttribute(new Float32Array(this.positions), 3));
    flat.setAttribute('uv', new BufferAttribute(new Float32Array(this.uvs), 2));
    flat.setAttribute('color', new BufferAttribute(new Float32Array(this.colors), 3));
    const creased = toCreasedNormals(flat, creaseAngle);
    if (creased !== flat) flat.dispose();
    return creased;
  }
}

/** Places (angle, height, distance from the axis) in 3D: angle 0 is +z, growing towards +x. */
export function placeRound([angle, y, radius]: Point): Point {
  return [radius * Math.sin(angle), y, radius * Math.cos(angle)];
}

/** Places (along the wall, height, outwards) on a round wall of the given radius. */
export function placeOnWall(wallRadius: number): (p: Point) => Point {
  return ([x, y, out]) => placeRound([x / wallRadius, y, wallRadius + out]);
}
