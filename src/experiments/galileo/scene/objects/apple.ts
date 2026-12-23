/**
 * Apple: a real apple outline (broad shoulders, narrower five-lobed base, a hollow at both ends), red streaks over yellow,
 * pale freckles, waxy skin, a woody stem, one leaf and the dried flower at the bottom.
 */
import { BufferAttribute, Color, DoubleSide, MeshPhysicalMaterial, MeshStandardMaterial, Vector3, type BufferGeometry } from 'three';
import { PALETTE } from '../../../../scene/look';
import { makeThin, type ObjectParts } from './materials';
import { clamp01, fbm, mix, noise, scatter, smooth, type ScatterHit } from './noise';
import { ballDirection, fitHeight, indexed, merged, painted, wrappedGrid, wrappedGridSteps } from './shapes';
import type { Steps } from './steps';
import { paintBall, rgb, setColour, shade, tint, type Paint } from './surface';

const YELLOW = rgb('#e6b63c');
const GREEN = rgb('#a9ac45');
const RED = rgb('#a31d12');
const DEEP_RED = rgb('#74090c');
const FRECKLE = rgb('#ecd08a');
const RUSSET = rgb('#8a6233');
const STEM = '#5d4127';
const hit: ScatterHit = { distance: 0, second: 0, id: 0 };

/** Surface point of the fruit for a direction from its middle; widest radius about 1. */
function fruitPoint(u: number, v: number, dir: Vector3, out: Vector3): void {
  ballDirection(u, v, dir);
  const top = Math.PI * (1 - v), bottom = Math.PI * v, turn = 2 * Math.PI * u;
  const lobes = Math.cos(5 * turn + 0.6);
  const low = smooth(1.7, 0.35, bottom);
  // The base is fuller than a ball, otherwise the apple looks like a top.
  const wide = (1 + 0.075 * dir.y) * (1 + 0.13 * Math.exp(-(((bottom - 0.75) / 0.42) ** 2))) + 0.022 * lobes * (0.35 + low);
  // A slightly lopsided fruit looks grown, not turned on a lathe.
  const lean = 0.035 * Math.sin(turn + 1.1) * smooth(-0.6, 0.9, dir.y);
  const y = 0.9 * dir.y + lean - 0.33 * Math.exp(-((top / 0.36) ** 2)) + 0.2 * Math.exp(-((bottom / 0.3) ** 2))
    - 0.035 * lobes * Math.exp(-(((bottom - 0.55) / 0.28) ** 2));
  out.set(dir.x * wide, y, dir.z * wide);
}

/** Paints apple skin for one direction. */
function paintSkin(x: number, y: number, z: number, out: Paint): void {
  const ring = Math.max(0.05, Math.hypot(x, z));
  const ax = x / ring, az = z / ring;
  // Streaks run from stem to base: fine detail round the fruit, long and wavy up and down.
  const streak = 0.45 * noise(ax * 11, y * 1.4, az * 11) + 0.35 * noise(ax * 27 + 5, y * 2.2, az * 27) + 0.2 * noise(ax * 58, y * 3, az * 58 + 9);
  // One cheek had more sun than the other.
  const cheek = 0.55 + 0.36 * (0.75 * x + 0.35 * y + 0.35 * z) + 0.5 * (fbm(x * 1.7, y * 1.7 + 3, z * 1.7, 3) - 0.5);
  const red = smooth(0.26, 0.72, cheek + 0.75 * (streak - 0.5));
  setColour(out, YELLOW);
  tint(out, GREEN, 0.6 * smooth(0.62, 0.95, Math.abs(y + 0.05)));
  tint(out, RED, 0.94 * red);
  tint(out, DEEP_RED, 0.8 * red * smooth(0.5, 0.72, streak) * smooth(0.4, 0.8, cheek));
  shade(out, 0.94 + 0.12 * fbm(x * 6, y * 6, z * 6, 2));
  out.roughness = 0.42;
  out.height = 0.004 * fbm(x * 5, y * 5, z * 5, 2);
  scatter(x * 13, y * 13, z * 13, hit);
  const size = 0.06 + 0.13 * hit.id;
  const freckle = smooth(size, size * 0.4, hit.distance);
  tint(out, FRECKLE, 0.75 * freckle);
  out.height += 0.0015 * freckle;
  // Brown, rough skin in the stem hollow, reaching out in ragged rays; a darker spot at the base.
  const russet = smooth(0.4, 0.14, ring + 0.16 * (streak - 0.5)) * (y > 0 ? 1 : 0.55);
  tint(out, RUSSET, 0.8 * russet);
  out.roughness += 0.35 * russet;
}

