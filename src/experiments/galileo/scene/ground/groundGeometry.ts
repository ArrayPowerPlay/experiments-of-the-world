/** Builds the meshes of the diorama base: soil surface, cut edge, paving stones, turned rim, brass plate, table. */
import {
  BufferAttribute, BufferGeometry, Color, Float32BufferAttribute, LatheGeometry, Vector2, Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PALETTE } from '../../../../scene/look';
import { createRandom } from '../../../../scene/random';
import { BASE_RADIUS, TABLE_Y, groundHeight } from '../../layout';
import { SOIL_RADIUS, itemAt, plazaDistance, smoothstep } from './groundPlan';
import { PLATE_SIZE } from './groundSurfaces';
import type { Point, Stone } from './pavingLayout';

/** Bottom of the visible soil edge; below it stands the wooden rim. */
const SOIL_BOTTOM = -0.42;
/** Depth of the earth between the paving stones. */
const BED_DEPTH = 0.032;
/** Dark green Prato marble and warm red stone, the classic partners of white marble in Tuscany. */
const INLAY_GREEN = '#59695a';
const INLAY_RED = '#94604c';

/** Collects vertices and triangles of one mesh. */
class MeshBuilder {
  private readonly positions: number[] = [];
  private readonly normals: number[] = [];
  private readonly uvs: number[] = [];
  private readonly colors: number[] = [];
  private readonly triangles: number[] = [];

  /** Adds a vertex and returns its number. */
  vertex(x: number, y: number, z: number, normal: Vector3, u: number, v: number, color: Color): number {
    this.positions.push(x, y, z);
    this.normals.push(normal.x, normal.y, normal.z);
    this.uvs.push(u, v);
    this.colors.push(color.r, color.g, color.b);
    return this.positions.length / 3 - 1;
  }

  /** Adds a triangle, corners counter-clockwise as seen from outside. */
  triangle(a: number, b: number, c: number): void {
    this.triangles.push(a, b, c);
  }

  /** Turns everything into a geometry. */
  build(): BufferGeometry {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('normal', new Float32BufferAttribute(this.normals, 3));
    geometry.setAttribute('uv', new Float32BufferAttribute(this.uvs, 2));
    geometry.setAttribute('color', new Float32BufferAttribute(this.colors, 3));
    geometry.setIndex(this.triangles);
    return geometry;
  }
}

/** Height of the soil: groundHeight, but a little lower under the paving so that the joints are visible. */
export function soilHeight(x: number, z: number): number {
  return groundHeight(x, z) - BED_DEPTH * (1 - smoothstep(-0.05, 0.2, plazaDistance(x, z)));
}

