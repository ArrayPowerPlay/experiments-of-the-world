/**
 * Models the whole Leaning Tower in its upright frame (y along the axis): solid ground storey with half-columns, blind arches
 * and diamonds, six open galleries, and the bell chamber. Returned as a few big meshes plus two parts drawn many times.
 */
import { Color, Vector3, type BufferGeometry, type Matrix4 } from 'three';
import { PALETTE } from '../../../../scene/look';
import { createRandom } from '../../../../scene/random';
import { noise2 } from '../../../../scene/noise';
import { addArchPanel } from './archPanel';
import { GREY_MARBLE, WHITE_MARBLE } from './marbleTextures';
import { MeshBuilder, placeOnWall, placeRound, type Point } from './meshBuilder';
import {
  addArcs, addBlock, addDiamond, addTurned, buildColumn, copies, merge, ringMatrix, type Copy, type ProfilePoint,
} from './shapes';
import {
  BELFRY, BELFRY_ARCHES, BELFRY_PAIRS, GALLERIES, GALLERY, GALLERY_BAYS, GROUND, GROUND_BAYS, bayAngle, columnAngle,
} from './towerPlan';

const TAU = Math.PI * 2;
/** Points around the big rings; a multiple of the gallery bays, so rings and arches meet. */
const RING_STEPS = 60;
/** Height covered by one tile of the wall texture, and by the striped one. */
const WALL_TILE = 4.7;
const STRIPED_TILE = 1.9;
/** Carved arch rings: inner and outer radius, depth into the wall, steps around. */
const GROUND_ARCH = { inner: 0.284, outer: 0.366, depth: 0.13, steps: 18 } as const;
const BELFRY_ARCH = { inner: 0.158, outer: 0.21, depth: 0.075, steps: 10 } as const;
/** Weathered granite and grey-brown marble of the shafts. */
const GRANITE = '#a89c8c';
const PALE_GREY = '#cfccc5';
/** The lighter planks of the door. */
const PLANK_LIGHT = '#8d6239';
/** Dark iron bands of the door. */
const IRON = PALETTE.iron;
/** Darkness seen through a doorway. */
const DOORWAY = '#2b2019';
/** Old bronze with a green skin. */
const BRONZE = '#75623f';
const BRONZE_GREEN = '#61776a';

