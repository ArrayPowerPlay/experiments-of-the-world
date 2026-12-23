/**
 * Musket ball: soft, dull lead cast by hand in a pincer mould. Told apart from the iron ball by its pale blue-grey bloom,
 * flattened dents, a raised mould line and the cut stub ("sprue") where the lead was poured in.
 */
import { MeshStandardMaterial, Vector3 } from 'three';
import { MATERIALS } from '../../../../scene/look';
import type { ObjectParts } from './materials';
import { fbm, hash, smooth } from './noise';
import { ballDirection, fitHeight, wrappedGridSteps } from './shapes';
import type { Steps } from './steps';
import { paintBall, rgb, setColour, shade, tint, type Paint } from './surface';

const LEAD = rgb('#9ca2ab');
const BLOOM = rgb('#cfd2d2');
const FRESH = rgb('#c4ccd8');
const DARK = rgb('#5d636c');

/** Direction of the sprue stub: up and towards the visitor, so that it is seen. */
const SPRUE = new Vector3(0.5, 0.52, 0.69).normalize();
/** Axis across the mould halves; the mould line is the circle around it and passes through the sprue. */
const MOULD_AXIS = new Vector3().crossVectors(SPRUE, new Vector3(0.25, 1, 0)).normalize();
const SPRUE_ANGLE = 0.23;

/** Dents: direction and how deep the ball is flattened there (fraction of the radius). */
const DENTS = Array.from({ length: 13 }, (_, i) => {
  const y = 1 - (2 * (i + 0.5)) / 13, turn = i * 2.399 + hash(i, 5);
  const ring = Math.sqrt(1 - y * y);
  return { x: Math.cos(turn) * ring, y, z: Math.sin(turn) * ring, depth: 0.018 + 0.05 * hash(i, 9) };
}).filter((d) => d.x * SPRUE.x + d.y * SPRUE.y + d.z * SPRUE.z < 0.8);

/** How strongly (0..1) a direction lies on the flat of a dent. */
function dentAt(x: number, y: number, z: number): number {
  let most = 0;
  for (const d of DENTS) most = Math.max(most, smooth(1 - d.depth * 1.15, 1 - d.depth * 0.5, x * d.x + y * d.y + z * d.z));
  return most;
}

/** Smaller of two values, with the corner rounded over a width of `k`. */
function softMin(a: number, b: number, k: number): number {
  const h = Math.max(0, k - Math.abs(a - b)) / k;
  return Math.min(a, b) - (h * h * k) / 4;
}

/** Radius of the ball in one direction: round, flattened at the dents, with the stub raised. */
function leadRadius(dir: Vector3): number {
  let r = 1 + 0.018 * (fbm(dir.x * 2.2, dir.y * 2.2 + 7, dir.z * 2.2, 2) - 0.5);
  for (const d of DENTS) {
    const facing = dir.x * d.x + dir.y * d.y + dir.z * d.z;
    // Rounded minimum, so that the rim of the flat is soft like lead and not cut like glass.
    if (facing > 0.6) r = softMin(r, (1 - d.depth) / facing, 0.012);
  }
  const facing = dir.dot(SPRUE);
  const stub = smooth(SPRUE_ANGLE * 1.45, SPRUE_ANGLE * 0.8, Math.acos(Math.min(1, facing)));
  // The stub is cut flat with shears.
  return r + stub * (1.06 / Math.max(facing, 0.9) - r);
}

/** A few short scratches, each a thin arc in its own direction: middle, axis across the scratch, half length. */
const SCRATCHES = Array.from({ length: 16 }, (_, i) => {
  const y = 2 * hash(i, 21) - 1, turn = 2 * Math.PI * hash(i, 22), ring = Math.sqrt(1 - y * y);
  const middle = new Vector3(Math.cos(turn) * ring, y, Math.sin(turn) * ring);
  const across = new Vector3(hash(i, 23) - 0.5, hash(i, 24) - 0.5, hash(i, 25) - 0.5).cross(middle).normalize();
  return { middle, across, reach: 0.1 + 0.22 * hash(i, 26) };
});

/** How strongly (0..1) a direction lies on a scratch. */
function scratches(x: number, y: number, z: number): number {
  let most = 0;
  for (const { middle: m, across: a, reach } of SCRATCHES) {
    const facing = x * m.x + y * m.y + z * m.z;
    if (facing < 0.93) continue;
    const off = Math.abs(x * a.x + y * a.y + z * a.z);
    most = Math.max(most, smooth(0.013, 0.004, off) * smooth(reach, reach * 0.4, Math.sqrt(Math.max(0, 1 - facing * facing))));
  }
  return most;
}

/** Paints lead for one direction. */
function paintLead(x: number, y: number, z: number, out: Paint): void {
  const cloud = fbm(x * 2.6 + 4, y * 2.6, z * 2.6, 4);
  const grain = fbm(x * 14, y * 14, z * 14 + 3, 3);
  setColour(out, LEAD);
  tint(out, BLOOM, 0.5 * smooth(0.45, 0.72, cloud));
  tint(out, DARK, 0.35 * smooth(0.45, 0.28, cloud));
  shade(out, 0.9 + 0.18 * grain);
  out.roughness = 0.55 + 0.4 * (cloud - 0.5);
  out.height = 0.005 * grain;
  // Knocked places show fresh, smoother metal with fine scratches.
  const dent = dentAt(x, y, z);
  const scratch = scratches(x, y, z);
  tint(out, FRESH, 0.45 * dent);
  out.roughness -= 0.14 * dent;
  out.height -= 0.006 * scratch;
  tint(out, FRESH, 0.6 * scratch);
  out.roughness -= 0.12 * scratch;
  // Raised line where the two halves of the mould met.
  const across = x * MOULD_AXIS.x + y * MOULD_AXIS.y + z * MOULD_AXIS.z;
  const line = smooth(0.034, 0.01, Math.abs(across));
  out.height += 0.01 * line;
  tint(out, FRESH, 0.35 * line);
  // Bright shear cut with a dark crease around it.
  const angle = Math.acos(Math.min(1, x * SPRUE.x + y * SPRUE.y + z * SPRUE.z));
  const cut = smooth(SPRUE_ANGLE * 0.95, SPRUE_ANGLE * 0.8, angle);
  const crease = smooth(0.05, 0.01, Math.abs(angle - SPRUE_ANGLE * 1.2));
  tint(out, FRESH, 0.75 * cut);
  tint(out, DARK, 0.5 * crease);
  out.roughness -= 0.22 * cut;
  out.height += cut * 0.0016 * Math.sin(across * 150);
}

/** Builds the musket ball with the given half height. */
export function* buildMusketBall(radius: number): Steps<ObjectParts> {
  const maps = yield* paintBall(512, paintLead);
  const dir = new Vector3();
  const skin = (columns: number, rows: number) => wrappedGridSteps(columns, rows, (u, v, out) => {
    ballDirection(u, v, dir);
    out.copy(dir).multiplyScalar(leadRadius(dir));
  });
  const geometry = yield* skin(96, 60), ghost = yield* skin(32, 20);
  fitHeight([geometry], radius);
  fitHeight([ghost], radius);
  const material = new MeshStandardMaterial({ ...MATERIALS.lead, ...maps, color: '#ffffff', roughness: 1, metalness: 0.5 });
  return { solid: [{ geometry, material }], ghost: [{ geometry: ghost, look: { map: maps.map, tone: '#b4b7bb' } }] };
}
