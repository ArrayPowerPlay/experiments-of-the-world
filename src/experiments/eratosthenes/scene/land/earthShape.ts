/**
 * Shapes of the pieces cut out of the model Earth. Every piece is described by the circle it was cut from, so its top follows that
 * circle exactly and its layers of rock run parallel to the surface: level under Syene, leaning by 36 degrees under the third city.
 */
import { BufferGeometry, Float32BufferAttribute } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { noise2 } from '../../../../scene/noise';
import {
  EARTH_CENTER_Y, EARTH_RADIUS, FLOOR, SLAB, SYENE, TABLE_Y, THIRD_BLOCK, THIRD_PLACE, WELL, type GroundPlace,
} from '../../layout';

/** Top of the wooden plinth on the table; the cut rock is visible above it. */
export const PLINTH_TOP = TABLE_Y + 0.6;
/** Area of the painted layers, scene units: along the ground and down into it. The picture repeats sideways only. */
export const STRATA_SIZE = [12, 4.5] as const;
/** Middle of the river that runs along the back, its half width, and how deep its bed lies. */
export const RIVER = { z: -2.72, halfWidth: 0.27, bed: 0.12, waterDepth: 0.035 } as const;
/** Radius around the well that belongs to its stone ring; there is no sand inside. */
export const WELL_RING = 0.54;
/** The sand lies this much lower than the stone ring and the true circle, so that the stones stand out. */
const SAND_LOW = 0.014;

/** A point of the scene plane, x and y. */
export interface PlanePoint {
  x: number;
  y: number;
}

/** Centre of the circle on which `place` stands upright. For everything on the slab this is the model Earth's centre. */
export function circleCentre({ x, y, tiltRad }: GroundPlace): PlanePoint {
  return { x: x + EARTH_RADIUS * Math.sin(tiltRad), y: y - EARTH_RADIUS * Math.cos(tiltRad) };
}

/** Height of the circle's upper side at `x`. */
export function circleY(centre: PlanePoint, x: number): number {
  return centre.y + Math.sqrt(EARTH_RADIUS ** 2 - (x - centre.x) ** 2);
}

/** Height of the curved ground of the slab at `x`: exactly the model Earth, without grains or ditches. */
export function groundY(x: number): number {
  return circleY({ x: SYENE.x, y: EARTH_CENTER_Y }, x);
}

/** The river's middle line, in small bends. */
export function riverZ(x: number): number {
  return RIVER.z + 0.075 * Math.sin(x * 0.55 + 0.8) + 0.03 * Math.sin(x * 1.31);
}

