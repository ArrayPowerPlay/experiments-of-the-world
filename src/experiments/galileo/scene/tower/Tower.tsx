/**
 * The Leaning Tower of Pisa, modelled entirely in code: carved marble that leans towards +x, standing in a level stone basin.
 * It draws seven objects: block walls, striped belfry wall, carved parts, gallery arches, gallery columns, bells and basin.
 */
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { MeshStandardMaterial, type InstancedMesh } from 'three';
import { TOWER } from '../../layout';
import { createMarble, fillInstances } from './marbleMaterial';
import { createTowerTextures, disposeTowerTextures } from './marbleTextures';
import {
  buildBasin, buildBelfryWall, buildBells, buildCarvedParts, buildGalleryArch, buildGalleryColumn, buildWalls,
  placeGalleryArches, placeGalleryColumns,
} from './towerGeometry';

/** Builds every mesh, texture and material of the tower once. */
function createTowerModel() {
  const textures = createTowerTextures();
  return {
    textures,
    geometries: {
      walls: buildWalls(), belfry: buildBelfryWall(), carved: buildCarvedParts(), arch: buildGalleryArch(),
      column: buildGalleryColumn(), bells: buildBells(), basin: buildBasin(),
    },
    materials: {
      wall: createMarble(textures.wall, 1.4),
      striped: createMarble(textures.striped, 1.4),
      plain: createMarble(textures.plain, 0.5),
      bronze: new MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.6, bumpMap: textures.plain.bumpMap, bumpScale: 0.6 }),
    },
    arches: placeGalleryArches(),
    columns: placeGalleryColumns(),
  };
}

/** Frees everything `createTowerModel` made. */
function disposeTowerModel(model: ReturnType<typeof createTowerModel>): void {
  Object.values(model.geometries).forEach((geometry) => geometry.dispose());
  Object.values(model.materials).forEach((material) => material.dispose());
  disposeTowerTextures(model.textures);
}

/** The leaning tower, at its place in the diorama. */
export function Tower() {
  const model = useMemo(() => createTowerModel(), []);
  const arches = useRef<InstancedMesh>(null);
  const columns = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    if (arches.current) fillInstances(arches.current, model.arches);
    if (columns.current) fillInstances(columns.current, model.columns);
  }, [model]);
  useEffect(() => () => disposeTowerModel(model), [model]);

  const { geometries, materials } = model;
  return (
    <group name="tower" position={[TOWER.x, 0, TOWER.z]}>
      <mesh geometry={geometries.basin} material={materials.plain} castShadow receiveShadow />
      <group rotation-z={-TOWER.leanRad}>
        <mesh geometry={geometries.walls} material={materials.wall} castShadow receiveShadow />
        <mesh geometry={geometries.belfry} material={materials.striped} castShadow receiveShadow />
        <mesh geometry={geometries.carved} material={materials.plain} castShadow receiveShadow />
        <mesh geometry={geometries.bells} material={materials.bronze} castShadow receiveShadow />
        <instancedMesh ref={arches} args={[geometries.arch, materials.plain, model.arches.length]} castShadow receiveShadow />
        <instancedMesh ref={columns} args={[geometries.column, materials.plain, model.columns.length]} castShadow receiveShadow />
      </group>
    </group>
  );
}
