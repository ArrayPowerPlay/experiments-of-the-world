/**
 * Thin gleaming beaten gold leaf held inside a refined rectangular brass picture-frame mount
 * at `[FOIL_X, AXIS_Y, 0]` on a slender turned pillar resting flush on `y = 0`.
 * Smoothly opens/fades as `zoomBlend` approaches `1` to reveal the magnified atomic lens.
 */
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type RefObject } from 'react';
import type { Group, MeshStandardMaterial } from 'three';
import { MATERIALS, PALETTE } from '../../../../scene/look';
import { AXIS_Y, FOIL, FOIL_X } from '../../layout';
import type { ShownRutherfordSetup } from '../../types';
import { LAB_LAYOUT } from '../lab/labLayout';
import { createGoldFoilBumpTexture } from '../lab/labTextures';

export interface GoldFoilProps {
  /** Spring-smoothed apparatus setup read inside `useFrame`. */
  setupRef: RefObject<ShownRutherfordSetup>;
  /** True when the visitor hovers or focuses the gold foil / atomic lens toggle. */
  highlight?: boolean;
}

/** Suspended gold leaf and brass picture-frame stand at the exact centre of the detector ring. */
export function GoldFoil({ setupRef, highlight = false }: GoldFoilProps) {
  const bumpTex = useMemo(() => createGoldFoilBumpTexture(), []);
  const frameGroupRef = useRef<Group>(null);
  const foilMatRef = useRef<MeshStandardMaterial>(null);

  useEffect(() => () => bumpTex.dispose(), [bumpTex]);

  useFrame(() => {
    const z = setupRef.current.zoomBlend;
    if (frameGroupRef.current) {
      // Gently hide the rectangular leaf frame once the circular atomic lens opens cleanly.
      const s = 1 + z * 0.14;
      frameGroupRef.current.scale.set(s, s, s);
      frameGroupRef.current.visible = z < 0.92;
    }
    if (foilMatRef.current) {
      foilMatRef.current.opacity = Math.max(0, 1 - z * 1.15);
    }
  });

  const frameThick = 0.085;
  const frameDepth = 0.08;
  const halfW = FOIL.width / 2;
  const halfH = FOIL.height / 2;
  const pillarHeight = AXIS_Y - halfH - frameThick;

  return (
    <group name="rutherford-gold-foil" position={[FOIL_X, 0, 0]}>
      {/* Base disc resting flush on y = 0 */}
      <mesh position={[0, 0.03, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.38, 0.44, 0.06, 28]} />
        <meshStandardMaterial {...MATERIALS.brass} color={LAB_LAYOUT.materials.brassDark} roughness={0.38} />
      </mesh>
      <mesh position={[0, 0.085, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.16, 0.24, 0.06, 20]} />
        <meshStandardMaterial {...MATERIALS.brass} roughness={0.3} />
      </mesh>
      {/* Slender turned brass pillar */}
      <mesh position={[0, pillarHeight / 2 + 0.08, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.055, 0.075, pillarHeight - 0.04, 18]} />
        <meshStandardMaterial {...MATERIALS.brass} roughness={0.26} />
      </mesh>

      <group ref={frameGroupRef} position={[0, AXIS_Y, 0]}>
        {/* Brass picture frame perpendicular to the incoming +x beam */}
        <mesh position={[0, halfH + frameThick / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[frameDepth, frameThick, FOIL.width + frameThick * 2]} />
          <meshStandardMaterial
            {...MATERIALS.brass}
            color={highlight ? PALETTE.highlight : LAB_LAYOUT.materials.brass}
            roughness={0.24}
            emissive={highlight ? PALETTE.highlight : '#000000'}
            emissiveIntensity={highlight ? 0.35 : 0}
          />
        </mesh>
        <mesh position={[0, -halfH - frameThick / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[frameDepth, frameThick, FOIL.width + frameThick * 2]} />
          <meshStandardMaterial
            {...MATERIALS.brass}
            color={highlight ? PALETTE.highlight : LAB_LAYOUT.materials.brass}
            roughness={0.24}
          />
        </mesh>
        <mesh position={[0, 0, -halfW - frameThick / 2]} castShadow receiveShadow>
          <boxGeometry args={[frameDepth, FOIL.height, frameThick]} />
          <meshStandardMaterial
            {...MATERIALS.brass}
            color={highlight ? PALETTE.highlight : LAB_LAYOUT.materials.brass}
            roughness={0.24}
          />
        </mesh>
        <mesh position={[0, 0, halfW + frameThick / 2]} castShadow receiveShadow>
          <boxGeometry args={[frameDepth, FOIL.height, frameThick]} />
          <meshStandardMaterial
            {...MATERIALS.brass}
            color={highlight ? PALETTE.highlight : LAB_LAYOUT.materials.brass}
            roughness={0.24}
          />
        </mesh>

        {/* Ultra-thin gleaming beaten gold leaf */}
        <mesh castShadow receiveShadow>
          <boxGeometry args={[FOIL.thickness * 0.45, FOIL.height, FOIL.width]} />
          <meshStandardMaterial
            ref={foilMatRef}
            color={LAB_LAYOUT.materials.gold}
            metalness={0.96}
            roughness={0.18}
            bumpMap={bumpTex}
            bumpScale={0.018}
            transparent
            opacity={1}
            emissive="#8a5e08"
            emissiveIntensity={highlight ? 0.36 : 0.14}
          />
        </mesh>
      </group>
    </group>
  );
}
