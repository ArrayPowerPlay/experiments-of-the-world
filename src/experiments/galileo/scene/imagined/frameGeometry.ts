/** Shapes of the wooden frame that carries the scroll: turned posts on feet, a rail, the rod, two arms for the threads, the core. */
import { BufferGeometry, CylinderGeometry, Float32BufferAttribute, LatheGeometry, Matrix4, Quaternion, SphereGeometry, TorusGeometry, Vector2, Vector3 } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { WOOD_TILE } from '../rig/rigMaterials';
import { COPY_X, COPY_Z, FRAME, PEG_Y, ROLLER, SHEET, SIGN } from './places';
import { CORE_HALF_LENGTH, CORE_RADIUS } from './unroll';

type Vec3 = readonly [number, number, number];
const UP = new Vector3(0, 1, 0);

/** Merges parts and frees them. */
function merged(parts: BufferGeometry[]): BufferGeometry {
  const whole = mergeGeometries(parts);
  parts.forEach((part) => part.dispose());
  return whole;
}

/** Lays a shape that was built along y from `from` towards `to`. */
function between(geometry: BufferGeometry, from: Vec3, to: Vec3): BufferGeometry {
  const start = new Vector3(...from);
  const turn = new Quaternion().setFromUnitVectors(UP, new Vector3(...to).sub(start).normalize());
  geometry.applyMatrix4(new Matrix4().compose(start, turn, new Vector3(1, 1, 1)));
  return geometry;
}

/**
 * Wood turned on a lathe between two points. `profile` lists radius and distance from the start, from one end to the other.
 * The grain runs along it; `piece` picks another part of the wood.
 */
function turned(from: Vec3, to: Vec3, profile: readonly (readonly [number, number])[], piece: number): BufferGeometry {
  const lathe = new LatheGeometry(profile.map(([radius, along]) => new Vector2(Math.max(1e-4, radius), along)), 18);
  const place = lathe.getAttribute('position');
  const uv = lathe.getAttribute('uv');
  const uvs = new Float32Array(place.count * 2);
  for (let i = 0; i < place.count; i += 1) {
    uvs[i * 2] = place.getY(i) / WOOD_TILE.along + piece * 0.377;
    uvs[i * 2 + 1] = (uv.getX(i) * 0.5) / WOOD_TILE.across + piece * 0.211;
  }
  lathe.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  return between(lathe.toNonIndexed(), from, to);
}

/** A round stick of even thickness with softened ends. */
function stick(from: Vec3, to: Vec3, radius: number, piece: number): BufferGeometry {
  const length = new Vector3(...from).distanceTo(new Vector3(...to));
  const soft = radius * 0.3;
  return turned(from, to, [[0, 0], [radius - soft, 0], [radius, soft], [radius, length - soft], [radius - soft, length], [0, length]], piece);
}

/** A board whose grain runs along z, or along x with `isAcross`. */
function board(size: Vec3, at: Vec3, piece: number, isAcross = false): BufferGeometry {
  const box = new RoundedBoxGeometry(...size, 2, 0.03);
  const place = box.getAttribute('position');
  const uvs = new Float32Array(place.count * 2);
  for (let i = 0; i < place.count; i += 1) {
    uvs[i * 2] = (isAcross ? place.getX(i) : place.getZ(i)) / WOOD_TILE.along + piece * 0.377;
    uvs[i * 2 + 1] = ((isAcross ? place.getZ(i) : place.getX(i)) + place.getY(i)) / WOOD_TILE.across + piece * 0.211;
  }
  box.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  return box.translate(...at);
}

/** Outline of a post: a foot ring, a slender shaft that swells slightly, a neck, and a ball on top. */
function postProfile(top: number): [number, number][] {
  const r = FRAME.postRadius;
  const ball = Array.from({ length: 9 }, (_, i): [number, number] => {
    const angle = -1.1 + (i / 8) * (Math.PI / 2 + 1.1);
    return [r * 1.25 * Math.cos(angle), top + 0.2 + r * 1.25 * Math.sin(angle)];
  });
  return [
    [0, 0], [r * 1.5, 0], [r * 1.5, 0.24], [r * 1.2, 0.3], [r * 1.35, 0.36], [r, 0.44], [r * 1.08, 5], [r * 0.95, top - 0.35],
    [r * 1.25, top - 0.28], [r * 1.25, top + 0.02], [r * 0.7, top + 0.08], ...ball,
  ];
}

