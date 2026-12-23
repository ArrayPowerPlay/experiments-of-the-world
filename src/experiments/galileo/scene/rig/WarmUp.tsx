/**
 * Prepares the objects that are not on the ropes yet, one small step at a time while the browser is idle: painting the
 * textures of an object takes a moment, and that moment must not come when the visitor picks it from the list.
 */
import { useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import { Group, Mesh, Texture, type Material } from 'three';
import { OBJECTS } from '../../physics';
import { labStore } from '../../state/labStore';
import type { ObjectId } from '../../types';
import { halfHeight } from './pose';
import { objectParts, prepareObject, tieParts } from '../objects/library';

/** Quiet time after the scene appears before the first step, and pause between steps, ms. */
const START_MS = 2500;
const PAUSE_MS = 250;
/** Painting time in one go, ms. The last small step is still finished, so a piece can take slightly more. */
const PAINT_MS = 4;
/**
 * Longest wait for an idle moment, ms: before a new step, and between the small pieces of one step. The second is short,
 * because a slow machine is never idle and an object needs a few hundred pieces.
 */
const PATIENCE_MS = { newStep: 4000, nextPiece: 40 };

/** Runs `step` when the browser has nothing better to do, or after `patienceMs` at the latest; returns the function that cancels it. */
function whenIdle(step: () => void, patienceMs: number): () => void {
  if (typeof window.requestIdleCallback !== 'function') {
    const timer = window.setTimeout(step, 60);
    return () => window.clearTimeout(timer);
  }
  const handle = window.requestIdleCallback(step, { timeout: patienceMs });
  return () => window.cancelIdleCallback(handle);
}

/** All different textures used by some materials. */
function texturesOf(materials: Iterable<Material>): Set<Texture> {
  const found = new Set<Texture>();
  for (const material of materials) {
    for (const value of Object.values(material) as unknown[]) if (value instanceof Texture) found.add(value as Texture);
  }
  return found;
}

/** Prepares all objects in the background. Draws nothing. */
export function WarmUp() {
  const get = useThree((state) => state.get);
  useEffect(() => {
    const sent = new Set<Texture>();
    /** Everything that will be drawn for an object. */
    const drawn = (id: ObjectId) => [...objectParts(id).solid, ...tieParts(id)];
    /** Each `run` does a small piece and returns true when its step is finished; otherwise it is called again soon. */
    const steps: { name: string; run: () => boolean }[] = (Object.keys(OBJECTS) as ObjectId[]).flatMap((id) => [
      { name: `${id} model`, run: () => prepareObject(id, PAINT_MS) },
      { name: `${id} height`, run: () => { halfHeight(id, 0); return true; } },
      {
        name: `${id} textures`,
        run: () => {
          // One texture at a time; those already sent are skipped.
          const next = [...texturesOf(new Set(drawn(id).map((part) => part.material)))].find((texture) => !sent.has(texture));
          if (!next) return true;
          get().gl.initTexture(next);
          sent.add(next);
          return false;
        },
      },
      {
        name: `${id} shaders`,
        run: () => {
          const parts = drawn(id);
          const { gl, scene, camera } = get();
          const group = new Group();
          group.add(...parts.map((part) => new Mesh(part.geometry, part.material)));
          gl.compile(group, camera, scene);
          return true;
        },
      },
    ]);
    let cancelIdle = (): void => undefined;
    let timer = 0;
    /** Does the next step, unless the visitor is busy with the experiment: then it tries again later. */
    const next = (): void => {
      const isBusy = labStore.getState().bodies.some((body) => body.mode !== 'hanging');
      const step = isBusy ? undefined : steps[0];
      let isDone = true;
      if (step) {
        const startTime = performance.now();
        isDone = step.run();
        if (isDone) steps.shift();
        // Visible in the browser's performance tools and to our own measuring scripts.
        performance.measure(`warm-up ${step.name}`, { start: startTime, end: performance.now() });
      }
      if (steps.length > 0) timer = window.setTimeout(() => { cancelIdle = whenIdle(next, isDone ? PATIENCE_MS.newStep : PATIENCE_MS.nextPiece); }, isDone ? PAUSE_MS : 0);
    };
    timer = window.setTimeout(() => { cancelIdle = whenIdle(next, PATIENCE_MS.newStep); }, START_MS);
    return () => {
      window.clearTimeout(timer);
      cancelIdle();
    };
  }, [get]);
  return null;
}
