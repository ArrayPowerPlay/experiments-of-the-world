/**
 * Shapes of the timber rig, merged per material so the whole machine costs only a handful of draw calls.
 * Every timber has softened edges and its own piece of the grain, with the grain running along its length.
 */
import {
  BufferGeometry, ConeGeometry, CylinderGeometry, Euler, Float32BufferAttribute, Matrix4, Quaternion, SphereGeometry, TorusGeometry, Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BEAM_END_X, LANE_X, MAST, TOWER } from '../../layout';
import { BELFRY } from '../tower/towerPlan';
import { WOOD_TILE } from './rigMaterials';
import { ROPE_RADIUS } from './ropeMotion';

/** Width of the square mast. */
export const MAST_WIDTH = 0.34;
const HALF = MAST_WIDTH / 2;
/** Size of the beam's cross-section. */
export const BEAM_SIZE = { height: 0.2, depth: 0.16 };
/** Two pulley wheels on top of the mast: where the hoist rope and the counterweight rope hang. */
export const HOIST = {
  y: MAST.top + 0.2,
  wheelRadius: 0.13,
  carriage: { x: 0.985, z: 0.02 },
  weight: { x: 0.42, z: 0.5 },
} as const;
/** Beam height + counterweight height is constant: when one goes up the other comes down. */
export const WEIGHT_SUM_Y = 14.75;

type Vec3 = readonly [number, number, number];

/** Moves, turns and returns a geometry without an index, ready to merge. */
function placed(geometry: BufferGeometry, at: Vec3, turn: Vec3 = [0, 0, 0]): BufferGeometry {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry;
  flat.applyMatrix4(new Matrix4().makeRotationFromEuler(new Euler(...turn)).setPosition(...at));
  return flat;
}

/** Merges parts and frees them. */
function merged(parts: BufferGeometry[]): BufferGeometry {
  const result = mergeGeometries(parts);
  parts.forEach((part) => part.dispose());
  return result;
}

/** A sawn timber; `piece` picks another part of the wood texture so that no two timbers look the same. */
function timber(size: Vec3, at: Vec3, piece: number, turn: Vec3 = [0, 0, 0], round = 0.022): BufferGeometry {
  const geometry = new RoundedBoxGeometry(size[0], size[1], size[2], 2, Math.min(round, Math.min(...size) * 0.4));
  const place = geometry.getAttribute('position');
  const normal = geometry.getAttribute('normal');
  const long = size.indexOf(Math.max(...size));
  const uvs = new Float32Array(place.count * 2);
  for (let i = 0; i < place.count; i++) {
    const p = [place.getX(i), place.getY(i), place.getZ(i)];
    // Use the centre normal of the triangle so that one triangle never mixes two projections.
    const corner = i - (i % 3);
    const n = [0, 1, 2].map((axis) =>
      Math.abs(normal.getComponent(corner, axis) + normal.getComponent(corner + 1, axis) + normal.getComponent(corner + 2, axis)));
    const facing = n.indexOf(Math.max(...n));
    // End grain: any two axes. Sides: along the timber, and the remaining axis across.
    const along = facing === long ? (long + 1) % 3 : long;
    const across = [0, 1, 2].find((axis) => axis !== along && axis !== facing) ?? 0;
    uvs[i * 2] = p[along]! / WOOD_TILE.along + piece * 0.377;
    uvs[i * 2 + 1] = p[across]! / WOOD_TILE.across + piece * 0.211 + facing * 0.31;
  }
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  return placed(geometry, at, turn);
}

/** A round timber or iron rod between two points. */
function rod(from: Vec3, to: Vec3, radius: number, sides = 10, endRadius = radius): BufferGeometry {
  const a = new Vector3(...from);
  const b = new Vector3(...to);
  const length = a.distanceTo(b);
  const geometry = new CylinderGeometry(endRadius, radius, length, sides).toNonIndexed();
  const turn = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), b.clone().sub(a).normalize());
  geometry.applyMatrix4(new Matrix4().compose(a.add(b).multiplyScalar(0.5), turn, new Vector3(1, 1, 1)));
  return geometry;
}

