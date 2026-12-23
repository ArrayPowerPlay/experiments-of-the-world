/**
 * Feather: every barb is a real, thin ribbon, so the edge is truly frayed, splits are real gaps and the sun shines through.
 *
 * Size convention: a feather lies almost flat, so its own height is much less than two displayRadius. Its LOWEST point is at
 * y = -displayRadius like every other object (that is what "height above the ground" means), and the rope still ends at
 * y = +displayRadius. The space between is bridged by the two threads of its tie. Length = FEATHER_LENGTH_RATIO x displayRadius.
 */
import { BufferAttribute, Color, DoubleSide, MeshStandardMaterial, Vector3, type BufferGeometry } from 'three';
import { makeThin, type ObjectParts } from './materials';
import { hash, mix, noise, smooth } from './noise';
import { indexed, merged, painted, verticalRange, wrappedGrid } from './shapes';
import type { Steps } from './steps';

/** Length of the feather divided by displayRadius. */
export const FEATHER_LENGTH_RATIO = 2.9;
/** Turned towards the visitor by this much (radians), otherwise it would be seen as a thin line. */
const ROLL = 0.8;
/** Shaft share without any barbs (the quill), and where the down ends and the tidy vane begins. */
const QUILL_END = 0.15;
const DOWN_END = 0.27;
const BARBS = 165;
const DOWN_STRANDS = 150;
/** Places along the shaft where the vane has come apart, for the near (-1) and far (+1) side. */
const SPLITS: Record<-1 | 1, readonly number[]> = { [-1]: [0.63], 1: [0.42, 0.74] };

const CREAM = new Color('#d8bf97');
const BAR = new Color('#4a2b13');
const TIP = new Color('#331c0c');
const DOWN = new Color('#efe5d3');
const SHAFT = '#b8935a';

/** Point of the shaft at share s (0 quill end, 1 tip), for a feather of length 1: a shallow boat with a sideways sweep. */
function shaftPoint(s: number, out: Vector3): Vector3 {
  const c = s - 0.46;
  return out.set(s - 0.5, 0.42 * c * c + 0.12 * c * c * c, 0.09 * s * s - 0.04 * s);
}

/** Half width of the vane at share s; the far side (+1) is broader, as in a wing feather. */
function vaneWidth(s: number, side: -1 | 1): number {
  const rise = smooth(QUILL_END - 0.03, 0.5, s), fall = Math.sqrt(Math.max(0, 1 - Math.max(0, (s - 0.6) / 0.4) ** 1.9));
  return (side === 1 ? 0.142 : 0.088) * (0.45 + 0.55 * rise) * fall;
}

/** Height of the vane above the shaft line at sideways distance t: it arches down towards both edges. */
function camber(t: number): number {
  return 0.001 - 1.5 * t * t;
}

/** Colour of the vane at share s and sideways distance t: cream with brown bars and a dark tip. */
function vaneColour(s: number, t: number, out: Color): Color {
  const wave = Math.sin((s + Math.abs(t) * 0.55) * 52 + 1.6 * noise(s * 9, t * 14, 2));
  const bars = smooth(-0.15, 0.55, wave) * smooth(0.3, 0.46, s) * (0.6 + 0.4 * smooth(0.02, 0.08, Math.abs(t)));
  out.copy(CREAM).lerp(BAR, 0.82 * bars);
  out.lerp(TIP, 0.85 * smooth(0.86, 0.95, s + 0.3 * Math.abs(t)));
  return out.lerp(DOWN, smooth(0.34, 0.24, s));
}

/** Collects ribbons (one per barb) into a single geometry. */
class RibbonBuilder {
  private readonly positions: number[] = [];
  private readonly normals: number[] = [];
  private readonly uvs: number[] = [];
  private readonly colours: number[] = [];
  private readonly indices: number[] = [];

  /** Adds one ribbon through `points`; `width` and `colour` are asked for each point (q = 0 at the root, 1 at the end). */
  add(points: readonly Vector3[], up: Vector3, width: (q: number) => number, colour: (q: number) => Color): void {
    const start = this.positions.length / 3;
    const along = new Vector3(), across = new Vector3(), n = new Vector3();
    points.forEach((p, i) => {
      const q = i / (points.length - 1);
      along.copy(points[Math.min(points.length - 1, i + 1)] ?? p).sub(points[Math.max(0, i - 1)] ?? p).normalize();
      across.crossVectors(up, along).normalize();
      n.crossVectors(along, across).normalize();
      const half = width(q) / 2, c = colour(q);
      for (const side of [-1, 1]) {
        this.positions.push(p.x + across.x * half * side, p.y + across.y * half * side, p.z + across.z * half * side);
        this.normals.push(n.x, n.y, n.z);
        this.uvs.push(q, side / 2 + 0.5);
        this.colours.push(c.r, c.g, c.b);
      }
      if (i > 0) {
        const k = start + i * 2;
        this.indices.push(k - 2, k - 1, k + 1, k - 2, k + 1, k);
      }
    });
  }

