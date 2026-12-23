/** The marble materials of the tower, built on the shared stone look. */
import { InstancedMesh, MeshStandardMaterial } from 'three';
import { MATERIALS } from '../../../../scene/look';
import type { Placement } from './towerGeometry';
import type { SurfaceTextures } from './marbleTextures';

/**
 * Stone with a painted texture; the colour comes from the geometry and the texture.
 * When a part is drawn many times, each copy reads the texture from another place, so no two show the same veins.
 */
export function createMarble(textures: SurfaceTextures, bumpScale: number): MeshStandardMaterial {
  const material = new MeshStandardMaterial({
    ...MATERIALS.stone, color: '#ffffff', roughness: 0.74, vertexColors: true, map: textures.map, bumpMap: textures.bumpMap, bumpScale,
  });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <uv_vertex>', /* glsl */ `#include <uv_vertex>
      #ifdef USE_INSTANCING
        vec2 copyShift = fract(vec2(dot(instanceMatrix[0].xz, vec2(3.71, 5.13)), instanceMatrix[3].y * 0.73 + instanceMatrix[0].z * 2.9));
        vMapUv += copyShift;
        vBumpMapUv += copyShift;
      #endif`);
  };
  return material;
}

/** Writes the place and tint of every copy into an instanced mesh. */
export function fillInstances(mesh: InstancedMesh, placements: readonly Placement[]): void {
  placements.forEach(({ matrix, color }, i) => {
    mesh.setMatrixAt(i, matrix);
    mesh.setColorAt(i, color);
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.computeBoundingSphere();
}