/** Smooth step between two edges. */
export function smoothstep(from: number, to: number, value: number): number {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

/** How far the drawn sand lies below (negative) the true circle: grains, the river bed, and a small step at stones. */
export function sandOffset(x: number, z: number): number {
  const river = Math.abs(z - riverZ(x)) / RIVER.halfWidth;
  const bed = -RIVER.bed * (1 - smoothstep(0.75, 1.25, river));
  // Small waves in the sand, only downwards, and none at the front edge, whose line is the circle the visitor looks at.
  const waves = -0.03 * noise2(x * 1.7 + 40, z * 2.6 + 40) * smoothstep(SLAB.zMax, SLAB.zMax - 0.7, z);
  return -SAND_LOW + waves + bed;
}

/** What to cut out of the Earth. */
export interface EarthPiece {
  centre: PlanePoint;
  xMin: number;
  xMax: number;
  /** How far the ledges stand out where the piece was broken off; 0 = clean cut. */
  tornLeft: number;
  tornRight: number;
  /** Leaves room for the well and carries the river. */
  main: boolean;
}

/** The long slab with both cities. */
export const SLAB_PIECE: EarthPiece = {
  centre: { x: SYENE.x, y: EARTH_CENTER_Y }, xMin: SLAB.xMin + 0.2, xMax: SLAB.xMax, tornLeft: 0.17, tornRight: 0, main: true,
};

/** The separate block under the third city, in scene coordinates at its final place. */
export const THIRD_PIECE: EarthPiece = {
  centre: circleCentre(THIRD_PLACE),
  xMin: THIRD_PLACE.x - (THIRD_BLOCK.north + 0.25) * Math.cos(THIRD_PLACE.tiltRad),
  xMax: THIRD_PLACE.x + (THIRD_BLOCK.south + 0.22) * Math.cos(THIRD_PLACE.tiltRad),
  tornLeft: 0.13, tornRight: 0.13, main: false,
};

/**
 * Where a broken end stands out (1) or falls back (-1), by depth below the ground. Hard beds make ledges, soft ones crumble away, in
 * the order of the painted layers (STRATA): sand, four beds of limestone, sandstone, clay, gravel, granite.
 */
const LEDGES: readonly (readonly [depth: number, out: number])[] = [
  [0, -0.95], [0.12, -0.62], [0.27, -0.28], [0.33, 0.5], [0.48, 0.62], [0.52, 0.12], [0.68, 0.2], [0.72, 0.78], [0.86, 0.7], [0.9, 0.32], [1.0, 0.3],
  [1.06, -0.12], [1.28, 0.08], [1.33, -0.22], [1.56, -0.02], [1.62, -0.35], [1.84, -0.2], [1.9, -0.8], [2.0, -0.8], [2.1, -0.4], [2.7, 0.15],
  [2.8, 0.45], [3.3, 0.75], [4.5, 1],
];

/** How far a broken end stands out at a depth and place across, about -1..1. Runs in gentle bays from back to front, without teeth. */
export function brokenEdge(depth: number, z: number, seed: number): number {
  const next = Math.max(1, LEDGES.findIndex(([below]) => below > depth));
  const [[from, a], [to, b]] = [LEDGES[next - 1] ?? [0, 0], LEDGES[next] ?? [1, 0]];
  const ledge = a + (b - a) * smoothstep(from, to, depth);
  // Bays in the whole end, and blocks that broke off bed by bed.
  const bays = noise2(z * 0.8 + 50 + seed, 3) - 0.5;
  const blocks = noise2(z * 2.3 + 50 + seed, depth * 3 + 20) - 0.5;
  return 0.75 * ledge + 0.5 * bays + 0.45 * blocks;
}

/** Numbers from `from` to `to`, about `gap(value)` apart, both ends included. */
function steps(from: number, to: number, gap: (value: number) => number): number[] {
  const list = [from];
  let at = from + gap(from);
  while (at < to - 0.5 * gap(at)) {
    list.push(at);
    at += gap(at);
  }
  return [...list, to];
}

/** Growing lists of one mesh of quads. */
class Sheet {
  private readonly positions: number[] = [];
  private readonly uvs: number[] = [];
  private readonly indices: number[] = [];

  /** Adds a grid of points; `at` gives position and uv of column i, row j. Faces look along columns x rows. */
  grid(columns: number, rows: number, at: (i: number, j: number) => readonly [number, number, number, number, number], keep?: (i: number, j: number) => boolean): this {
    const start = this.positions.length / 3;
    for (let i = 0; i <= columns; i++) {
      for (let j = 0; j <= rows; j++) {
        const [x, y, z, u, v] = at(i, j);
        this.positions.push(x, y, z);
        this.uvs.push(u, v);
        if (i === columns || j === rows || keep?.(i, j) === false) continue;
        const a = start + i * (rows + 1) + j;
        const b = a + rows + 1;
        this.indices.push(a, b, b + 1, a, b + 1, a + 1);
      }
    }
    return this;
  }

  /** The finished geometry with smooth normals. */
  build(): BufferGeometry {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('uv', new Float32BufferAttribute(this.uvs, 2));
    geometry.setIndex(this.indices);
    geometry.computeVertexNormals();
    return geometry;
  }
}

/** The three visible kinds of surface of one piece. */
export interface EarthMeshes {
  /** The sand. uv 0..1 over x from SLAB.xMin to SLAB.xMax and z from SLAB.zMin to SLAB.zMax. */
  top: BufferGeometry;
  /** The clean cut towards the visitor. */
  front: BufferGeometry;
  /** Both ends, the back and the bottom: they close the piece, which gives it its shadow. */
  sides: BufferGeometry;
}

/** Rows from the bottom to the sand at the broken ends: close enough for the ledges of every bed. */
const END_ROWS = 44;
/** Rows of the plain cut between the ends; END_ROWS is a multiple, so the parts meet without cracks. */
const CUT_ROWS = 22;
/** Width of the strip at each end that is shaped by the break. */
const BREAK_WIDTH = 0.5;
/** Radius of the worn edge between sand and cut. */
const EDGE = 0.05;

/** Cuts one piece out of the Earth. */
export function buildEarth(piece: EarthPiece): EarthMeshes {
  const { centre, xMin, xMax, tornLeft, tornRight, main } = piece;
  const { zMin, zMax } = SLAB;
  const bottom = PLINTH_TOP - 0.03;

  /** Depth of a point below the true circle. */
  const depthAt = (x: number, y: number): number => Math.max(0, EARTH_RADIUS - Math.hypot(x - centre.x, y - centre.y));
  /** Moves points near the two ends sideways, so that the ends look broken along the layers. */
  const torn = (x: number, y: number, z: number): number =>
    x - tornLeft * brokenEdge(depthAt(x, y), z, 3.1) * (1 - smoothstep(0, BREAK_WIDTH, x - xMin))
    + tornRight * brokenEdge(depthAt(x, y), z, 7.7) * (1 - smoothstep(0, BREAK_WIDTH, xMax - x));
  /** Height of the sand; `step` is how far a point lies down the worn edge. */
  const height = (x: number, z: number): number => circleY(centre, x) + (main ? sandOffset(x, z) : -SAND_LOW);
  /** A point `share` of the way up from the bottom to the sand, `drop` lower at the worn edge. Torn ends stay on the circle too. */
  const wall = (nominal: number, z: number, share: number, drop: number): [number, number] => {
    const upper = height(nominal, z);
    const y = bottom + (upper - drop - bottom) * share;
    const x = torn(nominal, y, z);
    return [x, y + share * (height(x, z) - upper)];
  };
  /** Place in the painted layers: length along the circle, and depth below it. */
  const layers = (x: number, y: number, along = 0): [number, number] => {
    const arc = EARTH_RADIUS * Math.atan2(x - centre.x, y - centre.y);
    const depth = EARTH_RADIUS - Math.hypot(x - centre.x, y - centre.y);
    return [(arc + along) / STRATA_SIZE[0], 1 - depth / STRATA_SIZE[1]];
  };

  // Sand: columns from left to right, close together only at the torn ends and around the well; rows from back to front, close
  // together at the river and the well; three more rows for the worn edge.
  const acrossX = steps(xMin, xMax, (x) => (main && Math.abs(x - WELL.x) < 0.7 ? 0.09 : Math.min(x - xMin, xMax - x) < 0.5 ? 0.1 : 0.22));
  const inner = steps(zMin, zMax - EDGE, (z) => (z < RIVER.z + 0.45 || z > WELL.z - 0.65 ? 0.085 : 0.25));
  const depths = [...inner, zMax - EDGE * 0.45, zMax - EDGE * 0.1, zMax];
  const drops = [0, EDGE * 0.12, EDGE * 0.45, EDGE];
  const columns = acrossX.length - 1;
  const columnX = (i: number): number => acrossX[i] ?? xMax;
  const rowZ = (j: number): number => depths[j] ?? zMax;
  const distance = (i: number, j: number): number => Math.hypot(columnX(i) - WELL.x, rowZ(j) - WELL.z);
  const top = new Sheet().grid(
    columns, depths.length - 1,
    (i, j) => {
      const z = rowZ(j);
      const [x, y] = wall(columnX(i), z, 1, drops[j - inner.length + 1] ?? 0);
      return [x, y, z, (x - SLAB.xMin) / (SLAB.xMax - SLAB.xMin), (z - zMin) / (zMax - zMin)];
    },
    // Nothing over the mouth of the well; the stone ring covers the ragged edge.
    (i, j) => !main || Math.min(distance(i, j), distance(i + 1, j), distance(i, j + 1), distance(i + 1, j + 1)) > WELL.width / 2 + 0.02,
  );
  // The columns run right, the rows to the front: the faces must look up.
  const topGeometry = flip(top.build());

  /** Part of the front between two x, up to the sand or only to the height `until`. */
  const panel = (sheet: Sheet, x0: number, x1: number, rows: number, until?: number): void => {
    const places = steps(x0, x1, (x) => (Math.min(x - xMin, xMax - x) < 0.5 ? 0.1 : 0.24));
    sheet.grid(places.length - 1, rows, (i, j) => {
      const x = places[i] ?? x1;
      const [px, y] = until === undefined ? wall(x, zMax, j / rows, EDGE) : [x, bottom + ((until - bottom) * j) / rows];
      return [px, y, zMax, ...layers(px, y)];
    });
  };
  const front = new Sheet();
  if (main) {
    const [left, right, floor] = [WELL.x - WELL.width / 2 - 0.02, WELL.x + WELL.width / 2 + 0.02, -WELL.depth - 0.02];
    panel(front, xMin, xMin + BREAK_WIDTH, END_ROWS);
    panel(front, xMin + BREAK_WIDTH, left, CUT_ROWS);
    panel(front, right, xMax, CUT_ROWS);
    panel(front, left, right, CUT_ROWS, floor);
  } else {
    panel(front, xMin, xMin + BREAK_WIDTH, END_ROWS);
    panel(front, xMin + BREAK_WIDTH, xMax - BREAK_WIDTH, CUT_ROWS);
    panel(front, xMax - BREAK_WIDTH, xMax, END_ROWS);
  }

  // The ends use rows of the sand, so that both meet at the same points: fewer where the sand is even, all of them at the worn edge.
  const endRows = depths.map((_, j) => j).filter((j) => j >= inner.length - 1 || j % (rowZ(j) > WELL.z - 0.65 ? 4 : 2) === 0);
  /** One end of the piece; a broken one needs closer rows than a clean one. */
  const end = (nominal: number, broken: boolean): BufferGeometry => {
    const rows = broken ? END_ROWS : CUT_ROWS;
    return new Sheet().grid(endRows.length - 1, rows, (i, j) => {
      const row = endRows[i] ?? 0;
      const z = rowZ(row);
      const [x, y] = wall(nominal, z, j / rows, drops[row - inner.length + 1] ?? 0);
      return [x, y, z, ...layers(x, y, z)];
    }).build();
  };
  const back = new Sheet().grid(60, 4, (i, j) => {
    const nominal = xMin + ((xMax - xMin) * i) / 60;
    const [x, y] = wall(nominal, zMin, j / 4, 0);
    return [x, y, zMin, ...layers(x, y)];
  }).build();
  const under = new Sheet().grid(1, 1, (i, j) => [i ? xMax : xMin, bottom, j ? zMax : zMin, 0, 0]).build();
  // Columns to the front, rows up: this faces to the left (-x). The right end and the back are turned round.
  const parts = [end(xMin, tornLeft > 0), flip(end(xMax, tornRight > 0)), flip(back), under];
  const sides = mergeGeometries(parts);
  parts.forEach((part) => part.dispose());
  return { top: topGeometry, front: front.build(), sides };
}

/** Turns all faces and normals to the other side. */
function flip(geometry: BufferGeometry): BufferGeometry {
  const index = geometry.getIndex();
  if (index) for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i);
    index.setX(i, index.getX(i + 1));
    index.setX(i + 1, a);
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** Free sand in front of the stone floors, where the road runs. */
export const ROAD = { z: (FLOOR.halfDepth + WELL.z - WELL_RING) / 2 + 0.08, halfWidth: 0.13 } as const;
