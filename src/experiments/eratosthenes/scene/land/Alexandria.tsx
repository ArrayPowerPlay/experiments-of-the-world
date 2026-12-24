/**
 * Alexandria: stone floor, lighthouse, temple of the Muses, white houses and palms, standing and leaning where `view.distanceStadia`
 * says. The floor glows when it can be taken.
 */
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import type { Group, MeshStandardMaterial } from 'three';
import { LIMESTONE } from '../../../../scene/textures/surfaces';
import { FLOOR, placeOnEarth } from '../../layout';
import { view } from '../hands/hands';
import { buildAlexandria } from './cityShapes';
import { Palms } from './Palms';
import { StoneFloor } from './StoneFloor';
import { Town } from './Town';

/** Brightness of the full glow. */
const GLOW = 0.4;
/** Palms: x, z, size, turn. */
const PALMS = [[-1.78, -2.04, 0.92, 0.3], [-0.52, -1.98, 1, 2.2], [-0.44, -1.3, 0.62, 4], [0.68, -1.2, 0.72, 5.1], [-2.86, -2.05, 0.7, 1.1]] as const;

/** The city; it slides and leans with its distance. */
export function Alexandria() {
  const city = useRef<Group>(null);
  const floor = useRef<MeshStandardMaterial>(null);
  useFrame(() => {
    const { x, y, tiltRad } = placeOnEarth(view.distanceStadia);
    city.current?.position.set(x, y, 0);
    if (city.current) city.current.rotation.z = tiltRad;
    if (floor.current) floor.current.emissiveIntensity = view.glow.city * GLOW;
  });
  return (
    <group ref={city} name="alexandria">
      <StoneFloor {...FLOOR} material={floor} />
      <Town build={buildAlexandria} surface={LIMESTONE} />
      <Palms spots={PALMS} ground={-0.03} />
    </group>
  );
}