/** Everything of the frame that does not move by itself, merged per material. */
export function buildFrame(): { wood: BufferGeometry; iron: BufferGeometry } {
  const { postX, z, railY, footDepth } = FRAME;
  const wood: BufferGeometry[] = [];
  const iron: BufferGeometry[] = [];
  postX.forEach((x, i) => {
    wood.push(board([0.26, 0.15, footDepth], [x, 0.075, z], i));
    wood.push(turned([x, 0.14, z], [x, 14, z], postProfile(railY - 0.14), 2 + i));
    for (const side of [-1, 1]) wood.push(stick([x, 0.13, z + side * 0.44], [x, 0.92, z + side * 0.04], 0.04, 4 + i + side));
  });
  const [left, right] = postX;
  wood.push(stick([left - 0.13, railY, z], [right + 0.13, railY, z], 0.066, 9), stick([left, 0.62, z], [right, 0.62, z], 0.045, 10));

  wood.push(board([SIGN.width, SIGN.height, SIGN.thickness], [SIGN.x, SIGN.y, SIGN.z], 13, true));

  // The rod lies just behind the plane of the parchment, which runs over it.
  const rodZ = SHEET.z - ROLLER.radius;
  const reach = SHEET.halfWidth + 0.09;
  wood.push(stick([SHEET.x - reach, ROLLER.y, rodZ], [SHEET.x + reach, ROLLER.y, rodZ], ROLLER.radius - 0.008, 11));
  for (const side of [-1, 1]) {
    const x = SHEET.x + side * (SHEET.halfWidth + 0.045);
    const ring = new TorusGeometry(ROLLER.radius + 0.004, 0.014, 8, 24).toNonIndexed();
    iron.push(ring.rotateY(Math.PI / 2).translate(x, ROLLER.y, rodZ));
    iron.push(rod([x, ROLLER.y + ROLLER.radius, rodZ], [x, railY + 0.02, z + 0.05], 0.014));
  }
  // Two arms reach forward over the parchment; the threads of the copies hang from their eyes.
  for (const x of COPY_X) {
    iron.push(rod([x, railY, z], [x, railY, COPY_Z + 0.03], 0.02));
    iron.push(new TorusGeometry(0.035, 0.012, 8, 18).toNonIndexed().rotateY(Math.PI / 2).translate(x, PEG_Y + 0.02, COPY_Z));
    iron.push(new SphereGeometry(0.034, 12, 8).toNonIndexed().translate(x, railY, COPY_Z + 0.03));
  }
  return { wood: merged(wood), iron: merged(iron) };
}

/** A plain iron rod between two points. */
function rod(from: Vec3, to: Vec3, radius: number): BufferGeometry {
  const length = new Vector3(...from).distanceTo(new Vector3(...to));
  return between(new CylinderGeometry(radius, radius, length, 10).translate(0, length / 2, 0).toNonIndexed(), from, to);
}

/** The wooden core inside the roll with a turned knob at both ends. Its axle is the x axis, through the origin. */
export function buildCore(): BufferGeometry {
  const half = CORE_HALF_LENGTH;
  const r = CORE_RADIUS - 0.006;
  const end: [number, number][] = [[0, -0.12], [r * 0.6, -0.115], [r * 0.95, -0.075], [r * 0.7, -0.035], [r * 0.6, -0.02], [r * 1.15, 0], [r * 1.15, 0.025], [r, 0.03]];
  const other = end.map(([radius, along]): [number, number] => [radius, 2 * half - along]).reverse();
  return turned([-half, 0, 0], [half, 0, 0], [...end, ...other], 12);
}
