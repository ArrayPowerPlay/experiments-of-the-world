/** What grows on the slab itself: papyrus and grass along the Nile, a few palms on its far side, dry tufts in the sand. */
import { Color, Group, InstancedMesh, Matrix4, Quaternion, Vector3, type BufferGeometry } from 'three';
import type { LifePart } from '../../../../scene/life/lifePart';
import { createPlantMaterial, createPlantShadowMaterial, type PlantMotion } from '../../../../scene/life/windMaterial';
import { PALETTE } from '../../../../scene/look';
import { noise2 } from '../../../../scene/noise';
import { createRandom } from '../../../../scene/random';
import { SLAB, WELL } from '../../layout';
import { groundY, riverZ, RIVER, ROAD, sandOffset, WELL_RING } from './earthShape';
import { landWind } from './landWind';
import { disposePlants } from './Palms';
import { buildPalm, buildPapyrus, buildTuft, PALM_MOTION, REED_MOTION } from './plants';

/** One plant: place on the slab, size, turn. */
interface Spot {
  x: number;
  z: number;
  size: number;
  turn: number;
}

/** Plants instances of one geometry on the curved ground. */
function plant(geometry: BufferGeometry, motion: PlantMotion, spots: readonly Spot[], shadow: boolean): InstancedMesh {
  const mesh = new InstancedMesh(geometry, createPlantMaterial(landWind, motion), spots.length);
  const up = new Vector3(0, 1, 0);
  spots.forEach(({ x, z, size, turn }, i) => {
    const place = new Vector3(x, groundY(x) + sandOffset(x, z) - 0.01, z);
    mesh.setMatrixAt(i, new Matrix4().compose(place, new Quaternion().setFromAxisAngle(up, turn), new Vector3().setScalar(size)));
  });
  mesh.receiveShadow = true;
  mesh.castShadow = shadow;
  if (shadow) mesh.customDepthMaterial = createPlantShadowMaterial(landWind, motion);
  mesh.computeBoundingSphere();
  return mesh;
}

/** Places for the plants: only where no town slides and nothing of the lesson stands. */
export function plantSpots(): { papyrus: Spot[]; grass: Spot[]; dry: Spot[]; palms: Spot[] } {
  const random = createRandom(88);
  const [from, to] = [SLAB.xMin + 0.7, SLAB.xMax - 0.15];
  const along = (): number => from + (to - from) * random();
  const papyrus: Spot[] = [];
  while (papyrus.length < 110) {
    const x = along();
    const side = random() < 0.6 ? -1 : 1;
    // In thickets, with open water between them.
    if (noise2(x * 1.3 + 9 * side + 30, 4) < 0.42) continue;
    papyrus.push({ x, z: riverZ(x) + side * RIVER.halfWidth * (0.92 + 0.22 * random()), size: 0.24 + 0.14 * random(), turn: 6.28 * random() });
  }
  const grass: Spot[] = [];
  while (grass.length < 900) {
    const x = along();
    const side = random() < 0.62 ? 1 : -1;
    const z = riverZ(x) + side * (RIVER.halfWidth * 1.1 + (side > 0 ? 0.26 : 0.16) * random());
    if (z < SLAB.zMin + 0.03) continue;
    grass.push({ x, z, size: 0.07 + 0.06 * random(), turn: 6.28 * random() });
  }
  const dry: Spot[] = [];
  while (dry.length < 60) {
    const x = along();
    const z = ROAD.z + (random() < 0.45 ? -1 : 1) * (ROAD.halfWidth + 0.05) + (random() < 0.3 ? 0 : 0.36 * random());
    if (z > SLAB.zMax - 0.06 || z < 1.04 || Math.abs(z - ROAD.z) < ROAD.halfWidth) continue;
    if (Math.hypot(x - WELL.x, z - WELL.z) < WELL_RING + 0.7) continue;
    dry.push({ x, z, size: 0.09 + 0.09 * random(), turn: 6.28 * random() });
  }
  const palms = ([
    [-8.6, 0.8], [-7.2, 0.62], [-5.9, 0.86], [-4.6, 0.7], [-2.2, 0.9], [-1.5, 0.66], [0.2, 0.8], [2.2, 0.74], [4.4, 0.9], [6.7, 0.84], [7.05, 0.6],
  ] as const).map(([x, size], i) => {
    // On the far bank, now and then on the near one.
    const z = riverZ(x) + (RIVER.halfWidth + 0.12) * (i % 3 === 1 ? 1 : -1);
    return { x, z: Math.max(z, SLAB.zMin + 0.07), size, turn: i * 2.1 };
  });
  return { papyrus, grass, dry, palms };
}

/** Creates everything that grows on the slab. It moves in the shader, so there is no work per frame. */
export function createBanks(): LifePart {
  const spots = plantSpots();
  const random = createRandom(89);
  const meshes = [
    plant(buildPapyrus(), REED_MOTION, spots.papyrus, true),
    plant(buildTuft(), REED_MOTION, spots.grass, false),
    plant(buildTuft(), REED_MOTION, spots.dry, false),
    plant(buildPalm(), PALM_MOTION, spots.palms, true),
  ];
  const [green, deep, straw, dust] = [new Color(PALETTE.papyrus), new Color(PALETTE.palmDark), new Color(PALETTE.grassLight), new Color(PALETTE.sandDark)];
  spots.grass.forEach((_, i) => meshes[1]?.setColorAt(i, deep.clone().lerp(green, 0.35 + 0.65 * random())));
  spots.dry.forEach((_, i) => meshes[2]?.setColorAt(i, straw.clone().lerp(dust, random())));
  const object = new Group();
  object.name = 'banks';
  object.add(...meshes);
  return { object, dispose: () => meshes.forEach(disposePlants) };
}