/** A square timber between two points, grain along it. */
function strut(from: Vec3, to: Vec3, width: number, piece: number): BufferGeometry {
  const a = new Vector3(...from);
  const b = new Vector3(...to);
  const geometry = timber([width, a.distanceTo(b), width], [0, 0, 0], piece);
  const turn = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), b.clone().sub(a).normalize());
  geometry.applyMatrix4(new Matrix4().compose(a.add(b).multiplyScalar(0.5), turn, new Vector3(1, 1, 1)));
  return geometry;
}

/** Flat iron strap around a square timber, with four round nail heads in front. */
function band(at: Vec3, inner: Vec3, thick = 0.018): BufferGeometry[] {
  const [w, h, d] = inner;
  const parts = [placed(new RoundedBoxGeometry(w + thick * 2, h, d + thick * 2, 2, 0.012), at)];
  for (const sx of [-0.32, 0.32]) {
    const nail = new SphereGeometry(0.018, 8, 6);
    nail.scale(1, 1, 0.6);
    parts.push(placed(nail, [at[0] + sx * w, at[1], at[2] + d / 2 + thick]));
  }
  return parts;
}

/** Heights at which the mast is tied to the tower. Between the climbing pegs and clear of the start height. */
const BRACE_Y = [3.3, 6.4, 9.5, 12.1];

/** Everything that stands still on every place: mast, feet, pegs, pulley head. */
export function buildFrame(): { wood: BufferGeometry; iron: BufferGeometry } {
  const { x, z, top } = MAST;
  const wood: BufferGeometry[] = [];
  const iron: BufferGeometry[] = [];
  // The mast is spliced from three baulks, as real tall masts were.
  const joints = [0, 4.7, 9.1, top];
  for (let i = 0; i < 3; i++) {
    const low = joints[i]!;
    const high = joints[i + 1]!;
    wood.push(timber([MAST_WIDTH, high - low - 0.012, MAST_WIDTH], [x, (low + high) / 2, z], i + 1, [0, 0, 0], 0.03));
    if (i > 0) for (const shift of [-0.16, 0.16]) iron.push(...band([x, low + shift, z], [MAST_WIDTH, 0.09, MAST_WIDTH]));
  }
  iron.push(...band([x, top - 0.1, z], [MAST_WIDTH, 0.1, MAST_WIDTH]), ...band([x, 0.99, z], [MAST_WIDTH, 0.08, MAST_WIDTH]));

  // Foot: a cross of sleepers with raking shores in front and behind only, so nothing stands in the drop lanes.
  wood.push(timber([0.3, 0.2, 3], [x, 0.1, z], 5, [0, 0, 0], 0.03), timber([1.25, 0.17, 0.28], [x - 0.35, 0.095, z], 6, [0, 0, 0], 0.03));
  for (const s of [-1, 1]) {
    wood.push(strut([x, 0.16, z + s * 1.22], [x, 0.97, z + s * 0.2], 0.17, 7 + s));
    iron.push(placed(new RoundedBoxGeometry(0.34, 0.035, 0.12, 1, 0.01), [x, 0.205, z + s * 1.36]));
    iron.push(rod([x, 0.2, z + s * 1.36], [x, 0.28, z + s * 1.36], 0.035, 8));
  }

  // Climbing pegs through the mast, left and right in turn; they stop short of the counterweight and the carriage rail.
  for (let i = 0; i < 27; i++) {
    const y = 0.75 + i * 0.47;
    if (joints.some((joint) => Math.abs(joint - y) < 0.24)) continue;
    wood.push(rod([x - 0.04, y, z - 0.09], [x - HALF - 0.17, y + 0.02, z - 0.09], 0.026, 8, 0.021));
  }

  // Pulley head: two cheeks across the corner of the mast, the wheels run between them.
  const { carriage, weight, y, wheelRadius } = HOIST;
  const dx = carriage.x - weight.x;
  const dz = carriage.z - weight.z;
  const span = Math.hypot(dx, dz);
  const angle = Math.atan2(-dz, dx);
  const middle: Vec3 = [(carriage.x + weight.x) / 2, y, (carriage.z + weight.z) / 2];
  const sideX = -dz / span;
  const sideZ = dx / span;
  for (const s of [-1, 1]) {
    wood.push(timber([span + 0.12, 0.17, 0.05], [middle[0] + sideX * s * 0.075, y, middle[2] + sideZ * s * 0.075], 20 + s, [0, angle, 0]));
  }
  wood.push(timber([0.42, 0.09, 0.42], [x, top + 0.045, z], 23));
  for (const s of [-1, 1]) {
    const wheelX = middle[0] + (dx / span) * s * (span / 2 - wheelRadius);
    const wheelZ = middle[2] + (dz / span) * s * (span / 2 - wheelRadius);
    iron.push(rod([wheelX - sideX * 0.13, y, wheelZ - sideZ * 0.13], [wheelX + sideX * 0.13, y, wheelZ + sideZ * 0.13], 0.024, 10));
  }
  // An iron stay keeps the overhanging head from tipping forward.
  iron.push(rod([weight.x + 0.06, y - 0.07, weight.z - 0.1], [x - 0.1, top - 0.55, z + HALF + 0.02], 0.02, 8));
  return { wood: merged(wood), iron: merged(iron) };
}