  /** Returns everything added so far as one geometry with vertex colours. */
  build(): BufferGeometry {
    const geometry = indexed(this.positions, this.normals, this.uvs, this.indices);
    geometry.setAttribute('color', new BufferAttribute(new Float32Array(this.colours), 3));
    return geometry;
  }
}

/** How far a barb at share s leans away from the nearest split (negative = towards the quill). */
function splitLean(s: number, side: -1 | 1): number {
  let lean = 0;
  for (const split of SPLITS[side]) lean += Math.sign(s - split) * 0.016 * Math.exp(-Math.abs(s - split) / 0.022);
  return lean;
}

/** Sideways length at which a barb that starts at share s and leans by `slope` meets the outline of the vane. */
function barbReach(s: number, slope: number, side: -1 | 1): number {
  let inside = 0, outside = 0.2;
  for (let k = 0; k < 14; k += 1) {
    const middle = (inside + outside) / 2;
    if (middle < vaneWidth(Math.min(1, s + middle * slope), side)) inside = middle; else outside = middle;
  }
  return inside;
}

/** Adds the tidy barbs of the vane on one side, pausing after each. */
function* addVane(ribbons: RibbonBuilder, side: -1 | 1): Steps<void> {
  const root = new Vector3(), up = new Vector3(), colour = new Color();
  const spacing = (0.99 - DOWN_END) / BARBS;
  for (let i = 0; i < BARBS; i += 1) {
    const s = DOWN_END + (i + 0.5) * spacing;
    const random = hash(i, side + 5);
    // Barbs leave the shaft at about 45 degrees and lie flatter near the tip.
    const slope = mix(1.05, 3.2, smooth(0.62, 1, s));
    const reach = Math.max(0.004, barbReach(s, slope, side) * (0.95 + 0.07 * random));
    const lean = splitLean(s, side);
    const points = Array.from({ length: 7 }, (_, k) => {
      const q = k / 6, t = q * reach;
      const sq = s + t * slope * (0.62 + 0.38 * q) + lean * q * q;
      shaftPoint(sq, root);
      return new Vector3(root.x, root.y + camber(t) + 0.0012 * (random - 0.5), root.z + side * t);
    });
    // Every barb is tilted a little, like a roof tile: this gives the fine silky lines.
    up.set(0.16 + 0.1 * (random - 0.5), 1, 0);
    const wide = spacing * 1.35 / Math.hypot(1, slope) * 1.25;
    ribbons.add(points, up, (q) => wide * (q > 0.99 ? 0.35 : 1.08 - 0.2 * q),
      (q) => vaneColour(s + q * reach * slope * (0.62 + 0.38 * q), q * reach, colour).multiplyScalar(0.93 + 0.12 * random));
    yield;
  }
}

/** Adds loose, curly down near the quill, pausing after each strand. */
function* addDown(ribbons: RibbonBuilder): Steps<void> {
  const root = new Vector3(), up = new Vector3(0, 1, 0), colour = new Color();
  for (let i = 0; i < DOWN_STRANDS * 2; i += 1) {
    const side = i % 2 === 0 ? 1 : -1;
    const a = hash(i, 1), b = hash(i, 2), c = hash(i, 3), d = hash(i, 4);
    const s = mix(QUILL_END - 0.02, DOWN_END + 0.05, Math.sqrt(a));
    const length = (side === 1 ? 0.125 : 0.095) * (0.45 + 0.6 * b) * smooth(QUILL_END - 0.06, QUILL_END + 0.07, s);
    shaftPoint(s, root);
    const start = root.clone();
    const points = Array.from({ length: 8 }, (_, k) => {
      const q = k / 7;
      const curl = Math.sin(q * (3 + 4 * c) + d * 6) * 0.016 * q;
      return new Vector3(
        start.x + length * q * (0.15 + 0.75 * c) + curl,
        start.y + length * (0.55 * (d - 0.42) * q + 0.2 * Math.sin(q * 5 + c * 6) * q) ,
        start.z + side * length * q * (0.95 - 0.25 * q) + curl * 0.6,
      );
    });
    ribbons.add(points, up, (q) => 0.003 * (1 - 0.6 * q), () => colour.copy(DOWN).multiplyScalar(0.9 + 0.1 * b));
    yield;
  }
}

