/**
 * The ground: a slab cut out of the model Earth, its top curved exactly like the circle in layout.ts, its front a clean cut through
 * the layers of rock, on a walnut plinth with a brass plate that says what is true to scale. Low stones along the front edge stand
 * every 1,000 stadia, on true places of the circle, like the marks of a ruler. A caravan rests between the cities.
 */
import { useThree } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import { useI18n } from '../../../../i18n';
import { MATERIALS, PALETTE } from '../../../../scene/look';
import { bakeSurface } from '../../../../scene/textures/bakeSurface';
import { LIMESTONE } from '../../../../scene/textures/surfaces';
import { SLAB, placeOnEarth } from '../../layout';
import { BlockBuilder } from './blocks';
import { Caravan } from './Caravan';
import { EarthBlock } from './EarthBlock';
import { SLAB_PIECE } from './earthShape';
import { createLettering } from './lettering';
import { BAND } from './plinth';
import { PLATE_WORDS } from './signTexts';

const PLINTH = { xMin: SLAB.xMin + 0.2, xMax: SLAB.xMax - 0.05, zMin: SLAB.zMin + 0.05, zMax: SLAB.zMax - 0.05 };
/** The brass plate, right under the middle between the two cities. */
const PLATE = { x: 0.2, width: 4.4, height: 0.32, thickness: 0.03, letters: 0.235 } as const;
/** Farthest road stone, stadia. */
const LAST_STONE = 9000;
/** The stones stand close to the cut and are low: seen from the start view they end below the foot of the sticks and hide no shadow. */
export const ROAD_STONE = { z: 1.8, height: 0.12 } as const;

/** All road stones as one mesh: a squat stone with a rounded head on a foot. */
export function buildRoadStones() {
  const stones = new BlockBuilder(1000, 4);
  for (let distance = 1000; distance <= LAST_STONE; distance += 1000) {
    const { x, y, tiltRad } = placeOnEarth(distance);
    stones.box(x, y - 0.055, ROAD_STONE.z, 0.12, 0.07, 0.12, { color: PALETTE.pavingDark, lean: tiltRad, bevel: 0 });
    stones.box(x - Math.sin(tiltRad) * 0.03, y + 0.01, ROAD_STONE.z, 0.075, ROAD_STONE.height - 0.01, 0.065, { color: PALETTE.stoneLight, lean: tiltRad, bevel: 0.02, taper: 0.15 });
  }
  return stones.build();
}

/** The brass plate with its words in the language of the page. */
function Plate() {
  const { language, pick } = useI18n();
  const lettering = useMemo(() => createLettering({ width: PLATE.width, height: PLATE.height, letters: PLATE.letters, style: 'brass' }), []);
  useEffect(() => () => lettering.dispose(), [lettering]);
  useEffect(() => { void lettering.write(pick(PLATE_WORDS)); }, [lettering, language, pick]);
  return (
    <group position={[PLATE.x, BAND.middleY, PLINTH.zMax + BAND.out]}>
      <mesh castShadow>
        <boxGeometry args={[PLATE.width, PLATE.height, PLATE.thickness]} />
        <meshStandardMaterial {...MATERIALS.brass} />
      </mesh>
      <mesh position={[0, 0, PLATE.thickness / 2 + 0.002]}>
        <planeGeometry args={[PLATE.width - 0.02, PLATE.height - 0.02]} />
        <meshStandardMaterial {...MATERIALS.brass} color="#ffffff" map={lettering.texture} roughness={0.42} metalness={0.75} />
      </mesh>
    </group>
  );
}

/** Slab, plate, road stones and caravan. */
export function Land() {
  const gl = useThree((state) => state.gl);
  const stone = useMemo(() => bakeSurface(gl, LIMESTONE, 'map'), [gl]);
  const stones = useMemo(() => buildRoadStones(), []);
  useEffect(() => () => stones.dispose(), [stones]);
  return (
    <group name="land">
      <EarthBlock piece={SLAB_PIECE} plinth={PLINTH} />
      <Plate />
      <Caravan />
      <mesh geometry={stones} castShadow receiveShadow>
        <meshStandardMaterial {...MATERIALS.stone} color="#ffffff" vertexColors map={stone} />
      </mesh>
    </group>
  );
}
