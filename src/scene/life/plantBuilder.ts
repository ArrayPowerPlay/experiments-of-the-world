/**
 * Collects triangles for a plant and turns them into one geometry with position, normal, colour and `aSway`
 * (see windMaterial.ts). Also knows the two shapes trees are made of: tapered branches and clumps of leaves.
 */

import { BufferGeometry, Color, Float32BufferAttribute, IcosahedronGeometry, OctahedronGeometry, Vector3 } from 'three';
import { noise2 } from '../noise';

/** Phase value that marks a clump's core; the material paints fine flecks of leaf on it (see windMaterial.ts). */
export const CORE_PHASE = -1;

/** An ellipsoid of foliage: a dark core wrapped in many small leaves. */
export interface LeafClump {
  centre: Vector3;
  radii: Vector3;
}

/** How the leaves of a clump look. */
export interface LeafStyle {
  /** Number of leaves tried per clump; those hidden inside a neighbour are left out. */
  count: number;
  length: number;
  width: number;
  /** 0 = leaves point straight out of the clump, 1 = straight up. */
  upward: number;
  /** Pairs of thin needles instead of flat scales. */
  needles: boolean;
  /** Round core of 80 triangles instead of a plain one of 32, for large clumps. */
  fineCore: boolean;
  dark: Color;
  light: Color;
  /** Sunlit tips. */
  tip: Color;
}

/** Growing lists of vertex data. */
export class PlantBuilder {
  private readonly positions: number[] = [];
  private readonly normals: number[] = [];
  private readonly colors: number[] = [];
  private readonly sways: number[] = [];

  /** Number of triangles so far. */
  get triangles(): number {
    return this.positions.length / 9;
  }

  /** Adds one vertex; every three make a triangle. */
  vertex(p: Vector3, n: Vector3, c: Color, tremble = 0, phase = 0): void {
    this.positions.push(p.x, p.y, p.z);
    this.normals.push(n.x, n.y, n.z);
    this.colors.push(c.r, c.g, c.b);
    this.sways.push(tremble, phase);
  }

  /** Adds a tapered round branch through `points`, with a radius per point. `tint` picks a colour from (ring 0..1, angle). */
  branch(points: readonly Vector3[], radii: readonly number[], sides: number, tint: (v: number, a: number) => Color): void {
    const ring = (i: number, j: number): { p: Vector3; n: Vector3; c: Color } => {
      const at = points[i] ?? new Vector3();
      const axis = (points[i + 1] ?? at).clone().sub(points[i - 1] ?? at).normalize();
      const side = new Vector3(1, 0, 0).addScaledVector(axis, -axis.x).normalize();
      const other = axis.clone().cross(side);
      const a = (j / sides) * Math.PI * 2;
      const n = side.multiplyScalar(Math.cos(a)).addScaledVector(other, Math.sin(a));
      return { p: at.clone().addScaledVector(n, radii[i] ?? 0), n, c: tint(i / (points.length - 1), (j % sides) / sides) };
    };
    for (let i = 0; i < points.length - 1; i++) {
      for (let j = 0; j < sides; j++) {
        const [a, b, c, d] = [ring(i, j), ring(i + 1, j), ring(i + 1, j + 1), ring(i, j + 1)];
        for (const v of [a, b, c, a, c, d]) this.vertex(v.p, v.n, v.c);
      }
    }
  }

