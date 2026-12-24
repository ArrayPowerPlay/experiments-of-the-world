/**
 * The three model towns behind their stone floors. All places are measured from the foot of the town's stick: x to the south, z to the
 * visitor. Everything stands at z < -1, behind the lane of the shadow, and lower than 1.8.
 */
import type { BufferGeometry } from 'three';
import { PALETTE } from '../../../../scene/look';
import { FLOOR, THIRD_BLOCK } from '../../layout';
import { BlockBuilder } from './blocks';

/** The strip of ground a town may use, from the stone floor back to the fields of the Nile. */
export const TOWN = { front: -1.02, back: -2.16, highest: 1.8 } as const;

const DOOR = PALETTE.woodDark;
const DARK = '#3a291d';

/** Paved ground under a town, so that it moves as one piece and always touches the curved sand. */
function court(town: BlockBuilder, from: number, to: number, color: string): void {
  const depth = TOWN.front - TOWN.back;
  town.box((from + to) / 2, -0.22, (TOWN.front + TOWN.back) / 2, to - from, 0.2, depth, { color, vary: 0, foot: 0.4, bevel: 0.03 });
}

/** Height of the court's surface. */
const COURT_TOP = -0.02;

/** Flat-roofed house with parapet, door, small windows and the ends of its roof beams. The front looks to the visitor. */
function house(town: BlockBuilder, x: number, z: number, width: number, height: number, depth: number, wall: string, door = true, base = COURT_TOP): void {
  const front = z + depth / 2;
  const style = { color: wall, vary: 0.12, foot: 0.28, bevel: 0.022, taper: 0.035 };
  town.box(x, base, z, width, height, depth, style);
  // Parapet: four low walls round a sunken roof.
  const [w, d, t, h] = [width * 0.965, depth * 0.965, 0.045, 0.07];
  const top = base + height - 0.012;
  const rim = { color: wall, vary: 0.08, foot: 0, bevel: 0.014 };
  town.box(x, top, z + d / 2 - t / 2, w, h, t, rim).box(x, top, z - d / 2 + t / 2, w, h, t, rim);
  town.box(x - w / 2 + t / 2, top, z, t, h, d - 2 * t, rim).box(x + w / 2 - t / 2, top, z, t, h, d - 2 * t, rim);
  for (let i = 0; i < Math.floor(width / 0.13); i++) {
    const at = x - width / 2 + 0.075 + i * 0.13;
    if (at < x + width / 2 - 0.04) town.box(at, base + height * 0.86, front, 0.024, 0.024, 0.05, { color: PALETTE.woodDark, bevel: 0, foot: 0 });
  }
  const doorX = x + (town.next() < 0.5 ? -1 : 1) * width * 0.18;
  if (door) {
    town.box(doorX, base, front - 0.012, 0.15, 0.29, 0.03, { color: wall, vary: 0.3, foot: 0.2, bevel: 0.01 });
    town.box(doorX, base, front - 0.004, 0.105, 0.25, 0.03, { color: DOOR, vary: 0.2, bevel: 0.004 });
  }
  const windows = Math.max(1, Math.floor(width / 0.33));
  for (let i = 0; i < windows; i++) {
    const at = x + ((i + 0.5) / windows - 0.5) * width * 0.86;
    if (door && height < 0.7 && Math.abs(at - doorX) < 0.12) continue;
    town.box(at, base + height * 0.62, front - 0.016, 0.06, 0.085, 0.03, { color: DARK, vary: 0, foot: 0, bevel: 0 });
    town.box(at, base + height * 0.62 - 0.018, front - 0.005, 0.085, 0.016, 0.03, { color: wall, vary: 0.2, foot: 0, bevel: 0.004 });
  }
}

/** Cloth on four thin poles, sagging a little, in stripes. */
function awning(town: BlockBuilder, x: number, z: number, width: number, depth: number, height: number, dye: string): void {
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    town.drum(x + sx * width * 0.46, COURT_TOP, z + sz * depth * 0.44, 0.011, height + (sz < 0 ? 0.05 : 0), { color: PALETTE.wood }, 0.009, 6);
  }
  const stripes = 7;
  for (let i = 0; i < stripes; i++) {
    const at = (i + 0.5) / stripes - 0.5;
    const sag = 0.05 * (1 - 4 * at * at);
    town.box(x + at * width, COURT_TOP + height + 0.02 - sag, z, width / stripes + 0.002, 0.012, depth, {
      color: i % 2 === 0 ? dye : PALETTE.linen, vary: 0.05, foot: 0, bevel: 0, lean: 0.35 * at,
    });
  }
}

