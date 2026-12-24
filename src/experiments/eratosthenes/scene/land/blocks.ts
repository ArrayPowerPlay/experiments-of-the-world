/**
 * Small building blocks for model houses: boxes with worn edges, drums, cones and domes, each with its own tone and its own part of
 * the texture, darker at the foot where dirt gathers. Everything that is added becomes one mesh, so a whole city is one draw call.
 */
import {
  BoxGeometry, BufferGeometry, Color, ConeGeometry, CylinderGeometry, Float32BufferAttribute, IcosahedronGeometry, Matrix4,
  SphereGeometry, Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createRandom } from '../../../../scene/random';

/** How one block looks and stands. */
export interface BlockStyle {
  color: string;
  /** Radius of the worn edges of a box, scene units; 0 = sharp and cheap. */
  bevel?: number;
  /** Turn around the vertical axis, radians. */
  turn?: number;
  /** Lean around the z axis, radians. */
  lean?: number;
  /** How much narrower the top is than the foot, 0..1. */
  taper?: number;
  /** Difference in tone between blocks, 0..1. */
  vary?: number;
  /** How much darker the foot is, 0..1. */
  foot?: number;
  /** Leaves out the underside, for slabs whose lower side nobody can see. */
  open?: boolean;
}

/** Collects blocks. `x`, `z` are the middle of a block, `y` is its underside. */
export class BlockBuilder {
  private readonly parts: BufferGeometry[] = [];
  private readonly random: () => number;
  private readonly textureSize: number;

  /** `textureSize` = side of the square, in scene units, that one repeat of the texture covers. */
  constructor(seed: number, textureSize: number) {
    this.random = createRandom(seed);
    this.textureSize = textureSize;
  }

  /** Next random number 0..1, for the builders of the cities. */
  next(): number {
    return this.random();
  }

  /** Box with a size along x, y, z. */
  box(x: number, y: number, z: number, width: number, height: number, depth: number, style: BlockStyle): this {
    const bevel = Math.min(style.bevel ?? 0.012, width / 2.2, height / 2.2, depth / 2.2);
    const shape = bevel > 0 ? new RoundedBoxGeometry(width, height, depth, 1, bevel) : new BoxGeometry(width, height, depth);
    return this.add(style.open ? withoutUnderside(shape, bevel - height / 2 + 1e-5) : shape, x, y, z, height, style);
  }

  /** Upright drum or column; `topRadius` may differ. */
  drum(x: number, y: number, z: number, radius: number, height: number, style: BlockStyle, topRadius = radius, sides = 14): this {
    return this.add(new CylinderGeometry(topRadius, radius, height, sides), x, y, z, height, style);
  }

  /** Cone or, with 4 sides, a pointed roof. */
  cone(x: number, y: number, z: number, radius: number, height: number, style: BlockStyle, sides = 14): this {
    return this.add(new ConeGeometry(radius, height, sides), x, y, z, height, style);
  }

  /** Upper part of a ball: 1 = whole ball, 0.5 = dome. */
  dome(x: number, y: number, z: number, radius: number, share: number, style: BlockStyle): this {
    const shape = new SphereGeometry(radius, 16, 10, 0, Math.PI * 2, 0, Math.PI * share);
    const height = radius * (1 - Math.cos(Math.PI * share));
    shape.translate(0, height / 2 - radius, 0);
    return this.add(shape, x, y, z, height, style);
  }

