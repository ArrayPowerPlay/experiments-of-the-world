/** The buildings of one town as one mesh, with the texture of their stone, brick or timber. */
import { useThree } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import type { BufferGeometry } from 'three';
import { MATERIALS } from '../../../../scene/look';
import { bakeSurface, type SurfaceSpec } from '../../../../scene/textures/bakeSurface';

export interface TownProps {
  /** Builds the mesh; must be a stable function. */
  build: () => BufferGeometry;
  /** Near-white texture that is multiplied with the colours of the blocks. */
  surface: SurfaceSpec;
}

/** One draw call, and one for its shadow. */
export function Town({ build, surface }: TownProps) {
  const gl = useThree((state) => state.gl);
  const textures = useMemo(() => ({ map: bakeSurface(gl, surface, 'map'), normalMap: bakeSurface(gl, surface, 'normalMap') }), [gl, surface]);
  const shape = useMemo(() => build(), [build]);
  useEffect(() => () => shape.dispose(), [shape]);
  return (
    <mesh geometry={shape} castShadow receiveShadow>
      <meshStandardMaterial {...MATERIALS.stone} {...textures} color="#ffffff" vertexColors />
    </mesh>
  );
}
