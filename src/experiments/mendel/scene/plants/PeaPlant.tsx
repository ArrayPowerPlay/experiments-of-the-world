/**
 * Lush climbing pea plant (*Pisum sativum*) on a tied bamboo tripod trellis anchored firmly
 * into the garden soil at `y = 0`. Features curved vine stems (`TubeGeometry`), paired rounded
 * leaflets with gentle real-time wind sway, curling tendrils, a sculpted pea blossom positioned
 * right at the hand-pollination target that glows warmly on hover, and a wooden-and-brass
 * parent badge showing `YY`, `Yy`, or `yy` plus colour marker peas.
 */
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { CatmullRomCurve3, Quaternion, TubeGeometry, Vector3, type Group } from 'three';
import { MATERIALS, PALETTE } from '../../../../scene/look';
import type { Genotype } from '../../types';
import { createParentBadgeTexture } from '../garden/textures';

export interface PeaPlantProps {
  /** Base position on the soil surface (`PARENT_A_POS` or `PARENT_B_POS`). */
  position: readonly [number, number, number];
  /** World-space position of the hero pollination flower (`FLOWER_A_POS` or `FLOWER_B_POS`). */
  flowerWorldPos: readonly [number, number, number];
  /** Parent genotype shown on the trellis badge (`YY`, `Yy`, `yy`). */
  genotype: Genotype;
  /** Which side (`'left' | 'right'`) so foliage and badge face comfortably toward the viewer. */
  side: 'left' | 'right';
  /** True when the visitor hovers or focuses this plant's flower target. */
  hovered?: boolean;
  /** Gentle glow cue inviting the visitor to brush pollen between the flowers. */
  invite?: boolean;
}

/** Checks `prefers-reduced-motion` without forcing React state. */
function isReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Computes a bamboo pole orientation & length connecting `from` to `to`. */
function poleTransform(from: Vector3, to: Vector3): { pos: Vector3; quat: Quaternion; length: number } {
  const dir = new Vector3().subVectors(to, from);
  const length = dir.length();
  const pos = new Vector3().addVectors(from, to).multiplyScalar(0.5);
  const quat = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), dir.normalize());
  return { pos, quat, length };
}

