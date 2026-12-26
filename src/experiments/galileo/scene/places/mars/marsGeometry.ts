/**
 * Procedural 3D geometry builders for the Mars diorama: undulating terrain surface,
 * stratified cut rock edge, and a single merged mesh of hand-made sedimentary mesas/outcrops
 * (irregular outlines, mixed thick and thin beds, broken ledges, drifted sand aprons) plus
 * plain angular/rounded boulders and pebbles. Emits UVs for the baked rock texture & normal map.
 */
import { BufferGeometry, Color, Float32BufferAttribute } from 'three';
import { createRandom } from '../../../../../scene/random';
import { BASE_RADIUS } from '../../../layout';
import { SOIL_RADIUS } from '../../ground/groundPlan';
import { MARS_EDGE_BOTTOM, marsHeight, rockPlacements, type RockSpec } from './marsPlan';
import { MARS_PALETTE } from './marsSurfaces';

/** Builds the round Martian regolith surface matching the Galileo diorama base footprint. */
export function buildMarsSurface(detailed: boolean): BufferGeometry {
  const rings = detailed ? 42 : 24;
  const segments = detailed ? 112 : 64;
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
      const y = marsHeight(x, z) - (last ? 0.04 : 0);
      positions.push(x, y, z);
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

/** Builds the vertical cut geological edge connecting the Martian terrain to the walnut rim. */
export function buildMarsEdge(detailed: boolean): BufferGeometry {
  const segments = detailed ? 112 : 64;
  const rows = 3;
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let s = 0; s <= segments; s++) {
    const a = (s / segments) * Math.PI * 2;
    const nx = Math.cos(a);
    const nz = Math.sin(a);
    const x = SOIL_RADIUS * nx;
    const z = SOIL_RADIUS * nz;
    const top = marsHeight(x, z) - 0.04;
    for (let row = 0; row <= rows; row++) {
      const v = row / rows;
      positions.push(x, MARS_EDGE_BOTTOM + (top - MARS_EDGE_BOTTOM) * v, z);
      normals.push(nx, 0, nz);
      uvs.push((s / segments) * 3, v);
      if (s < segments && row < rows) {
        const i = s * (rows + 1) + row;
        const next = i + rows + 1;
        indices.push(i, i + 1, next, i + 1, next + 1, next);
      }
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  return geometry;
}

/** Shared buffer collector for the merged rock mesh. */
interface RockBuffers {
  positions: number[];
  colors: number[];
  uvs: number[];
  indices: number[];
}

/** Returns an irregular radial shape factor for a rock perimeter at angle `a`. */
function irregularRadius(a: number, seed: number, random: () => number, angularity: number): number {
  const h2 = Math.sin(a * 2 + seed * 1.37) * 0.14;
  const h3 = Math.sin(a * 3 + seed * 2.91) * 0.11;
  const h5 = Math.sin(a * 5 + seed * 0.63) * 0.06;
  const jitter = (random() - 0.5) * angularity;
  return Math.max(0.62, 1.0 + h2 + h3 + h5 + jitter);
}

/** One horizontal bed profile in a sedimentary rock column. */
interface BedRing {
  /** Normalized height (0 = ground, 1 = top). */
  readonly t: number;
  /** Radius multiplier relative to the base rock footprint. */
  readonly scale: number;
  /** Shade factor: recessed thin beds are slightly darker; thick ledges catch warm light. */
  readonly shade: number;
  /** 0..1 blend toward drifted ground sand at the foot of the rock. */
  readonly sandMix: number;
  /** Subtle rock tone shift along the height. */
  readonly toneShift: number;
}

/**
 * Generates an organic sedimentary profile: flared drifted-sand apron at the foot,
 * then a monotonically narrowing column made of a few thick blocky sandstone faces
 * stepped back by thin sloped shale recesses (never knife-edge pancake overhangs).
 */
function buildSedimentaryProfile(rock: RockSpec, detailed: boolean, random: () => number): BedRing[] {
  const rings: BedRing[] = [
    // Flared drifted sand skirt seated below the surface.
    { t: -0.06, scale: 1.18 + random() * 0.12, shade: 0.96, sandMix: 0.88, toneShift: 0.08 },
    { t: 0.07, scale: 1.02 + random() * 0.05, shade: 0.95, sandMix: 0.48, toneShift: 0.04 },
  ];

  // Build upward with uneven bed thicknesses: a few tall vertical faces, several thin recesses.
  const targetBeds = rock.kind === 'mesa'
    ? (detailed ? 6 : 4)
    : (detailed ? 5 : 4);
  const rawHeights: number[] = [];
  let sum = 0;
  for (let i = 0; i < targetBeds; i++) {
    const isThick = i === 0 || i === targetBeds - 1 || random() < 0.42;
    const h = isThick ? 0.18 + random() * 0.14 : 0.07 + random() * 0.06;
    rawHeights.push(h);
    sum += h;
  }

  let cursor = 0.07;
  const usable = 0.93;
  let currentScale = 0.98;
  for (let i = 0; i < targetBeds; i++) {
    const bedH = (rawHeights[i]! / sum) * usable;
    const isThick = rawHeights[i]! >= 0.16;
    const nextCursor = Math.min(1, cursor + bedH);

    // Subtle step-in between beds so the rock tapers organically as ONE carved mass.
    const slopeIn = (rock.kind === 'mesa' ? 0.05 : 0.07) * (bedH / usable) * 3.0;
    const stepIn = isThick ? slopeIn * 0.45 : slopeIn * 1.15 + 0.025 + random() * 0.03;
    const bottomOfBed = Math.max(0.42, currentScale - stepIn * 0.55);
    const topOfBed = Math.max(0.40, currentScale - stepIn);
    const sandMixBottom = Math.max(0, (0.24 - cursor) * 2.0);
    const sandMixTop = Math.max(0, (0.24 - nextCursor) * 2.0);
    const toneShift = (random() - 0.5) * 0.72;
    const bedShade = isThick ? 0.97 + random() * 0.06 : 0.86 + random() * 0.08;

    // Bottom edge of this bed (slight recessed ledge).
    rings.push({
      t: cursor + Math.min(0.02, bedH * 0.18),
      scale: bottomOfBed,
      shade: isThick ? bedShade : bedShade * 0.92,
      sandMix: sandMixBottom,
      toneShift,
    });
    // Top edge of this bed (near-vertical cliff face on thick beds, gently sloped on thin).
    rings.push({
      t: nextCursor,
      scale: topOfBed,
      shade: bedShade,
      sandMix: sandMixTop,
      toneShift: toneShift * 0.85,
    });

    cursor = nextCursor;
    currentScale = topOfBed;
  }
  return rings;
}

/** Appends a hand-made sedimentary mesa or outcrop with broken ledges and drifted sand foot. */
function appendSedimentaryRock(rock: RockSpec, sides: number, detailed: boolean, out: RockBuffers): void {
  const random = createRandom(rock.seed);
  const cLight = new Color(MARS_PALETTE.rockLight);
  const cMid = new Color(MARS_PALETTE.rockMid);
  const cDark = new Color(MARS_PALETTE.rockDark);
  const cShale = new Color(MARS_PALETTE.shale);
  const cDust = new Color(MARS_PALETTE.dust);
  const tmpColor = new Color();

  const cosR = Math.cos(rock.rotation);
  const sinR = Math.sin(rock.rotation);
  const groundY = marsHeight(rock.x, rock.z) - 0.04;
  const uvShiftU = random() * 4.0;
  const uvShiftV = random() * 3.0;

  // Natural dip tilt across the top caprock (no flat cake top).
  const dipX = (random() - 0.5) * 0.14;
  const dipZ = (random() - 0.5) * 0.14;
  // Direction of broken ledge erosion notch on one side of the rock.
  const notchAngle = random() * Math.PI * 2;
  const notchWidth = 0.65 + random() * 0.5;

  // Base outline shape shared vertically, with subtle per-bed drift and fractures.
  const angles = Array.from({ length: sides }, (_, i) => {
    const a = (i / sides) * Math.PI * 2;
    const rFactor = irregularRadius(a, rock.seed, random, 0.2);
    const diff = Math.atan2(Math.sin(a - notchAngle), Math.cos(a - notchAngle));
    const notch = Math.exp(-Math.pow(diff / notchWidth, 2)) * (0.14 + random() * 0.12);
    return { a, rFactor, notch };
  });

  const profile = buildSedimentaryProfile(rock, detailed, random);
  const ringVerts: number[][] = [];

  for (let r = 0; r < profile.length; r++) {
    const bed = profile[r]!;
    // Tiny sideways drift between beds so cliffs feel hand-carved, never dead-straight cones.
    const bedDriftX = (random() - 0.5) * 0.022 * rock.radius * (1 - bed.sandMix);
    const bedDriftZ = (random() - 0.5) * 0.022 * rock.radius * (1 - bed.sandMix);

    // Soft vertex colour: muted sedimentary tones blended smoothly, never zebra stripes.
    const heightBlend = Math.max(0, Math.min(1, bed.t));
    tmpColor.copy(cMid).lerp(cLight, 0.18 + 0.24 * heightBlend + 0.15 * bed.toneShift);
    if (bed.toneShift < -0.15) tmpColor.lerp(cDark, (-bed.toneShift - 0.15) * 0.58);
    else if (bed.toneShift > 0.18) tmpColor.lerp(cShale, (bed.toneShift - 0.18) * 0.48);
    tmpColor.multiplyScalar(bed.shade);
    if (bed.sandMix > 0) tmpColor.lerp(cDust, bed.sandMix);

    const row: number[] = [];
    for (let s = 0; s < sides; s++) {
      const entry = angles[s]!;
      // Smoothly evolving broken ledge along perimeter (stays cohesive across beds).
      const broken = 0.96 + 0.065 * Math.sin(entry.a * 3 + r * 0.42 + rock.seed * 0.4) + (random() - 0.5) * 0.04;
      const notchCut = bed.t > 0.15 ? 1 - entry.notch * (0.35 + 0.55 * bed.t) : 1;
      const rad = rock.radius * bed.scale * entry.rFactor * broken * notchCut;
      const lx = Math.cos(entry.a) * rad + bedDriftX;
      const lz = Math.sin(entry.a) * rad * rock.squashZ + bedDriftZ;
      const wx = rock.x + lx * cosR - lz * sinR;
      const wz = rock.z + lx * sinR + lz * cosR;
      // Subtle vertical undulation along ledges so beds aren't ruler-straight.
      const ledgeWave = bed.t > 0.05 ? Math.sin(entry.a * 2 + rock.seed + r * 0.35) * 0.025 * rock.height : 0;
      const slopeTilt = (lx * dipX + lz * dipZ) * Math.max(0, bed.t);
      const wy = groundY + bed.t * rock.height + ledgeWave + slopeTilt;

      const idx = out.positions.length / 3;
      out.positions.push(wx, wy, wz);
      // Slight per-vertex tone jitter avoids uniform plastic rings.
      const vJitter = 0.96 + 0.08 * random();
      out.colors.push(tmpColor.r * vJitter, tmpColor.g * vJitter, tmpColor.b * vJitter);
      // Gravity-aligned cylindrical UVs so baked bedding always lies horizontally.
      const arcU = (s / sides) * rock.radius * 2.0 + uvShiftU;
      const vertV = (wy - groundY) * 0.72 + uvShiftV;
      out.uvs.push(arcU, vertV);
      row.push(idx);
    }
    ringVerts.push(row);
  }

  for (let r = 0; r < ringVerts.length - 1; r++) {
    const low = ringVerts[r]!;
    const high = ringVerts[r + 1]!;
    for (let s = 0; s < sides; s++) {
      const next = (s + 1) % sides;
      out.indices.push(low[s]!, high[s]!, low[next]!);
      out.indices.push(low[next]!, high[s]!, high[next]!);
    }
  }

  // Cap top with dedicated planar top-down UVs so sandstone bedding never streaks across flat tops.
  const topRow = ringVerts[ringVerts.length - 1]!;
  tmpColor.copy(cLight).lerp(cDust, 0.48);
  const topStart = out.positions.length / 3;
  const topY = groundY + rock.height * (1.02 + random() * 0.04);
  const topRim: number[] = [];
  for (let s = 0; s < sides; s++) {
    const src = topRow[s]!;
    const wx = out.positions[src * 3]!;
    const wy = out.positions[src * 3 + 1]!;
    const wz = out.positions[src * 3 + 2]!;
    const idx = out.positions.length / 3;
    out.positions.push(wx, wy, wz);
    out.colors.push(tmpColor.r, tmpColor.g, tmpColor.b);
    out.uvs.push(uvShiftU + (wx - rock.x) * 0.35, uvShiftV + (wz - rock.z) * 0.35);
    topRim.push(idx);
  }
  const topIdx = out.positions.length / 3;
  out.positions.push(rock.x, topY, rock.z);
  out.colors.push(tmpColor.r, tmpColor.g, tmpColor.b);
  out.uvs.push(uvShiftU, uvShiftV);
  for (let s = 0; s < sides; s++) {
    const next = (s + 1) % sides;
    out.indices.push(topRim[s]!, topIdx, topRim[next]!);
  }
  void topStart;
}

/** Appends a plain angular or weathered rounded stone (boulder or pebble) — never a stepped mesa. */
function appendPlainStone(rock: RockSpec, sides: number, latRings: number, out: RockBuffers): void {
  const random = createRandom(rock.seed);
  const cDust = new Color(MARS_PALETTE.dust);
  const cBasalt = new Color(MARS_PALETTE.basalt);
  const cLight = new Color(MARS_PALETTE.rockLight);
  const cMid = new Color(MARS_PALETTE.rockMid);
  const baseTone = new Color();

  // Pick a natural stone tone: dusty basalt, warm grey-brown, or weathered sandstone.
  const pick = random();
  if (pick < 0.38) baseTone.copy(cBasalt).lerp(cMid, 0.25 + random() * 0.25);
  else if (pick < 0.75) baseTone.copy(cMid).lerp(cBasalt, random() * 0.3);
  else baseTone.copy(cLight).lerp(cMid, 0.35 + random() * 0.25);

  const cosR = Math.cos(rock.rotation);
  const sinR = Math.sin(rock.rotation);
  const groundY = marsHeight(rock.x, rock.z) - 0.03;
  const uvShiftU = random() * 3;
  const uvShiftV = random() * 3;
  // Angular vs rounded: boulders tend slightly more faceted/angular, pebbles slightly flatter.
  const angularity = rock.kind === 'boulder' ? 0.28 : 0.22;

  const angleFactors = Array.from({ length: sides }, (_, i) => {
    const a = (i / sides) * Math.PI * 2;
    return { a, r: irregularRadius(a, rock.seed, random, angularity) };
  });

  const ringVerts: number[][] = [];
  const tmpColor = new Color();
  for (let r = 0; r < latRings; r++) {
    const frac = r / (latRings - 1);
    // Rounded-dome cross-section seated flat/embedded into the dust.
    const yFrac = Math.sin(frac * Math.PI * 0.52);
    const radScale = r === 0
      ? 0.94
      : Math.cos(frac * Math.PI * 0.44) * (0.94 + 0.1 * random());
    // Soft dust blend near the ground, subtle pale dust on top.
    tmpColor.copy(baseTone);
    if (r === 0) tmpColor.lerp(cDust, 0.48);
    else tmpColor.lerp(cLight, 0.14 * yFrac);

    const row: number[] = [];
    for (let s = 0; s < sides; s++) {
      const entry = angleFactors[s]!;
      const rad = rock.radius * radScale * entry.r * (0.92 + 0.16 * random());
      const lx = Math.cos(entry.a) * rad;
      const lz = Math.sin(entry.a) * rad * rock.squashZ;
      const wx = rock.x + lx * cosR - lz * sinR;
      const wz = rock.z + lx * sinR + lz * cosR;
      const wy = groundY + (r === 0 ? -0.035 : yFrac * rock.height * (0.92 + 0.16 * random()));
      const idx = out.positions.length / 3;
      out.positions.push(wx, wy, wz);
      const j = 0.94 + 0.12 * random();
      out.colors.push(tmpColor.r * j, tmpColor.g * j, tmpColor.b * j);
      out.uvs.push(uvShiftU + (s / sides) * 0.9, uvShiftV + frac * 0.7);
      row.push(idx);
    }
    ringVerts.push(row);
  }

  for (let r = 0; r < ringVerts.length - 1; r++) {
    const low = ringVerts[r]!;
    const high = ringVerts[r + 1]!;
    for (let s = 0; s < sides; s++) {
      const next = (s + 1) % sides;
      out.indices.push(low[s]!, high[s]!, low[next]!);
      out.indices.push(low[next]!, high[s]!, high[next]!);
    }
  }

  const topRow = ringVerts[ringVerts.length - 1]!;
  tmpColor.copy(baseTone).lerp(cLight, 0.2);
  const topIdx = out.positions.length / 3;
  out.positions.push(rock.x + (random() - 0.5) * rock.radius * 0.18, groundY + rock.height * 1.02, rock.z + (random() - 0.5) * rock.radius * 0.18);
  out.colors.push(tmpColor.r, tmpColor.g, tmpColor.b);
  out.uvs.push(uvShiftU + 0.45, uvShiftV + 0.75);
  for (let s = 0; s < sides; s++) {
    const next = (s + 1) % sides;
    out.indices.push(topRow[s]!, topIdx, topRow[next]!);
  }
}

/** Builds all layered Martian mesas, outcrops, boulders, rubble, and pebbles as one merged mesh. */
export function buildMarsRocks(detailed: boolean): BufferGeometry {
  const specs = rockPlacements(detailed);
  const out: RockBuffers = { positions: [], colors: [], uvs: [], indices: [] };

  for (const rock of specs) {
    if (rock.kind === 'mesa') {
      appendSedimentaryRock(rock, detailed ? 16 : 10, detailed, out);
    } else if (rock.kind === 'outcrop') {
      appendSedimentaryRock(rock, detailed ? 12 : 8, detailed, out);
    } else if (rock.kind === 'boulder') {
      appendPlainStone(rock, detailed ? 8 : 6, detailed ? 3 : 2, out);
    } else {
      appendPlainStone(rock, detailed ? 6 : 5, 2, out);
    }
  }

  const raw = new BufferGeometry();
  raw.setAttribute('position', new Float32BufferAttribute(out.positions, 3));
  raw.setAttribute('color', new Float32BufferAttribute(out.colors, 3));
  raw.setAttribute('uv', new Float32BufferAttribute(out.uvs, 2));
  raw.setIndex(out.indices);
  // Crisp faceted rock planes combined with our baked normal map give hand-carved stone depth.
  const faceted = raw.toNonIndexed();
  raw.dispose();
  faceted.computeVertexNormals();
  return faceted;
}
