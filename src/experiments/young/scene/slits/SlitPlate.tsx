/**
 * Upright double-slit brass plate seated on the optical bench rails at SLIT_X.
 * Built from three moving blackened-brass baffle leaves so the two vertical slits
 * genuinely open and shift symmetrically as `slitSeparationUm` changes, plus two
 * sliding brass shutters (with knurled finger tabs) and a rotating front micrometer knob.
 */
import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { Color, type Group, type Mesh, type MeshStandardMaterial } from 'three';
import { BENCH, SEPARATION_RANGE_UM, WAVELENGTH_RANGE_NM } from '../../layout';
import type { ShownYoungSetup } from '../../types';
import { MATERIALS, PALETTE } from '../../../../scene/look';
import {
  SLIT_HAND_LAYOUT,
  knobAngleFromSeparation,
  knobWorldPos,
  lightHexFromNm,
  plateLeafBounds,
  shutterWorldPos,
  slitZPositions,
  type SlitHoverTarget,
} from './slitLayout';
import { createSlitTextures } from './slitTextures';

/** Props for the adjustable double-slit plate assembly. */
export interface SlitPlateProps {
  /** Optional mutable ref updated smoothly each frame (avoids React re-renders). */
  setupRef?: RefObject<ShownYoungSetup>;
  /** Fallback wavelength (nm) for the subtle glowing slit backlights. */
  wavelengthNm?: number;
  /** Fallback real slit separation (µm) when `setupRef` is omitted. */
  slitSeparationUm?: number;
  /** Fallback left slit openness (0 closed .. 1 open) when `setupRef` is omitted. */
  leftOpenness?: number;
  /** Fallback right slit openness (0 closed .. 1 open) when `setupRef` is omitted. */
  rightOpenness?: number;
  /** Fallback imagined-mode blend [0..1] when `setupRef` is omitted. */
  imaginedBlend?: number;
  /** Interactive element currently hovered by the visitor's pointer. */
  hovered?: SlitHoverTarget;
}

const BAFFLE_COLOR = '#2e2b27';
const SHUTTER_BLADE_COLOR = '#a98544';
const SADDLE_HEIGHT = 0.22;
const SADDLE_CENTER_Y = BENCH.bedY + SADDLE_HEIGHT * 0.5;
const CLAMP_HEIGHT = SADDLE_HEIGHT + 0.016;
const CLAMP_CENTER_Y = BENCH.bedY + CLAMP_HEIGHT * 0.5;
const SADDLE_SPAN_Z = BENCH.railHalfZ * 2 + 0.48;
const KNOB_POS = knobWorldPos();

const WINDOW_HEIGHT = SLIT_HAND_LAYOUT.slitWindowTopY - SLIT_HAND_LAYOUT.slitWindowBottomY;
const WINDOW_CENTER_Y = (SLIT_HAND_LAYOUT.slitWindowTopY + SLIT_HAND_LAYOUT.slitWindowBottomY) * 0.5;
const BOTTOM_CAP_HEIGHT = SLIT_HAND_LAYOUT.slitWindowBottomY - SLIT_HAND_LAYOUT.plateBottomY;
const BOTTOM_CAP_CENTER_Y = SLIT_HAND_LAYOUT.plateBottomY + BOTTOM_CAP_HEIGHT * 0.5;
const TOP_CAP_HEIGHT = SLIT_HAND_LAYOUT.plateTopY - SLIT_HAND_LAYOUT.slitWindowTopY;
const TOP_CAP_CENTER_Y = SLIT_HAND_LAYOUT.slitWindowTopY + TOP_CAP_HEIGHT * 0.5;
const PLATE_HEIGHT = SLIT_HAND_LAYOUT.plateTopY - SLIT_HAND_LAYOUT.plateBottomY;
const PLATE_CENTER_Y = (SLIT_HAND_LAYOUT.plateTopY + SLIT_HAND_LAYOUT.plateBottomY) * 0.5;
const PLATE_WIDTH_Z = SLIT_HAND_LAYOUT.plateMaxZ - SLIT_HAND_LAYOUT.plateMinZ;

