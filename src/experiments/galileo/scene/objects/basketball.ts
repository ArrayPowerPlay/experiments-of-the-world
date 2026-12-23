/**
 * Basketball: pebbled orange leather in eight panels. The seams are two full circles at right angles (an "equator" and a
 * "meridian") plus one closed curve on each side of the equator. Each curve comes close to the equator (about 14 degrees)
 * where it crosses the meridian and swings away to about 46 degrees half-way between. Checked against the photograph
 * commons.wikimedia.org File:Basketball.png.
 */
import { MeshStandardMaterial, SphereGeometry } from 'three';
import type { ObjectParts } from './materials';
import { fbm, scatter, smooth, type ScatterHit } from './noise';
import type { Steps } from './steps';
import { paintBall, rgb, setColour, shade, tint, type Paint } from './surface';

const LEATHER = rgb('#c75c1d');
const LEATHER_DARK = rgb('#8d3f1a');
const LEATHER_LIGHT = rgb('#da7830');
const SEAM = rgb('#1f1a18');
/** Half the width of a seam, radians. */
const SEAM_HALF = 0.026;
/** Seen from the side, each curved seam is an ellipse: squares of its half axes (cos 14 degrees, cos 46 degrees). */
const LONG2 = Math.cos((14 * Math.PI) / 180) ** 2;
const SHORT2 = Math.cos((46 * Math.PI) / 180) ** 2;
/** The ball is turned a little so that the crossing of the seams is seen from an angle, as in most pictures. */
const TURN = { y: 0.62, z: 0.3 };
const PEBBLES = 34;
const hit: ScatterHit = { distance: 0, second: 0, id: 0 };

/** Distance in radians (close to a seam) from a unit direction to the nearest seam. */
export function seamDistance(x: number, y: number, z: number): number {
  const curve = (x * x) / LONG2 + (z * z) / SHORT2 - 1;
  const gx = (2 * x) / LONG2, gz = (2 * z) / SHORT2;
  const out = gx * x + gz * z;
  const slope = Math.sqrt(Math.max(1e-6, gx * gx + gz * gz - out * out));
  return Math.min(Math.abs(y), Math.abs(z), Math.abs(curve) / slope);
}

/** Paints leather and seams for one direction. */
function paintLeather(px: number, py: number, pz: number, out: Paint): void {
  const cz = Math.cos(TURN.z), sz = Math.sin(TURN.z), cy = Math.cos(TURN.y), sy = Math.sin(TURN.y);
  const x1 = px * cz + py * sz, y = -px * sz + py * cz;
  const x = x1 * sy + pz * cy, z = -x1 * cy + pz * sy;
  const cloud = fbm(x * 2.4, y * 2.4 + 5, z * 2.4, 3);
  scatter(x * PEBBLES, y * PEBBLES, z * PEBBLES, hit);
  const gap = hit.second - hit.distance;
  const pebble = smooth(0, 0.34, gap);
  const seam = seamDistance(x, y, z);
  const channel = smooth(SEAM_HALF * 1.35, SEAM_HALF * 0.75, seam);
  // Leather rolls down softly into the channel.
  const roll = smooth(SEAM_HALF * 3.2, SEAM_HALF, seam);
  setColour(out, LEATHER);
  tint(out, LEATHER_LIGHT, 0.5 * smooth(0.45, 0.75, cloud));
  tint(out, LEATHER_DARK, 0.35 * smooth(0.5, 0.25, cloud) + 0.42 * (1 - pebble) + 0.3 * roll);
  shade(out, 0.95 + 0.1 * hit.id);
  tint(out, SEAM, channel);
  out.roughness = 0.6 + 0.2 * (1 - pebble) * (1 - channel);
  out.height = 0.0052 * pebble * (1 - roll) - 0.012 * roll - 0.014 * channel;
  // Inflation valve: a small rubber plug in one panel.
  const valve = Math.acos(Math.min(1, 0.35 * x + 0.3 * y + 0.887 * z));
  if (valve < 0.04) {
    const plug = smooth(0.036, 0.028, valve);
    tint(out, SEAM, plug);
    out.height = out.height * (1 - plug) - 0.01 * smooth(0.012, 0.006, valve);
  }
}

/** Builds the basketball with the given radius. */
export function* buildBasketball(radius: number): Steps<ObjectParts> {
  const maps = yield* paintBall(1024, paintLeather);
  const material = new MeshStandardMaterial({ ...maps, roughness: 1, metalness: 0 });
  return {
    solid: [{ geometry: new SphereGeometry(radius, 80, 48), material }],
    ghost: [{ geometry: new SphereGeometry(radius, 32, 20), look: { map: maps.map } }],
  };
}
