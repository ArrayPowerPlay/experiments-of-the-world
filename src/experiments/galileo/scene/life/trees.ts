/**
 * Two kinds of tree that belong to Pisa: slim cypresses and umbrella pines (stone pines), built like a model maker would:
 * a wooden trunk and clumps of small leaves. Each kind is one geometry, drawn as instances of different size and turn.
 */
import { Color, Group, InstancedMesh, Matrix4, QuadraticBezierCurve3, Quaternion, Vector3, type BufferGeometry } from 'three';
import { PALETTE } from '../../../../scene/look';
import { createRandom } from '../../../../scene/random';
import { groundHeight } from '../../layout';
import type { LifePart } from '../../../../scene/life/lifePart';
import { PlantBuilder, type LeafClump } from '../../../../scene/life/plantBuilder';
import type { WindUniforms } from '../../../../scene/life/wind';
import { createPlantMaterial, createPlantShadowMaterial, type PlantMotion } from '../../../../scene/life/windMaterial';

/** Where one tree stands: x, z, uniform scale, turn in radians. */
export type TreeSpot = readonly [x: number, z: number, scale: number, turn: number];

/** Cypresses: a loose row to the left and behind, one pair on the right. None stands between the front camera and the tower. */
export const CYPRESS_SPOTS: readonly TreeSpot[] = [
  [-8.9, 0.6, 0.86, 0.4],
  [-8.6, -1.9, 1.08, 2.1],
  [-7.5, -3.9, 0.94, 3.7],
  [-6.1, -6.2, 1.12, 5.2],
  [6.0, -7.4, 1.0, 1.2],
  [4.6, -8.2, 0.8, 4.4],
];

/** Umbrella pines: a pair at the right, one smaller at the left front edge. */
export const PINE_SPOTS: readonly TreeSpot[] = [
  [8.2, -3.1, 1.12, 0.3],
  [9.0, 1.2, 0.84, 2.6],
  [-7.6, 5.3, 0.74, 4.2],
];

const CYPRESS_MOTION: PlantMotion = { height: 4.6, bend: 0.58, curve: 1.8, flutter: 0.012, lag: 1.1, sheen: 0 };
const PINE_MOTION: PlantMotion = { height: 3.9, bend: 0.26, curve: 1.6, flutter: 0.014, lag: 0.9, sheen: 0 };

/** Paints bark with vertical streaks between two colours. */
function bark(dark: Color, light: Color): (v: number, a: number) => Color {
  return (v, a) => dark.clone().lerp(light, 0.5 + 0.5 * Math.sin(a * 25 + v * 9));
}

/** Builds a cypress 4.6 units tall: flame-shaped plumes gathered around a hidden trunk. */
export function buildCypress(): BufferGeometry {
  const random = createRandom(11);
  const plant = new PlantBuilder();
  const height = 4.6;
  /** Radius of the whole silhouette at height share u. */
  const profile = (u: number): number => 0.5 * (Math.pow(u, 0.45) * Math.pow(1 - u, 0.8)) / 0.445;
  const clumps: LeafClump[] = [];
  const count = 30;
  for (let i = 0; i < count; i++) {
    const u = 0.1 + 0.8 * Math.pow(i / (count - 1), 0.92);
    const a = i * 2.39996 + random() * 0.5;
    const r = profile(u);
    const thick = 0.1 + r * (0.34 + 0.14 * random());
    const reach = Math.max(0, r - thick * 0.85) * (0.85 + 0.3 * random());
    clumps.push({
      centre: new Vector3(Math.cos(a) * reach, 0.2 + u * (height - 0.35), Math.sin(a) * reach),
      radii: new Vector3(thick, 0.32 + 0.3 * (1 - u) + 0.12 * random(), thick),
    });
  }
  clumps.push({ centre: new Vector3(0, height - 0.3, 0), radii: new Vector3(0.075, 0.36, 0.075) });
  plant.branch(
    [new Vector3(0, -0.15, 0), new Vector3(0.01, 0.3, 0), new Vector3(0, 0.9, 0)],
    [0.13, 0.085, 0.07],
    7,
    bark(new Color(PALETTE.woodDark), new Color(PALETTE.mortar)),
  );
  plant.foliage(
    clumps,
    {
      count: 84,
      length: 0.2,
      width: 0.025,
      upward: 0.72,
      needles: false,
      fineCore: false,
      dark: new Color(PALETTE.cypress).multiplyScalar(0.65),
      light: new Color(PALETTE.cypress).lerp(new Color(PALETTE.leaf), 0.35),
      tip: new Color(PALETTE.leaf),
    },
    (p) => new Vector3(0, p.y - 0.1, 0),
    random,
  );
  return plant.build();
}

