/** The wooden table every diorama stands on: one draw call, receives shadows, stands still. */
import { useThree } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import { Vector2 } from 'three';
import { MATERIALS } from '../look';
import { bakeSurface } from '../textures/bakeSurface';
import { WALNUT } from '../textures/surfaces';
import { buildTable } from './tableGeometry';

/** Strength of the wood grain. */
const GRAIN = new Vector2(0.6, 0.6);

export interface TableProps {
  /** Height of the table's surface, scene units. */
  topY: number;
}

/** The table, centred under the origin. */
export function Table({ topY }: TableProps) {
  const gl = useThree((state) => state.gl);
  const wood = useMemo(() => ({
    map: bakeSurface(gl, WALNUT, 'map'),
    normalMap: bakeSurface(gl, WALNUT, 'normalMap'),
    roughnessMap: bakeSurface(gl, WALNUT, 'roughnessMap'),
  }), [gl]);
  const shape = useMemo(() => buildTable(topY), [topY]);
  useEffect(() => () => shape.dispose(), [shape]);

  return (
    <mesh name="table" geometry={shape} receiveShadow>
      <meshStandardMaterial
        {...MATERIALS.walnut} color="#ffffff" vertexColors map={wood.map} normalMap={wood.normalMap}
        normalScale={GRAIN} roughness={1} roughnessMap={wood.roughnessMap}
      />
    </mesh>
  );
}