/** Woody stem: a bent, slightly knobbly rod that is thicker at its cut top. Its top ends above the middle of the fruit. */
function buildStem(columns: number, rows: number): BufferGeometry {
  const from = 0.5, to = 1.16;
  return wrappedGrid(columns, rows, (u, v, out) => {
    const along = clamp01(v / 0.93);
    // Rounds the cut top off to a point in the last few rows.
    const closed = Math.sqrt(clamp01((1 - v) / 0.07));
    const thick = closed * (0.034 + 0.03 * smooth(0.72, 1, along) + 0.006 * noise(u * 6, along * 7, 1));
    const turn = 2 * Math.PI * u;
    out.set(0.09 * Math.sin(Math.PI * along) - Math.cos(turn) * thick, mix(from, to, along) + Math.sin(turn) * 0.012 * along, Math.sin(turn) * thick);
  });
}

/** One leaf on a short stalk: folded along the middle, drooping, with toothed edges and paler veins. `across` must be even. */
function buildLeaf(along: number, across: number): BufferGeometry {
  const stalk = along * 0.09;
  const positions: number[] = [], uvs: number[] = [], colours: number[] = [], indices: number[] = [];
  const base = new Color(PALETTE.leaf), dark = new Color(PALETTE.leafDark), vein = new Color('#b9bf74'), c = new Color();
  for (let i = 0; i <= along; i += 1) {
    const s = i / along;
    const tooth = 1 + 0.05 * (i % 2);
    const half = i < stalk ? 0.012 : 0.235 * Math.sin(Math.PI * ((s - 0.1) / 0.9) ** 0.8) ** 0.85 * tooth + 0.002;
    for (let j = 0; j <= across; j += 1) {
      const t = (j / across) * 2 - 1;
      const length = 0.86 * s + 0.06 * Math.abs(t) * (1 - s);
      const y = 0.2 * Math.sin(s * 2.1) - 0.24 * s * s + 0.3 * Math.abs(t) * half + 0.018 * Math.sin(s * 17 + t * 2) * Math.abs(t);
      positions.push(length, y, t * half);
      uvs.push(s, j / across);
      const side = Math.abs(((s * 7 + 20 - Math.abs(t) * 0.9) % 1) - 0.5) * 2;
      c.copy(base).lerp(dark, 0.55 * noise(s * 6, t * 3, 4) + 0.15);
      c.lerp(vein, Math.max(j === across / 2 ? 0.85 : 0, 0.4 * smooth(0.75, 1, side)));
      if (i < stalk) c.set(STEM);
      colours.push(c.r, c.g, c.b);
      if (i < along && j < across) {
        const k = i * (across + 1) + j;
        indices.push(k, k + 1, k + across + 2, k, k + across + 2, k + across + 1);
      }
    }
  }
  const leaf = indexed(positions, new Array<number>(positions.length).fill(0), uvs, indices);
  leaf.setAttribute('color', new BufferAttribute(new Float32Array(colours), 3));
  leaf.computeVertexNormals();
  return leaf.rotateX(0.5).rotateY(0.45).translate(0.05, 0.74, 0);
}

/** The five dried flower tips in the bottom hollow. */
function buildCalyx(): BufferGeometry {
  return merged(Array.from({ length: 5 }, (_, i) => painted(
    wrappedGrid(5, 5, (u, v, out) => {
      const turn = 2 * Math.PI * u, thick = v <= 0 || v >= 1 ? 0 : 0.035 * (1 - v);
      out.set(0.02 + 0.13 * v, -0.74 - 0.12 * Math.sin(v * 2.4) + Math.cos(turn) * thick * 0.4, Math.sin(turn) * thick);
    }).rotateY((i * 2 * Math.PI) / 5), '#4a3421')));
}

/** Builds the apple; its height INCLUDING the stem is twice `radius`. */
export function* buildApple(radius: number): Steps<ObjectParts> {
  const maps = yield* paintBall(1024, paintSkin);
  const dir = new Vector3();
  const skin = (columns: number, rows: number) => wrappedGridSteps(columns, rows, (u, v, out) => fruitPoint(u, v, dir, out));
  const fruit = yield* skin(88, 60), ghostFruit = yield* skin(28, 18);
  const trim = merged([painted(buildStem(12, 28), STEM), buildLeaf(40, 10), buildCalyx()]);
  const ghostTrim = merged([painted(buildStem(6, 14), STEM), buildLeaf(12, 4)]);
  yield;
  fitHeight([fruit, trim], radius);
  fitHeight([ghostFruit, ghostTrim], radius);
  // Thin layer of wax over the skin.
  const wax = new MeshPhysicalMaterial({ ...maps, roughness: 1, metalness: 0, clearcoat: 0.45, clearcoatRoughness: 0.28 });
  const plant = makeThin(new MeshStandardMaterial({ vertexColors: true, side: DoubleSide, roughness: 0.62 }), { through: 0.7, edge: 0 });
  return {
    solid: [{ geometry: fruit, material: wax }, { geometry: trim, material: plant }],
    ghost: [
      { geometry: ghostFruit, look: { map: maps.map } },
      { geometry: ghostTrim, look: { vertexColors: true, twoSided: true } },
    ],
  };
}
