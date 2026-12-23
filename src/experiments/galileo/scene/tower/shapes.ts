/**
 * Simple stone shapes built with `MeshBuilder`: turned parts, bevelled blocks, arches drawn on a wall, diamonds, columns;
 * and a way to copy a finished part to many places in one mesh.
 */
import { BufferAttribute, Color, Matrix4, type BufferGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PALETTE } from '../../../../scene/look';
import { MeshBuilder, placeRound, type Point } from './meshBuilder';

/** One step of a turned profile: radius, height. Profiles run from the bottom up, with the outside on the right. */
export type ProfilePoint = readonly [number, number];

/** Adds a part turned around the axis. The builder must place points as (angle, height, radius). */
export function addTurned(
  builder: MeshBuilder,
  profile: readonly ProfilePoint[],
  segments: number,
  color: (row: number, step: number) => string,
  /** Changes the radius along the way round, for example for the leaves of a capital. */
  wave: (row: number, step: number) => number = () => 1,
): void {
  builder.skin(
    profile.map(([radius, y], row) =>
      Array.from({ length: segments + 1 }, (_, i): Point =>
        [(i / segments) * Math.PI * 2, y, radius * wave(row, i % segments)])),
    color,
  );
}

/** Adds a block with a bevelled front, lying on a wall. The builder's points are (along, up, outwards). */
export function addBlock(
  builder: MeshBuilder,
  [x0, x1]: readonly [number, number], [y0, y1]: readonly [number, number], [back, front]: readonly [number, number],
  bevel: number, color: string,
): void {
  /** The outline at one depth, drawn in by `inset`. */
  const loop = (inset: number, out: number): Point[] => {
    const [l, r, b, t] = [x0 + inset, x1 - inset, y0 + inset, y1 - inset];
    return [[l, b, out], [r, b, out], [r, t, out], [l, t, out], [l, b, out]];
  };
  builder.skin([loop(0, back), loop(0, front - bevel), loop(bevel, front)], () => color);
  const [a, b, c, d] = loop(bevel, front);
  builder.quad(a!, b!, c!, d!, color);
}

/** Adds concentric arcs on a wall, from the outside in: [radius, outwards]. Used for arch bands, fans and rosettes. */
export function addArcs(
  builder: MeshBuilder,
  centre: readonly [number, number], rings: readonly (readonly [number, number])[], steps: number,
  color: (ring: number, along: number) => string, turn = Math.PI,
): void {
  builder.skin(
    rings.map(([radius, out]) =>
      Array.from({ length: steps + 1 }, (_, i): Point => {
        const a = (i / steps) * turn;
        return [centre[0] + Math.cos(a) * radius, centre[1] + Math.sin(a) * radius, out];
      })),
    (ring, step) => color(ring, (step + 0.5) / steps),
  );
}

/** Adds nested diamonds on a wall, from the outside in: [half diagonal, outwards]. */
export function addDiamond(
  builder: MeshBuilder,
  centre: readonly [number, number], rings: readonly (readonly [number, number])[], colors: readonly string[],
): void {
  const perSide = 2;
  builder.skin(
    rings.map(([size, out]) =>
      Array.from({ length: 4 * perSide + 1 }, (_, i): Point => {
        const side = Math.floor(i / perSide) % 4;
        const t = (i % perSide) / perSide;
        const from = (side * Math.PI) / 2;
        const to = from + Math.PI / 2;
        const x = Math.cos(from) * (1 - t) + Math.cos(to) * t;
        const y = Math.sin(from) * (1 - t) + Math.sin(to) * t;
        return [centre[0] + x * size, centre[1] + y * size, out];
      })),
    (ring) => colors[ring] ?? PALETTE.stone,
  );
}

/** Size and colours of a column. */
export interface ColumnShape {
  readonly height: number; readonly radius: number; readonly segments: number;
  readonly shaft: string; readonly carved: string;
  /** Adds a thin ring under the capital and finer leaves; only worth it on large columns. */
  readonly detailed?: boolean;
}