/** Smooth 0..1 step. */
function smooth(from: number, to: number, value: number): number {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

/** Large soft patches of weathering around the tower, 0.88..1; joins up after a full turn. */
function weather(angle: number, y: number): number {
  const turns = (((angle / TAU) % 1) + 1) % 1;
  return 0.88 + 0.12 * (0.6 * noise2(turns * 12, y * 1.3, 12) + 0.4 * noise2(turns * 48, y * 0.9 + 30, 48));
}

/** A mesh builder for parts turned around the tower's axis. */
function roundBuilder(shade: (p: Point) => number): MeshBuilder {
  return new MeshBuilder({
    place: placeRound,
    uv: ([a, y, r]) => [a * 1.8 * 0.6, (y - r) * 0.6],
    shade: (p) => shade(p) * weather(p[0], p[1]),
  });
}

/** Texture place on the cut-block texture, which covers half the way round; `shift` keeps storeys from looking alike. */
function blockUv(angle: number, y: number, shift = 0): readonly [number, number] {
  return [(angle / TAU) * 2 + shift * 0.37, y / WALL_TILE + shift * 0.23];
}

/** A mesh builder for parts lying on a round wall that are made of cut blocks. */
function blockBuilder(radius: number, shift: number, shade: (p: Point) => number): MeshBuilder {
  return new MeshBuilder({ place: placeOnWall(radius), uv: ([x, y, out]) => blockUv(x / radius, y + out, shift), shade });
}

/** Turns a part into every bay, moving its texture along so that the blocks run on from bay to bay. */
function aroundBlocks(bays: number, floor: number): Copy[] {
  return Array.from({ length: bays }, (_, i) => {
    const angle = bayAngle(i, bays);
    return { matrix: ringMatrix(angle, 0, floor), shift: [(angle / TAU) * 2, 0] };
  });
}

/** A mesh builder for parts lying on a round wall. */
function wallBuilder(radius: number, shade?: (p: Point) => number): MeshBuilder {
  return new MeshBuilder({ place: placeOnWall(radius), uv: ([x, y, out]) => [x * 0.6 + out, y * 0.6 + out], shade });
}

/** Everything built of cut blocks: the solid cylinders, the arcades of the ground storey and belfry, the belfry floor and crown. */
export function buildWalls(): BufferGeometry {
  const parts: BufferGeometry[] = [];
  const ground = new MeshBuilder({
    place: placeRound, uv: ([a, y]) => blockUv(a, y),
    shade: ([a, y]) => {
      // Shadowed under the arches, and dirty near the foot.
      const top = 1 - 0.28 * smooth(1.9, 2.3, y);
      const foot = 0.72 + 0.28 * smooth(0.1, 0.7, y);
      const beside = Math.abs(Math.cos((a * GROUND_BAYS) / 2));
      return top * foot * (0.8 + 0.2 * smooth(0.12, 0.5, beside)) * weather(a, y);
    },
  });
  const bands = [[0.78, 0.82], [1.4, 1.44]] as const;
  const heights = [0.12, 0.3, 0.6, ...bands[0], ...bands[1], 1.9, 2.1, 2.32];
  addTurned(ground, heights.map((y): ProfilePoint => [GROUND.wallRadius, y]), RING_STEPS * 2, (row) =>
    bands.some(([low]) => low === heights[row]) ? GREY_MARBLE : '#ffffff');
  parts.push(ground.build());

  GALLERIES.forEach(({ floor, scale }, level) => {
    const wall = new MeshBuilder({
      place: placeRound, uv: ([a, y]) => blockUv(a, y, level + 1),
      shade: ([a, y]) => {
        const t = y - floor;
        return (1 - 0.5 * smooth(0.7, 1.24, t)) * (0.66 + 0.34 * smooth(0, 0.28, t)) * weather(a, y);
      },
    });
    const rows = [0, 0.26, 0.72, 0.98, 1.26];
    addTurned(wall, rows.map((t): ProfilePoint => [GALLERY.wallRadius * scale, floor + t]), RING_STEPS, () => '#ffffff');
    parts.push(wall.build());
  });
  return merge([...parts, buildGroundArcade(), buildBelfryArcade(), buildBelfryFloor(), buildCrown()]);
}

/** One arch of an open gallery, bent around the axis; bay 0 faces the front. */
export function buildGalleryArch(): BufferGeometry {
  const radius = GALLERY.columnRadius;
  const builder = wallBuilder(radius, ([, y, out]) =>
    (out < 0 ? 0.62 : 1) * (1 - 0.25 * smooth(1.2, 1.29, y)));
  addArchPanel(builder, {
    halfWidth: (radius * Math.PI) / GALLERY_BAYS, springY: GALLERY.springY, top: GALLERY.slabTop,
    holeRadius: 0.142, front: 0.045, back: -0.05, arcSteps: 10,
    mould: [[0, 0.058], [0.018, 0.062], [0.023, 0.076], [0.042, 0.07]],
    tones: {
      wall: PALETTE.stoneLight, reveal: PALETTE.stoneLight, back: PALETTE.stone,
      mould: (strip) => (strip === 1 ? PALETTE.stoneDark : WHITE_MARBLE),
    },
  });
  return builder.build();
}

/** One gallery column with the stone beam that ties it to the wall behind; its front faces +z. */
export function buildGalleryColumn(): BufferGeometry {
  const column = buildColumn({ height: GALLERY.springY, radius: 0.042, segments: 8, shaft: '#ffffff', carved: '#ffffff' });
  const beam = new MeshBuilder({
    place: ([x, y, z]) => [x, y, z], uv: ([x, y, z]) => [x + z, y], shade: ([, , z]) => 0.55 + 0.25 * smooth(-0.3, 0, z),
  });
  const [y0, y1] = [GALLERY.springY - 0.062, GALLERY.springY - 0.012];
  const [w, near, far] = [0.03, -0.05, -0.32];
  beam.skin([
    [[w, y0, near], [w, y0, far]], [[w, y1, near], [w, y1, far]], [[-w, y1, near], [-w, y1, far]],
    [[-w, y0, near], [-w, y0, far]], [[w, y0, near], [w, y0, far]],
  ], () => '#e9e0cf');
  return merge([column, beam.build()]);
}

/** Position and tint of one repeated gallery part. */
export interface Placement { readonly matrix: Matrix4; readonly color: Color }

/** Places the 180 gallery arches. */
export function placeGalleryArches(): Placement[] {
  const random = createRandom(5);
  return GALLERIES.flatMap(({ floor, scale }) => Array.from({ length: GALLERY_BAYS }, (_, bay) => ({
    matrix: ringMatrix(bayAngle(bay, GALLERY_BAYS), 0, floor).scale(new Vector3(scale, 1, scale)),
    color: new Color().setScalar(weather(bayAngle(bay, GALLERY_BAYS), floor + 1) * (0.94 + 0.08 * random())),
  })));
}

/** Places the 180 gallery columns: mostly white marble, some honey-coloured, a few grey. */
export function placeGalleryColumns(): Placement[] {
  const random = createRandom(9);
  return GALLERIES.flatMap(({ floor, scale }) => Array.from({ length: GALLERY_BAYS }, (_, i) => {
    const pick = random();
    const tone = pick < 0.6 ? WHITE_MARBLE : pick < 0.82 ? PALETTE.stone : pick < 0.94 ? PALE_GREY : GRANITE;
    return {
      matrix: ringMatrix(columnAngle(i, GALLERY_BAYS), GALLERY.columnRadius * scale, floor),
      color: new Color(tone).multiplyScalar(0.95 + 0.08 * random()),
    };
  }));
}

/** The bell chamber's wall: striped blocks, six large bell openings and six small high ones. */
export function buildBelfryWall(): BufferGeometry {
  const { wallRadius, innerRadius, floor } = BELFRY;
  const top = 1.96;
  const uv = ([x, y, out]: Point): readonly [number, number] => [(x / wallRadius / TAU) * 2 + out * 0.4, y / STRIPED_TILE];
  const shade = ([, y, out]: Point) =>
    (out < 0 ? 0.6 : 1) * (0.7 + 0.3 * smooth(0, 0.35, y)) * (1 - 0.3 * smooth(1.5, 1.9, y));
  const shape = {
    bottom: 0, top, front: 0, back: innerRadius - wallRadius, mould: [] as const, wallSteps: 3,
    tones: { wall: '#ffffff', reveal: '#ffffff', back: '#ffffff', mould: () => '#ffffff' },
  };
  const broad = new MeshBuilder({ place: placeOnWall(wallRadius), uv, shade });
  addArchPanel(broad, { ...shape, halfWidth: wallRadius * (TAU / 18), springY: 0.92, holeRadius: 0.17, sill: 0.07, arcSteps: 14 });
  const narrow = new MeshBuilder({ place: placeOnWall(wallRadius), uv, shade });
  addArchPanel(narrow, { ...shape, halfWidth: wallRadius * (TAU / 36), springY: 1.5, holeRadius: 0.095, sill: 1.1, arcSteps: 10 });
  const pairs = Array.from({ length: BELFRY_PAIRS }, (_, i) => bayAngle(i, BELFRY_PAIRS));
  const at = (offset: number): Copy[] =>
    pairs.map((a) => ({ matrix: ringMatrix(a + offset, 0, floor), shift: [((a + offset) / TAU) * 2, 0] }));
  return merge([copies(broad.build(), at(TAU / 12)), copies(narrow.build(), at(0))]);
}

/** Alternates white and grey wedge stones around an arch. */
function wedges(count: number): (along: number) => string {
  return (along) => (Math.floor(Math.min(0.999, Math.max(0, along)) * count) % 2 ? GREY_MARBLE : WHITE_MARBLE);
}

/** Everything carved from plain marble that is not part of a gallery bay, plus the wooden door and bell yokes. */
export function buildCarvedParts(): BufferGeometry {
  return merge([...buildGroundCarving(), ...GALLERIES.map((_, level) => buildCornice(level)), ...buildBelfryCarving(), buildDoorways()]);
}

/** The wall above the fifteen blind arches of the ground storey, standing out from the wall behind. */
function buildGroundArcade(): BufferGeometry {
  const { faceRadius, springY, slabTop } = GROUND;
  const arcade = blockBuilder(faceRadius, 0.5, ([, y]) => 1 - 0.22 * smooth(2.42, 2.57, y));
  addArchPanel(arcade, {
    halfWidth: (faceRadius * Math.PI) / GROUND_BAYS, springY, top: slabTop, holeRadius: GROUND_ARCH.outer - 0.004, front: 0, back: -0.13,
    arcSteps: GROUND_ARCH.steps, mould: [], wallSteps: 2, tones: { wall: '#ffffff', mould: () => '#ffffff' },
  });
  return copies(arcade.build(), aroundBlocks(GROUND_BAYS, 0));
}

/** Half-columns, diamonds, inlaid triangles, stepped foot, cornice and door of the ground storey. */
function buildGroundCarving(): BufferGeometry[] {
  const { wallRadius, faceRadius, columnRadius, springY } = GROUND;
  const archRing = buildArchRing(faceRadius, springY, GROUND_ARCH);
  const bays = Array.from({ length: GROUND_BAYS }, (_, i) => i);
  const random = createRandom(31);

  const inlay = wallBuilder(faceRadius);
  inlay.quad([0, 2.3, 0.004], [0.085, 2.53, 0.004], [-0.085, 2.53, 0.004], [-0.085, 2.53, 0.004], GREY_MARBLE);

  const diamond = wallBuilder(wallRadius, ([, y]) => 1 - 0.2 * smooth(2.05, 2.25, y));
  const centre = [0, 2.025] as const;
  addDiamond(diamond, centre, [
    [0.212, 0], [0.21, 0.02], [0.178, 0.02], [0.17, 0.008], [0.142, 0.008], [0.138, 0.022], [0.108, 0.022], [0.1, 0.004], [0, 0.004],
  ], [GREY_MARBLE, GREY_MARBLE, WHITE_MARBLE, WHITE_MARBLE, GREY_MARBLE, GREY_MARBLE, WHITE_MARBLE, PALETTE.stone]);
  addArcs(diamond, centre, [[0.056, 0.004], [0.05, 0.016], [0.034, 0.018], [0.026, 0.008], [0, 0.026]], 10,
    (ring, along) => (ring === 1 && Math.floor(along * 10) % 2 ? GREY_MARBLE : WHITE_MARBLE), TAU);

  const foot = roundBuilder(([, y]) => 0.74 + 0.26 * smooth(-0.1, 0.1, y));
  addTurned(foot, [
    [2.06, -0.32], [2.06, 0.03], [2.045, 0.045], [1.985, 0.048], [1.985, 0.1], [1.97, 0.115], [1.84, 0.118], [1.82, 0.15], [1.79, 0.165],
    [wallRadius - 0.01, 0.17],
  ], RING_STEPS, () => PALETTE.stone);

  const columnFoot = 0.115;
  const column = (shaft: string) => buildColumn({ height: springY - columnFoot, radius: 0.092, segments: 16, shaft, carved: WHITE_MARBLE, detailed: true });
  const columnAt = (i: number): Copy => {
    const light = 235 + Math.round(random() * 20);
    return { matrix: ringMatrix(columnAngle(i, GROUND_BAYS), columnRadius, columnFoot), tint: `rgb(${light},${light},${light})`, shift: [i * 0.37, i * 0.61] };
  };
  const isPale = (i: number) => i % 5 === 3;
  const spread = (offset: (i: number, bays: number) => number): Copy[] =>
    bays.map((i) => ({ matrix: ringMatrix(offset(i, GROUND_BAYS)), shift: [i * 0.31, i * 0.17] }));
  return [
    copies(archRing, spread(bayAngle)), copies(inlay.build(), spread(columnAngle)), copies(diamond.build(), spread(bayAngle)),
    copies(column(GRANITE), bays.filter((i) => !isPale(i)).map(columnAt)),
    copies(column(WHITE_MARBLE), bays.filter(isPale).map(columnAt)),
    foot.build(), buildGroundCornice(), buildDoor(),
  ];
}

/** The heavy moulding that ends the ground storey and carries the first gallery. */
function buildGroundCornice(): BufferGeometry {
  const { slabTop, top, faceRadius } = GROUND;
  const builder = roundBuilder(([, y]) => 0.7 + 0.3 * smooth(slabTop, top - 0.04, y));
  addTurned(builder, [
    [1.72, slabTop - 0.01], [faceRadius, slabTop], [1.885, slabTop + 0.01], [1.885, slabTop + 0.05], [1.9, slabTop + 0.055], [1.925, slabTop + 0.085],
    [1.96, slabTop + 0.1], [1.965, slabTop + 0.115], [1.965, top - 0.015], [1.95, top], [1.45, top],
  ], RING_STEPS, (row) => (row === 2 ? PALE_GREY : WHITE_MARBLE));
  return builder.build(0.5);
}

/** Ceiling, cornice and walkway above one gallery. The walkway of the highest one is part of the belfry floor. */
function buildCornice(level: number): BufferGeometry {
  const { floor, top, scale } = GALLERIES[level]!;
  const slabTop = floor + GALLERY.slabTop;
  const next = GALLERIES[level + 1];
  const builder = roundBuilder(([, y, r]) => {
    if (y < slabTop) return 0.6;
    const under = 0.66 + 0.34 * smooth(slabTop, top - 0.05, y);
    return y > top - 0.004 ? 0.72 + 0.28 * smooth(1.55, 1.8, r / scale) : under;
  });
  const profile: ProfilePoint[] = [
    [GALLERY.wallRadius, slabTop - 0.05], [1.77, slabTop - 0.05], [1.77, slabTop], [1.845, slabTop], [1.868, slabTop + 0.008], [1.868, slabTop + 0.036],
    [1.9, slabTop + 0.072], [1.95, slabTop + 0.09], [1.95, top - 0.016], [1.936, top],
  ];
  const ring = profile.map(([r, y]): ProfilePoint => [r * scale, y]);
  addTurned(builder, next ? [...ring, [next.scale * GALLERY.wallRadius - 0.02, top]] : ring, RING_STEPS, (row) => (row === 4 || row === 0 ? PALE_GREY : WHITE_MARBLE));
  return builder.build(0.5);
}

/** The wall above the eighteen small arches around the bell chamber. */
function buildBelfryArcade(): BufferGeometry {
  const { floor, faceRadius, springY, slabTop } = BELFRY;
  const arcade = blockBuilder(faceRadius, 3.3, ([, y]) => 1 - 0.25 * smooth(1.8, 1.92, y));
  addArchPanel(arcade, {
    halfWidth: (faceRadius * Math.PI) / BELFRY_ARCHES, springY, top: slabTop, holeRadius: BELFRY_ARCH.outer - 0.004, front: 0, back: -0.075,
    arcSteps: BELFRY_ARCH.steps, mould: [], tones: { wall: '#ffffff', mould: () => '#ffffff' },
  });
  return copies(arcade.build(), aroundBlocks(BELFRY_ARCHES, floor));
}

/** The carved, stepped ring of wedge stones that lines one arch, from the wall face to deep inside the opening. */
function buildArchRing(wallRadius: number, springY: number, arch: typeof GROUND_ARCH | typeof BELFRY_ARCH): BufferGeometry {
  const { inner, outer, depth, steps } = arch;
  const width = outer - inner;
  const builder = wallBuilder(wallRadius, ([, , out]) => (out < -0.01 ? 0.72 : 1));
  addArcs(builder, [0, springY], [
    [outer, 0], [outer - width * 0.08, 0.028], [outer - width * 0.45, 0.032], [outer - width * 0.52, 0.013], [inner + 0.008, 0.013], [inner, 0.004], [inner, -depth],
  ], steps, (ring, along) => (ring === 2 ? GREY_MARBLE : Math.floor(along * 9) % 2 ? PALETTE.stoneLight : WHITE_MARBLE));
  return builder.build();
}

/** The terrace around and inside the bell chamber, paved in rings. */
function buildBelfryFloor(): BufferGeometry {
  const { floor, columnRadius } = BELFRY;
  const edge = 1.936 * GALLERIES[GALLERIES.length - 1]!.scale;
  const builder = new MeshBuilder({
    place: placeRound, uv: ([a, , r]) => blockUv(a, r * 0.8, 1.7),
    shade: ([a, y, r]) => weather(a, y + r) * (r < columnRadius ? 0.6 : 0.68 + 0.32 * smooth(columnRadius, 1.55, r)),
  });
  addTurned(builder, [[edge, floor], [1.55, floor], [columnRadius, floor], [0, floor]], RING_STEPS, () => '#ffffff');
  return builder.build();
}

/** The crown of the tower: frieze, ledge on corbels, low parapet, and the ring-shaped roof walk with its open middle. */
function buildCrown(): BufferGeometry {
  const { floor, top, faceRadius, innerRadius, corniceRadius } = BELFRY;
  const inside = innerRadius - 0.13;
  const h = (y: number) => floor + y;
  const builder = new MeshBuilder({
    place: placeRound, uv: ([a, y, r]) => blockUv(a, y - r, 2.6),
    shade: ([a, y, r]) => weather(a, y) * (r < 1.2 && y < h(2.3) ? 0.6 : 0.72 + 0.28 * smooth(h(2.22), h(2.36), y)),
  });
  addTurned(builder, [
    [inside, h(1.95)], [faceRadius, h(1.915)], [1.3, h(1.925)], [1.3, h(2.27)], [1.4, h(2.27)], [1.415, h(2.3)], [1.445, h(2.335)],
    [corniceRadius, h(2.35)], [corniceRadius, h(2.405)], [1.455, h(2.42)], [1.425, h(2.425)], [1.425, top - 0.012], [1.413, top],
    [1.352, top], [1.34, top - 0.012], [1.34, h(2.43)], [inside, h(2.43)], [inside, h(1.95)],
  ], RING_STEPS, () => '#ffffff');
  return builder.build(0.5);
}

/** Columns, banded bell arches, fans, corbels and yokes of the bell chamber. */
function buildBelfryCarving(): BufferGeometry[] {
  const { floor, wallRadius, faceRadius, columnRadius, springY } = BELFRY;
  const pairs = Array.from({ length: BELFRY_PAIRS }, (_, i) => bayAngle(i, BELFRY_PAIRS));
  const at = (offsets: readonly number[]): Copy[] =>
    pairs.flatMap((a) => offsets.map((o) => ({ matrix: ringMatrix(a + o, 0, floor), shift: [a + o, a * 0.4] as const })));

  const band = wallBuilder(wallRadius);
  const bandTone = wedges(17);
  addArcs(band, [0, 0.92], [[0.305, 0], [0.302, 0.03], [0.294, 0.036], [0.176, 0.036], [0.17, 0.028], [0.17, -0.02]], 34,
    (ring, along) => (ring < 2 ? WHITE_MARBLE : bandTone(along)));
  for (const side of [-1, 1]) {
    const x: [number, number] = side < 0 ? [-0.305, -0.17] : [0.17, 0.305];
    addBlock(band, x, [0.86, 0.92], [0, 0.045], 0.008, WHITE_MARBLE);
  }
  addBlock(band, [-0.055, 0.055], [1.43, springY], [0, 0.1], 0.02, WHITE_MARBLE);
  addBlock(band, [-0.035, 0.035], [1.36, 1.43], [0, 0.06], 0.02, PALETTE.stone);

  const fan = wallBuilder(wallRadius, () => 0.85);
  const fanTone = wedges(9);
  addArcs(fan, [0, springY], [[0.17, 0.006], [0.055, 0.006], [0.05, 0.016], [0, 0.016]], 18,
    (ring, along) => (ring === 0 ? fanTone(along) : PALETTE.stone));

  const column = buildColumn({ height: springY, radius: 0.045, segments: 10, shaft: WHITE_MARBLE, carved: WHITE_MARBLE });
  const columns = pairs.flatMap((a) => [-1, 1].map((side): Copy => ({
    matrix: ringMatrix(a + (side * TAU) / 36, columnRadius, floor), shift: [a + side, a],
  })));

  const corbel = wallBuilder(1.3, ([, y]) => 0.6 + 0.4 * smooth(2.04, 2.18, y));
  addBlock(corbel, [-0.04, 0.04], [2.15, 2.27], [0, 0.1], 0.012, WHITE_MARBLE);
  addBlock(corbel, [-0.026, 0.026], [2.07, 2.15], [0, 0.055], 0.012, PALETTE.stone);
  const corbels = Array.from({ length: 54 }, (_, i): Copy => ({ matrix: ringMatrix(bayAngle(i, 54), 0, floor), shift: [i * 0.29, i * 0.13] }));

  const yoke = wallBuilder(BELL_RING, () => 0.8);
  addBlock(yoke, [-0.23, 0.23], [0.93, 1.0], [-0.04, 0.04], 0.012, PALETTE.woodDark);
  return [
    copies(buildArchRing(faceRadius, springY, BELFRY_ARCH), aroundBlocks(BELFRY_ARCHES, floor)),
    copies(band.build(), at([TAU / 12])), copies(fan.build(), at([TAU / 12 - TAU / 36, TAU / 12 + TAU / 36])),
    copies(column, columns), copies(corbel.build(), corbels), copies(yoke.build(), at([TAU / 12])),
  ];
}

/** Distance of the bells from the axis: in the middle of their openings. */
const BELL_RING = 1.08;

/** The seven bronze bells: one in each large opening and a small one in the high opening at the front. */
export function buildBells(): BufferGeometry {
  const builder = new MeshBuilder({ place: placeRound, uv: ([a, y]) => [a * 0.4, y * 2], shade: ([, y]) => 0.75 + 0.25 * smooth(-1, -0.7, y) });
  // A bell one unit high, hanging from the origin; the last points turn inside.
  addTurned(builder, [
    [0.3, -0.98], [0.42, -1], [0.45, -0.97], [0.4, -0.86], [0.32, -0.68], [0.28, -0.45], [0.27, -0.25], [0.23, -0.14], [0.1, -0.09], [0.08, 0],
  ], 16, (row) => (row === 3 || row === 6 ? BRONZE : row > 6 || row < 2 ? BRONZE_GREEN : BRONZE));
  addTurned(builder, [[0.2, -0.3], [0.26, -0.7], [0.3, -0.98]], 16, () => DOORWAY);
  const large = Array.from({ length: BELFRY_PAIRS }, (_, i): Copy => {
    const size = 0.33 + 0.035 * ((i * 2) % 3);
    return { matrix: ringMatrix(bayAngle(i + 0.5, BELFRY_PAIRS), BELL_RING, BELFRY.floor + 0.94).scale(new Vector3().setScalar(size)) };
  });
  const small: Copy = { matrix: ringMatrix(0, BELL_RING + 0.03, BELFRY.floor + 1.58).scale(new Vector3().setScalar(0.2)) };
  return copies(builder.build(), [...large, small]);
}

/** The entrance: stone frame, carved lintel, round field above it, and a studded wooden door with two leaves. */
function buildDoor(): BufferGeometry {
  const sill = 0.17;
  const head = 0.98;
  const builder = wallBuilder(GROUND.wallRadius, ([x, y, out]) => {
    const inDoorway = Math.abs(x) < 0.15 && y < head && out < 0.05;
    return inDoorway ? 0.62 + 0.38 * smooth(head, head - 0.5, y) : 1;
  });
  for (const side of [-1, 1]) {
    const span = (a: number, b: number): [number, number] => (side < 0 ? [-b, -a] : [a, b]);
    addBlock(builder, span(0.15, 0.215), [sill, head], [0, 0.075], 0.012, WHITE_MARBLE);
    addBlock(builder, span(0.14, 0.225), [head - 0.06, head], [0, 0.092], 0.012, WHITE_MARBLE);
    for (let plank = 0; plank < 3; plank++) {
      addBlock(builder, span(0.003 + plank * 0.049, 0.05 + plank * 0.049), [sill, head], [0, 0.018], 0.005,
        plank === 1 ? PLANK_LIGHT : PALETTE.woodDark);
    }
  }
  for (const y of [0.3, 0.56, 0.82]) addBlock(builder, [-0.145, 0.145], [y, y + 0.035], [0.012, 0.028], 0.004, IRON);
  addBlock(builder, [-0.235, 0.235], [head, head + 0.1], [0, 0.085], 0.01, WHITE_MARBLE);
  addBlock(builder, [-0.2, 0.2], [head + 0.03, head + 0.07], [0.08, 0.09], 0.006, PALETTE.stoneDark);
  addBlock(builder, [-0.26, 0.26], [head + 0.1, head + 0.14], [0, 0.115], 0.014, WHITE_MARBLE);
  const spring = head + 0.14;
  addArcs(builder, [0, spring], [[0.222, 0], [0.22, 0.06], [0.21, 0.07], [0.19, 0.07], [0.184, 0.055], [0.168, 0.055], [0.162, 0.008], [0, 0.008]], 18,
    (ring) => (ring === 3 ? GREY_MARBLE : ring === 6 ? PALETTE.stoneDark : WHITE_MARBLE));
  // A mother and child between two kneeling figures, only hinted at.
  for (const [x, size] of [[-0.09, 0.05], [0, 0.085], [0.09, 0.05]] as const) {
    addBlock(builder, [x - size * 0.5, x + size * 0.5], [spring, spring + size], [0, 0.04], 0.014, WHITE_MARBLE);
    addArcs(builder, [x, spring + size * 1.2], [[size * 0.32, 0.008], [size * 0.28, 0.035], [0, 0.045]], 8, () => WHITE_MARBLE, TAU);
  }
  return builder.build();
}

/** The doors from the stair to the galleries: a dark opening in a plain frame, one or two per gallery. */
function buildDoorways(): BufferGeometry {
  return merge(GALLERIES.flatMap(({ floor, scale }, level) =>
    [level * 1.9 + 0.42, level * 1.9 + 3.5].map((angle) => {
      const builder = wallBuilder(GALLERY.wallRadius * scale);
      const [low, high] = [0.02, 0.62];
      for (const side of [-1, 1]) {
        addBlock(builder, side < 0 ? [-0.125, -0.09] : [0.09, 0.125], [low, high], [-0.01, 0.028], 0.006, PALETTE.stone);
      }
      addBlock(builder, [-0.14, 0.14], [high, high + 0.045], [-0.01, 0.036], 0.008, PALETTE.stone);
      builder.quad([-0.09, low, 0.004], [0.09, low, 0.004], [0.09, high, 0.004], [-0.09, high, 0.004], DOORWAY);
      // Snap to the middle of a bay, so that no column hides the door.
      const bay = Math.round((angle / TAU) * GALLERY_BAYS);
      return copies(builder.build(), [{ matrix: ringMatrix(bayAngle(bay, GALLERY_BAYS), 0, floor) }]);
    })));
}

/** The level stone basin around the foot (it does not lean): dark sunken floor and a rounded kerb covering the paving. */
export function buildBasin(): BufferGeometry {
  const builder = new MeshBuilder({
    place: placeRound,
    uv: ([a, y, r]) => [a * 2.2 * 0.6, (r + y) * 0.6],
    shade: ([a, y, r]) => weather(a, r) * (y < 0.02 ? 0.55 + 0.4 * smooth(1.95, 2.2, r) * (1 - 0.4 * smooth(2.24, 2.32, r)) : 1),
  });
  addTurned(builder, [
    [2.52, -0.05], [2.52, 0.02], [2.5, 0.04], [2.47, 0.045], [2.46, 0.085], [2.44, 0.105], [2.34, 0.105], [2.32, 0.085], [2.32, 0.012],
    [2.2, 0.012], [2.05, 0.012], [1.7, 0.012],
  ], RING_STEPS, (row) => (row > 7 ? PALETTE.stoneDark : PALETTE.stone));
  return builder.build(0.5);
}
