/** Keeps the living scenery inside its budget: at most 90,000 triangles and 8 objects to draw. */
import { InstancedBufferGeometry, InstancedMesh, Mesh } from 'three';
import { describe, expect, it } from 'vitest';
import { createBirds } from './birds';
import { createClouds } from './clouds';
import { createDust } from './dust';
import { createGrass } from './grass';
import { createTrees } from './trees';
import { createWindUniforms } from '../../../../scene/life/wind';

describe('budget', () => {
  it('stays small enough for an ordinary laptop', () => {
    const wind = createWindUniforms();
    const parts = [createTrees(wind), createGrass(wind), createClouds(), createDust(), createBirds()];
    let triangles = 0;
    let draws = 0;
    for (const part of parts) {
      part.object.traverse((object) => {
        if (!(object instanceof Mesh)) return;
        const geometry = object.geometry as Mesh['geometry'];
        const copies =
          object instanceof InstancedMesh ? object.count
          : geometry instanceof InstancedBufferGeometry ? geometry.instanceCount
          : 1;
        triangles += ((geometry.index ?? geometry.getAttribute('position')).count / 3) * copies;
        draws++;
      });
      part.dispose();
    }
    expect(draws).toBeLessThanOrEqual(8);
    expect(triangles).toBeGreaterThan(20_000);
    expect(triangles).toBeLessThanOrEqual(90_000);
  });
});
