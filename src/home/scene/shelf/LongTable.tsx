/**
 * The long walnut table spanning the whole home page timeline row.
 * Uses the shared WALNUT procedural surface from `src/scene/textures/surfaces.ts` and the plank style of `src/scene/table`.
 */
import { useThree } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import { Vector2 } from 'three';
import { MATERIALS } from '../../../scene/look';
import { bakeSurface } from '../../../scene/textures/bakeSurface';
import { WALNUT } from '../../../scene/textures/surfaces';
import { buildLongTable, buildTableApron } from './longTableGeometry';

/** Strength of the walnut grain bump. */
const GRAIN = new Vector2(0.6, 0.6);

/** Renders the full-length walnut table top (surface at y = 0) and its recessed structural apron. */
export function LongTable() {
  const gl = useThree((state) => state.gl);
  const wood = useMemo(
    () => ({
      map: bakeSurface(gl, WALNUT, 'map'),
      normalMap: bakeSurface(gl, WALNUT, 'normalMap'),
      roughnessMap: bakeSurface(gl, WALNUT, 'roughnessMap'),
    }),
    [gl],
  );

  const geometries = useMemo(
    () => ({
      top: buildLongTable(),
      apron: buildTableApron(),
    }),
    [],
  );

  useEffect(() => {
    return () => {
      geometries.top.dispose();
      geometries.apron.dispose();
    };
  }, [geometries]);

  return (
    <group name="home-long-table">
      <mesh name="long-table-top" geometry={geometries.top} castShadow receiveShadow>
        <meshStandardMaterial
          {...MATERIALS.walnut}
          color="#ffffff"
          vertexColors
          map={wood.map}
          normalMap={wood.normalMap}
          normalScale={GRAIN}
          roughness={1}
          roughnessMap={wood.roughnessMap}
        />
      </mesh>
      <mesh name="long-table-apron" geometry={geometries.apron} receiveShadow>
        <meshStandardMaterial
          {...MATERIALS.walnut}
          color="#e8dfd6"
          vertexColors
          map={wood.map}
          normalMap={wood.normalMap}
          normalScale={GRAIN}
          roughness={1}
          roughnessMap={wood.roughnessMap}
        />
      </mesh>
    </group>
  );
}