/** The round soil surface with a softly rounded edge. uv covers the full square around the base. */
export function buildSoilSurface(rings = 48, segments = 144): BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (let ring = 0; ring <= rings; ring++) {
    const last = ring === rings;
    const r = last ? SOIL_RADIUS : (SOIL_RADIUS - 0.05) * (ring / (rings - 1));
    for (let s = 0; s <= segments; s++) {
      const a = (s / segments) * Math.PI * 2;
      const x = r * Math.cos(a);
      const z = r * Math.sin(a);
      positions.push(x, soilHeight(x, z) - (last ? 0.04 : 0), z);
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

/** The cut edge of the soil, from the rim up to the grass. uv.x repeats three times around. */
export function buildSoilEdge(segments = 144): BufferGeometry {
  const mesh = new MeshBuilder();
  const white = new Color(1, 1, 1);
  const normal = new Vector3();
  const rows = 3;
  for (let s = 0; s <= segments; s++) {
    const a = (s / segments) * Math.PI * 2;
    normal.set(Math.cos(a), 0, Math.sin(a));
    const x = SOIL_RADIUS * normal.x;
    const z = SOIL_RADIUS * normal.z;
    const top = soilHeight(x, z) - 0.04;
    for (let row = 0; row <= rows; row++) {
      const v = row / rows;
      const i = mesh.vertex(x, SOIL_BOTTOM + (top - SOIL_BOTTOM) * v, z, normal, (s / segments) * 3, v, white);
      if (s < segments && row < rows) {
        const next = i + rows + 1;
        mesh.triangle(i, i + 1, next);
        mesh.triangle(i + 1, next + 1, next);
      }
    }
  }
  return mesh.build();
}

/** Corners that turn less than this (radians) are part of a curve and need no rounding. */
const NEARLY_STRAIGHT = 0.35;

/** Cuts the corners of a convex polygon round, with `steps` points more per corner. Nearly straight corners stay. */
export function roundCorners(outline: readonly Point[], radius: number, steps = 2): Point[] {
  const result: Point[] = [];
  outline.forEach((corner, i) => {
    const before = itemAt(outline, i - 1);
    const after = itemAt(outline, i + 1);
    const turn = Math.atan2(after[1] - corner[1], after[0] - corner[0]) - Math.atan2(corner[1] - before[1], corner[0] - before[0]);
    if (Math.cos(turn) > Math.cos(NEARLY_STRAIGHT)) {
      result.push(corner);
      return;
    }
    /** Point on the edge towards `end`, one radius (at most 40% of the edge) away from the corner. */
    const towards = (end: Point): Point => {
      const length = Math.hypot(end[0] - corner[0], end[1] - corner[1]);
      const t = Math.min(radius / length, 0.4);
      return [corner[0] + (end[0] - corner[0]) * t, corner[1] + (end[1] - corner[1]) * t];
    };
    const from = towards(before);
    const to = towards(after);
    for (let k = 0; k <= steps; k++) {
      const t = k / steps;
      const a = (1 - t) * (1 - t);
      const b = 2 * t * (1 - t);
      const c = t * t;
      result.push([a * from[0] + b * corner[0] + c * to[0], a * from[1] + b * corner[1] + c * to[1]]);
    }
  });
  return result;
}

/** Colour of a stone (linear), by kind and by its random tone. */
function stoneColor(stone: Stone, target: Color): Color {
  if (stone.kind === 'landing') return target.set(PALETTE.stoneLight);
  if (stone.kind === 'inlay') {
    return target.set(stone.index % 2 ? INLAY_GREEN : INLAY_RED).multiplyScalar(0.92 + 0.16 * stone.tone);
  }
  if (stone.kind === 'border') return target.set(INLAY_GREEN).multiplyScalar(0.9 + 0.3 * stone.tone);
  if (stone.kind === 'frame') return target.set(PALETTE.stone).multiplyScalar(0.84 + 0.2 * stone.tone);
  if (stone.kind === 'curb') return target.set(PALETTE.pavingDark).multiplyScalar(0.85 + 0.35 * stone.tone);
  const mixed = new Color(PALETTE.pavingDark);
  target.set(PALETTE.paving).lerp(stone.tone > 0.5 ? new Color(PALETTE.pavingLight) : mixed, Math.abs(stone.tone - 0.5) * 1.9);
  return target;
}

/** Inset from the outline and depth below the top, for each step of a stone's worn edge; the last step is the flat top. */
const EDGE_PROFILE: readonly { inset: number; depth: number; up: number }[] = [
  { inset: 0, depth: 0.075, up: 0 },
  { inset: 0.001, depth: 0.02, up: 0.12 },
  { inset: 0.008, depth: 0.006, up: 0.65 },
  { inset: 0.026, depth: 0, up: 1 },
];

/** All paving stones as one mesh, with rounded worn edges and one tone per stone. */
export function buildStones(stones: readonly Stone[]): BufferGeometry {
  const mesh = new MeshBuilder();
  const random = createRandom(7);
  const color = new Color();
  const normal = new Vector3();
  for (const stone of stones) {
    stoneColor(stone, color);
    const special = stone.kind !== 'paving' && stone.kind !== 'step' && stone.kind !== 'curb';
    const outline = roundCorners(stone.outline, special ? 0.007 : 0.025 + 0.045 * random(), special ? 1 : 2);
    const n = outline.length;
    const cx = outline.reduce((sum, p) => sum + p[0], 0) / n;
    const cz = outline.reduce((sum, p) => sum + p[1], 0) / n;
    const size = outline.reduce((sum, p) => sum + Math.hypot(p[0] - cx, p[1] - cz), 0) / n;
    const top = groundHeight(cx, cz) - stone.sink;
    // A slight tilt, only ever downwards from the centre height so nothing rises above the landing level.
    const tiltX = special ? 0 : (random() - 0.5) * 0.022;
    const tiltZ = special ? 0 : (random() - 0.5) * 0.022;
    const drop = special ? 0 : 0.006;
    // Each stone shows another part of the texture, turned another way.
    const turn = random() * 6.28;
    const cos = Math.cos(turn) / 4;
    const sin = Math.sin(turn) / 4;
    const shiftU = random();
    const shiftV = random();

    /** Adds one vertex of this stone. */
    const put = (x: number, z: number, depth: number): number => {
      const y = top - drop - depth + (x - cx) * tiltX + (z - cz) * tiltZ;
      return mesh.vertex(x, y, z, normal, x * cos - (z + depth) * sin + shiftU, x * sin + (z + depth) * cos + shiftV, color);
    };

    let previous: number[] = [];
    EDGE_PROFILE.forEach(({ inset, depth, up }, step) => {
      const ring = outline.map(([x, z], i) => {
        const a = itemAt(outline, i - 1);
        const b = itemAt(outline, i + 1);
        // Outward direction, square to the line between the two neighbours.
        const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        const ox = (b[1] - a[1]) / length;
        const oz = -(b[0] - a[0]) / length;
        const side = Math.sqrt(1 - up * up);
        normal.set(ox * side - tiltX * up, up, oz * side - tiltZ * up).normalize();
        // Inlay stones keep crisp edges, plain ones are worn round.
        const wear = special ? 0.35 : 1;
        // Shrinking towards the middle can never fold a small corner over.
        const shrink = Math.min(0.5, (inset * wear * 1.25) / size);
        return put(x + (cx - x) * shrink, z + (cz - z) * shrink, step === 0 ? depth : depth * wear);
      });
      if (step > 0) {
        for (let i = 0; i < n; i++) {
          const j = i + 1;
          mesh.triangle(itemAt(previous, i), itemAt(ring, i), itemAt(previous, j));
          mesh.triangle(itemAt(previous, j), itemAt(ring, i), itemAt(ring, j));
        }
      }
      previous = ring;
    });
    normal.set(-tiltX, 1, -tiltZ).normalize();
    const centre = put(cx, cz, 0);
    for (let i = 0; i < n; i++) mesh.triangle(itemAt(previous, i), centre, itemAt(previous, i + 1));
  }
  return mesh.build();
}

/** Points of a quarter-round or bead: centre, radius, start and end angle in degrees. */
function arc(cx: number, cy: number, r: number, from: number, to: number, steps = 6): Vector2[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / steps) * Math.PI) / 180;
    return new Vector2(cx + r * Math.cos(a), cy + r * Math.sin(a));
  });
}