/** The four timber braces tying the mast to the Leaning Tower (Earth and vacuum chamber only). */
export function buildBraces(): { wood: BufferGeometry; iron: BufferGeometry } {
  const { x, z } = MAST;
  const wood: BufferGeometry[] = [];
  const iron: BufferGeometry[] = [];
  BRACE_Y.forEach((y, i) => {
    // The bell chamber is slimmer than the galleries below it.
    const wallX = TOWER.x + Math.tan(TOWER.leanRad) * y + (y > BELFRY.floor ? 0.95 : 1.35);
    wood.push(strut([x + 0.06, y, z - HALF - 0.07], [wallX, y, -0.62], 0.13, 10 + i));
    wood.push(strut([x - 0.02, y - 0.62, z - HALF - 0.055], [wallX + 0.45, y - 0.05, -0.55], 0.09, 15 + i));
    iron.push(placed(new RoundedBoxGeometry(0.2, 0.2, 0.03, 1, 0.01), [x, y, z - HALF - 0.012]));
  });
  return { wood: merged(wood), iron: merged(iron) };
}

/** Places and turn of the two pulley wheels. */
export function wheelPlaces(): { places: readonly [Vec3, Vec3]; turnY: number } {
  const { carriage, weight, y, wheelRadius } = HOIST;
  const dx = carriage.x - weight.x;
  const dz = carriage.z - weight.z;
  const span = Math.hypot(dx, dz);
  /** Middle of a wheel whose outer edge is above a hanging rope. */
  const place = (from: { x: number; z: number }, sign: number): Vec3 =>
    [from.x + (sign * dx * wheelRadius) / span, y, from.z + (sign * dz * wheelRadius) / span];
  return { places: [place(carriage, -1), place(weight, 1)], turnY: Math.atan2(-dz, dx) };
}

/** A grooved wooden wheel with spokes made by four holes; its axle is the z axis. */
export function buildWheel(): BufferGeometry {
  const r = HOIST.wheelRadius;
  const parts: BufferGeometry[] = [placed(new CylinderGeometry(r * 0.86, r * 0.86, 0.05, 28), [0, 0, 0], [Math.PI / 2, 0, 0])];
  for (const s of [-1, 1]) parts.push(placed(new TorusGeometry(r * 0.88, 0.016, 8, 28), [0, 0, s * 0.026]));
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    parts.push(placed(new SphereGeometry(0.024, 8, 6), [Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, 0.03]));
  }
  return merged(parts);
}

