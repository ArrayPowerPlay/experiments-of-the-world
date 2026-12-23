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
import { objectParts, tieParts } from '../objects/library';

/** Quiet time after the scene appears before the first step, and pause between steps, ms. */
const START_MS = 2500;
const PAUSE_MS = 250;

/** Runs `step` when the browser has nothing better to do; returns the function that cancels it. */
function whenIdle(step: () => void): () => void {
  if (typeof window.requestIdleCallback !== 'function') {
    const timer = window.setTimeout(step, 60);
    return () => window.clearTimeout(timer);
  }
  const handle = window.requestIdleCallback(step, { timeout: 4000 });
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
    const steps: { name: string; run: () => void }[] = (Object.keys(OBJECTS) as ObjectId[]).flatMap((id) => [
      { name: `${id} model`, run: () => { halfHeight(id, 0); objectParts(id); } },
      {
        name: `${id} graphics card`,
        run: () => {
          const parts = [...objectParts(id).solid, ...tieParts(id)];
          const { gl, scene, camera } = get();
          for (const texture of texturesOf(new Set(parts.map((part) => part.material)))) gl.initTexture(texture);
          const group = new Group();
          group.add(...parts.map((part) => new Mesh(part.geometry, part.material)));
          gl.compile(group, camera, scene);
        },
      },
    ]);
    let cancelIdle = (): void => undefined;
    let timer = 0;
    /** Does the next step, unless the visitor is busy with the experiment: then it tries again later. */
    const next = (): void => {
      const isBusy = labStore.getState().bodies.some((body) => body.mode !== 'hanging');
      const step = isBusy ? undefined : steps.shift();
      if (step) {
        const startTime = performance.now();
        step.run();
        // Visible in the browser's performance tools and to our own measuring scripts.
        performance.measure(`warm-up ${step.name}`, { start: startTime, end: performance.now() });
      }
      if (steps.length > 0) timer = window.setTimeout(() => { cancelIdle = whenIdle(next); }, PAUSE_MS);
    };
    timer = window.setTimeout(() => { cancelIdle = whenIdle(next); }, START_MS);
    return () => {
      window.clearTimeout(timer);
      cancelIdle();
    };
  }, [get]);
  return null;
}
