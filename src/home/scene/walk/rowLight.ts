/**
 * The one sun of the home page. It has the direction of the start light of each experiment at its stop, turns between them while
 * the visitor walks, and its shadow box glides with the camera. During the flight the box shrinks to the size of the diorama,
 * so its shadows arrive as fine as on the experiment's page. Everything is a function of the place, so nothing can jump.
 */
import { Vector3, type DirectionalLight } from 'three';
import { SUN_RANGE, sunDirection } from '../../../experiments/eratosthenes/layout';
import { SUN_POSITION } from '../../../experiments/galileo/layout';
import type { ExperimentId } from '../../../router/routes';
import { SHADOW } from '../../../scene/shadowFit';
import { STOPS } from '../../catalogue';
import { stopX } from '../../layout';
import { MINIATURES } from '../minis/places';

/** A light at one moment. `direction` points to the sun; the shadow box lies around x: `half` to the left and right, zMin..zMax, 0..top. */
export interface LightState {
  readonly direction: Vector3;
  /** Strength of the weak front light of the Egyptian scene, 0..1. */
  front: number;
  x: number;
  half: number;
  zMin: number;
  zMax: number;
  top: number;
}

/** An empty light, to be filled by the functions below. */
export function createLightState(): LightState {
  return { direction: new Vector3(0, 1, 0), front: 0, x: 0, half: 1, zMin: -1, zMax: 1, top: 1 };
}

const EGYPT = new Vector3(...sunDirection(SUN_RANGE.start)).normalize();
const TUSCANY = new Vector3(...SUN_POSITION).normalize();
/** Depth and height of everything in the row that casts a shadow. */
const ROW_BOX = { zMin: -11.4, zMax: 11.4, top: 16.4 } as const;

/** 1 at a stop in Egypt, 0 at all others; covered experiments stand in the same late sun as Galileo. */
const egyptAt = (index: number): number => (STOPS[Math.min(STOPS.length - 1, Math.max(0, index))]!.id === 'eratosthenes' ? 1 : 0);

/** How Egyptian light and land are at a place of the row: 1 .. 0, without a kink at the stops. */
export function egyptShare(position: number): number {
  const from = Math.floor(position);
  const share = position - from;
  const t = share * share * (3 - 2 * share);
  return egyptAt(from) + (egyptAt(from + 1) - egyptAt(from)) * t;
}

/** Fills `out` with the light at a place of the row; `half` is how far to each side shadows are visible. */
export function lightOfRow(position: number, half: number, out: LightState): LightState {
  const egypt = egyptShare(position);
  out.direction.lerpVectors(TUSCANY, EGYPT, egypt).normalize();
  return Object.assign(out, { front: egypt, x: stopX(position), half, ...ROW_BOX });
}

/** Fills `out` with the light at the end of the flight into an experiment. */
export function lightOfExperiment(id: ExperimentId, out: LightState): LightState {
  const { xMin, xMax, zMin, zMax, height } = MINIATURES[id].span;
  const isEgypt = id === 'eratosthenes';
  out.direction.copy(isEgypt ? EGYPT : TUSCANY);
  return Object.assign(out, {
    front: isEgypt ? 1 : 0,
    x: stopX(STOPS.findIndex((stop) => stop.opens === id)) + (xMin + xMax) / 2,
    half: (xMax - xMin) / 2 + 0.3,
    zMin: zMin - 0.3,
    zMax: zMax + 0.3,
    top: height + 0.3,
  });
}

/** Fills `out` with the light between two others; `share` 1 is exactly `b`. */
export function mixLight(a: LightState, b: LightState, share: number, out: LightState): LightState {
  out.direction.lerpVectors(a.direction, b.direction, share).normalize();
  if (share >= 1) out.direction.copy(b.direction);
  for (const key of ['front', 'x', 'half', 'zMin', 'zMax', 'top'] as const) out[key] = share >= 1 ? b[key] : a[key] + (b[key] - a[key]) * share;
  return out;
}

/** Distance of the light from the middle of its box; more than any box is deep. */
const SUN_DISTANCE = 70;
/** Room behind the box, for the table on which its shadows fall. */
const FAR_ROOM = 8;
/** Room around the box, for the soft edge. */
const MARGIN = 0.3;
const UP = new Vector3(0, 0, 1);
const right = new Vector3();
const up = new Vector3();
const middle = new Vector3();

/**
 * Puts a sun and its shadow camera around the box. The shadow camera must keep z as its "up": no sun of the row comes from there.
 * The middle is moved to a whole shadow pixel; otherwise all edges would crawl while the visitor walks.
 */
export function placeSun(sun: DirectionalLight, light: LightState): void {
  const { direction, half } = light;
  const [halfY, halfZ] = [light.top / 2, (light.zMax - light.zMin) / 2];
  right.crossVectors(UP, direction).normalize();
  up.crossVectors(direction, right);
  /** Half size of the box along an axis. */
  const reach = (axis: Vector3): number => Math.abs(axis.x) * half + Math.abs(axis.y) * halfY + Math.abs(axis.z) * halfZ;
  const [width, height, depth] = [reach(right) + MARGIN, reach(up) + MARGIN, reach(direction) + MARGIN];

  middle.set(light.x, halfY, (light.zMin + light.zMax) / 2);
  const pixelX = (2 * width) / sun.shadow.mapSize.x;
  const pixelY = (2 * height) / sun.shadow.mapSize.y;
  const [alongRight, alongUp] = [middle.dot(right), middle.dot(up)];
  middle.addScaledVector(right, Math.round(alongRight / pixelX) * pixelX - alongRight);
  middle.addScaledVector(up, Math.round(alongUp / pixelY) * pixelY - alongUp);

  sun.target.position.copy(middle);
  sun.position.copy(middle).addScaledVector(direction, SUN_DISTANCE);
  const { camera } = sun.shadow;
  camera.left = -width;
  camera.right = width;
  camera.top = height;
  camera.bottom = -height;
  camera.near = SUN_DISTANCE - depth;
  camera.far = SUN_DISTANCE + depth + FAR_ROOM;
  camera.updateProjectionMatrix();
  sun.shadow.radius = SHADOW.radius;
}