/** The turned-wood rim: a foot, a plain band that carries the plate, a groove and a round bead. Grain runs around. */
export function buildRim(segments = 128): BufferGeometry {
  const y = TABLE_Y;
  const R = BASE_RADIUS;
  const profile = [
    new Vector2(R - 0.12, y),
    ...arc(R - 0.045, y + 0.05, 0.045, -80, 80),
    ...arc(R - 0.03, y + 0.112, 0.018, 240, 180, 3),
    ...arc(R - 0.055, y + 0.15, 0.02, -60, 0, 2),
    new Vector2(R - 0.035, y + 0.17),
    new Vector2(R - 0.035, y + 0.385),
    ...arc(R - 0.055, y + 0.392, 0.02, 0, 60, 3),
    ...arc(R - 0.06, y + 0.424, 0.012, 240, 180, 3),
    ...arc(R - 0.115, y + 0.475, 0.052, -50, 115, 9),
    new Vector2(R - 0.18, y + 0.515),
    ...arc(R - 0.27, y + 0.49, 0.03, 60, 100, 2),
    new Vector2(SOIL_RADIUS - 0.03, y + 0.505),
  ];
  const geometry = new LatheGeometry(profile, segments);
  // uv: grain (u) runs around, v follows the profile length in scene units (texture is 22 x 8 units).
  const uv = geometry.getAttribute('uv') as BufferAttribute;
  let length = 0;
  const lengths = profile.map((point, i) => (length += i === 0 ? 0 : point.distanceTo(itemAt(profile, i - 1))));
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) * 3, itemAt(lengths, i) / 8);
  }
  return geometry;
}