/** A single pea plant climbing a tied bamboo tripod trellis. */
export function PeaPlant({
  position,
  flowerWorldPos,
  genotype,
  side,
  hovered = false,
  invite = false,
}: PeaPlantProps) {
  const foliageRef = useRef<Group>(null);
  const flowerRef = useRef<Group>(null);
  const clockRef = useRef(0);
  const phase = side === 'left' ? 0 : 1.7;

  const badgeTex = useMemo(() => createParentBadgeTexture(genotype), [genotype]);
  useEffect(() => () => badgeTex.dispose(), [badgeTex]);

  // Local flower offset relative to plant base.
  const flowerX = flowerWorldPos[0] - position[0];
  const flowerY = flowerWorldPos[1] - position[1];
  const flowerZ = flowerWorldPos[2] - position[2];
  const localFlower: readonly [number, number, number] = [flowerX, flowerY, flowerZ];

  const sign = side === 'left' ? 1 : -1;

  // Build bamboo tripod poles (anchored slightly beneath soil surface at y = -0.06).
  const poles = useMemo(() => {
    const apex = new Vector3(0, 2.68, 0);
    const feet = [
      new Vector3(-0.62, -0.06, 0.42),
      new Vector3(0.62, -0.06, 0.42),
      new Vector3(0, -0.06, -0.58),
    ];
    return feet.map((foot) => {
      const top = apex.clone().add(foot.clone().multiplyScalar(-0.08));
      top.y = 2.68;
      return poleTransform(foot, top);
    });
  }, []);

  // Build organic climbing vine TubeGeometries and dispose them cleanly on unmount.
  const vines = useMemo(() => {
    const main = new CatmullRomCurve3([
      new Vector3(0, -0.04, 0.05),
      new Vector3(-0.18 * sign, 0.52, 0.24),
      new Vector3(0.16 * sign, 1.08, 0.16),
      new Vector3(-0.08 * sign, 1.56, 0.26),
      new Vector3(flowerX, flowerY - 0.14, flowerZ),
      new Vector3(flowerX - 0.22 * sign, 2.38, -0.08),
    ]);
    const secondary = new CatmullRomCurve3([
      new Vector3(0.1 * sign, -0.04, -0.05),
      new Vector3(0.28 * sign, 0.65, -0.15),
      new Vector3(-0.22 * sign, 1.25, -0.12),
      new Vector3(0.12 * sign, 1.88, 0.08),
      new Vector3(-0.05 * sign, 2.48, 0.02),
    ]);
    const tendrilA = new CatmullRomCurve3([
      new Vector3(0.14 * sign, 1.06, 0.18),
      new Vector3(0.32 * sign, 1.18, 0.28),
      new Vector3(0.38 * sign, 1.28, 0.16),
      new Vector3(0.28 * sign, 1.34, 0.1),
    ]);
    const tendrilB = new CatmullRomCurve3([
      new Vector3(-0.12 * sign, 1.62, 0.2),
      new Vector3(-0.34 * sign, 1.72, 0.26),
      new Vector3(-0.38 * sign, 1.82, 0.14),
    ]);
    return [
      new TubeGeometry(main, 32, 0.036, 7, false),
      new TubeGeometry(secondary, 26, 0.028, 6, false),
      new TubeGeometry(tendrilA, 14, 0.011, 5, false),
      new TubeGeometry(tendrilB, 12, 0.011, 5, false),
    ];
  }, [sign, flowerX, flowerY, flowerZ]);

  useEffect(() => {
    return () => {
      vines.forEach((geom) => geom.dispose());
    };
  }, [vines]);

  // Paired leaf cluster coordinates climbing up the vines.
  const leaves: readonly (readonly [number, number, number, number, number, number])[] = useMemo(
    () => [
      [-0.22 * sign, 0.42, 0.24, 0.35, -0.5, 1.0],
      [0.24 * sign, 0.56, 0.18, -0.25, 0.6, 1.05],
      [0.14 * sign, 0.88, 0.28, 0.3, 0.3, 0.95],
      [-0.28 * sign, 0.98, 0.1, 0.2, -0.8, 1.02],
      [0.2 * sign, 1.26, 0.22, -0.15, 0.45, 0.92],
      [-0.18 * sign, 1.48, 0.26, 0.25, -0.4, 0.98],
      [0.08 * sign, 1.74, 0.12, -0.2, 0.5, 0.88],
      [-0.24 * sign, 1.92, 0.05, 0.18, -0.55, 0.85],
      [0.12 * sign, 2.22, 0.06, -0.22, 0.35, 0.78],
      [-0.08 * sign, 2.42, -0.04, 0.15, -0.25, 0.72],
    ],
    [sign],
  );

  // Real-time gentle wind sway (never frozen on pause, calmed under reduced motion).
  useFrame((_, deltaS) => {
    clockRef.current += Math.min(0.1, deltaS);
    const t = clockRef.current;
    const calm = isReducedMotion();
    const swayAmt = calm ? 0.008 : 0.028;

    if (foliageRef.current) {
      foliageRef.current.rotation.z =
        Math.sin(t * 1.15 + phase) * swayAmt + Math.sin(t * 2.31 + phase * 1.7) * (swayAmt * 0.35);
      foliageRef.current.rotation.x = Math.cos(t * 0.93 + phase) * (swayAmt * 0.55);
    }
    if (flowerRef.current) {
      const pulse = hovered ? 1.18 : invite ? 1.06 + Math.sin(t * 3.1 + phase) * 0.06 : 1;
      flowerRef.current.scale.setScalar(pulse);
    }
  });

  const isGreenParent = genotype === 'yy';
  const flowerTint = isGreenParent ? '#d9ead0' : '#f7e6a8';
  const flowerWing = isGreenParent ? '#c2ddb4' : '#e6d3ef';
  const badgeColor = isGreenParent ? '#5d8f44' : '#e8c448';

  return (
    <group name={`pea-plant-${side}`} position={position}>
      {/* Tied bamboo tripod trellis anchored into soil */}
      <group name="trellis">
        {poles.map((p, i) => (
          <mesh key={i} position={p.pos} quaternion={p.quat} castShadow receiveShadow>
            <cylinderGeometry args={[0.028, 0.042, p.length, 8]} />
            <meshStandardMaterial color="#b9965c" roughness={0.78} metalness={0} />
          </mesh>
        ))}
        {/* Hemp twine binding rings at the top & mid-height */}
        <mesh position={[0, 2.52, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[0.095, 0.02, 7, 16]} />
          <meshStandardMaterial {...MATERIALS.rope} />
        </mesh>
        <mesh position={[0, 1.45, 0.02]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[0.31, 0.014, 6, 20]} />
          <meshStandardMaterial {...MATERIALS.rope} />
        </mesh>
      </group>

      {/* Climbing foliage group with gentle wind sway */}
      <group ref={foliageRef}>
        {vines.map((geom, i) => (
          <mesh key={i} geometry={geom} castShadow receiveShadow>
            <meshStandardMaterial color={i < 2 ? '#507234' : '#6c8b43'} roughness={0.74} metalness={0} />
          </mesh>
        ))}

        {/* Paired rounded pea leaflets */}
        {leaves.map(([lx, ly, lz, rx, ry, sc], i) => (
          <group key={i} position={[lx, ly, lz]} rotation={[rx, ry, 0]} scale={sc}>
            <mesh position={[-0.14, 0, 0.04]} rotation={[0.45, 0.2, 0.35]} scale={[1.15, 0.24, 0.85]} castShadow receiveShadow>
              <sphereGeometry args={[0.14, 10, 8]} />
              <meshStandardMaterial color={i % 2 === 0 ? '#678c3e' : '#587b36'} roughness={0.62} metalness={0} />
            </mesh>
            <mesh position={[0.14, 0.03, 0.02]} rotation={[0.4, -0.25, -0.32]} scale={[1.1, 0.24, 0.82]} castShadow receiveShadow>
              <sphereGeometry args={[0.13, 10, 8]} />
              <meshStandardMaterial color={i % 2 === 0 ? '#749848' : '#60853a'} roughness={0.62} metalness={0} />
            </mesh>
          </group>
        ))}

        {/* Decorative small closed pea buds on lower vines */}
        <mesh position={[-0.25 * sign, 0.82, 0.32]} rotation={[0.3, 0.2, 0.45 * sign]} scale={[0.5, 1.35, 0.45]} castShadow>
          <sphereGeometry args={[0.12, 10, 8]} />
          <meshStandardMaterial color="#6b963d" roughness={0.45} metalness={0} />
        </mesh>
        <mesh position={[0.26 * sign, 1.38, 0.22]} rotation={[0.2, -0.2, -0.38 * sign]} scale={[0.46, 1.25, 0.42]} castShadow>
          <sphereGeometry args={[0.11, 10, 8]} />
          <meshStandardMaterial color="#638c38" roughness={0.45} metalness={0} />
        </mesh>
      </group>

      {/* Hero sculpted pea blossom positioned right at the pollination hand target */}
      <group ref={flowerRef} position={localFlower}>
        {/* Green calyx */}
        <mesh position={[0, -0.09, -0.06]} rotation={[0.5, 0, 0]} castShadow>
          <coneGeometry args={[0.09, 0.14, 7]} />
          <meshStandardMaterial color="#4e7030" roughness={0.7} />
        </mesh>
        {/* Standard upright banner petal */}
        <mesh position={[0, 0.1, -0.03]} rotation={[-0.35, 0, 0]} scale={[1.15, 1.25, 0.35]} castShadow>
          <sphereGeometry args={[0.17, 12, 10]} />
          <meshStandardMaterial
            color={flowerWing}
            emissive={hovered || invite ? PALETTE.highlight : flowerTint}
            emissiveIntensity={hovered ? 0.52 : invite ? 0.24 : 0.06}
            roughness={0.55}
          />
        </mesh>
        {/* Left & right wing petals */}
        <mesh position={[-0.12, -0.02, 0.08]} rotation={[0.3, -0.45, 0.4]} scale={[0.85, 0.95, 0.35]} castShadow>
          <sphereGeometry args={[0.14, 10, 8]} />
          <meshStandardMaterial
            color={flowerTint}
            emissive={hovered || invite ? PALETTE.highlight : flowerTint}
            emissiveIntensity={hovered ? 0.48 : invite ? 0.22 : 0.05}
            roughness={0.52}
          />
        </mesh>
        <mesh position={[0.12, -0.02, 0.08]} rotation={[0.3, 0.45, -0.4]} scale={[0.85, 0.95, 0.35]} castShadow>
          <sphereGeometry args={[0.14, 10, 8]} />
          <meshStandardMaterial
            color={flowerTint}
            emissive={hovered || invite ? PALETTE.highlight : flowerTint}
            emissiveIntensity={hovered ? 0.48 : invite ? 0.22 : 0.05}
            roughness={0.52}
          />
        </mesh>
        {/* Glowing golden pollen centre */}
        <mesh position={[0, -0.01, 0.14]}>
          <sphereGeometry args={[0.068, 12, 10]} />
          <meshStandardMaterial
            color="#f2c94c"
            emissive="#ffcf54"
            emissiveIntensity={hovered ? 0.95 : invite ? 0.55 : 0.22}
            roughness={0.42}
          />
        </mesh>
      </group>

      {/* Wooden-and-brass parent genotype badge (`YY`, `Yy`, `yy`) mounted cleanly near the base */}
      <group position={[0, 0.46, 0.52]} rotation={[-0.22, sign * -0.18, 0]}>
        <mesh position={[0, -0.22, -0.02]} castShadow>
          <cylinderGeometry args={[0.024, 0.028, 0.54, 8]} />
          <meshStandardMaterial {...MATERIALS.woodDark} />
        </mesh>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.84, 0.44, 0.05]} />
          <meshStandardMaterial {...MATERIALS.brass} />
        </mesh>
        <mesh position={[0, 0, 0.028]}>
          <planeGeometry args={[0.76, 0.38]} />
          <meshStandardMaterial map={badgeTex} roughness={0.78} metalness={0} />
        </mesh>
        {/* Small physical pea preview bead perched on top of the badge frame */}
        <mesh position={[0, 0.27, 0.02]} castShadow>
          <sphereGeometry args={[0.082, 14, 12]} />
          <meshStandardMaterial color={badgeColor} roughness={0.38} metalness={0} />
        </mesh>
      </group>
    </group>
  );
}
