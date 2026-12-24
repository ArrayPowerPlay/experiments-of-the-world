/**
 * The brass arc on which the sun rides, held by a bent brass rod behind the right edge of the ground. Rings mark every 5 degrees,
 * the thick one is midsummer. Beyond it, where the real sun never goes, the arc is only dashes of see-through sepia.
 */
import { useEffect, useMemo } from 'react';
import { MATERIALS } from '../../../../scene/look';
import { SUN, SYENE } from '../../layout';
import { GUESS_SEPIA } from './gold';
import { createArc, createBeyond, createFoot, createStand } from './sunShape';

/** Arc and stand. Only the foot casts a shadow: that of the arc would fall into the lane of the measured shadows. */
export function SunArc() {
  const shapes = useMemo(() => ({ arc: createArc(), beyond: createBeyond(), stand: createStand(), foot: createFoot() }), []);
  useEffect(() => () => Object.values(shapes).forEach((shape) => shape.dispose()), [shapes]);
  return (
    <group dispose={null}>
      <group position={[SYENE.x, SYENE.y, SUN.z]}>
        <mesh geometry={shapes.arc}><meshStandardMaterial {...MATERIALS.brass} /></mesh>
        <mesh geometry={shapes.beyond}>
          <meshStandardMaterial color={GUESS_SEPIA.fill} roughness={0.9} transparent opacity={0.6} depthWrite={false} />
        </mesh>
      </group>
      <mesh geometry={shapes.stand}><meshStandardMaterial {...MATERIALS.brass} /></mesh>
      <mesh geometry={shapes.foot} castShadow receiveShadow><meshStandardMaterial {...MATERIALS.brass} /></mesh>
    </group>
  );
}