  /** Rounded boulder, a little different every time. */
  boulder(x: number, y: number, z: number, width: number, height: number, depth: number, style: BlockStyle): this {
    const shape = new IcosahedronGeometry(0.5, 2);
    const position = shape.getAttribute('position');
    const p = new Vector3();
    const [a, b, c] = [this.random() * 9, this.random() * 9, this.random() * 9];
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i);
      const bump = 1 + 0.16 * Math.sin(p.x * 7 + a) * Math.sin(p.y * 6 + b) + 0.12 * Math.sin(p.z * 8 + c + p.x * 3);
      position.setXYZ(i, p.x * bump * width, p.y * bump * height, p.z * bump * depth);
    }
    shape.computeVertexNormals();
    // Icosahedra carry one normal per face; the direction from the middle gives a smooth stone.
    const normal = shape.getAttribute('normal');
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i).divide(new Vector3(width * width, height * height, depth * depth)).normalize();
      normal.setXYZ(i, p.x, p.y, p.z);
    }
    return this.add(shape, x, y, z, height, style);
  }

  /** Any closed outline in x and y (counter-clockwise), pulled out along z. */
  prism(x: number, y: number, z: number, outline: readonly (readonly [number, number])[], depth: number, style: BlockStyle): this {
    const positions: number[] = [];
    const height = Math.max(...outline.map((p) => p[1]));
    /** Adds one triangle; heights are measured from the middle, as in the other shapes. */
    const face = (...points: readonly (readonly [number, number, number])[]): void => {
      for (const [px, py, pz] of points) positions.push(px, py - height / 2, pz);
    };
    const first = outline[0] ?? [0, 0];
    outline.forEach((a, i) => {
      const b = outline[(i + 1) % outline.length] ?? first;
      const [f, k] = [depth / 2, -depth / 2];
      face([a[0], a[1], f], [a[0], a[1], k], [b[0], b[1], k]);
      face([a[0], a[1], f], [b[0], b[1], k], [b[0], b[1], f]);
      if (i === 0 || i === outline.length - 1) return;
      face([first[0], first[1], f], [a[0], a[1], f], [b[0], b[1], f]);
      face([first[0], first[1], k], [b[0], b[1], k], [a[0], a[1], k]);
    });
    const shape = new BufferGeometry();
    shape.setAttribute('position', new Float32BufferAttribute(positions, 3));
    shape.computeVertexNormals();
    return this.add(shape, x, y, z, height, style);
  }

  /** Gives a centred shape its tone, texture place and position. */
  private add(source: BufferGeometry, x: number, y: number, z: number, height: number, style: BlockStyle): this {
    const { color, turn = 0, lean = 0, taper = 0, vary = 0.1, foot = 0.22 } = style;
    const shape = source.index ? source.toNonIndexed() : source;
    if (shape !== source) source.dispose();
    const position = shape.getAttribute('position');
    const normal = shape.getAttribute('normal');
    const tone = new Color(color).multiplyScalar(1 - vary / 2 + vary * this.random());
    const [shiftU, shiftV] = [this.random(), this.random()];
    const uvs = new Float32Array(position.count * 2);
    const colors = new Float32Array(position.count * 3);
    for (let i = 0; i < position.count; i++) {
      const up = position.getY(i) / height + 0.5;
      const narrow = 1 - taper * up;
      position.setX(i, position.getX(i) * narrow);
      position.setZ(i, position.getZ(i) * narrow);
      const [px, py, pz] = [position.getX(i), position.getY(i), position.getZ(i)];
      const [nx, ny, nz] = [Math.abs(normal.getX(i)), Math.abs(normal.getY(i)), Math.abs(normal.getZ(i))];
      // The texture lies flat on the side a face looks to.
      const [u, v] = ny > nx && ny > nz ? [px, pz] : nx > nz ? [pz, py] : [px, py];
      uvs.set([u / this.textureSize + shiftU, v / this.textureSize + shiftV], i * 2);
      const shade = 1 - foot * (1 - Math.min(1, Math.max(0, up)));
      colors.set([tone.r * shade, tone.g * shade, tone.b * shade], i * 3);
    }
    shape.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
    shape.setAttribute('color', new Float32BufferAttribute(colors, 3));
    shape.applyMatrix4(new Matrix4().makeRotationZ(lean).premultiply(new Matrix4().makeRotationY(turn)));
    shape.translate(x, y + height / 2, z);
    this.parts.push(shape);
    return this;
  }

  /** The finished mesh; the builder is empty afterwards. */
  build(): BufferGeometry {
    const merged = mergeGeometries(this.parts);
    this.parts.forEach((part) => part.dispose());
    this.parts.length = 0;
    return merged;
  }
}

/** Copy of a shape without the triangles that lie completely below `level`; frees the original. */
function withoutUnderside(source: BufferGeometry, level: number): BufferGeometry {
  const shape = source.index ? source.toNonIndexed() : source;
  const [position, normal] = [shape.getAttribute('position'), shape.getAttribute('normal')];
  const [positions, normals]: [number[], number[]] = [[], []];
  for (let i = 0; i < position.count; i += 3) {
    if (Math.max(position.getY(i), position.getY(i + 1), position.getY(i + 2)) < level) continue;
    for (let k = i; k < i + 3; k++) {
      positions.push(position.getX(k), position.getY(k), position.getZ(k));
      normals.push(normal.getX(k), normal.getY(k), normal.getZ(k));
    }
  }
  const open = new BufferGeometry();
  open.setAttribute('position', new Float32BufferAttribute(positions, 3));
  open.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  source.dispose();
  if (shape !== source) shape.dispose();
  return open;
}
