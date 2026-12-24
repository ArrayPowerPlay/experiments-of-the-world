/** Draws the caravan on the road and keeps it in the middle between the two cities while Alexandria is moved. */
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import type { Mesh } from 'three';
import { MATERIALS } from '../../../../scene/look';
import { EARTH_RADIUS, SYENE } from '../../layout';
import { view } from '../hands/hands';
import { buildCaravan, caravanX } from './caravan';
import { groundY, ROAD, sandOffset } from './earthShape';

/** One draw call, and one for its shadow. */
export function Caravan() {
  const mesh = useRef<Mesh>(null);
  const shape = useMemo(() => buildCaravan(), []);
  useEffect(() => () => shape.dispose(), [shape]);
  useFrame(() => {
    if (!mesh.current) return;
    const x = caravanX(view.distanceStadia);
    mesh.current.position.set(x, groundY(x) + sandOffset(x, ROAD.z), ROAD.z);
    mesh.current.rotation.z = Math.asin((SYENE.x - x) / EARTH_RADIUS);
  });
  return (
    <mesh ref={mesh} geometry={shape} castShadow receiveShadow name="caravan">
      <meshStandardMaterial {...MATERIALS.rope} color="#ffffff" vertexColors />
    </mesh>
  );
}
