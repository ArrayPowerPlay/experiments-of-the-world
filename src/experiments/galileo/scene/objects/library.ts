/**
 * Builds each object the first time it is needed and keeps it, so that all copies on screen share the same geometry,
 * textures and materials. These resources live as long as the page: there are only six objects.
 */
import { Vector3, type Material, type MeshStandardMaterial } from 'three';
import { OBJECTS } from '../../physics';
import type { ObjectId } from '../../types';
import { buildApple } from './apple';
import { buildBasketball } from './basketball';
import { buildCannonball } from './cannonball';
import { buildFeather } from './feather';
import { buildHammer } from './hammer';
import { createGhostMaterial, ghostStep, type ModelPart, type ObjectParts } from './materials';
import { buildMusketBall } from './musketBall';
import { buildPingPongBall } from './pingPongBall';
import { advance, type Steps } from './steps';
import { buildTie } from './ties';

const BUILDERS: Record<ObjectId, (radius: number) => Steps<ObjectParts>> = {
  cannonball: buildCannonball,
  musketBall: buildMusketBall,
  apple: buildApple,
  basketball: buildBasketball,
  pingPongBall: buildPingPongBall,
  feather: buildFeather,
  hammer: buildHammer,
};

const objects = new Map<ObjectId, ObjectParts>();
/** The building work of each object, begun or finished. */
const works = new Map<ObjectId, Steps<void>>();
const ties = new Map<ObjectId, readonly ModelPart[]>();
const ghosts = new Map<string, MeshStandardMaterial>();

/** Builds an object and then its tie, putting each on its shelf as soon as it is finished. */
function* build(id: ObjectId): Steps<void> {
  const parts = yield* BUILDERS[id](OBJECTS[id].displayRadius);
  objects.set(id, parts);
  yield;
  ties.set(id, yield* buildTie(id, parts));
}

/** The building work of an object: where it was left, or from the beginning. */
function workOn(id: ObjectId): Steps<void> {
  let work = works.get(id);
  if (!work) {
    work = build(id);
    works.set(id, work);
  }
  return work;
}

/** Takes something from its shelf; if it is not there yet, does the building work up to that point first. */
function take<T>(shelf: ReadonlyMap<ObjectId, T>, id: ObjectId): T {
  for (;;) {
    const found = shelf.get(id);
    if (found) return found;
    if (workOn(id).next().done && !shelf.has(id)) throw new Error(`Object ${id} could not be built.`);
  }
}

/**
 * Shared geometry and materials of one object, at once. If it is not ready yet, the rest of its textures is painted now, which
 * can take a noticeable part of a second; call `prepareObject` in quiet moments beforehand to avoid that.
 */
export function objectParts(id: ObjectId): ObjectParts {
  return take(objects, id);
}

/** Shared geometry and materials of the rope, net or tape that holds one object, at once. */
export function tieParts(id: ObjectId): readonly ModelPart[] {
  return take(ties, id);
}

/**
 * Builds an object and its tie bit by bit: works for about `budgetMs` and returns true once both are ready.
 * `objectParts` and `tieParts` may be called at any time in between; they carry on from the same place.
 */
export function prepareObject(id: ObjectId, budgetMs: number): boolean {
  return ties.has(id) || advance(workOn(id), budgetMs).done === true;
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

/**
 * Disposes every cached object, tie and ghost material so the leaving renderer drops its listeners and can be collected.
 * The materials and their painted textures stay cached; Three.js registers them again when the next scene renders.
 */
export function releaseSharedMaterials(): void {
  const materials = new Set<Material>();
  for (const parts of objects.values()) for (const part of parts.solid) materials.add(part.material);
  for (const parts of ties.values()) for (const part of parts) materials.add(part.material);
  for (const material of ghosts.values()) materials.add(material);
  for (const material of materials) material.dispose();
}