const KNURL_ANGLES = Array.from({ length: 16 }, (_, i) => (i / 16) * Math.PI * 2);

/** Helper to update a unit-width box mesh along z without allocating. */
function applyLeafTransform(mesh: Mesh | null, edge: Mesh | null, minZ: number, maxZ: number, edgeSide: 'min' | 'max' | 'both') {
  if (!mesh) return;
  const width = Math.max(0.02, maxZ - minZ);
  mesh.position.z = (minZ + maxZ) * 0.5;
  mesh.scale.z = width;
  if (edge) {
    edge.position.z = edgeSide === 'min' ? minZ + 0.009 : maxZ - 0.009;
  }
}

/**
 * Renders the double-slit optical plate, carriage saddle, three moving baffle leaves,
 * two sliding brass shutters, and rotating front brass micrometer knob.
 */
export function SlitPlate({
  setupRef,
  wavelengthNm = WAVELENGTH_RANGE_NM.start,
  slitSeparationUm = SEPARATION_RANGE_UM.start,
  leftOpenness = 1,
  rightOpenness = 1,
  imaginedBlend = 0,
  hovered = null,
}: SlitPlateProps) {
  const textures = useMemo(() => createSlitTextures(), []);

  // Moving baffle leaves and bright machined knife-edges
  const outerLeftRef = useRef<Mesh>(null);
  const centerLeafRef = useRef<Mesh>(null);
  const outerRightRef = useRef<Mesh>(null);
  const outerLeftEdgeRef = useRef<Mesh>(null);
  const outerRightEdgeRef = useRef<Mesh>(null);
  const centerLeftEdgeRef = useRef<Mesh>(null);
  const centerRightEdgeRef = useRef<Mesh>(null);

  // Subtle glowing slit aperture backlights (visible when each slit is open)
  const leftGlowRef = useRef<Mesh>(null);
  const rightGlowRef = useRef<Mesh>(null);
  const leftGlowMatRef = useRef<MeshStandardMaterial>(null);
  const rightGlowMatRef = useRef<MeshStandardMaterial>(null);

  // Sliding brass shutters
  const leftShutterRef = useRef<Group>(null);
  const rightShutterRef = useRef<Group>(null);

  // Rotating brass micrometer knob
  const knobGroupRef = useRef<Group>(null);

  // Reusable colours for zero-allocation updates
  const tempColor = useMemo(() => new Color(), []);
  const whiteColor = useMemo(() => new Color('#fff3d9'), []);
  const lastHexRef = useRef('');
  const lastBlendRef = useRef(-1);

  useEffect(() => {
    return () => {
      textures.dispose();
    };
  }, [textures]);

  const initialHex = lightHexFromNm(wavelengthNm);
  const initialLeaves = plateLeafBounds(slitSeparationUm);
  const initialSlits = slitZPositions(slitSeparationUm);
  const initialLeftShutter = shutterWorldPos('left', leftOpenness, slitSeparationUm);
  const initialRightShutter = shutterWorldPos('right', rightOpenness, slitSeparationUm);

  useFrame(() => {
    const s = setupRef?.current;
    const nm = s ? s.wavelengthNm : wavelengthNm;
    const sep = s ? s.slitSeparationUm : slitSeparationUm;
    const lOpen = s ? s.leftOpenness : leftOpenness;
    const rOpen = s ? s.rightOpenness : rightOpenness;
    const blend = s ? s.imaginedBlend : imaginedBlend;

    const leaves = plateLeafBounds(sep);
    applyLeafTransform(outerLeftRef.current, outerLeftEdgeRef.current, leaves.outerLeft.minZ, leaves.outerLeft.maxZ, 'max');
    applyLeafTransform(centerLeafRef.current, centerLeftEdgeRef.current, leaves.center.minZ, leaves.center.maxZ, 'min');
    applyLeafTransform(outerRightRef.current, outerRightEdgeRef.current, leaves.outerRight.minZ, leaves.outerRight.maxZ, 'min');
    if (centerRightEdgeRef.current) {
      centerRightEdgeRef.current.position.z = leaves.center.maxZ - 0.009;
    }

    const { leftZ, rightZ } = slitZPositions(sep);

    // Position the glowing slit slots behind the shutters so open slits clearly shine
    if (leftGlowRef.current) {
      leftGlowRef.current.position.z = leftZ;
      leftGlowRef.current.visible = lOpen > 0.02;
      leftGlowRef.current.scale.y = Math.max(0.01, lOpen);
      leftGlowRef.current.position.y =
        SLIT_HAND_LAYOUT.slitWindowBottomY + WINDOW_HEIGHT * 0.5 * lOpen;
    }
    if (rightGlowRef.current) {
      rightGlowRef.current.position.z = rightZ;
      rightGlowRef.current.visible = rOpen > 0.02;
      rightGlowRef.current.scale.y = Math.max(0.01, rOpen);
      rightGlowRef.current.position.y =
        SLIT_HAND_LAYOUT.slitWindowBottomY + WINDOW_HEIGHT * 0.5 * rOpen;
    }

    // Update shutter slide positions directly (closed covers the slit, open slides up)
    if (leftShutterRef.current) {
      leftShutterRef.current.position.z = leftZ;
      leftShutterRef.current.position.y = WINDOW_CENTER_Y + lOpen * SLIT_HAND_LAYOUT.shutterOpenLiftY;
    }
    if (rightShutterRef.current) {
      rightShutterRef.current.position.z = rightZ;
      rightShutterRef.current.position.y = WINDOW_CENTER_Y + rOpen * SLIT_HAND_LAYOUT.shutterOpenLiftY;
    }

    // Rotate the front micrometer knob around its shaft axis (+z world = +y local)
    if (knobGroupRef.current) {
      knobGroupRef.current.rotation.y = knobAngleFromSeparation(sep);
    }

    // Update emissive spectral colour inside the slits only when changed
    const hex = lightHexFromNm(nm);
    if (hex !== lastHexRef.current || Math.abs(blend - lastBlendRef.current) >= 0.005) {
      lastHexRef.current = hex;
      lastBlendRef.current = blend;
      tempColor.set(hex).lerp(whiteColor, blend * 0.25);
      if (leftGlowMatRef.current) {
        leftGlowMatRef.current.color.copy(tempColor);
        leftGlowMatRef.current.emissive.copy(tempColor);
      }
      if (rightGlowMatRef.current) {
        rightGlowMatRef.current.color.copy(tempColor);
        rightGlowMatRef.current.emissive.copy(tempColor);
      }
    }
  });

  const leftHovered = hovered === 'left';
  const rightHovered = hovered === 'right';
  const knobHovered = hovered === 'knob';

  return (
    <group name="young-slit-plate">
      {/* Walnut carriage saddle resting flush across both optical rails */}
      <mesh position={[SLIT_HAND_LAYOUT.slitX, SADDLE_CENTER_Y, 0]} castShadow receiveShadow>
        <boxGeometry args={[SLIT_HAND_LAYOUT.saddleWidthX, SADDLE_HEIGHT, SADDLE_SPAN_Z]} />
        <meshStandardMaterial
          {...MATERIALS.walnut}
          color="#ffffff"
          map={textures.walnutMap}
          bumpMap={textures.walnutBump}
          bumpScale={0.012}
        />
      </mesh>

      {/* Brass rail clamps and thumb screws gripping both optical rails (proud of saddle top to avoid z-fighting) */}
      {([-1, 1] as const).map((sign) => (
        <group key={sign} position={[SLIT_HAND_LAYOUT.slitX, CLAMP_CENTER_Y, sign * BENCH.railHalfZ]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.66, CLAMP_HEIGHT, 0.28]} />
            <meshStandardMaterial
              {...MATERIALS.brass}
              color={PALETTE.brassDark}
              bumpMap={textures.brassBump}
              bumpScale={0.008}
            />
          </mesh>
          <mesh position={[0, 0.02, sign * 0.18]} rotation={[Math.PI * 0.5, 0, 0]} castShadow>
            <cylinderGeometry args={[0.042, 0.042, 0.1, 14]} />
            <meshStandardMaterial {...MATERIALS.brass} />
          </mesh>
        </group>
      ))}

      {/* Upright brass outer frame posts */}
      {([SLIT_HAND_LAYOUT.plateMinZ - 0.045, SLIT_HAND_LAYOUT.plateMaxZ + 0.045] as const).map((zPos, i) => (
        <mesh key={i} position={[SLIT_HAND_LAYOUT.slitX, PLATE_CENTER_Y, zPos]} castShadow receiveShadow>
          <boxGeometry args={[0.14, PLATE_HEIGHT + 0.08, 0.09]} />
          <meshStandardMaterial
            {...MATERIALS.brass}
            bumpMap={textures.brassBump}
            bumpScale={0.007}
          />
        </mesh>
      ))}

      {/* Top and bottom horizontal brass frame crossbars */}
      <mesh position={[SLIT_HAND_LAYOUT.slitX, SLIT_HAND_LAYOUT.plateTopY + 0.04, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.15, 0.08, PLATE_WIDTH_Z + 0.18]} />
        <meshStandardMaterial {...MATERIALS.brass} bumpMap={textures.brassBump} bumpScale={0.007} />
      </mesh>
      <mesh position={[SLIT_HAND_LAYOUT.slitX, SLIT_HAND_LAYOUT.plateBottomY + 0.02, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.18, 0.09, PLATE_WIDTH_Z + 0.18]} />
        <meshStandardMaterial {...MATERIALS.brass} color={PALETTE.brassDark} bumpMap={textures.brassBump} bumpScale={0.007} />
      </mesh>

      {/* Slim brass shutter guide rail spanning above the slit window on the +x face */}
      <mesh
        position={[SLIT_HAND_LAYOUT.slitX + SLIT_HAND_LAYOUT.shutterOffsetX, SLIT_HAND_LAYOUT.slitWindowTopY + 0.03, 0]}
        castShadow
      >
        <boxGeometry args={[0.045, 0.055, PLATE_WIDTH_Z * 0.72]} />
        <meshStandardMaterial {...MATERIALS.brass} roughness={0.26} />
      </mesh>

      {/* Top and bottom solid blackened-brass baffle caps */}
      <mesh position={[SLIT_HAND_LAYOUT.slitX, BOTTOM_CAP_CENTER_Y, 0]} castShadow receiveShadow>
        <boxGeometry args={[SLIT_HAND_LAYOUT.plateThicknessX, BOTTOM_CAP_HEIGHT, PLATE_WIDTH_Z]} />
        <meshStandardMaterial
          color={BAFFLE_COLOR}
          roughness={0.62}
          metalness={0.68}
          bumpMap={textures.baffleBump}
          bumpScale={0.006}
        />
      </mesh>
      <mesh position={[SLIT_HAND_LAYOUT.slitX, TOP_CAP_CENTER_Y, 0]} castShadow receiveShadow>
        <boxGeometry args={[SLIT_HAND_LAYOUT.plateThicknessX, TOP_CAP_HEIGHT, PLATE_WIDTH_Z]} />
        <meshStandardMaterial
          color={BAFFLE_COLOR}
          roughness={0.62}
          metalness={0.68}
          bumpMap={textures.baffleBump}
          bumpScale={0.006}
        />
      </mesh>

      {/* Three moving blackened-brass baffle leaves creating two real adjustable slits */}
      <mesh
        ref={outerLeftRef}
        position={[SLIT_HAND_LAYOUT.slitX, WINDOW_CENTER_Y, (initialLeaves.outerLeft.minZ + initialLeaves.outerLeft.maxZ) * 0.5]}
        scale={[1, 1, Math.max(0.02, initialLeaves.outerLeft.maxZ - initialLeaves.outerLeft.minZ)]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[SLIT_HAND_LAYOUT.plateThicknessX, WINDOW_HEIGHT, 1]} />
        <meshStandardMaterial
          color={BAFFLE_COLOR}
          roughness={0.6}
          metalness={0.7}
          bumpMap={textures.baffleBump}
          bumpScale={0.006}
        />
      </mesh>
      <mesh
        ref={centerLeafRef}
        position={[SLIT_HAND_LAYOUT.slitX, WINDOW_CENTER_Y, (initialLeaves.center.minZ + initialLeaves.center.maxZ) * 0.5]}
        scale={[1, 1, Math.max(0.02, initialLeaves.center.maxZ - initialLeaves.center.minZ)]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[SLIT_HAND_LAYOUT.plateThicknessX, WINDOW_HEIGHT, 1]} />
        <meshStandardMaterial
          color={BAFFLE_COLOR}
          roughness={0.6}
          metalness={0.7}
          bumpMap={textures.baffleBump}
          bumpScale={0.006}
        />
      </mesh>
      <mesh
        ref={outerRightRef}
        position={[SLIT_HAND_LAYOUT.slitX, WINDOW_CENTER_Y, (initialLeaves.outerRight.minZ + initialLeaves.outerRight.maxZ) * 0.5]}
        scale={[1, 1, Math.max(0.02, initialLeaves.outerRight.maxZ - initialLeaves.outerRight.minZ)]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[SLIT_HAND_LAYOUT.plateThicknessX, WINDOW_HEIGHT, 1]} />
        <meshStandardMaterial
          color={BAFFLE_COLOR}
          roughness={0.6}
          metalness={0.7}
          bumpMap={textures.baffleBump}
          bumpScale={0.006}
        />
      </mesh>

      {/* Crisp machined-brass knife-edges bordering both slit openings */}
      <mesh ref={outerLeftEdgeRef} position={[SLIT_HAND_LAYOUT.slitX, WINDOW_CENTER_Y, initialLeaves.outerLeft.maxZ - 0.009]}>
        <boxGeometry args={[SLIT_HAND_LAYOUT.plateThicknessX + 0.012, WINDOW_HEIGHT, 0.022]} />
        <meshStandardMaterial {...MATERIALS.brass} roughness={0.22} />
      </mesh>
      <mesh ref={centerLeftEdgeRef} position={[SLIT_HAND_LAYOUT.slitX, WINDOW_CENTER_Y, initialLeaves.center.minZ + 0.009]}>
        <boxGeometry args={[SLIT_HAND_LAYOUT.plateThicknessX + 0.012, WINDOW_HEIGHT, 0.022]} />
        <meshStandardMaterial {...MATERIALS.brass} roughness={0.22} />
      </mesh>
      <mesh ref={centerRightEdgeRef} position={[SLIT_HAND_LAYOUT.slitX, WINDOW_CENTER_Y, initialLeaves.center.maxZ - 0.009]}>
        <boxGeometry args={[SLIT_HAND_LAYOUT.plateThicknessX + 0.012, WINDOW_HEIGHT, 0.022]} />
        <meshStandardMaterial {...MATERIALS.brass} roughness={0.22} />
      </mesh>
      <mesh ref={outerRightEdgeRef} position={[SLIT_HAND_LAYOUT.slitX, WINDOW_CENTER_Y, initialLeaves.outerRight.minZ + 0.009]}>
        <boxGeometry args={[SLIT_HAND_LAYOUT.plateThicknessX + 0.012, WINDOW_HEIGHT, 0.022]} />
        <meshStandardMaterial {...MATERIALS.brass} roughness={0.22} />
      </mesh>

      {/* Subtle spectral light strip visible inside each open slit */}
      <mesh ref={leftGlowRef} position={[SLIT_HAND_LAYOUT.slitX, WINDOW_CENTER_Y, initialSlits.leftZ]}>
        <boxGeometry args={[SLIT_HAND_LAYOUT.plateThicknessX * 0.45, WINDOW_HEIGHT, SLIT_HAND_LAYOUT.slitWidth * 0.92]} />
        <meshStandardMaterial
          ref={leftGlowMatRef}
          color={initialHex}
          emissive={initialHex}
          emissiveIntensity={1.65}
          roughness={0.2}
          metalness={0}
          toneMapped={false}
        />
      </mesh>
      <mesh ref={rightGlowRef} position={[SLIT_HAND_LAYOUT.slitX, WINDOW_CENTER_Y, initialSlits.rightZ]}>
        <boxGeometry args={[SLIT_HAND_LAYOUT.plateThicknessX * 0.45, WINDOW_HEIGHT, SLIT_HAND_LAYOUT.slitWidth * 0.92]} />
        <meshStandardMaterial
          ref={rightGlowMatRef}
          color={initialHex}
          emissive={initialHex}
          emissiveIntensity={1.65}
          roughness={0.2}
          metalness={0}
          toneMapped={false}
        />
      </mesh>

      {/* Left sliding brass shutter with knurled finger tab */}
      <group
        ref={leftShutterRef}
        name="young-shutter-left"
        position={[SLIT_HAND_LAYOUT.slitX + SLIT_HAND_LAYOUT.shutterOffsetX, initialLeftShutter[1], initialLeftShutter[2]]}
      >
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.042, SLIT_HAND_LAYOUT.shutterHeight, 0.24]} />
          <meshStandardMaterial
            {...MATERIALS.brass}
            color={SHUTTER_BLADE_COLOR}
            emissive={leftHovered ? PALETTE.highlight : '#000000'}
            emissiveIntensity={leftHovered ? 0.5 : 0}
            bumpMap={textures.brassBump}
            bumpScale={0.008}
          />
        </mesh>
        {/* Top brass handle bar & knurled finger tab */}
        <mesh position={[0.045, 0.08, 0]} castShadow>
          <boxGeometry args={[0.1, 0.1, 0.28]} />
          <meshStandardMaterial
            {...MATERIALS.brass}
            emissive={leftHovered ? PALETTE.highlight : '#000000'}
            emissiveIntensity={leftHovered ? 0.65 : 0}
            roughness={0.24}
          />
        </mesh>
        <mesh position={[0.105, 0.08, 0]} rotation={[0, 0, Math.PI * 0.5]} castShadow>
          <cylinderGeometry args={[0.068, 0.068, 0.085, 18]} />
          <meshStandardMaterial
            {...MATERIALS.brass}
            emissive={leftHovered ? PALETTE.highlight : '#000000'}
            emissiveIntensity={leftHovered ? 0.72 : 0}
            roughness={0.22}
          />
        </mesh>
      </group>

      {/* Right sliding brass shutter with knurled finger tab */}
      <group
        ref={rightShutterRef}
        name="young-shutter-right"
        position={[SLIT_HAND_LAYOUT.slitX + SLIT_HAND_LAYOUT.shutterOffsetX, initialRightShutter[1], initialRightShutter[2]]}
      >
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.042, SLIT_HAND_LAYOUT.shutterHeight, 0.24]} />
          <meshStandardMaterial
            {...MATERIALS.brass}
            color={SHUTTER_BLADE_COLOR}
            emissive={rightHovered ? PALETTE.highlight : '#000000'}
            emissiveIntensity={rightHovered ? 0.5 : 0}
            bumpMap={textures.brassBump}
            bumpScale={0.008}
          />
        </mesh>
        <mesh position={[0.045, 0.08, 0]} castShadow>
          <boxGeometry args={[0.1, 0.1, 0.28]} />
          <meshStandardMaterial
            {...MATERIALS.brass}
            emissive={rightHovered ? PALETTE.highlight : '#000000'}
            emissiveIntensity={rightHovered ? 0.65 : 0}
            roughness={0.24}
          />
        </mesh>
        <mesh position={[0.105, 0.08, 0]} rotation={[0, 0, Math.PI * 0.5]} castShadow>
          <cylinderGeometry args={[0.068, 0.068, 0.085, 18]} />
          <meshStandardMaterial
            {...MATERIALS.brass}
            emissive={rightHovered ? PALETTE.highlight : '#000000'}
            emissiveIntensity={rightHovered ? 0.72 : 0}
            roughness={0.22}
          />
        </mesh>
      </group>

      {/* Threaded brass drive shaft connecting carriage to the front micrometer knob */}
      <mesh
        position={[SLIT_HAND_LAYOUT.slitX, KNOB_POS[1], (BENCH.railHalfZ + KNOB_POS[2]) * 0.5]}
        rotation={[Math.PI * 0.5, 0, 0]}
        castShadow
      >
        <cylinderGeometry args={[0.06, 0.06, KNOB_POS[2] - BENCH.railHalfZ, 16]} />
        <meshStandardMaterial {...MATERIALS.brass} color={PALETTE.brassDark} roughness={0.34} />
      </mesh>
      {/* Stepped brass bearing collar on front rail edge */}
      <mesh
        position={[SLIT_HAND_LAYOUT.slitX, KNOB_POS[1], BENCH.railHalfZ + 0.28]}
        rotation={[Math.PI * 0.5, 0, 0]}
        castShadow
      >
        <cylinderGeometry args={[0.115, 0.125, 0.12, 20]} />
        <meshStandardMaterial {...MATERIALS.brass} roughness={0.28} />
      </mesh>

      {/* Rotating knurled brass micrometer knob */}
      <group
        ref={knobGroupRef}
        name="young-micrometer-knob"
        position={KNOB_POS}
        rotation={[Math.PI * 0.5, 0, 0]}
      >
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[SLIT_HAND_LAYOUT.knobRadius, SLIT_HAND_LAYOUT.knobRadius, SLIT_HAND_LAYOUT.knobLength, 24]} />
          <meshStandardMaterial
            {...MATERIALS.brass}
            emissive={knobHovered ? PALETTE.highlight : '#000000'}
            emissiveIntensity={knobHovered ? 0.58 : 0}
            roughness={0.24}
          />
        </mesh>
        {/* Knurled grip ribs around the knob barrel */}
        {KNURL_ANGLES.map((angle, i) => (
          <mesh
            key={i}
            position={[
              Math.cos(angle) * (SLIT_HAND_LAYOUT.knobRadius + 0.006),
              0,
              Math.sin(angle) * (SLIT_HAND_LAYOUT.knobRadius + 0.006),
            ]}
          >
            <boxGeometry args={[0.016, SLIT_HAND_LAYOUT.knobLength * 0.76, 0.016]} />
            <meshStandardMaterial
              {...MATERIALS.brass}
              color={PALETTE.brassDark}
              emissive={knobHovered ? PALETTE.highlight : '#000000'}
              emissiveIntensity={knobHovered ? 0.4 : 0}
              roughness={0.34}
            />
          </mesh>
        ))}
        {/* Darkened brass index dot on the end cap so rotation reads clearly */}
        <mesh position={[SLIT_HAND_LAYOUT.knobRadius * 0.56, SLIT_HAND_LAYOUT.knobLength * 0.5 + 0.008, 0]}>
          <cylinderGeometry args={[0.028, 0.028, 0.018, 12]} />
          <meshStandardMaterial color={BAFFLE_COLOR} roughness={0.5} metalness={0.6} />
        </mesh>
      </group>
    </group>
  );
}