/** A row of clay jars. */
function jars(town: BlockBuilder, x: number, z: number, count: number): void {
  for (let i = 0; i < count; i++) {
    const size = 0.75 + 0.5 * town.next();
    const [px, pz] = [x + i * 0.085, z + 0.05 * (town.next() - 0.5)];
    town.drum(px, COURT_TOP, pz, 0.018 * size, 0.05 * size, { color: PALETTE.terracotta, vary: 0.35, foot: 0.3 }, 0.038 * size, 10);
    town.drum(px, COURT_TOP + 0.05 * size, pz, 0.038 * size, 0.035 * size, { color: PALETTE.terracotta, vary: 0.3, foot: 0 }, 0.017 * size, 10);
  }
}

/** Alexandria: the lighthouse, a Greek temple for the library and its scholars, and white houses. Triangles: about 14,000. */
export function buildAlexandria(): BufferGeometry {
  const town = new BlockBuilder(331, 4);
  const white = PALETTE.stoneLight;
  const cream = PALETTE.stone;
  court(town, -FLOOR.north, FLOOR.south, PALETTE.paving);

  // Lighthouse: court wall, square tower, eight-sided tower, round lantern with its fire, figure on top.
  const [lx, lz] = [-2.42, -1.66];
  town.box(lx, COURT_TOP, lz, 0.82, 0.14, 0.82, { color: cream, foot: 0.3, bevel: 0.02 });
  town.box(lx, COURT_TOP + 0.13, lz, 0.72, 0.03, 0.72, { color: white, foot: 0, bevel: 0.01 });
  let y = COURT_TOP + 0.16;
  // Courses of stone, each a hair narrower than the one below.
  for (let i = 0; i < 8; i++) {
    const width = 0.4 - 0.013 * i;
    town.box(lx, y, lz, width, 0.094, width, { color: white, vary: 0.13, foot: 0.05, bevel: 0.009, taper: 0.02 });
    if (i > 0 && i % 2 === 1) town.box(lx + 0.05 * (i % 4 === 1 ? -1 : 1), y + 0.02, lz + width / 2 - 0.012, 0.035, 0.055, 0.03, { color: DARK, vary: 0, bevel: 0 });
    y += 0.092;
  }
  town.box(lx, COURT_TOP + 0.16, lz + 0.19, 0.11, 0.18, 0.04, { color: DOOR, bevel: 0.006 });
  town.box(lx, y, lz, 0.37, 0.035, 0.37, { color: cream, foot: 0, bevel: 0.01 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) town.cone(lx + sx * 0.155, y + 0.035, lz + sz * 0.155, 0.02, 0.06, { color: PALETTE.brass, foot: 0 }, 8);
  y += 0.035;
  for (let i = 0; i < 4; i++) town.drum(lx, y + i * 0.082, lz, 0.128 - 0.006 * i, 0.081, { color: white, vary: 0.12, foot: 0.06 }, 0.124 - 0.006 * i, 8);
  y += 0.328;
  town.drum(lx, y, lz, 0.13, 0.028, { color: cream, foot: 0 }, 0.13, 8);
  y += 0.028;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.5;
    town.drum(lx + 0.068 * Math.cos(a), y, lz + 0.068 * Math.sin(a), 0.012, 0.13, { color: white, foot: 0 }, 0.01, 8);
  }
  town.drum(lx, y, lz, 0.034, 0.03, { color: PALETTE.brassDark }, 0.045, 10).cone(lx, y + 0.028, lz, 0.034, 0.075, { color: '#ffb347', vary: 0, foot: 0 }, 8);
  y += 0.13;
  town.drum(lx, y, lz, 0.092, 0.018, { color: cream, foot: 0 }, 0.092, 14).cone(lx, y + 0.018, lz, 0.084, 0.08, { color: PALETTE.terracotta, foot: 0 }, 14);
  town.drum(lx, y + 0.09, lz, 0.009, 0.09, { color: PALETTE.brass, foot: 0 }, 0.005, 6);

  // Temple of the Muses: three steps, columns all round, painted gable, tiled roof.
  const [tx, tz, tw, td] = [-1.2, -1.62, 1.12, 0.92];
  for (let i = 0; i < 3; i++) town.box(tx, COURT_TOP + i * 0.04, tz, tw - 0.07 * i, 0.041, td - 0.07 * i, { color: cream, vary: 0.05, foot: 0.12, bevel: 0.007 });
  const base = COURT_TOP + 0.12;
  const [cw, cd, ch] = [tw - 0.24, td - 0.24, 0.55];
  town.box(tx, base, tz - 0.05, cw - 0.2, ch, cd - 0.24, { color: PALETTE.paving, foot: 0.3 });
  town.box(tx, base, tz - 0.05 + (cd - 0.24) / 2, 0.17, 0.4, 0.025, { color: DOOR, bevel: 0.005 });
  const column = (x: number, z: number): void => {
    town.drum(x, base, z, 0.041, 0.022, { color: white, foot: 0 }, 0.036, 12);
    town.drum(x, base + 0.02, z, 0.032, ch - 0.055, { color: white, vary: 0.08, foot: 0.12 }, 0.026, 12);
    town.drum(x, base + ch - 0.037, z, 0.028, 0.02, { color: white, foot: 0 }, 0.042, 12);
    town.box(x, base + ch - 0.018, z, 0.086, 0.019, 0.086, { color: white, foot: 0, bevel: 0.004 });
  };
  for (let i = 0; i < 6; i++) for (const side of [-1, 1]) column(tx + (i / 5 - 0.5) * cw, tz + (side * cd) / 2);
  for (let i = 1; i < 4; i++) for (const side of [-1, 1]) column(tx + (side * cw) / 2, tz + (i / 4 - 0.5) * cd);
  town.box(tx, base + ch, tz, cw + 0.09, 0.052, cd + 0.09, { color: white, foot: 0, bevel: 0.007 });
  town.box(tx, base + ch + 0.05, tz, cw + 0.1, 0.045, cd + 0.1, { color: PALETTE.dyeBlue, vary: 0, foot: 0, bevel: 0.004 });
  for (let i = 0; i < 9; i++) town.box(tx + (i / 8 - 0.5) * (cw + 0.04), base + ch + 0.052, tz + cd / 2 + 0.045, 0.045, 0.041, 0.02, { color: white, foot: 0, bevel: 0.003 });
  town.box(tx, base + ch + 0.093, tz, cw + 0.17, 0.024, cd + 0.17, { color: white, foot: 0, bevel: 0.006 });
  const [roof, half, rise] = [base + ch + 0.116, cw / 2 + 0.085, 0.2];
  town.prism(tx, roof, tz, [[-half + 0.03, 0], [half - 0.03, 0], [0, rise - 0.012]], cd + 0.1, { color: PALETTE.dyeRed, vary: 0, foot: 0.1 });
  const slope = Math.atan2(rise, half);
  for (const side of [-1, 1]) {
    // Rows of tiles from the eaves to the ridge.
    for (let i = 0; i < 6; i++) {
      const at = (i + 0.5) / 6;
      town.box(tx + side * half * (1 - at), roof + rise * at - 0.008, tz, (half / Math.cos(slope) / 6) * 1.12, 0.022, cd + 0.17, {
        color: PALETTE.terracotta, vary: 0.2, foot: 0, bevel: 0.006, lean: -side * slope,
      });
    }
  }
  town.box(tx, roof + rise - 0.004, tz, 0.045, 0.03, cd + 0.18, { color: PALETTE.terracotta, foot: 0, bevel: 0.01 });
  town.cone(tx, roof + rise + 0.02, tz + cd / 2 + 0.06, 0.022, 0.075, { color: PALETTE.brass, foot: 0 }, 8);

  // White houses, stepped back, with a shady awning at the street.
  house(town, -0.1, -1.72, 0.62, 0.62, 0.62, white);
  house(town, -0.2, -1.88, 0.36, 0.34, 0.32, white, false, COURT_TOP + 0.6);
  house(town, 0.48, -1.62, 0.5, 0.46, 0.56, cream);
  house(town, 0.42, -2.0, 0.42, 0.78, 0.3, white, false);
  town.dome(0.48, COURT_TOP + 0.46, -1.62, 0.14, 0.5, { color: PALETTE.dyeBlue, vary: 0, foot: 0.2 });
  awning(town, 0.0, -1.24, 0.5, 0.24, 0.3, PALETTE.dyeRed);
  jars(town, -0.42, -1.13, 3);
  return town.build();
}

