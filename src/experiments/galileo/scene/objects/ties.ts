/**
 * How each object is tied to its rope: a rope sling for the cannonball, cord for the musket ball, a net for the basketball,
 * a few turns round the apple's stem, tape and thread for the table tennis ball, two threads for the feather.
 * Every tie ends in a small knot at the object's attach point (0, displayRadius, 0).
 */
import { CatmullRomCurve3, MeshStandardMaterial, PlaneGeometry, TubeGeometry, Vector3, type BufferGeometry, type Curve, type DataTexture } from 'three';
import { MATERIALS, PALETTE } from '../../../../scene/look';
import { OBJECTS } from '../../physics';
import type { ObjectId } from '../../types';
import { featherTiePoints } from './feather';
import type { ModelPart, ObjectParts } from './materials';
import { merged } from './shapes';
import type { Steps } from './steps';
import { byteTexture, rgb } from './surface';

/** Rope as a twisted cord: a small striped colour texture, painted once. */
function ropeTexture(): DataTexture {
  const size = 32, light = rgb(PALETTE.rope), dark = rgb(PALETTE.ropeDark);
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const strand = Math.abs(Math.sin(Math.PI * ((x + y) / size) * 2)) ** 0.6;
      for (let k = 0; k < 3; k += 1) data[(y * size + x) * 4 + k] = 255 * ((dark[k] ?? 0) * (1 - strand) * 0.8 + (light[k] ?? 0) * strand);
      data[(y * size + x) * 4 + 3] = 255;
    }
  }
  return byteTexture(data, size, size, true);
}

let ropeMaterial: MeshStandardMaterial | undefined;
/** The one rope material shared by all ties. */
function rope(): MeshStandardMaterial {
  ropeMaterial ??= new MeshStandardMaterial({ ...MATERIALS.rope, color: '#ffffff', map: ropeTexture() });
  return ropeMaterial;
}

/** A cord along a curve; the twist keeps the same pitch whatever its length. */
function cord(curve: Curve<Vector3>, thickness: number, steps: number, sides = 6, closed = false): BufferGeometry {
  const tube = new TubeGeometry(curve, steps, thickness, sides, closed);
  const uv = tube.getAttribute('uv');
  const turns = Math.max(1, Math.round(curve.getLength() / (thickness * 6)));
  for (let i = 0; i < uv.count; i += 1) uv.setX(i, uv.getX(i) * turns);
  return tube;
}

/** A curve through points given by a function of 0..1. */
function curveThrough(count: number, point: (q: number) => Vector3, closed = false): CatmullRomCurve3 {
  return new CatmullRomCurve3(Array.from({ length: count }, (_, i) => point(i / (closed ? count : count - 1))), closed);
}

/** Small lumpy knot around the attach point: two crossing coils. */
function knot(y: number, size: number): BufferGeometry[] {
  return [0, 1].map((k) => cord(curveThrough(10, (q) => {
    const a = q * 2 * Math.PI;
    return new Vector3(Math.cos(a) * size, y + Math.sin(a + k * 2) * size * 0.55 + (k - 0.5) * size * 0.5, Math.sin(a) * size * (k ? 0.8 : 1));
  }, true), size * 0.62, 20, 6, true));
}

/** Full vertical loops of cord round a ball, evenly turned about the upright axis. */
function loops(radius: number, thickness: number, count: number, turn: number): BufferGeometry[] {
  return Array.from({ length: count }, (_, k) => {
    const yaw = turn + (k * Math.PI) / count, reach = radius + thickness * 0.55;
    return cord(curveThrough(24, (q) => {
      const a = q * 2 * Math.PI;
      return new Vector3(Math.sin(a) * Math.cos(yaw), Math.cos(a), Math.sin(a) * Math.sin(yaw)).multiplyScalar(reach);
    }, true), thickness, 72, 6, true);
  });
}

/** Ball net: cords that wind down both ways and cross in diamonds. Pauses after each cord. */
function* net(radius: number, thickness: number): Steps<BufferGeometry[]> {
  const cords = 8;
  const pieces: BufferGeometry[] = [];
  for (let k = 0; k < cords * 2; k += 1) {
    const way = k % 2 === 0 ? 1 : -1;
    pieces.push(cord(curveThrough(16, (q) => {
      const theta = 0.05 + q * (Math.PI - 0.1);
      const phi = ((k >> 1) * 2 * Math.PI) / cords + way * 2.4 * (q - 0.5);
      return new Vector3(Math.sin(theta) * Math.cos(phi), Math.cos(theta), Math.sin(theta) * Math.sin(phi)).multiplyScalar(radius + thickness * 0.5);
    }), thickness, 36, 4));
    yield;
  }
  return pieces;
}