/** The carriage with its beam; the origin is the middle of the beam at the mast. */
export function buildCarriage(): { wood: BufferGeometry; iron: BufferGeometry } {
  const x0 = MAST.x;
  const wood: BufferGeometry[] = [];
  const iron: BufferGeometry[] = [];
  const plate = HALF + 0.055;
  // Front and back plates and a right cheek hold the mast; the left side is open for the braces and the counterweight.
  wood.push(timber([0.4, 0.62, 0.07], [0.01, 0.04, plate], 30));
  wood.push(timber([0.2, 0.62, 0.07], [0.14, 0.04, -plate], 31));
  wood.push(timber([0.075, 0.66, MAST_WIDTH + 0.18], [plate, 0.04, 0], 32));
  for (const y of [-0.17, 0.25]) {
    iron.push(placed(new RoundedBoxGeometry(0.44, 0.06, 0.03, 1, 0.008), [0.01, y, plate + 0.04]));
    iron.push(placed(new RoundedBoxGeometry(0.03, 0.06, MAST_WIDTH + 0.24, 1, 0.008), [plate + 0.045, y, 0]));
    // Rollers that run on the mast.
    iron.push(rod([-0.2, y > 0 ? 0.39 : -0.31, plate], [0.2, y > 0 ? 0.39 : -0.31, plate], 0.036, 12));
    for (const nx of [-0.13, 0.13]) iron.push(placed(new SphereGeometry(0.022, 8, 6), [nx, y, plate + 0.055]));
  }
  // The beam, slightly thinner towards its free end, and a cap on that end.
  const start = plate + 0.02;
  const end = BEAM_END_X - x0;
  const beam = timber([end - start, BEAM_SIZE.height, BEAM_SIZE.depth], [(start + end) / 2, 0, 0], 33, [0, 0, 0], 0.028);
  const position = beam.getAttribute('position');
  for (let i = 0; i < position.count; i++) {
    const t = (position.getX(i) - start) / (end - start);
    position.setY(i, position.getY(i) * (1 - 0.22 * t));
  }
  wood.push(beam);
  iron.push(placed(new RoundedBoxGeometry(0.07, BEAM_SIZE.height * 0.8 + 0.035, BEAM_SIZE.depth + 0.035, 2, 0.012), [end - 0.06, 0, 0]));
  // Knee under the beam, short enough to stay clear of the first lane.
  wood.push(strut([plate + 0.02, -0.26, 0], [plate + 0.27, -0.07, 0], 0.075, 34));
  // Stay rod from the head of the carriage to the far part of the beam.
  iron.push(rod([plate, 0.36, 0.0], [end - 0.12, 0.07, 0.0], 0.014, 8));
  iron.push(placed(new TorusGeometry(0.035, 0.012, 8, 16), [end - 0.12, 0.085, 0]));
  iron.push(placed(new SphereGeometry(0.034, 12, 8), [plate, 0.37, 0]));
  // Eye for the hoist rope.
  iron.push(placed(new TorusGeometry(0.042, 0.014, 8, 16), [HOIST.carriage.x - x0, 0.42, HOIST.carriage.z]));
  // Iron straps where the ropes hang, so they cannot slide.
  for (const laneX of LANE_X) {
    for (const s of [-1, 1]) iron.push(placed(new RoundedBoxGeometry(0.03, BEAM_SIZE.height + 0.03, BEAM_SIZE.depth + 0.03, 1, 0.008), [laneX - x0 + s * 0.12, 0, 0]));
  }
  return { wood: merged(wood), iron: merged(iron) };
}