/** Syene: the gate of a temple, mud-brick houses, granaries, and the granite boulders of the cataract. Triangles: about 13,000. */
export function buildSyene(): BufferGeometry {
  const town = new BlockBuilder(332, 2);
  const [mud, pale, dark] = [PALETTE.mudBrick, PALETTE.mudBrickLight, PALETTE.mudBrickDark];
  court(town, -FLOOR.north, 2.45, PALETTE.mudBrickLight);

  // Temple gate: two sloping towers with a moulded top, the door between them, flags, and the hall behind.
  const gate = -2.05;
  const sandstone = PALETTE.sandstone;
  for (const side of [-1, 1]) {
    const x = gate + side * 0.4;
    town.box(x, COURT_TOP, -1.55, 0.6, 0.98, 0.34, { color: sandstone, vary: 0.05, foot: 0.25, taper: 0.17, bevel: 0.02 });
    town.box(x, COURT_TOP + 0.97, -1.55, 0.54, 0.035, 0.31, { color: PALETTE.sandDark, foot: 0, bevel: 0.012 });
    town.box(x, COURT_TOP + 1.0, -1.55, 0.6, 0.06, 0.36, { color: sandstone, foot: 0, bevel: 0.022 });
    // Reliefs: rows of small figures, only hinted at.
    for (let row = 0; row < 3; row++) for (let i = 0; i < 4 - (row === 2 ? 1 : 0); i++) {
      const lean = 0.17 * (0.2 + row * 0.27);
      town.box(x + (i - 1.5 + (row === 2 ? 0.5 : 0)) * 0.105, COURT_TOP + 0.2 + row * 0.26, -1.55 + 0.17 * (1 - lean) + 0.004, 0.042, 0.16, 0.012, {
        color: [PALETTE.dyeRed, PALETTE.sandDark, PALETTE.dyeBlue][(i + row) % 3] ?? PALETTE.sandDark, vary: 0.2, foot: 0, bevel: 0, taper: 0.4,
      });
    }
    town.drum(x + side * 0.12, COURT_TOP, -1.345, 0.013, 1.42, { color: PALETTE.wood, foot: 0.2 }, 0.009, 8);
    town.box(x + side * 0.12 + 0.075, COURT_TOP + 1.31, -1.345, 0.14, 0.075, 0.006, { color: side < 0 ? PALETTE.dyeRed : PALETTE.linen, foot: 0, bevel: 0, lean: -0.12 });
  }
  town.box(gate, COURT_TOP + 0.5, -1.55, 0.3, 0.2, 0.26, { color: sandstone, foot: 0, bevel: 0.015 });
  town.box(gate, COURT_TOP + 0.69, -1.55, 0.34, 0.045, 0.3, { color: PALETTE.sandLight, foot: 0, bevel: 0.016 });
  town.box(gate, COURT_TOP, -1.62, 0.24, 0.5, 0.05, { color: DARK, vary: 0, bevel: 0 });
  town.box(gate, COURT_TOP, -1.92, 1.0, 0.62, 0.42, { color: sandstone, foot: 0.2, bevel: 0.02 });

  // Houses of sun-dried brick, one on the roof of another, with an outside stair.
  house(town, -0.82, -1.66, 0.7, 0.58, 0.62, mud);
  house(town, -0.68, -1.78, 0.4, 0.36, 0.38, pale, false, COURT_TOP + 0.56);
  for (let i = 0; i < 6; i++) town.box(-0.4 + i * 0.062, COURT_TOP, -1.5, 0.064, 0.56 - i * 0.09, 0.15, { color: mud, vary: 0.1, foot: 0.2, bevel: 0.006 });
  house(town, 0.42, -1.72, 0.62, 0.48, 0.56, pale);
  house(town, 1.1, -1.6, 0.56, 0.66, 0.6, mud);
  house(town, 1.18, -1.98, 0.5, 0.92, 0.3, dark, false);
  awning(town, 0.42, -1.26, 0.52, 0.26, 0.32, PALETTE.dyeBlue);
  jars(town, 0.78, -1.14, 4);
  jars(town, -1.2, -1.2, 2);
  // Granaries: tall mud cones with a small hatch.
  for (const [x, z, size] of [[1.72, -1.72, 1], [2.08, -1.5, 0.84], [2.16, -1.92, 0.94]] as const) {
    town.drum(x, COURT_TOP, z, 0.2 * size, 0.3 * size, { color: pale, vary: 0.12, foot: 0.3 }, 0.19 * size, 18);
    town.dome(x, COURT_TOP + 0.3 * size, z, 0.19 * size, 0.5, { color: pale, vary: 0.1, foot: 0 });
    town.box(x, COURT_TOP + 0.24 * size, z + 0.186 * size, 0.07, 0.075, 0.03, { color: DOOR, bevel: 0.004 });
  }
  // Boulders of the first cataract, on the open sand at the end of the slab. They leave the foot of the sun's stand free.
  for (const [x, z, w, h, d] of [
    [2.86, -1.72, 0.6, 0.5, 0.48], [3.4, -1.95, 0.54, 0.64, 0.42], [2.72, -1.28, 0.26, 0.2, 0.24], [3.0, -1.36, 0.15, 0.12, 0.15],
  ] as const) {
    town.boulder(x, -0.16 - h * 0.12, z, w, h, d, { color: PALETTE.granite, vary: 0.22, foot: 0.35 });
  }
  return town.build();
}