/** Builds an umbrella pine 3.9 units tall: bare leaning trunk, spreading limbs and a flat dome of needle clumps. */
export function buildUmbrellaPine(): BufferGeometry {
  const random = createRandom(29);
  const plant = new PlantBuilder();
  const fork = new Vector3(0.16, 2.2, 0.04);
  const paint = bark(new Color(PALETTE.woodDark).lerp(new Color(PALETTE.ironRust), 0.4), new Color(PALETTE.mortar));
  plant.branch(
    [new Vector3(0, -0.15, 0), new Vector3(-0.02, 0.25, 0.01), new Vector3(-0.05, 0.9, 0.03), new Vector3(0.02, 1.6, 0.05), fork],
    [0.2, 0.135, 0.11, 0.1, 0.09],
    9,
    paint,
  );
  const clumps: LeafClump[] = [];
  /** Adds one clump at a share `r` of the canopy radius and the limb that carries it. */
  const spread = (r: number, a: number, size: number): void => {
    const reach = r * 1.22;
    const top = 3.62 - 0.62 * r * r + (random() - 0.5) * 0.1;
    const centre = new Vector3(fork.x + Math.cos(a) * reach, top, fork.z + Math.sin(a) * reach);
    clumps.push({ centre, radii: new Vector3(size, size * 0.52, size) });
    // The limb leaves the fork sideways and curves up into the clump, thinner and thinner.
    const curve = new QuadraticBezierCurve3(fork, fork.clone().lerp(centre, 0.55).add(new Vector3(0, -0.12 - 0.3 * r, 0)), centre);
    plant.branch(curve.getPoints(4), [0.062, 0.048, 0.037, 0.027, 0.016], 5, paint);
  };
  spread(0, 0, 0.62);
  for (let i = 0; i < 5; i++) spread(0.5, i * 1.2566 + 0.3 + random() * 0.3, 0.5 + 0.1 * random());
  for (let i = 0; i < 9; i++) spread(0.93 + 0.14 * random(), i * 0.698 + random() * 0.25, 0.36 + 0.12 * random());
  plant.foliage(
    clumps,
    {
      count: 245,
      length: 0.19,
      width: 0.013,
      upward: 0.3,
      needles: true,
      fineCore: true,
      dark: new Color(PALETTE.leafDark).multiplyScalar(0.6),
      light: new Color(PALETTE.leaf),
      tip: new Color(PALETTE.grassLight),
    },
    () => new Vector3(fork.x, 2.5, fork.z),
    random,
  );
  return plant.build();
}

/** Makes one instanced, swaying, shadow-casting kind of tree. */
function plantTrees(geometry: BufferGeometry, spots: readonly TreeSpot[], motion: PlantMotion, wind: WindUniforms): InstancedMesh {
  const mesh = new InstancedMesh(geometry, createPlantMaterial(wind, motion), spots.length);
  const up = new Vector3(0, 1, 0);
  spots.forEach(([x, z, scale, turn], i) => {
    const place = new Vector3(x, groundHeight(x, z), z);
    mesh.setMatrixAt(i, new Matrix4().compose(place, new Quaternion().setFromAxisAngle(up, turn), new Vector3(scale, scale, scale)));
  });
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.customDepthMaterial = createPlantShadowMaterial(wind, motion);
  mesh.computeBoundingSphere();
  return mesh;
}

/** Creates all trees. They move entirely in the shader, so there is no per-frame work here. */
export function createTrees(wind: WindUniforms): LifePart {
  const object = new Group();
  object.name = 'trees';
  const meshes = [
    plantTrees(buildCypress(), CYPRESS_SPOTS, CYPRESS_MOTION, wind),
    plantTrees(buildUmbrellaPine(), PINE_SPOTS, PINE_MOTION, wind),
  ];
  object.add(...meshes);
  return { object, dispose: () => meshes.forEach(disposeInstanced) };
}

/** Frees an instanced mesh with its geometry, material and shadow material. */
export function disposeInstanced(mesh: InstancedMesh): void {
  mesh.geometry.dispose();
  for (const material of [mesh.material, mesh.customDepthMaterial ?? []].flat()) material.dispose();
  mesh.dispose();
}
