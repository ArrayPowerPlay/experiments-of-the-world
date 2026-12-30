/**
 * Hero sculpted 3D pea pod suspended in a fine brass cradle stand anchored flush on the soil
 * at `POD_POS = [0, 0.72, 0.45]`. Two curved green clam-shell valves hinge smoothly open using
 * `podOpenProgress(elapsedS)` from `physics/glide.ts`, revealing a row of gleaming yellow,
 * green, or blended peas inside. Hover glow and gentle breathing invite clicking/tapping.
 */
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import type { Group } from 'three';
import { MATERIALS, PALETTE } from '../../../../scene/look';
import { POD_POS } from '../../layout';
import { podOpenProgress } from '../../physics/glide';
import type { Phenotype } from '../../types';

export interface PeaPodProps {
  /** Whether the visitor is currently hovering or focusing the pod. */
  hovered?: boolean;
  /** Whether the pod is split open. */
  podOpen: boolean;
  /** Function returning elapsed lab time since opening (or -1 if closed). */
  getOpenElapsed: () => number;
  /** Optional preview pea colours displayed inside the pod (e.g. for `MendelMini`). */
  previewPhenotypes?: readonly Phenotype[];
  /** True when the pod should softly pulse to invite opening. */
  invite?: boolean;
}

const COLOR_MAP: Record<Phenotype, string> = {
  yellow: '#e8c448',
  green: '#5d8f44',
  blended: '#9fb148',
};

const DEFAULT_PREVIEW: readonly Phenotype[] = ['yellow', 'yellow', 'yellow', 'yellow', 'yellow'];

/** Interactive hinged 3D pea pod resting on a small brass cradle stand. */
export function PeaPod({
  hovered = false,
  podOpen,
  getOpenElapsed,
  previewPhenotypes = DEFAULT_PREVIEW,
  invite = false,
}: PeaPodProps) {
  const frontValveRef = useRef<Group>(null);
  const backValveRef = useRef<Group>(null);
  const podGroupRef = useRef<Group>(null);
  const clockRef = useRef(0);

  useFrame((_, deltaS) => {
    clockRef.current += Math.min(0.1, deltaS);
    const t = clockRef.current;

    const elapsed = getOpenElapsed();
    const open = podOpen ? (elapsed >= 0 ? podOpenProgress(elapsed) : 1) : 0;

    if (frontValveRef.current && backValveRef.current) {
      // Hinge both halves smoothly outward around the top-rear seam.
      const angle = 0.08 + open * 0.92;
      frontValveRef.current.rotation.x = angle;
      backValveRef.current.rotation.x = -angle * 0.65;
    }
    if (podGroupRef.current) {
      const hoverScale = hovered ? 1.07 : invite && !podOpen ? 1.02 + Math.sin(t * 2.8) * 0.025 : 1;
      podGroupRef.current.scale.setScalar(hoverScale);
      podGroupRef.current.position.y = POD_POS[1] + Math.sin(t * 1.6) * 0.012;
    }
  });

  const shownPeas = previewPhenotypes.slice(0, 5);
  const emissiveBoost = hovered ? 0.34 : invite && !podOpen ? 0.14 : 0.02;

  return (
    <group name="pea-pod-assembly">
      {/* Small brass cradle stand anchored firmly on the garden soil at y = 0 */}
      <group name="pod-cradle" position={[POD_POS[0], 0, POD_POS[2]]}>
        {/* Grounded brass base ring flush on soil */}
        <mesh position={[0, 0.025, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.38, 0.44, 0.05, 22]} />
          <meshStandardMaterial {...MATERIALS.brass} />
        </mesh>
        {/* Central brass stem */}
        <mesh position={[0, 0.31, 0]} castShadow>
          <cylinderGeometry args={[0.042, 0.056, 0.56, 14]} />
          <meshStandardMaterial {...MATERIALS.brass} />
        </mesh>
        {/* Curved cradle arms reaching up to hold both ends of the pod */}
        <mesh position={[0, 0.62, 0]} rotation={[0, 0, Math.PI]} castShadow>
          <torusGeometry args={[0.62, 0.024, 8, 22, Math.PI * 0.62]} />
          <meshStandardMaterial {...MATERIALS.brass} />
        </mesh>
        <mesh position={[-0.62, 0.56, 0]} rotation={[0, 0, -0.35]} castShadow>
          <cylinderGeometry args={[0.022, 0.026, 0.24, 10]} />
          <meshStandardMaterial {...MATERIALS.brass} />
        </mesh>
        <mesh position={[0.62, 0.56, 0]} rotation={[0, 0, 0.35]} castShadow>
          <cylinderGeometry args={[0.022, 0.026, 0.24, 10]} />
          <meshStandardMaterial {...MATERIALS.brass} />
        </mesh>
      </group>

      {/* Hinged two-valve pea pod suspended at POD_POS */}
      <group ref={podGroupRef} position={[POD_POS[0], POD_POS[1], POD_POS[2]]}>
        {/* Little curved pod stem on the left tip */}
        <mesh position={[-0.95, 0.08, 0]} rotation={[0, 0, -0.7]} castShadow>
          <cylinderGeometry args={[0.028, 0.045, 0.26, 8]} />
          <meshStandardMaterial color="#4f7430" roughness={0.62} />
        </mesh>

        {/* Row of peeking peas nestled along the inside seam */}
        {shownPeas.map((ph, i) => {
          const x = (i - (shownPeas.length - 1) * 0.5) * 0.29;
          return (
            <mesh key={i} position={[x, -0.02, 0]} castShadow>
              <sphereGeometry args={[0.125, 16, 12]} />
              <meshStandardMaterial color={COLOR_MAP[ph]} roughness={0.34} metalness={0} />
            </mesh>
          );
        })}

        {/* Front hinged valve */}
        <group ref={frontValveRef} position={[0, 0.06, 0]}>
          <mesh position={[0, -0.05, 0.09]} rotation={[0.12, 0, 0]} scale={[1.02, 0.25, 0.24]} castShadow receiveShadow>
            <sphereGeometry args={[0.92, 24, 14]} />
            <meshStandardMaterial
              color="#608e36"
              emissive={hovered || invite ? PALETTE.highlight : '#3d5c20'}
              emissiveIntensity={emissiveBoost}
              roughness={0.36}
              metalness={0}
            />
          </mesh>
        </group>

        {/* Back hinged valve */}
        <group ref={backValveRef} position={[0, 0.06, 0]}>
          <mesh position={[0, -0.05, -0.09]} rotation={[-0.12, 0, 0]} scale={[1.02, 0.25, 0.24]} castShadow receiveShadow>
            <sphereGeometry args={[0.92, 24, 14]} />
            <meshStandardMaterial
              color="#537e2e"
              emissive={hovered || invite ? PALETTE.highlight : '#344f1a'}
              emissiveIntensity={emissiveBoost}
              roughness={0.38}
              metalness={0}
            />
          </mesh>
        </group>
      </group>
    </group>
  );
}
