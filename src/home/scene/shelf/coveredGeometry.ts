/**
 * Builds the wooden plinth, hidden experiment silhouette and draped linen cloth for each covered stop.
 * Pure Three.js builders with no React imports, so geometry bounds and budgets are unit-testable.
 * Every plinth sits with its bottom at y = 0 (table top) and stays well inside 14 units wide and 12 high.
 */
import {
  BufferAttribute,
  BufferGeometry,
  CylinderGeometry,
  LatheGeometry,
  SphereGeometry,
  Vector2,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createRandom } from '../../../scene/random';
import type { StopId } from '../../catalogue';
import { COVERED_BASE_HEIGHT } from './shelfLayout';

/** The four upcoming experiments that stand under a linen cloth. */
export const COVERED_STOP_IDS = ['newton', 'young', 'mendel', 'rutherford'] as const;
export type CoveredStopId = (typeof COVERED_STOP_IDS)[number];

/** Geometry bundle for one covered stop. Call `dispose()` when unmounting. */
export interface CoveredStopGeometries {
  base: BufferGeometry;
  brassTrim: BufferGeometry;
  props: BufferGeometry;
  cloth: BufferGeometry;
  dispose: () => void;
}

/** Smooth 0..1 interpolation between two edges. */
function smoothstep(from: number, to: number, value: number): number {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

/** Distance from point (px, pz) to segment (ax, az)-(bx, bz). */
function segmentDist(px: number, pz: number, ax: number, az: number, bx: number, bz: number): number {
  const dx = bx - ax;
  const dz = bz - az;
  const len2 = dx * dx + dz * dz || 1;
  const t = Math.min(1, Math.max(0, ((px - ax) * dx + (pz - az) * dz) / len2));
  return Math.hypot(px - ax - dx * t, pz - az - dz * t);
}

/** Soft maximum of two heights, giving natural tensioned transitions across ridges. */
function smin(a: number, b: number, k: number): number {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

function smax(a: number, b: number, k: number): number {
  return -smin(-a, -b, k);
}

/** Normalises a geometry for merging (strips index and guarantees normal + uv attributes). */
function prepForMerge(geo: BufferGeometry): BufferGeometry {
  const nonIndexed = geo.index ? geo.toNonIndexed() : geo.clone();
  if (!nonIndexed.getAttribute('normal')) nonIndexed.computeVertexNormals();
  if (!nonIndexed.getAttribute('uv')) {
    const count = nonIndexed.getAttribute('position').count;
    nonIndexed.setAttribute('uv', new BufferAttribute(new Float32Array(count * 2), 2));
  }
  geo.dispose();
  return nonIndexed;
}

/** Merges geometries safely and disposes the intermediates. */
function mergeParts(parts: BufferGeometry[]): BufferGeometry {
  const prepped = parts.map(prepForMerge);
  const merged = mergeGeometries(prepped);
  prepped.forEach((p) => p.dispose());
  return merged;
}

/** Turns a round museum plinth profile from y = 0 to y = COVERED_BASE_HEIGHT. */
function buildRoundPlinth(radius: number): { base: BufferGeometry; brassTrim: BufferGeometry } {
  const h = COVERED_BASE_HEIGHT;
  const profile = [
    new Vector2(0, 0),
    new Vector2(radius, 0),
    new Vector2(radius, h * 0.28),
    new Vector2(radius - 0.14, h * 0.44),
    new Vector2(radius - 0.14, h * 0.72),
    new Vector2(radius - 0.28, h * 0.94),
    new Vector2(radius - 0.34, h),
    new Vector2(0, h),
  ];
  const base = new LatheGeometry(profile, 56);
  base.computeVertexNormals();

  // Thin brass inlay collar sitting around the stepped waist of the turned wood base.
  const trimProfile = [
    new Vector2(radius - 0.15, h * 0.46),
    new Vector2(radius - 0.1, h * 0.5),
    new Vector2(radius - 0.1, h * 0.62),
    new Vector2(radius - 0.15, h * 0.66),
  ];
  const brassTrim = new LatheGeometry(trimProfile, 56);
  brassTrim.computeVertexNormals();

  return { base, brassTrim };
}

/** Builds a bevelled rectangular museum plinth from y = 0 to y = COVERED_BASE_HEIGHT. */
function buildSquarePlinth(width: number, depth: number): { base: BufferGeometry; brassTrim: BufferGeometry } {
  const h = COVERED_BASE_HEIGHT;
  const lower = new RoundedBoxGeometry(width, h * 0.58, depth, 2, 0.08);
  lower.translate(0, h * 0.29, 0);

  const upper = new RoundedBoxGeometry(width - 0.36, h * 0.46, depth - 0.36, 2, 0.06);
  upper.translate(0, h * 0.77, 0);

  // Subtle brass corner accent strip recessed around the waist.
  const trim = new RoundedBoxGeometry(width - 0.24, h * 0.1, depth - 0.24, 1, 0.03);
  trim.translate(0, h * 0.58, 0);

  return {
    base: mergeParts([lower, upper]),
    brassTrim: trim,
  };
}

/** Adds vertex colours (warm wood grain variation) so walnut plinths match the table. */
function applyWoodAttributes(geometry: BufferGeometry, seed: number): void {
  const pos = geometry.getAttribute('position') as BufferAttribute;
  const uv = geometry.getAttribute('uv') as BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const rand = createRandom(seed);
  const shiftU = rand();
  const shiftV = rand();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    uv.setXY(i, x / 10 + shiftU, (z + y * 2) / 6 + shiftV);
    // Slight vertical shading so the bottom contact seam reads grounded.
    const ao = 0.74 + 0.26 * smoothstep(0, COVERED_BASE_HEIGHT, y);
    colors.set([ao * 0.92, ao * 0.89, ao * 0.85], i * 3);
  }
  geometry.setAttribute('color', new BufferAttribute(colors, 3));
}

/**
 * Returns the hidden silhouette props sitting directly on the wooden plinth.
 * Mostly concealed by the linen cloth, with authentic lower feet/canes peeking slightly beneath the hem.
 */
function buildHiddenProps(id: CoveredStopId): BufferGeometry {
  const h0 = COVERED_BASE_HEIGHT;
  const parts: BufferGeometry[] = [];

  if (id === 'newton') {
    // Stepped prism pedestal foot.
    const foot = new CylinderGeometry(1.05, 1.3, 0.6, 24);
    foot.translate(-0.2, h0 + 0.3, 0);
    parts.push(foot);
    const post = new CylinderGeometry(0.24, 0.34, 2.3, 16);
    post.translate(-0.2, h0 + 1.7, 0);
    parts.push(post);
    // Triangular glass prism tucked cleanly inside the tented cloth ridge.
    const prism = new CylinderGeometry(0.88, 0.88, 2.1, 3);
    prism.rotateZ(Math.PI / 2);
    prism.rotateY(0.32);
    prism.translate(-0.2, h0 + 3.15, 0);
    parts.push(prism);
    // Small secondary lens stand.
    const lensFoot = new CylinderGeometry(0.5, 0.65, 0.4, 20);
    lensFoot.translate(2.05, h0 + 0.2, 0.45);
    parts.push(lensFoot);
    const lensDisk = new CylinderGeometry(0.52, 0.52, 0.2, 24);
    lensDisk.rotateZ(Math.PI / 2);
    lensDisk.translate(2.05, h0 + 1.3, 0.45);
    parts.push(lensDisk);
  } else if (id === 'young') {
    // Two tall narrow slit barrier cards facing the lamp.
    for (const x of [-1.8, -0.55]) {
      const cardFoot = new RoundedBoxGeometry(0.5, 0.3, 2.7, 1, 0.04);
      cardFoot.translate(x, h0 + 0.15, 0);
      parts.push(cardFoot);
      const card = new RoundedBoxGeometry(0.22, 4.4, 2.1, 1, 0.04);
      card.translate(x, h0 + 2.35, 0);
      parts.push(card);
    }
    // Rounded oil/arc lamp housing tucked cleanly under the cloth dome.
    const lampFoot = new CylinderGeometry(0.7, 0.9, 0.42, 20);
    lampFoot.translate(2.25, h0 + 0.21, 0.05);
    parts.push(lampFoot);
    const lampPost = new CylinderGeometry(0.2, 0.26, 1.45, 14);
    lampPost.translate(2.25, h0 + 1.1, 0.05);
    parts.push(lampPost);
    const lampBody = new CylinderGeometry(0.68, 0.58, 1.05, 24);
    lampBody.translate(2.25, h0 + 2.2, 0.05);
    parts.push(lampBody);
  } else if (id === 'mendel') {
    // Three tilted garden canes bound like a pea trellis, kept inside the canopy envelope.
    const canes = [
      { x: -0.65, z: -0.42, h: 4.85, rx: 0.07, rz: -0.08 },
      { x: 0.82, z: -0.14, h: 4.15, rx: 0.05, rz: 0.09 },
      { x: -0.12, z: 0.78, h: 3.65, rx: -0.08, rz: 0.03 },
    ];
    for (const cane of canes) {
      const pole = new CylinderGeometry(0.09, 0.14, cane.h, 10);
      pole.rotateX(cane.rx);
      pole.rotateZ(cane.rz);
      pole.translate(cane.x, h0 + cane.h * 0.46, cane.z);
      parts.push(pole);
      const tuft = new SphereGeometry(0.55, 16, 12);
      tuft.scale(1.1, 0.75, 0.95);
      tuft.translate(cane.x, h0 + cane.h * 0.72, cane.z);
      parts.push(tuft);
    }
    // Wide terracotta pot rim hinting at the base edge.
    const pot = new CylinderGeometry(1.6, 1.35, 0.82, 24);
    pot.translate(0.0, h0 + 0.41, 0.0);
    parts.push(pot);
  } else {
    // Rutherford: round vacuum chamber on stepped brass feet + collimator tube to +x.
    const chamberFoot = new CylinderGeometry(1.85, 2.05, 0.68, 32);
    chamberFoot.translate(-0.35, h0 + 0.34, 0);
    parts.push(chamberFoot);
    const drum = new CylinderGeometry(1.55, 1.55, 2.75, 36);
    drum.translate(-0.35, h0 + 2.05, 0);
    parts.push(drum);
    const cap = new CylinderGeometry(1.32, 1.55, 0.28, 36);
    cap.translate(-0.35, h0 + 3.56, 0);
    parts.push(cap);
    // Horizontal beam collimator pointing right, tucked cleanly under the cloth arm.
    const tube = new CylinderGeometry(0.28, 0.32, 1.85, 20);
    tube.rotateZ(Math.PI / 2);
    tube.translate(1.75, h0 + 2.05, 0);
    parts.push(tube);
    const tubeStand = new CylinderGeometry(0.15, 0.24, 1.85, 12);
    tubeStand.translate(2.4, h0 + 0.92, 0);
    parts.push(tubeStand);
  }

  return mergeParts(parts);
}

/** Smooth C1 positive clamp so fold creases never produce hard triangular kinks. */
function softPositive(value: number, softness = 0.22): number {
  return 0.5 * (value + Math.hypot(value, softness));
}

/**
 * Analytic height-field of the hidden apparatus underneath each cloth.
 * Returns elevation above the table top (y = 0) with smooth C2 transitions to avoid stepped shoulders.
 */
function supportHeight(id: CoveredStopId, x: number, z: number): number {
  const h0 = COVERED_BASE_HEIGHT;

  if (id === 'newton') {
    // Rotated triangular prism ridge along diagonal (~0.32 rad), generous clearance over the prism inside.
    const c = Math.cos(-0.32);
    const s = Math.sin(-0.32);
    const lx = (x + 0.2) * c - z * s;
    const lz = (x + 0.2) * s + z * c;
    const along = Math.abs(lx) - 1.65;
    const ridgeEnd = 1 - smoothstep(0.0, 1.45, along);
    // Smooth rounded triangular cross-section peaking softly above the prism apex.
    const tri = Math.max(0, 5.45 - (Math.hypot(lz, 0.36) - 0.36) * 1.62) * ridgeEnd;
    // Broad shoulder under the prism so the cloth hangs with realistic heavy volume.
    const shoulder = Math.max(0, 4.32 - Math.hypot(lx * 0.68, lz * 0.85) * 1.06);
    // Smaller round lens stand to the front right.
    const lens = Math.max(0, 2.88 - Math.hypot(x - 2.05, z - 0.45) * 1.24);
    return h0 + smax(smax(tri, shoulder, 0.65), lens, 0.5);
  }

  if (id === 'young') {
    // Two tall slit barrier plates at x = -1.8 and x = -0.55, running along z.
    const d1 = segmentDist(x, z, -1.8, -1.45, -1.8, 1.45);
    const d2 = segmentDist(x, z, -0.55, -1.45, -0.55, 1.45);
    const plate1 = 5.65 * Math.exp(-Math.pow(d1 / 1.28, 2.25));
    const plate2 = 5.45 * Math.exp(-Math.pow(d2 / 1.28, 2.25));
    // Taut cloth bridge slightly sagging between the two plates.
    const bridge = smax(plate1, plate2, 0.68);
    // Rounded oil/arc lamp on the right (+x = 2.25), generous dome clearance.
    const lamp = 4.05 * Math.exp(-Math.pow(Math.hypot(x - 2.25, z - 0.05) / 1.76, 2.5));
    return h0 + smax(bridge, lamp, 0.58);
  }

  if (id === 'mendel') {
    // Three clustered garden canes with soft, rounded tented peaks (no sharp points).
    const c1 = 5.6 * Math.exp(-Math.pow(Math.hypot(x + 0.65, z + 0.42) / 1.82, 2.1));
    const c2 = 4.85 * Math.exp(-Math.pow(Math.hypot(x - 0.82, z + 0.14) / 1.76, 2.1));
    const c3 = 4.3 * Math.exp(-Math.pow(Math.hypot(x + 0.12, z - 0.78) / 1.7, 2.15));
    return h0 + smax(smax(c1, c2, 0.75), c3, 0.7);
  }

  // Rutherford: smooth-shouldered cylindrical vacuum chamber + side collimator arm.
  const dDrum = Math.hypot(x + 0.35, z);
  const drum = 4.28 * (1 - smoothstep(1.38, 2.95, dDrum));
  const dTube = segmentDist(x, z, 0.7, 0, 2.85, 0);
  const tube = 3.18 * Math.exp(-Math.pow(dTube / 1.32, 2.35));
  return h0 + smax(drum, tube, 0.68);
}

interface ClothConfig {
  /** Base outer drape radius before organic wave & folds. */
  radiusX: number;
  radiusZ: number;
  /** Number of primary vertical pleats radiating down the hanging skirt. */
  primaryFolds: number;
  /** Depth of the vertical pleats near the hem. */
  foldDepth: number;
  /** Seed for asymmetric hand-draped variation. */
  seed: number;
}

const CLOTH_CONFIGS: Record<CoveredStopId, ClothConfig> = {
  newton: { radiusX: 3.72, radiusZ: 3.65, primaryFolds: 10, foldDepth: 0.3, seed: 1666 },
  young: { radiusX: 4.3, radiusZ: 3.4, primaryFolds: 11, foldDepth: 0.28, seed: 1801 },
  mendel: { radiusX: 3.8, radiusZ: 3.76, primaryFolds: 12, foldDepth: 0.31, seed: 1865 },
  rutherford: { radiusX: 3.75, radiusZ: 3.55, primaryFolds: 13, foldDepth: 0.27, seed: 1909 },
};

/** Physical thickness of the heavy linen cloth shell (prevents single-sheet shadow acne). */
const CLOTH_THICKNESS = 0.058;
/** Vertical radius of the rounded rolled sewn hem border along the outer edge. */
const HEM_RADIUS = CLOTH_THICKNESS * 0.62;

/**
 * Samples one vertex on the outer surface of the draped linen cloth for a polar coordinate `(radial, theta)`.
 * Uses only smooth C1/C2 math so no triangular facets or stepped shoulders appear.
 */
function sampleOuterCloth(
  id: CoveredStopId,
  cfg: ClothConfig,
  phaseA: number,
  phaseB: number,
  phaseC: number,
  radial: number,
  theta: number,
): { x: number; y: number; z: number; ao: number; pin: number; hemStitch: number } {
  const cosT = Math.cos(theta);
  const sinT = Math.sin(theta);

  // Soft wavy hem outline so the cloth looks hand-thrown and heavy, without pointy corners.
  const hemWave =
    1 +
    0.058 * Math.sin(theta * 2 + phaseA) +
    0.042 * Math.cos(theta * 3 - phaseB) +
    0.022 * Math.sin(theta * 5 + phaseC);

  const baseX = cosT * radial * cfg.radiusX * hemWave;
  const baseZ = sinT * radial * cfg.radiusZ * hemWave;

  // Smoothly blend the local height with two slightly inner samples using `smax` (no hard stepped rings).
  const hCenter = supportHeight(id, baseX, baseZ);
  const hInner1 = supportHeight(id, baseX * 0.91, baseZ * 0.91) - 0.14;
  const hInner2 = supportHeight(id, baseX * 0.82, baseZ * 0.82) - 0.34;
  const peakH = smax(hCenter, smax(hInner1, hInner2, 0.42), 0.42);

  // Smooth hang transition toward the wooden plinth top.
  const heightAboveBase = Math.max(0, peakH - COVERED_BASE_HEIGHT);
  const hang = smoothstep(0.0, 0.92, radial) * (1 - smoothstep(0.86, 1.0, radial) * 0.12);

  // Multi-harmonic soft vertical pleats that vanish at taut tops and gently widen near the hem.
  const f1 = Math.sin(theta * cfg.primaryFolds + phaseA + radial * 0.4);
  const f2 = Math.sin(theta * (cfg.primaryFolds * 2 - 3) + phaseB - radial * 0.72);
  const f3 = Math.cos(theta * (cfg.primaryFolds + 4) + phaseC);
  const foldSignal = f1 * 0.65 + f2 * 0.24 + f3 * 0.11;

  // Taut tops stay smooth; hanging flanks hold rounded heavy linen folds.
  const tautFactor = 1 - smoothstep(1.2, 4.4, heightAboveBase) * (1 - smoothstep(0.28, 0.66, radial));
  const foldWeight = hang * tautFactor * smoothstep(0.08, 0.38, radial);
  const foldOffset = foldSignal * cfg.foldDepth * foldWeight;

  // Gentle soft puddle flare where the hem settles on the wood plinth top (stays inside the bevel).
  const softFoldUp = softPositive(foldSignal, 0.35);
  const puddleFlare = smoothstep(0.76, 1.0, radial) * (0.12 + 0.06 * softFoldUp);
  const x = baseX + cosT * (foldOffset * 0.85 + puddleFlare);
  const z = baseZ + sinT * (foldOffset * 0.85 + puddleFlare);

  // Smooth transition onto the resting plinth hem (no C0 cliff or flat triangle creases).
  const skirtEase = 1 - smoothstep(0.7, 0.99, radial);
  const restingHem =
    COVERED_BASE_HEIGHT +
    CLOTH_THICKNESS +
    0.002 +
    softFoldUp * 0.058 * smoothstep(0.66, 0.93, radial) * (1 - smoothstep(0.94, 1.0, radial) * 0.55);
  const envelopeH = COVERED_BASE_HEIGHT + CLOTH_THICKNESS + (peakH - COVERED_BASE_HEIGHT) * skirtEase;
  const smoothDrop = smax(envelopeH + 0.072 * skirtEase, restingHem, 0.26);
  const y =
    Math.max(COVERED_BASE_HEIGHT + CLOTH_THICKNESS + 0.002, smoothDrop) +
    foldOffset * 0.16 * (1 - smoothstep(0.86, 1.0, radial) * 0.78);

  // Rich warm ambient occlusion: deeper taupe inside pleats and along the bottom hem contact seam.
  const creaseAO = 0.74 + 0.26 * (0.5 + 0.5 * foldSignal * foldWeight);
  const baseAO = 0.84 + 0.16 * smoothstep(COVERED_BASE_HEIGHT, COVERED_BASE_HEIGHT + 1.9, y);
  // Subtle darker stitch line just inside the rolled border so the sewn hem reads clearly up close.
  const stitchDist = Math.abs(radial - 0.966);
  const hemStitch = 1 - smoothstep(0.0, 0.01, stitchDist);
  const ao = Math.min(1, creaseAO * baseAO * (1 - hemStitch * 0.19));

  // Breeze weight: 0 at taut peaks and resting wood contact, 1 on loose hanging mid-skirt folds.
  const pin = smoothstep(0.18, 0.52, radial) * (1 - smoothstep(0.84, 0.99, radial)) * tautFactor;

  return { x, y, z, ao, pin, hemStitch };
}

/** Smoothly welds seam normals along `aIdx = 0` and `aIdx = angleSegs` for one ring of vertices. */
function weldRingSeam(normals: BufferAttribute, ringStart: number, angleSegs: number): void {
  const i0 = ringStart;
  const i1 = ringStart + angleSegs;
  const nx = normals.getX(i0) + normals.getX(i1);
  const ny = normals.getY(i0) + normals.getY(i1);
  const nz = normals.getZ(i0) + normals.getZ(i1);
  const len = Math.hypot(nx, ny, nz) || 1;
  normals.setXYZ(i0, nx / len, ny / len, nz / len);
  normals.setXYZ(i1, nx / len, ny / len, nz / len);
}

/** Averages pole normals so the center apex shows zero radial pinching. */
function smoothPoleNormals(normals: BufferAttribute, ringStart: number, angleSegs: number): void {
  let nx = 0;
  let ny = 0;
  let nz = 0;
  for (let a = 0; a < angleSegs; a++) {
    const i = ringStart + a;
    nx += normals.getX(i);
    ny += normals.getY(i);
    nz += normals.getZ(i);
  }
  const len = Math.hypot(nx, ny, nz) || 1;
  nx /= len;
  ny /= len;
  nz /= len;
  for (let a = 0; a <= angleSegs; a++) {
    normals.setXYZ(ringStart + a, nx, ny, nz);
  }
}

/**
 * Builds a closed, thin double-walled linen cloth mesh with:
 * - finer radial rings near the hem (smooth rounded wavy skirt, zero faceting),
 * - smooth rounded rolled/sewn border around the outer edge,
 * - inward offset underside shell so `shadowSide: BackSide` completely eliminates shadow acne,
 * - welded polar seam normals, warm fold AO, and shared `aPin` breeze weight attribute.
 */
function buildDrapedCloth(id: CoveredStopId): BufferGeometry {
  const cfg = CLOTH_CONFIGS[id];
  const rand = createRandom(cfg.seed);
  const phaseA = rand() * Math.PI * 2;
  const phaseB = rand() * Math.PI * 2;
  const phaseC = rand() * Math.PI * 2;

  const angleSegs = 132;
  const outerRingSegs = 34;
  const hemSegs = 4;
  // Total rings along one continuous profile: outer (0..outerRingSegs), rounded hem (1..hemSegs), inner (outerRingSegs..0).
  const totalRings = outerRingSegs + 1 + hemSegs + outerRingSegs;
  const stride = angleSegs + 1;
  const vertCount = totalRings * stride;

  // Step 1: sample the outer shell surface first so we can compute exact smooth outward normals.
  const outerCount = (outerRingSegs + 1) * stride;
  const outerPos = new Float32Array(outerCount * 3);
  const outerAO = new Float32Array(outerCount);
  const outerPin = new Float32Array(outerCount);

  for (let rIdx = 0; rIdx <= outerRingSegs; rIdx++) {
    const u = rIdx / outerRingSegs;
    // Concentrate rings near the skirt & hem (roughly 2.2x denser than at the center).
    const radial = 0.52 * u + 0.48 * (1 - Math.pow(1 - u, 1.5));

    for (let aIdx = 0; aIdx <= angleSegs; aIdx++) {
      const v = aIdx / angleSegs;
      const theta = v * Math.PI * 2;
      const sample = sampleOuterCloth(id, cfg, phaseA, phaseB, phaseC, radial, theta);
      const idx = rIdx * stride + aIdx;
      outerPos[idx * 3] = sample.x;
      outerPos[idx * 3 + 1] = sample.y;
      outerPos[idx * 3 + 2] = sample.z;
      outerAO[idx] = sample.ao;
      outerPin[idx] = sample.pin;
    }
  }

  // Compute smooth normals for the outer shell via a temporary indexed BufferGeometry.
  const outerIndices: number[] = [];
  for (let rIdx = 0; rIdx < outerRingSegs; rIdx++) {
    for (let aIdx = 0; aIdx < angleSegs; aIdx++) {
      const a = rIdx * stride + aIdx;
      const b = a + 1;
      const c = (rIdx + 1) * stride + aIdx;
      const d = c + 1;
      outerIndices.push(a, b, c, b, d, c);
    }
  }
  const tempOuter = new BufferGeometry();
  tempOuter.setAttribute('position', new BufferAttribute(outerPos, 3));
  tempOuter.setIndex(outerIndices);
  tempOuter.computeVertexNormals();
  const outerNorm = tempOuter.getAttribute('normal') as BufferAttribute;
  for (let rIdx = 0; rIdx <= outerRingSegs; rIdx++) {
    weldRingSeam(outerNorm, rIdx * stride, angleSegs);
  }
  smoothPoleNormals(outerNorm, 0, angleSegs);

  // Step 2: pack outer shell + rounded rolled hem + inner underside shell into one continuous closed mesh.
  const positions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const colors = new Float32Array(vertCount * 3);
  const pins = new Float32Array(vertCount);
  const indices: number[] = [];

  const writeVert = (
    ring: number,
    aIdx: number,
    x: number,
    y: number,
    z: number,
    ao: number,
    pin: number,
    uOffset = 0,
  ): void => {
    const idx = ring * stride + aIdx;
    positions[idx * 3] = x;
    positions[idx * 3 + 1] = y;
    positions[idx * 3 + 2] = z;
    uvs[idx * 2] = x * 0.68 + 0.5 + uOffset;
    uvs[idx * 2 + 1] = z * 0.68 + 0.5;
    colors[idx * 3] = ao;
    colors[idx * 3 + 1] = ao * 0.965;
    colors[idx * 3 + 2] = ao * 0.91;
    pins[idx] = pin;
  };

  // Outer surface rings: 0 .. outerRingSegs.
  for (let rIdx = 0; rIdx <= outerRingSegs; rIdx++) {
    for (let aIdx = 0; aIdx <= angleSegs; aIdx++) {
      const oIdx = rIdx * stride + aIdx;
      writeVert(
        rIdx,
        aIdx,
        outerPos[oIdx * 3]!,
        outerPos[oIdx * 3 + 1]!,
        outerPos[oIdx * 3 + 2]!,
        outerAO[oIdx]!,
        outerPin[oIdx]!,
      );
    }
  }

  // Rounded rolled/sewn hem border wrapping smoothly from outer edge down to inner edge.
  for (let hIdx = 1; hIdx <= hemSegs; hIdx++) {
    const ring = outerRingSegs + hIdx;
    const phi = (hIdx / (hemSegs + 1)) * Math.PI; // 0 = top outer edge, pi = bottom inner edge.
    const bulgeOut = Math.sin(phi) * HEM_RADIUS * 1.15;
    const dropFrac = 0.5 * (1 - Math.cos(phi)); // 0 .. 1

    for (let aIdx = 0; aIdx <= angleSegs; aIdx++) {
      const oIdx = outerRingSegs * stride + aIdx;
      const ox = outerPos[oIdx * 3]!;
      const oy = outerPos[oIdx * 3 + 1]!;
      const oz = outerPos[oIdx * 3 + 2]!;
      const rLen = Math.hypot(ox, oz) || 1;
      const rx = ox / rLen;
      const rz = oz / rLen;

      const x = ox + rx * bulgeOut;
      const z = oz + rz * bulgeOut;
      const y = Math.max(COVERED_BASE_HEIGHT + 0.004, oy - dropFrac * CLOTH_THICKNESS);
      const hemAO = outerAO[oIdx]! * (0.94 - 0.14 * dropFrac);
      writeVert(ring, aIdx, x, y, z, hemAO, outerPin[oIdx]!, 0.02 * dropFrac);
    }
  }

  // Inner underside surface rings (walking back from outer edge to center pole).
  const innerStartRing = outerRingSegs + 1 + hemSegs;
  for (let k = 0; k < outerRingSegs; k++) {
    const rIdx = outerRingSegs - k; // outerRingSegs .. 1
    const ring = innerStartRing + k;

    for (let aIdx = 0; aIdx <= angleSegs; aIdx++) {
      const oIdx = rIdx * stride + aIdx;
      const ox = outerPos[oIdx * 3]!;
      const oy = outerPos[oIdx * 3 + 1]!;
      const oz = outerPos[oIdx * 3 + 2]!;
      const nx = outerNorm.getX(oIdx);
      const ny = outerNorm.getY(oIdx);
      const nz = outerNorm.getZ(oIdx);

      // Offset strictly inward along the smooth outward normal by CLOTH_THICKNESS.
      const x = ox - nx * CLOTH_THICKNESS;
      const y = Math.max(COVERED_BASE_HEIGHT + 0.004, oy - ny * CLOTH_THICKNESS);
      const z = oz - nz * CLOTH_THICKNESS;
      // Underside stays darker warm taupe since it sits in shadow.
      const innerAO = outerAO[oIdx]! * 0.68;
      writeVert(ring, aIdx, x, y, z, innerAO, outerPin[oIdx]!);
    }
  }

  // Build outward-consistent triangles along the entire continuous strip.
  for (let rIdx = 0; rIdx < totalRings - 1; rIdx++) {
    for (let aIdx = 0; aIdx < angleSegs; aIdx++) {
      const a = rIdx * stride + aIdx;
      const b = a + 1;
      const c = (rIdx + 1) * stride + aIdx;
      const d = c + 1;
      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }

  tempOuter.dispose();

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new BufferAttribute(uvs, 2));
  geometry.setAttribute('color', new BufferAttribute(colors, 3));
  geometry.setAttribute('aPin', new BufferAttribute(pins, 1));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  // Weld polar seam and smooth outer apex so zero shading seams appear.
  const normals = geometry.getAttribute('normal') as BufferAttribute;
  for (let rIdx = 0; rIdx < totalRings; rIdx++) {
    weldRingSeam(normals, rIdx * stride, angleSegs);
  }
  smoothPoleNormals(normals, 0, angleSegs);
  smoothPoleNormals(normals, (totalRings - 1) * stride, angleSegs);

  return geometry;
}

/** Resolves any StopId to a covered stop geometry set (falls back to 'newton' if called with an open id). */
function resolveCoveredId(id: StopId): CoveredStopId {
  return (COVERED_STOP_IDS as readonly string[]).includes(id) ? (id as CoveredStopId) : 'newton';
}

/** Builds all geometries for one covered diorama stop, centred at x = 0, z = 0, resting on y = 0. */
export function buildCoveredStop(id: StopId): CoveredStopGeometries {
  const stopId = resolveCoveredId(id);

  const plinth =
    stopId === 'newton'
      ? buildSquarePlinth(8.9, 8.9)
      : stopId === 'young'
        ? buildSquarePlinth(10.0, 8.0)
        : stopId === 'mendel'
          ? buildRoundPlinth(4.85)
          : buildRoundPlinth(4.55);

  applyWoodAttributes(plinth.base, stopId === 'newton' ? 1666 : stopId === 'young' ? 1801 : stopId === 'mendel' ? 1865 : 1909);

  const props = buildHiddenProps(stopId);
  const cloth = buildDrapedCloth(stopId);

  return {
    base: plinth.base,
    brassTrim: plinth.brassTrim,
    props,
    cloth,
    dispose: () => {
      plinth.base.dispose();
      plinth.brassTrim.dispose();
      props.dispose();
      cloth.dispose();
    },
  };
}