/** Two crossed strips of paper tape lying on top of a ball. */
function tape(radius: number): BufferGeometry {
  return merged([0.6, 0.6 + Math.PI / 2].map((yaw, layer) => {
    const strip = new PlaneGeometry(1.15, 0.3, 20, 6).rotateX(-Math.PI / 2).rotateY(yaw);
    const position = strip.getAttribute('position'), normal = strip.getAttribute('normal');
    const p = new Vector3();
    for (let i = 0; i < position.count; i += 1) {
      p.fromBufferAttribute(position, i);
      p.y = Math.sqrt(1 - p.x * p.x - p.z * p.z);
      normal.setXYZ(i, p.x, p.y, p.z);
      p.multiplyScalar(radius * (1.008 + 0.006 * layer));
      position.setXYZ(i, p.x, p.y, p.z);
    }
    return strip;
  }));
}

/** Builds the tie of one object; `parts` is the finished object it has to fit. */
export function* buildTie(id: ObjectId, parts: ObjectParts): Steps<ModelPart[]> {
  const r = OBJECTS[id].displayRadius;
  /** Merges cords into one rope-coloured piece. */
  const ropes = (pieces: BufferGeometry[]): ModelPart => ({ geometry: merged(pieces), material: rope() });
  switch (id) {
    case 'cannonball':
      return [ropes([...loops(r, 0.017, 2, 0.6), ...knot(r + 0.02, 0.03)])];
    case 'musketBall':
      return [ropes([...loops(r, 0.0085, 2, 0.75), ...knot(r + 0.012, 0.016)])];
    case 'basketball':
      return [ropes([...(yield* net(r, 0.0085)), ...knot(r + 0.016, 0.026)])];
    case 'apple':
      return [ropes([
        cord(curveThrough(28, (q) => new Vector3(Math.cos(q * 20) * 0.021, r - 0.045 + q * 0.035, Math.sin(q * 20) * 0.021)), 0.0075, 80, 5),
        ...knot(r + 0.004, 0.013),
      ])];
    case 'pingPongBall':
      return [
        { geometry: tape(r), material: new MeshStandardMaterial({ ...MATERIALS.paper, color: PALETTE.dust }) },
        ropes(knot(r + 0.008, 0.013)),
      ];
    case 'feather': {
      const shaft = parts.solid[0];
      if (!shaft) throw new Error('The feather has no geometry to tie a thread to.');
      const top = new Vector3(0, r, 0);
      const threads = featherTiePoints(shaft.geometry).flatMap((end) => {
        const ring = curveThrough(8, (q) => new Vector3(end.x, end.y + Math.cos(q * 2 * Math.PI) * 0.014 - 0.008, end.z + Math.sin(q * 2 * Math.PI) * 0.014), true);
        return [
          cord(curveThrough(5, (q) => top.clone().lerp(end, q).add(new Vector3(0, -0.02 * Math.sin(Math.PI * q), 0))), 0.0045, 12, 5),
          cord(ring, 0.0055, 12, 5, true),
        ];
      });
      return [ropes([...threads, ...knot(r, 0.011)])];
    }
    case 'hammer': {
      // A short sling looped around the hammer neck just under the steel head, tied to a knot at the top.
      const neckY = r * 0.56;
      const sling = cord(curveThrough(16, (q) => {
        const a = q * 2 * Math.PI;
        return new Vector3(Math.cos(a) * r * 0.19, neckY, Math.sin(a) * r * 0.15);
      }, true), 0.011, 32, 6, true);
      const riserLeft = cord(curveThrough(6, (q) => new Vector3(-r * 0.16 * (1 - q), neckY + (r - neckY) * q, r * 0.04 * (1 - q))), 0.01, 14, 5);
      const riserRight = cord(curveThrough(6, (q) => new Vector3(r * 0.16 * (1 - q), neckY + (r - neckY) * q, -r * 0.04 * (1 - q))), 0.01, 14, 5);
      return [ropes([sling, riserLeft, riserRight, ...knot(r + 0.012, 0.02)])];
    }
  }
}