/** The brass plate, bent around the band of the rim, with thin bevelled edges. uv 0..1. */
export function buildPlate(centreAngle: number, segments = 28): BufferGeometry {
  const [width, height] = PLATE_SIZE;
  const mesh = new MeshBuilder();
  const white = new Color(1, 1, 1);
  const normal = new Vector3();
  const middle = TABLE_Y + 0.2775;
  const front = BASE_RADIUS - 0.035 + 0.014;
  const bevel = 0.008;
  /** Columns and rows: 0 and last are the back edge, the rest is the flat front. */
  const steps = (count: number, size: number): { at: number; raised: boolean }[] => [
    { at: -size / 2, raised: false },
    ...Array.from({ length: count + 1 }, (_, i) => ({ at: (size / 2 - bevel) * ((2 * i) / count - 1), raised: true })),
    { at: size / 2, raised: false },
  ];
  const columns = steps(segments, width);
  const rows = steps(1, height);
  columns.forEach((column, c) => {
    const a = centreAngle + column.at / BASE_RADIUS;
    rows.forEach((row, r) => {
      const raised = column.raised && row.raised;
      const radius = raised ? front : front - 0.016;
      // Angle measured from +z towards +x, so u grows to the right for a viewer in front.
      normal.set(Math.sin(a), raised ? 0 : Math.sign(row.at) * (row.raised ? 0 : 0.7), Math.cos(a)).normalize();
      const i = mesh.vertex(
        radius * Math.sin(a), middle + row.at, radius * Math.cos(a), normal, column.at / width + 0.5, row.at / height + 0.5, white,
      );
      if (c < columns.length - 1 && r < rows.length - 1) {
        const next = i + rows.length;
        mesh.triangle(i, next, i + 1);
        mesh.triangle(i + 1, next, next + 1);
      }
    });
  });
  return mesh.build();
}

/** Table size: length (x), width (z) and thickness; the two end boards run across. */
export const TABLE = { length: 46, width: 35, thickness: 0.9, boards: 9, endBoard: 3.2 } as const;

/** One board with rounded edges, grain along its length, its own part of the texture and its own tint. */
function buildBoard(
  length: number, width: number, x: number, z: number, across: boolean, random: () => number,
): BufferGeometry {
  const geometry = new RoundedBoxGeometry(length, TABLE.thickness, width, 2, 0.045);
  const position = geometry.getAttribute('position') as BufferAttribute;
  const uv = geometry.getAttribute('uv') as BufferAttribute;
  const shiftU = random();
  const shiftV = random();
  const flip = random() < 0.5 ? -1 : 1;
  const tint = 0.84 + 0.26 * random();
  const colors = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, (flip * position.getX(i)) / 22 + shiftU, (position.getZ(i) - position.getY(i)) / 8 + shiftV);
    colors.set([tint, tint * (0.98 + 0.03 * shiftU), tint * (0.95 + 0.06 * shiftV)], i * 3);
  }
  geometry.setAttribute('color', new BufferAttribute(colors, 3));
  if (across) geometry.rotateY(Math.PI / 2);
  geometry.translate(x, TABLE_Y - TABLE.thickness / 2, z);
  return geometry;
}

/** The table top: long boards side by side, closed by a cross board at each end. */
export function buildTable(): BufferGeometry {
  const random = createRandom(1638);
  const gap = 0.022;
  const inner = TABLE.length - 2 * TABLE.endBoard;
  const boardWidth = TABLE.width / TABLE.boards;
  const boards = Array.from({ length: TABLE.boards }, (_, i) =>
    buildBoard(inner - gap, boardWidth - gap, 0, (i + 0.5) * boardWidth - TABLE.width / 2, false, random),
  );
  for (const side of [-1, 1]) {
    boards.push(buildBoard(TABLE.width, TABLE.endBoard - gap, (side * (inner + TABLE.endBoard)) / 2, 0, true, random));
  }
  const table = mergeGeometries(boards);
  boards.forEach((board) => board.dispose());
  return table;
}

/** Flat ring under the rim that darkens the table where the sky cannot reach; alpha fades outwards. */
export function buildContactShade(segments = 96): BufferGeometry {
  const stops = [
    { r: BASE_RADIUS - 0.4, alpha: 0.85 },
    { r: BASE_RADIUS - 0.03, alpha: 0.8 },
    { r: BASE_RADIUS + 0.12, alpha: 0.5 },
    { r: BASE_RADIUS + 0.4, alpha: 0.26 },
    { r: BASE_RADIUS + 1, alpha: 0.09 },
    { r: BASE_RADIUS + 2, alpha: 0 },
  ];
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  stops.forEach(({ r, alpha }, ring) => {
    for (let s = 0; s <= segments; s++) {
      const a = (s / segments) * Math.PI * 2;
      positions.push(r * Math.cos(a), TABLE_Y + 0.006, r * Math.sin(a));
      colors.push(1, 1, 1, alpha);
      if (ring < stops.length - 1 && s < segments) {
        const i = ring * (segments + 1) + s;
        const outer = i + segments + 1;
        indices.push(i, i + 1, outer, i + 1, outer + 1, outer);
      }
    }
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 4));
  geometry.setIndex(indices);
  return geometry;
}
