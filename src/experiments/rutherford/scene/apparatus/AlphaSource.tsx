/**
 * Lead-shielded radium alpha particle source mounted on a turned brass pillar resting flush
 * on the slate plate (`y = 0`). Features a weathered cast-lead block, brass aperture collar,
 * subtle amber radium glow inside the barrel, and an aim guide rail indicating the lateral
 * offset corresponding to `impactParam`.
 */
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type RefObject } from 'react';
import type { Group, Mesh } from 'three';
import { MATERIALS, PALETTE } from '../../../../scene/look';
import { AXIS_Y, IMPACT_RANGE, SOURCE_POS } from '../../layout';
import type { ShownRutherfordSetup } from '../../types';
import { LAB_LAYOUT } from '../lab/labLayout';
import { createLeadTexture } from '../lab/labTextures';

/** Visual lateral shift in scene units for the aim indicator pointer (matches `impactParam`). */
export function aimOffsetZ(impactParam: number): number {
  return (impactParam / IMPACT_RANGE.max) * 0.42;
}

export interface AlphaSourceProps {
  /** Spring-smoothed apparatus setup read inside `useFrame`. */
  setupRef: RefObject<ShownRutherfordSetup>;
  /** True when the visitor hovers or focuses the source box or aim control. */
  highlight?: 'source' | 'aim' | null;
}

/** Lead-shielded alpha source box and brass pedestal on the left side of the apparatus plate. */
export function AlphaSource({ setupRef, highlight = null }: AlphaSourceProps) {
  const leadTex = useMemo(() => createLeadTexture(), []);
  const barrelRef = useRef<Group>(null);
  const aimKnobRef = useRef<Mesh>(null);

  useEffect(() => () => leadTex.dispose(), [leadTex]);

  useFrame(() => {
    const z = aimOffsetZ(setupRef.current.impactParam);
    if (aimKnobRef.current) {
      aimKnobRef.current.position.z = z;
    }
    if (barrelRef.current) {
      barrelRef.current.position.z = z * 0.35;
    }
  });

  const pillarHeight = AXIS_Y - 0.34;
  const sourceGlow = highlight === 'source';
  const aimGlow = highlight === 'aim';

  return (
    <group name="rutherford-alpha-source" position={[SOURCE_POS[0], 0, SOURCE_POS[2]]}>
      {/* Wide brass base flange resting flush on y = 0 */}
      <mesh position={[0, 0.045, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.52, 0.58, 0.09, 28]} />
        <meshStandardMaterial {...MATERIALS.brass} roughness={0.32} />
      </mesh>
      {/* Stepped pedestal collar */}
      <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.34, 0.44, 0.1, 24]} />
        <meshStandardMaterial {...MATERIALS.brass} color={LAB_LAYOUT.materials.brassDark} roughness={0.38} />
      </mesh>
      {/* Turned brass pillar */}
      <mesh position={[0, pillarHeight / 2 + 0.08, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.14, 0.19, pillarHeight - 0.16, 20]} />
        <meshStandardMaterial {...MATERIALS.brass} roughness={0.28} />
      </mesh>
      {/* Decorative brass ring midway up the pillar */}
      <mesh position={[0, pillarHeight * 0.54, 0]} castShadow>
        <torusGeometry args={[0.175, 0.032, 10, 24]} />
        <meshStandardMaterial {...MATERIALS.brass} roughness={0.26} />
      </mesh>
      {/* Cradle plate supporting the lead box */}
      <mesh position={[0, AXIS_Y - 0.38, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.98, 0.08, 0.84]} />
        <meshStandardMaterial {...MATERIALS.brass} color={LAB_LAYOUT.materials.brassDark} roughness={0.36} />
      </mesh>

      {/* Main cast-lead shielding block */}
      <mesh position={[-0.04, AXIS_Y, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.88, 0.68, 0.72]} />
        <meshStandardMaterial
          color={sourceGlow ? '#8b929d' : '#ffffff'}
          map={leadTex}
          roughness={0.66}
          metalness={0.78}
          emissive={sourceGlow ? PALETTE.highlight : '#000000'}
          emissiveIntensity={sourceGlow ? 0.18 : 0}
        />
      </mesh>

      {/* Top brass inspection lid and corner bolts */}
      <mesh position={[-0.04, AXIS_Y + 0.36, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.66, 0.055, 0.54]} />
        <meshStandardMaterial {...MATERIALS.brass} roughness={0.3} />
      </mesh>
      {([
        [-0.38, 0.28],
        [-0.38, -0.28],
        [0.3, 0.28],
        [0.3, -0.28],
      ] as const).map(([x, z], i) => (
        <mesh key={i} position={[x, AXIS_Y + 0.355, z]} castShadow>
          <cylinderGeometry args={[0.04, 0.04, 0.035, 8]} />
          <meshStandardMaterial {...MATERIALS.brass} color={LAB_LAYOUT.materials.brassDark} roughness={0.35} />
        </mesh>
      ))}

      {/* Subtle brass carrying handle on top */}
      <mesh position={[-0.04, AXIS_Y + 0.44, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <torusGeometry args={[0.095, 0.018, 8, 18, Math.PI]} />
        <meshStandardMaterial {...MATERIALS.brass} roughness={0.28} />
      </mesh>

      {/* Movable brass aperture barrel facing +x toward the collimator */}
      <group ref={barrelRef} position={[0.42, AXIS_Y, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
          <cylinderGeometry args={[0.16, 0.2, 0.26, 24]} />
          <meshStandardMaterial {...MATERIALS.brass} roughness={0.25} />
        </mesh>
        <mesh position={[0.13, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.095, 0.12, 0.06, 20]} />
          <meshStandardMaterial color="#18191c" roughness={0.8} metalness={0.4} />
        </mesh>
        {/* Warm amber radium glow deep inside the emitter slit */}
        <mesh position={[0.125, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.055, 0.055, 0.02, 16]} />
          <meshBasicMaterial color={LAB_LAYOUT.materials.radiumGlow} />
        </mesh>
      </group>

      {/* Fine brass lateral aim slide rail on the front face + indicator knob */}
      <group position={[0.28, AXIS_Y - 0.38, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.022, 0.022, 0.98, 10]} />
          <meshStandardMaterial {...MATERIALS.brass} roughness={0.3} />
        </mesh>
        <mesh ref={aimKnobRef} position={[0.06, 0, 0]} castShadow>
          <sphereGeometry args={[0.072, 16, 16]} />
          <meshStandardMaterial
            {...MATERIALS.brass}
            color={aimGlow ? PALETTE.highlight : LAB_LAYOUT.materials.brass}
            roughness={0.22}
            emissive={aimGlow ? PALETTE.highlight : '#000000'}
            emissiveIntensity={aimGlow ? 0.55 : 0}
          />
        </mesh>
      </group>
    </group>
  );
}