  /** Adds all clumps of a tree. `middle(p)` gives the point the light seems to spread from, for soft overall shading. */
  foliage(clumps: readonly LeafClump[], style: LeafStyle, middle: (p: Vector3) => Vector3, random: () => number): void {
    const inside = (p: Vector3, skip: LeafClump): boolean =>
      clumps.some((c) => c !== skip && p.clone().sub(c.centre).divide(c.radii).lengthSq() < 0.8);
    /** Normal shared by leaf and core: part clump, part whole tree. */
    const softNormal = (p: Vector3, clumpNormal: Vector3): Vector3 =>
      p.clone().sub(middle(p)).normalize().multiplyScalar(0.55).add(clumpNormal).normalize();

    const core = style.fineCore ? new IcosahedronGeometry(1, 1) : new OctahedronGeometry(1, 1);
    const corePositions = core.getAttribute('position');
    for (const clump of clumps) {
      for (let i = 0; i < corePositions.count; i++) {
        const unit = new Vector3().fromBufferAttribute(corePositions, i);
        const p = unit.clone().multiply(clump.radii).multiplyScalar(0.8).add(clump.centre);
        const n = unit.clone().divide(clump.radii).normalize();
        // Blotches of light and dark keep the core from looking like a smooth egg where it shows between leaves.
        const blotch = noise2(p.x * 9 + p.y * 5 + 50, p.z * 9 - p.y * 7 + 50);
        this.vertex(p, softNormal(p, n), style.dark.clone().multiplyScalar(0.7 + 0.6 * blotch), 0, CORE_PHASE);
      }
      for (let i = 0; i < style.count; i++) {
        const y = 1 - 2 * ((i + 0.5) / style.count);
        const a = i * 2.39996 + random() * 0.8;
        const r = Math.sqrt(1 - y * y);
        const unit = new Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
        const root = unit.clone().multiply(clump.radii).multiplyScalar(0.84 + 0.18 * random()).add(clump.centre);
        const outward = root.clone().sub(middle(root)).normalize();
        if (inside(root, clump) || outward.dot(unit) < -0.35) continue;
        this.leaf(root, softNormal(root, unit.clone().divide(clump.radii).normalize()), unit, style, random);
      }
    }
    core.dispose();
  }

  /** Adds one leaf of two triangles: a folded pointed scale, or a pair of thin needles. */
  private leaf(root: Vector3, normal: Vector3, out: Vector3, style: LeafStyle, random: () => number): void {
    // The leaf lies half flat on the clump, like a shingle, so its broad side is seen from outside.
    const jitter = (): number => random() * 2 - 1;
    const sideways = new Vector3(jitter(), jitter(), jitter()).cross(out).normalize();
    const along = sideways
      .multiplyScalar(1 - style.upward)
      .addScaledVector(out, 0.55 * random() + 0.2)
      .add(new Vector3(0, style.upward * 1.2, 0))
      .normalize();
    const length = style.length * (0.7 + 0.6 * random());
    const across = along
      .clone()
      .cross(new Vector3(jitter(), jitter(), jitter()).multiplyScalar(0.5).add(out))
      .normalize()
      .multiplyScalar(style.width * (0.7 + 0.6 * random()));
    // Undersides are darker: less sky reaches them.
    const sky = 0.5 + 0.5 * normal.y;
    const tone = Math.min(1, Math.max(0, 0.15 + 0.65 * sky + (random() - 0.5) * 0.5));
    const body = style.dark.clone().lerp(style.light, tone);
    const end = body.clone().lerp(style.tip, 0.25 + 0.45 * tone);
    const base = body.clone().multiplyScalar(0.62);
    const phase = random() * Math.PI * 2;
    if (style.needles) {
      for (const turn of [-1, 1]) {
        const tip = root.clone().addScaledVector(along, length).addScaledVector(across, turn * 5);
        this.vertex(root.clone().sub(across), normal, base, 0.1, phase);
        this.vertex(root.clone().add(across), normal, base, 0.1, phase);
        this.vertex(tip, normal, end, 1, phase);
      }
      return;
    }
    const middle = root.clone().addScaledVector(along, length * 0.45).addScaledVector(out, length * 0.08);
    const tip = root.clone().addScaledVector(along, length);
    for (const edge of [middle.clone().add(across), middle.clone().sub(across)]) {
      this.vertex(root, normal, base, 0.2, phase);
      this.vertex(edge, normal, body, 0.7, phase);
      this.vertex(tip, normal, end, 1, phase);
    }
  }

  /** Builds the finished geometry. */
  build(): BufferGeometry {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('normal', new Float32BufferAttribute(this.normals, 3));
    geometry.setAttribute('color', new Float32BufferAttribute(this.colors, 3));
    geometry.setAttribute('aSway', new Float32BufferAttribute(this.sways, 2));
    return geometry;
  }
}
