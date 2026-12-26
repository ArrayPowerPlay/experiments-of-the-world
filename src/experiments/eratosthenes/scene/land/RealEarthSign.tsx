/**
 * A small paper-on-wood sign at the front of the main diorama that labels it "The real Earth" /
 * "Trái Đất thật" whenever the imagined flat Earth model is switched on. Uses the same sign family
 * as `GapSign` (`createLettering`), is a pure function of `view.flat`, and sits clear of the well,
 * brass plate, gap sign, and every draggable handle.
 */
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import type { Group } from 'three';
import { useI18n } from '../../../../i18n';
import { MATERIALS } from '../../../../scene/look';
import { SLAB, TABLE_Y } from '../../layout';
import { view } from '../hands/hands';
import { createLettering } from './lettering';
import { REAL_EARTH_WORDS } from './signTexts';

/** Stands on the table between the brass plate (left edge -2.0) and the gap sign (right edge -8.8). */
const SIGN = {
  x: -5.2,
  z: SLAB.zMax + 0.75,
  width: 2.35,
  height: 0.72,
  foot: 0.42,
  letters: 0.34,
  lean: -0.12,
  drop: 0.35,
} as const;

/** Front sign naming the main diorama while the flat Earth comparison is active. */
export function RealEarthSign() {
  const { pick } = useI18n();
  const groupRef = useRef<Group>(null);
  const words = pick(REAL_EARTH_WORDS);
  const lettering = useMemo(
    () => createLettering({ width: SIGN.width, height: SIGN.height, letters: SIGN.letters, style: 'paper' }),
    [],
  );

  useEffect(() => () => lettering.dispose(), [lettering]);
  useEffect(() => {
    void lettering.write(words);
  }, [lettering, words]);

  useFrame(() => {
    const group = groupRef.current;
    if (!group) return;
    const shown = view.flat;
    group.visible = shown > 0;
    if (!group.visible) return;
    // Gently rises up from the table edge as `view.flat` moves 0 -> 1.
    const rise = shown * shown * (3 - 2 * shown);
    group.position.y = TABLE_Y - (1 - rise) * SIGN.drop;
    group.scale.setScalar(0.85 + 0.15 * rise);
  });

  return (
    <group ref={groupRef} position={[SIGN.x, TABLE_Y, SIGN.z]} rotation-x={SIGN.lean} visible={false} name="real earth sign">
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