/** Turns of rope wound around the beam at each lane, relative to the carriage origin. */
export function buildBeamLashings(): BufferGeometry {
  const parts: BufferGeometry[] = [];
  for (const laneX of LANE_X) {
    for (const s of [-1, 0, 1]) {
      // A rounded square ring: the rope hugs the edges of the beam.
      const ring = new TorusGeometry(1, 0.26, 8, 28);
      const p = ring.getAttribute('position');
      const halfHeight = BEAM_SIZE.height / 2 + 0.012;
      const halfDepth = BEAM_SIZE.depth / 2 + 0.022;
      for (let i = 0; i < p.count; i++) {
        const angle = Math.atan2(p.getY(i), p.getX(i));
        const outward = Math.hypot(p.getX(i), p.getY(i)) - 1;
        const c = Math.cos(angle);
        const n = Math.sin(angle);
        const square = 1 / (Math.abs(c) ** 5 + Math.abs(n) ** 5) ** 0.2;
        const grow = (outward / 0.26) * ROPE_RADIUS * 0.9;
        p.setXYZ(i, c * (halfDepth * square + grow), n * (halfHeight * square + grow), (p.getZ(i) / 0.26) * ROPE_RADIUS * 0.9);
      }
      ring.computeVertexNormals();
      const uv = ring.getAttribute('uv');
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i) * 3);
      parts.push(placed(ring, [laneX - MAST.x + s * ROPE_RADIUS * 1.75, 0, 0], [0, Math.PI / 2, 0]));
    }
  }
  return merged(parts);
}

/** Knot with a small iron ring that joins the rope to an object. Origin: top of the object; the rope leaves upwards. */
export function buildKnot(): { rope: BufferGeometry; iron: BufferGeometry } {
  const coil = ROPE_RADIUS * 1.05;
  const rope = [0, 1, 2].map((i) =>
    placed(new TorusGeometry(ROPE_RADIUS * 1.15, ROPE_RADIUS * 0.62, 8, 16), [0, 0.085 + i * coil, 0], [Math.PI / 2 + 0.16, 0, i * 0.7]));
  return { rope: merged(rope), iron: placed(new TorusGeometry(0.045, 0.013, 8, 20), [0, 0.035, 0]) };
}

/** Frayed end of a cut rope: loose yarns spreading along +y from the origin. */
export function buildFray(): BufferGeometry {
  const parts: BufferGeometry[] = [];
  for (let i = 0; i < 13; i++) {
    const around = i * 2.399;
    const lean = 0.12 + 0.55 * ((i * 0.618) % 1);
    const length = 0.09 + 0.07 * ((i * 0.377) % 1);
    const yarn = new ConeGeometry(0.0085, length, 5);
    yarn.translate(0, length / 2 - 0.012, 0);
    yarn.rotateZ(lean);
    yarn.rotateY(around);
    parts.push(placed(yarn, [Math.cos(around) * -ROPE_RADIUS * 0.45, 0, Math.sin(around) * ROPE_RADIUS * 0.45]));
  }
  return merged(parts);
}

/** Counterweight: a cast lead drum with iron hoops and a ring; origin = where its rope is tied. */
export function buildWeight(): { lead: BufferGeometry; iron: BufferGeometry } {
  const lead = [
    placed(new CylinderGeometry(0.135, 0.14, 0.46, 28), [0, -0.42, 0]),
    placed(new CylinderGeometry(0.06, 0.135, 0.07, 28), [0, -0.155, 0]),
    placed(new CylinderGeometry(0.14, 0.12, 0.03, 28), [0, -0.665, 0]),
  ];
  const iron = [-0.27, -0.57].map((y) => placed(new CylinderGeometry(0.15, 0.15, 0.05, 28), [0, y, 0]));
  iron.push(placed(new TorusGeometry(0.05, 0.014, 8, 20), [0, -0.075, 0]));
  return { lead: merged(lead), iron: merged(iron) };
}
