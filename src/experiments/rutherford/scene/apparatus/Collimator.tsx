/**
 * Brass collimator slit plate standing at `COLLIMATOR_X = -2.15`, resting flush on `y = 0`.
 * Twin adjustable brass knife-edges narrow the incoming alpha beam into a crisp pencil ray.
 */
import { useFrame } from '@react-three/fiber';
import { useRef, type RefObject } from 'react';
import type { Group } from 'three';
import { MATERIALS, PALETTE } from '../../../../scene/look';
import { AXIS_Y, COLLIMATOR_X } from '../../layout';
import type { ShownRutherfordSetup } from '../../types';
import { LAB_LAYOUT } from '../lab/labLayout';
import { aimOffsetZ } from './AlphaSource';

export interface CollimatorProps {
  /** Spring-smoothed apparatus setup read inside `useFrame`. */
  setupRef: RefObject<ShownRutherfordSetup>;
  /** True when the visitor hovers or focuses the aim control. */
  highlight?: boolean;
}

/** Brass beam collimator stand with twin slit plates and side knurled adjustment knob. */
export function Collimator({ setupRef, highlight = false }: CollimatorProps) {
  const slitRef = useRef<Group>(null);

  useFrame(() => {
    if (!slitRef.current) return;
    slitRef.current.position.z = aimOffsetZ(setupRef.current.impactParam) * 0.65;
  });

  const pillarHeight = AXIS_Y - 0.52;

  return (
    <group name="rutherford-collimator" position={[COLLIMATOR_X, 0, 0]}>
      {/* Foot base resting flush on y = 0 */}
      <mesh position={[0, 0.035, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.34, 0.4, 0.07, 24]} />
        <meshStandardMaterial {...MATERIALS.brass} color={LAB_LAYOUT.materials.brassDark} roughness={0.38} />
      </mesh>
      {/* Turned brass stem */}
      <mesh position={[0, pillarHeight / 2 + 0.05, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.085, 0.115, pillarHeight - 0.04, 18]} />
        <meshStandardMaterial {...MATERIALS.brass} roughness={0.28} />
      </mesh>

      {/* Outer brass U-frame holding the slit plates */}
      <mesh position={[0, AXIS_Y - 0.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.14, 0.08, 1.05]} />
        <meshStandardMaterial {...MATERIALS.brass} roughness={0.3} />
      </mesh>
      <mesh position={[0, AXIS_Y + 0.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.14, 0.08, 1.05]} />
        <meshStandardMaterial {...MATERIALS.brass} roughness={0.3} />
      </mesh>
      <mesh position={[0, AXIS_Y, -0.49]} castShadow receiveShadow>
        <boxGeometry args={[0.14, 1.04, 0.08]} />
        <meshStandardMaterial {...MATERIALS.brass} roughness={0.3} />
      </mesh>
      <mesh position={[0, AXIS_Y, 0.49]} castShadow receiveShadow>
        <boxGeometry args={[0.14, 1.04, 0.08]} />
        <meshStandardMaterial {...MATERIALS.brass} roughness={0.3} />
      </mesh>

      {/* Twin lead/brass slit knife-edges framing the horizontal beam gap */}
      <group ref={slitRef} position={[0, AXIS_Y, 0]}>
        <mesh position={[0, 0, -0.22]} castShadow receiveShadow>
          <boxGeometry args={[0.09, 0.86, 0.34]} />
          <meshStandardMaterial {...MATERIALS.lead} color={LAB_LAYOUT.materials.lead} roughness={0.58} />
        </mesh>
        <mesh position={[0, 0, 0.22]} castShadow receiveShadow>
          <boxGeometry args={[0.09, 0.86, 0.34]} />
          <meshStandardMaterial {...MATERIALS.lead} color={LAB_LAYOUT.materials.lead} roughness={0.58} />
        </mesh>
        {/* Tiny brass aim indicator cap on top */}
        <mesh position={[0, 0.56, 0]} castShadow>
          <cylinderGeometry args={[0.065, 0.085, 0.14, 16]} />
          <meshStandardMaterial
            {...MATERIALS.brass}
            color={highlight ? PALETTE.highlight : LAB_LAYOUT.materials.brass}
            roughness={0.22}
            emissive={highlight ? PALETTE.highlight : '#000000'}
            emissiveIntensity={highlight ? 0.55 : 0}
          />
        </mesh>
      </group>
    </group>
  );
}
