/**
 * Builds each object the first time it is needed and keeps it, so that all copies on screen share the same geometry,
 * textures and materials. These resources live as long as the page: there are only six objects.
 */
import { Vector3, type MeshStandardMaterial } from 'three';
import { OBJECTS } from '../../physics';
import type { ObjectId } from '../../types';
import { buildApple } from './apple';
import { buildBasketball } from './basketball';
import { buildCannonball } from './cannonball';
import { buildFeather } from './feather';
import { createGhostMaterial, ghostStep, type ModelPart, type ObjectParts } from './materials';
import { buildMusketBall } from './musketBall';
import { buildPingPongBall } from './pingPongBall';
import { buildTie } from './ties';

const BUILDERS: Record<ObjectId, (radius: number) => ObjectParts> = {
  cannonball: buildCannonball,
  musketBall: buildMusketBall,
  apple: buildApple,
  basketball: buildBasketball,
  pingPongBall: buildPingPongBall,
  feather: buildFeather,
};

const objects = new Map<ObjectId, ObjectParts>();
const ties = new Map<ObjectId, readonly ModelPart[]>();
const ghosts = new Map<string, MeshStandardMaterial>();

/** Shared geometry and materials of one object. The first call paints its textures (a fraction of a second). */
export function objectParts(id: ObjectId): ObjectParts {
  let parts = objects.get(id);
  if (!parts) {
    parts = BUILDERS[id](OBJECTS[id].displayRadius);
    objects.set(id, parts);
  }
  return parts;
}

/** Shared geometry and materials of the rope, net or tape that holds one object. */
export function tieParts(id: ObjectId): readonly ModelPart[] {
  let parts = ties.get(id);
  if (!parts) {
    parts = buildTie(id, objectParts(id));
    ties.set(id, parts);
  }
  return parts;
}

/** Shared see-through material for piece number `piece` of an object's after-image. */
export function ghostMaterial(id: ObjectId, piece: number, opacity: number): MeshStandardMaterial {
  const step = ghostStep(opacity);
  const key = `${id}/${piece}/${step}`;
  let material = ghosts.get(key);
  if (!material) {
    const part = objectParts(id).ghost[piece];
    if (!part) throw new Error(`Object ${id} has no ghost piece ${piece}.`);
    material = createGhostMaterial(part.look, step);
    ghosts.set(key, material);
  }
  return material;
}

/** Local point where the rope ends, for every object the middle of its top: (0, displayRadius, 0). Returns a new vector. */
export function attachPoint(id: ObjectId): Vector3 {
  return new Vector3(0, OBJECTS[id].displayRadius, 0);
}
