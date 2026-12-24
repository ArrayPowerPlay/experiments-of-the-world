/** Shapes of the sun, its brass arc and the stand that carries the arc. Built once; only the sun moves. */
import {
  BufferGeometry, CatmullRomCurve3, ConeGeometry, CylinderGeometry, LatheGeometry, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { EARTH_RADIUS, SUN, SUN_RANGE, SYENE, sunDirection, sunPlace } from '../../layout';

/** The ball itself; its rays of brass reach a little beyond SUN.radius. */
export const BALL_RADIUS = SUN.radius * 0.8;
const SPIKES = 16;
const TUBE = 0.045;
/** The stand rises behind the shadow lane, at the right edge of the slab. */
export const STAND = { x: 6.95, z: -1.25 } as const;

/** Merges parts and frees them. */
function merge(parts: BufferGeometry[]): BufferGeometry {
  const merged = mergeGeometries(parts);
  parts.forEach((part) => part.dispose());
  return merged;
}

/** Angle of a place on the arc as a torus counts it: from +x, against the clock. */
const torusAngle = (sunAngleDeg: number): number => ((90 + sunAngleDeg) * Math.PI) / 180;

/** Moves something made upright along y to a place on the arc, its y along the arc (`along`) or towards the middle. */
function ontoArc(part: BufferGeometry, sunAngleDeg: number, along: boolean): BufferGeometry {
  const [x, y] = sunDirection(sunAngleDeg);
  return part.rotateZ((sunAngleDeg * Math.PI) / 180 + (along ? Math.PI / 2 : 0)).translate(x * SUN.arcRadius, y * SUN.arcRadius, 0);
}

/** Flat brass rays around the ball, long and short in turn. */
export function createSpikes(): BufferGeometry {
  return merge(Array.from({ length: SPIKES }, (_, i) => {
    const length = i % 2 ? 0.15 : 0.25;
    return new ConeGeometry(0.062, length, 6).scale(1, 1, 0.55)
      .translate(0, BALL_RADIUS + 0.045 + length / 2, 0).rotateZ((i / SPIKES) * 2 * Math.PI);
  }));
}

/** The brass part of the arc, with a ring every 5 degrees, a larger one at midsummer and a knob at the winter end. Around the origin. */
export function createArc(): BufferGeometry {
  const parts: BufferGeometry[] = [
    new TorusGeometry(SUN.arcRadius, TUBE, 10, 72, torusAngle(0) - torusAngle(SUN_RANGE.min)).rotateZ(torusAngle(SUN_RANGE.min)),
    ontoArc(new SphereGeometry(0.11, 16, 12), SUN_RANGE.min, false),
  ];
  for (let deg = SUN_RANGE.min + 5; deg <= 0; deg += 5) {
    const main = deg === 0;
    parts.push(ontoArc(new CylinderGeometry(main ? 0.12 : 0.075, main ? 0.12 : 0.075, main ? 0.07 : 0.035, 16), deg, true));
  }
  return merge(parts);
}

/** The part beyond midsummer, where the real sun never goes: only dashes. */
export function createBeyond(): BufferGeometry {
  const dash = 0.9;
  return merge(Array.from({ length: 6 }, (_, i) => new TorusGeometry(SUN.arcRadius, TUBE * 0.8, 8, 4, (dash * Math.PI) / 180)
    .rotateZ(torusAngle(0.95 + i * 1.6))));
}

/** The bent rod from the foot of the stand to the winter end of the arc. In scene coordinates. */
export function createStand(): BufferGeometry {
  const [endX, endY] = sunPlace(SUN_RANGE.min);
  const ground = standGroundY();
  const curve = new CatmullRomCurve3([
    new Vector3(STAND.x, ground, STAND.z), new Vector3(STAND.x, ground + 1.8, STAND.z), new Vector3(STAND.x, ground + 3.7, STAND.z),
    new Vector3(STAND.x - 0.02, endY - 0.75, STAND.z + 0.12), new Vector3(STAND.x - 0.1, endY - 0.12, STAND.z * 0.5), new Vector3(endX, endY, 0),
  ]);
  return new TubeGeometry(curve, 60, 0.05, 10);
}

/** The turned foot of the stand. In scene coordinates. */
export function createFoot(): BufferGeometry {
  const profile = [[0, 0.3], [0.07, 0.3], [0.075, 0.2], [0.13, 0.16], [0.14, 0.12], [0.24, 0.09], [0.28, 0.05], [0.28, -0.08]];
  return new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), 32).translate(STAND.x, standGroundY(), STAND.z);
}

/** Height of the curved ground under the stand. */
function standGroundY(): number {
  return SYENE.y + Math.sqrt(EARTH_RADIUS ** 2 - (STAND.x - SYENE.x) ** 2) - EARTH_RADIUS;
}