/** The third city: timber houses with steep thatched roofs, because so far north it is cool and it rains. About 6,000 triangles. */
export function buildThird(): BufferGeometry {
  const town = new BlockBuilder(333, 4);
  court(town, -THIRD_BLOCK.north + 0.25, THIRD_BLOCK.south, PALETTE.grass);
  /** One hut: log walls, gable, thatch in layers. The ridge runs along x or towards the visitor. */
  const hut = (x: number, z: number, width: number, depth: number, wall: number): void => {
    const logs = 5;
    for (let i = 0; i < logs; i++) {
      town.box(x, COURT_TOP + (i * wall) / logs, z, width - (i % 2) * 0.02, wall / logs + 0.004, depth - (i % 2) * 0.02, {
        color: PALETTE.wood, vary: 0.3, foot: 0.25, bevel: 0.016,
      });
    }
    const front = z + depth / 2;
    town.box(x - width * 0.16, COURT_TOP, front - 0.006, 0.12, wall * 0.72, 0.03, { color: DOOR, bevel: 0.005 });
    town.box(x + width * 0.22, COURT_TOP + wall * 0.42, front - 0.008, 0.075, 0.075, 0.03, { color: DARK, bevel: 0 });
    const [half, rise] = [width / 2 + 0.07, width * 0.52];
    const top = COURT_TOP + wall - 0.01;
    town.prism(x, top, z, [[-half + 0.07, 0], [half - 0.07, 0], [0, rise - 0.05]], depth, { color: PALETTE.woodLight, vary: 0.1, foot: 0.2 });
    const slope = Math.atan2(rise, half);
    for (const side of [-1, 1]) for (let i = 0; i < 5; i++) {
      const at = (i + 0.45) / 5;
      town.box(x + side * half * (1 - at), top + rise * at - 0.03, z, (half / Math.cos(slope) / 5) * 1.25, 0.05, depth + 0.13, {
        color: PALETTE.ropeDark, vary: 0.25, foot: 0.1, bevel: 0.014, lean: -side * (slope - 0.05),
      });
    }
    town.box(x, top + rise - 0.03, z, 0.07, 0.05, depth + 0.15, { color: PALETTE.woodDark, foot: 0, bevel: 0.018 });
  };
  hut(-2.3, -1.62, 0.7, 0.62, 0.36);
  hut(-1.2, -1.72, 0.86, 0.66, 0.42);
  hut(-0.1, -1.58, 0.64, 0.6, 0.34);
  // Woodpile and fence.
  for (let i = 0; i < 9; i++) town.box(-1.78 + (i % 4) * 0.055, COURT_TOP + Math.floor(i / 4) * 0.05, -1.3, 0.048, 0.048, 0.22, { color: PALETTE.woodLight, vary: 0.4, foot: 0, bevel: 0.016 });
  for (let i = 0; i < 8; i++) town.box(0.3 + (i % 8) * 0.062, COURT_TOP, -1.12, 0.024, 0.2 + 0.03 * town.next(), 0.02, { color: PALETTE.wood, vary: 0.3, bevel: 0, lean: 0.06 * (town.next() - 0.5) });
  town.box(0.52, COURT_TOP + 0.12, -1.106, 0.5, 0.022, 0.012, { color: PALETTE.woodDark, bevel: 0.003 });
  return town.build();
}
