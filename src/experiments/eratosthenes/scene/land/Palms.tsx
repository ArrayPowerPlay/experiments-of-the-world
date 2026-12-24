/** Trees that belong to a town and move with it: date palms in Egypt, firs in the north. They bend in the shared wind. */
import { useEffect, useMemo } from 'react';
import { InstancedMesh, Matrix4, Quaternion, Vector3, type BufferGeometry } from 'three';
import { createPlantMaterial, createPlantShadowMaterial, type PlantMotion } from '../../../../scene/life/windMaterial';
import { landWind } from './landWind';
import { buildFir, buildPalm, FIR_MOTION, PALM_MOTION } from './plants';

/** Where a tree stands in its town: x, z, size, turn in radians. */
export type TreeSpot = readonly [x: number, z: number, size: number, turn: number];

export interface TreesProps {
  /** Must be a stable list. */
  spots: readonly TreeSpot[];
  /** Height of the ground they grow from. */
  ground: number;
}

/** One kind of tree as instances: one draw call, and one for the shadow. */
function plantTrees(geometry: BufferGeometry, motion: PlantMotion, spots: readonly TreeSpot[], ground: number): InstancedMesh {
  const mesh = new InstancedMesh(geometry, createPlantMaterial(landWind, motion), spots.length);
  const up = new Vector3(0, 1, 0);
  spots.forEach(([x, z, size, turn], i) => {
    mesh.setMatrixAt(i, new Matrix4().compose(new Vector3(x, ground, z), new Quaternion().setFromAxisAngle(up, turn), new Vector3().setScalar(size)));
  });
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.customDepthMaterial = createPlantShadowMaterial(landWind, motion);
  mesh.computeBoundingSphere();
  return mesh;
}

/** Frees an instanced mesh with everything it made. */
export function disposePlants(mesh: InstancedMesh): void {
  mesh.geometry.dispose();
  for (const material of [mesh.material, mesh.customDepthMaterial ?? []].flat()) material.dispose();
  mesh.dispose();
}

/** Trees of one kind. */
function useTrees(build: () => BufferGeometry, motion: PlantMotion, { spots, ground }: TreesProps) {
  const trees = useMemo(() => plantTrees(build(), motion, spots, ground), [build, motion, spots, ground]);
  useEffect(() => () => disposePlants(trees), [trees]);
  return <primitive object={trees} dispose={null} />;
}

/** Date palms. */
export function Palms(props: TreesProps) {
  return useTrees(buildPalm, PALM_MOTION, props);
}

/** Firs. */
export function Firs(props: TreesProps) {
  return useTrees(buildFir, FIR_MOTION, props);
}