/** The shaft: a tapering rod, thick and bare at the quill, hair-thin at the tip. */
function buildShaft(columns: number, rows: number): BufferGeometry {
  const centre = new Vector3();
  return painted(wrappedGrid(columns, rows, (u, v, out) => {
    const s = 0.985 * v, turn = 2 * Math.PI * u;
    const end = v <= 0 || v >= 1 ? 0 : 1;
    const thick = end * mix(0.0125, 0.0022, Math.min(1, s * 1.08) ** 0.75) * smooth(-0.02, 0.03, s);
    shaftPoint(s, centre);
    out.set(centre.x, centre.y + Math.cos(turn) * thick, centre.z + Math.sin(turn) * thick);
  }), SHAFT);
}

/** One smooth sheet in the outline of the vane: the light after-image version, with the same colours. */
function buildSheet(): BufferGeometry {
  const rows = 40, columns = 6;
  const positions: number[] = [], uvs: number[] = [], colours: number[] = [], indices: number[] = [];
  const p = new Vector3(), colour = new Color(), shaft = new Color(SHAFT);
  for (let i = 0; i <= rows; i += 1) {
    const s = i / rows;
    shaftPoint(s, p);
    for (let j = 0; j <= columns; j += 1) {
      const f = (j / columns) * 2 - 1, side = f < 0 ? -1 : 1;
      const t = Math.max(0.006, s < QUILL_END ? 0 : vaneWidth(s, side)) * Math.abs(f);
      positions.push(p.x, p.y + camber(t), p.z + side * t);
      uvs.push(s, j / columns);
      if (s < QUILL_END || j === columns / 2) colour.copy(shaft); else vaneColour(s, t, colour);
      colours.push(colour.r, colour.g, colour.b);
      if (i < rows && j < columns) {
        const k = i * (columns + 1) + j;
        indices.push(k, k + 1, k + columns + 2, k, k + columns + 2, k + columns + 1);
      }
    }
  }
  const sheet = indexed(positions, new Array<number>(positions.length).fill(0), uvs, indices);
  sheet.setAttribute('color', new BufferAttribute(new Float32Array(colours), 3));
  sheet.computeVertexNormals();
  return sheet;
}

/** Turns a feather of length 1 towards the visitor, scales it and sets its lowest point to y = -radius. */
function pose(geometry: BufferGeometry, radius: number): BufferGeometry {
  const scale = FEATHER_LENGTH_RATIO * radius;
  geometry.rotateX(ROLL).rotateZ(0.05).scale(scale, scale, scale);
  geometry.translate(0, -radius - verticalRange([geometry]).min, 0);
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

/** Two points on the shaft (in the object's own space) where the threads of the tie are fastened. */
export function featherTiePoints(solid: BufferGeometry): [Vector3, Vector3] {
  // The shaft is the first piece of the merged geometry, so its rings are at known places.
  const position = solid.getAttribute('position');
  const at = (share: number): Vector3 => new Vector3().fromBufferAttribute(position, Math.round(share * SHAFT_ROWS) * (SHAFT_COLUMNS + 1) + SHAFT_COLUMNS / 2);
  return [at(0.24), at(0.7)];
}
const SHAFT_COLUMNS = 8;
const SHAFT_ROWS = 40;

/** Builds the feather; see the size convention at the top of this file. */
export function* buildFeather(radius: number): Steps<ObjectParts> {
  const ribbons = new RibbonBuilder();
  yield* addVane(ribbons, -1);
  yield* addVane(ribbons, 1);
  yield* addDown(ribbons);
  const shaft = buildShaft(SHAFT_COLUMNS, SHAFT_ROWS);
  yield;
  const barbs = ribbons.build();
  yield;
  const whole = merged([shaft, barbs]);
  yield;
  const geometry = pose(whole, radius);
  yield;
  const material = makeThin(new MeshStandardMaterial({ vertexColors: true, side: DoubleSide, roughness: 0.66 }), { through: 0.95, edge: 0 });
  return {
    solid: [{ geometry, material }],
    ghost: [{ geometry: pose(buildSheet(), radius), look: { vertexColors: true, twoSided: true } }],
    flat: true,
  };
}
