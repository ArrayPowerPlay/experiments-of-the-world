/**
 * The third city: a piece of the Earth of its own, moved nearer but leaning by its true 36 degrees, so its layers of rock lean as well.
 * It slides in from the left with `view.third`. Both edges at the gap are torn, and a sign says how much was left out.
 */
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import type { Group } from 'three';
import { formatMessage, useI18n } from '../../../../i18n';
import { MATERIALS } from '../../../../scene/look';
import { LIMESTONE } from '../../../../scene/textures/surfaces';
import { useEraFormat } from '../../hud/useEraFormat';
import { useShown } from '../../hud/useShown';
import { FLOOR, SLAB, TABLE_Y, THIRD_BLOCK, THIRD_PLACE, thirdPlaceAt } from '../../layout';
import { view } from '../hands/hands';
import { buildThird } from './cityShapes';
import { EarthBlock } from './EarthBlock';
import { THIRD_PIECE } from './earthShape';
import { createLettering } from './lettering';
import { Firs } from './Palms';
import { GAP_WORDS, gapStadia } from './signTexts';
import { StoneFloor } from './StoneFloor';
import { Town } from './Town';

/** Relative to the foot of the stick, because the whole block moves. */
const PLINTH = {
  xMin: THIRD_PIECE.xMin + 0.02, xMax: THIRD_PIECE.xMax - 0.05, zMin: SLAB.zMin + 0.05, zMax: SLAB.zMax - 0.05,
} as const;
/** The sign stands on the table in front of the gap, low enough to leave both floors free. */
const SIGN = { x: (THIRD_PIECE.xMax + SLAB.xMin) / 2 + 0.05, z: SLAB.zMax + 0.75, width: 1.9, height: 1.12, foot: 0.5, letters: 0.36, lean: -0.12 } as const;
/** Firs: x, z, size, turn. */
const FIRS = [[-2.86, -1.9, 0.9, 0.2], [-1.76, -2.0, 1, 1.4], [-0.62, -2.02, 0.92, 2.9], [0.45, -1.8, 0.8, 4], [-2.8, -1.25, 0.6, 5]] as const;

/** Board on two feet, with the words in the language of the page. It is painted again when Alexandria stands somewhere else. */
function GapSign() {
  const { pick } = useI18n();
  const format = useEraFormat();
  const words = formatMessage(pick(GAP_WORDS), { value: format.whole(useShown((shown) => gapStadia(shown.distanceStadia))) });
  const lettering = useMemo(() => createLettering({ width: SIGN.width, height: SIGN.height, letters: SIGN.letters, style: 'paper' }), []);
  useEffect(() => () => lettering.dispose(), [lettering]);
  useEffect(() => { void lettering.write(words); }, [lettering, words]);
  return (
    <group position={[SIGN.x, TABLE_Y, SIGN.z]} rotation-x={SIGN.lean}>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * SIGN.width * 0.36, (SIGN.foot + SIGN.height) / 2, -0.05]} castShadow>
          <boxGeometry args={[0.08, SIGN.foot + SIGN.height, 0.06]} />
          <meshStandardMaterial {...MATERIALS.woodDark} />
        </mesh>
      ))}
      <mesh position={[0, SIGN.foot + SIGN.height / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[SIGN.width + 0.1, SIGN.height + 0.1, 0.06]} />
        <meshStandardMaterial {...MATERIALS.wood} />
      </mesh>
      <mesh position={[0, SIGN.foot + SIGN.height / 2, 0.033]}>
        <planeGeometry args={[SIGN.width, SIGN.height]} />
        <meshStandardMaterial {...MATERIALS.paper} color="#ffffff" map={lettering.texture} />
      </mesh>
    </group>
  );
}

/** The block; not drawn at all while the third city is away. */
export function ThirdCity() {
  const block = useRef<Group>(null);
  useFrame(() => {
    if (!block.current) return;
    block.current.visible = view.third > 0;
    // Everything is built at its final place; only the way there is added.
    block.current.position.x = thirdPlaceAt(view.third).x - THIRD_PLACE.x;
  });
  return (
    <group ref={block} visible={false} name="third city">
      <EarthBlock piece={THIRD_PIECE} plinth={PLINTH} />
      <group position={[THIRD_PLACE.x, THIRD_PLACE.y, 0]} rotation-z={THIRD_PLACE.tiltRad}>
        <StoneFloor north={THIRD_BLOCK.north} south={THIRD_BLOCK.south} halfDepth={FLOOR.halfDepth} thickness={FLOOR.thickness} />
        <Town build={buildThird} surface={LIMESTONE} />
        <Firs spots={FIRS} ground={-0.04} />
      </group>
      <GapSign />
    </group>
  );
}
