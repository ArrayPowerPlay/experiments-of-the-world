/**
 * The levelled stone floor on which a stick stands and its shadow falls. Its surface goes through the foot of the stick, at
 * right angles to the local "up". Put it inside a group that stands and leans like the place.
 * A pale lane of long slabs lies under the shadow, so that the shadow is easy to see; a dark inlay on both sides leads the eye along it.
 */
import { useThree } from '@react-three/fiber';
import { useEffect, useMemo, type Ref } from 'react';
import type { MeshStandardMaterial } from 'three';
import { MATERIALS, PALETTE } from '../../../../scene/look';
import { bakeSurface } from '../../../../scene/textures/bakeSurface';
import { LIMESTONE } from '../../../../scene/textures/surfaces';
import { buildFloor, type FloorSize } from './floorShape';

export interface StoneFloorProps extends FloorSize {
  /** For the glow when the floor can be taken. */
  material?: Ref<MeshStandardMaterial>;
}

/** One floor. */
export function StoneFloor({ north, south, halfDepth, thickness, material }: StoneFloorProps) {
  const gl = useThree((state) => state.gl);
  const stone = useMemo(() => ({ map: bakeSurface(gl, LIMESTONE, 'map'), normalMap: bakeSurface(gl, LIMESTONE, 'normalMap') }), [gl]);
  const shape = useMemo(() => buildFloor({ north, south, halfDepth, thickness }), [north, south, halfDepth, thickness]);
  useEffect(() => () => shape.dispose(), [shape]);
  return (
    <mesh geometry={shape} castShadow receiveShadow>
      <meshStandardMaterial
        ref={material} {...MATERIALS.paving} {...stone} color="#ffffff" vertexColors emissive={PALETTE.highlight} emissiveIntensity={0}
      />
    </mesh>
  );
}