/** Builds a column with a square plinth, rounded base, slightly tapered shaft, leafy capital and square top slab. */
export function buildColumn({ height, radius: r, segments, shaft, carved, detailed }: ColumnShape): BufferGeometry {
  const builder = new MeshBuilder({
    place: placeRound,
    uv: ([a, y, radius]) => [a * Math.max(r, radius * 0.6) * 0.8, y * 0.8],
    shade: ([a, y]) => {
      const foot = 0.72 + 0.28 * Math.min(1, y / (r * 5));
      const head = 0.74 + 0.26 * Math.min(1, (height - y) / (r * 5));
      // The side turned to the wall gets less sky.
      return foot * head * (0.84 + 0.16 * Math.cos(a));
    },
  });
  const capital = height - r * 3.2;
  const slab = height - r * 0.75;
  addTurned(builder, [
    [r * 1.38, r * 0.72], [r * 1.38, r * 1.05], [r * 1.08, r * 1.3], [r, r * 1.7], [r * 0.9, capital - r * 0.25], ...(detailed ? [[r * 1.06, capital - r * 0.12] as const] : []), [r * 0.94, capital],
  ], segments, (row) => (row === 3 ? shaft : carved));
  // Two tiers of leaves: every other point stands out, and the tiers are staggered.
  const middle = (capital + slab) / 2;
  addTurned(builder, [
    [r * 0.94, capital], [r * 1.2, middle - r * 0.15], [r * 1.02, middle + r * 0.05], [r * 1.5, slab - r * 0.12], [r * 1.2, slab],
  ], detailed ? segments * 1.5 : segments, () => carved, (row, step) => (row === 0 || row === 4 ? 1 : (step + (row > 2 ? 1 : 0)) % 2 ? 0.84 : 1.12));
  const square = new MeshBuilder({
    place: ([a, y, radius]) => placeRound([a + Math.PI / 4, y, radius]),
    uv: ([a, y]) => [a * r, y],
    shade: ([, y]) => (y < height / 2 ? 0.8 : 0.92),
  });
  const half = r * 1.55 * Math.SQRT2;
  const bevel = r * 0.14;
  addTurned(square, [[half, 0], [half, r * 0.6], [half - bevel, r * 0.74], [r, r * 0.76]], 4, () => carved);
  addTurned(square, [
    [r, slab - 0.001], [half * 0.92, slab], [half, slab + bevel], [half, height - bevel], [half - bevel, height], [r, height],
  ], 4, () => carved);
  return merge([builder.build(0.75), square.build(0.5)]);
}

/** Joins geometries into one and frees the parts. */
export function merge(parts: BufferGeometry[]): BufferGeometry {
  const merged = mergeGeometries(parts);
  // three returns null (typed as non-null) when attributes do not match.
  if (!(merged as BufferGeometry | null)) throw new Error('Tower parts have different attributes');
  for (const part of parts) part.dispose();
  return merged;
}

/** Where a copy goes, an optional tint, and an optional shift of its texture so that copies do not look alike. */
export interface Copy { readonly matrix: Matrix4; readonly tint?: string; readonly shift?: readonly [number, number] }

/** Copies a part to many places in one geometry, then frees the original. */
export function copies(part: BufferGeometry, places: readonly Copy[]): BufferGeometry {
  const tone = new Color();
  const made = places.map(({ matrix, tint, shift }) => {
    const copy = part.clone().applyMatrix4(matrix);
    const colors = copy.getAttribute('color') as BufferAttribute;
    const uvs = copy.getAttribute('uv') as BufferAttribute;
    if (tint) {
      tone.set(tint);
      for (let i = 0; i < colors.count; i++) {
        colors.setXYZ(i, colors.getX(i) * tone.r, colors.getY(i) * tone.g, colors.getZ(i) * tone.b);
      }
    }
    if (shift) for (let i = 0; i < uvs.count; i++) uvs.setXY(i, uvs.getX(i) + shift[0], uvs.getY(i) + shift[1]);
    return copy;
  });
  part.dispose();
  return merge(made);
}

/** A turn around the tower's axis, then a move out to `radius` and up to `y`; the front of the part faces outwards. */
export function ringMatrix(angle: number, radius = 0, y = 0): Matrix4 {
  return new Matrix4().makeRotationY(angle).multiply(new Matrix4().makeTranslation(0, y, radius));
}
