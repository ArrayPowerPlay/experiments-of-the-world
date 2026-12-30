/**
 * Tactile brass-and-walnut collimated light source (optical lantern) seated on the two
 * bench rails at SOURCE_X. Uses a lathe-turned brass body, cooling chimney ring, bevelled
 * collimating lens barrel, and a glowing diffuser disc tinted to the current wavelength.
 */
import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { Color, LatheGeometry, Vector2, type MeshStandardMaterial, type PointLight } from 'three';
import { BENCH, WAVELENGTH_RANGE_NM } from '../../layout';
import type { ShownYoungSetup } from '../../types';
import { MATERIALS, PALETTE } from '../../../../scene/look';
import { SLIT_HAND_LAYOUT, lightHexFromNm } from './slitLayout';
import { createSlitTextures } from './slitTextures';

/** Props for the collimated brass optical lantern. */
export interface LightSourceProps {
  /** Optional mutable ref updated smoothly each frame (avoids React re-renders). */
  setupRef?: RefObject<ShownYoungSetup>;
  /** Fallback wavelength (nm) when `setupRef` is omitted. */
  wavelengthNm?: number;
  /** Fallback imagined-mode blend [0..1] when `setupRef` is omitted. */
  imaginedBlend?: number;
}

const LAMP_BRASS_DARK = '#5b4320';
const LAMP_CHIMNEY_DARK = '#3b2c1e';
const LAMP_SADDLE_HEIGHT = 0.22;
const LAMP_COLLAR_HEIGHT = 0.06;
const LAMP_CLAMP_HEIGHT = LAMP_SADDLE_HEIGHT + 0.016;
const LAMP_SADDLE_TOP_Y = BENCH.bedY + LAMP_SADDLE_HEIGHT;
const LAMP_COLLAR_TOP_Y = LAMP_SADDLE_TOP_Y + LAMP_COLLAR_HEIGHT;
const LAMP_SADDLE_WIDTH_Z = BENCH.railHalfZ * 2 + 0.44;
const BARREL_CENTER_X = SLIT_HAND_LAYOUT.sourceX + SLIT_HAND_LAYOUT.lanternCenterOffsetX;

/** Builds the lathe-turned brass pedestal connecting the brass collar plate to the lantern cradle. */
function buildPedestalGeometry(): LatheGeometry {
  const topY = SLIT_HAND_LAYOUT.opticY - 0.36;
  const baseY = LAMP_COLLAR_TOP_Y;
  const h = topY - baseY;
  const pts = [
    new Vector2(0.0, 0.0),
    new Vector2(0.32, 0.0),
    new Vector2(0.32, h * 0.08),
    new Vector2(0.24, h * 0.14),
    new Vector2(0.18, h * 0.24),
    new Vector2(0.11, h * 0.34),
    new Vector2(0.16, h * 0.48),
    new Vector2(0.1, h * 0.58),
    new Vector2(0.1, h * 0.8),
    new Vector2(0.17, h * 0.88),
    new Vector2(0.2, h),
    new Vector2(0.0, h),
  ];
  const geo = new LatheGeometry(pts, 28);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds the horizontal turned brass lantern body (axis along local +y before rotation to +x).
 * Span runs from rear cap (0) to the collimating lens barrel mouth (0.94).
 */
function buildLanternBodyGeometry(): LatheGeometry {
  const pts = [
    new Vector2(0.0, 0.0),
    new Vector2(0.3, 0.02),
    new Vector2(0.38, 0.08),
    new Vector2(0.41, 0.14),
    new Vector2(0.4, 0.5),
    new Vector2(0.43, 0.54),
    new Vector2(0.43, 0.58),
    new Vector2(0.38, 0.61),
    new Vector2(0.36, 0.72),
    new Vector2(0.39, 0.75),
    new Vector2(0.39, 0.82),
    new Vector2(0.37, 0.88),
    new Vector2(0.395, 0.91),
    new Vector2(0.395, 0.94),
    new Vector2(0.33, 0.94),
    new Vector2(0.33, 0.87),
    new Vector2(0.0, 0.87),
  ];
  const geo = new LatheGeometry(pts, 32);
  geo.computeVertexNormals();
  return geo;
}

/** Builds the top cooling chimney stack with flared brass heat-vent crown. */
function buildChimneyGeometry(): LatheGeometry {
  const pts = [
    new Vector2(0.16, 0.0),
    new Vector2(0.21, 0.04),
    new Vector2(0.19, 0.1),
    new Vector2(0.18, 0.28),
    new Vector2(0.23, 0.34),
    new Vector2(0.25, 0.38),
    new Vector2(0.19, 0.41),
    new Vector2(0.14, 0.41),
    new Vector2(0.14, 0.0),
  ];
  const geo = new LatheGeometry(pts, 24);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Renders the collimated brass optical lantern seated on the optical bench rails.
 * Smoothly updates its glowing diffuser tint and subtle spill light from `setupRef` each frame.
 */
export function LightSource({
  setupRef,
  wavelengthNm = WAVELENGTH_RANGE_NM.start,
  imaginedBlend = 0,
}: LightSourceProps) {
  const textures = useMemo(() => createSlitTextures(), []);
  const pedestalGeo = useMemo(() => buildPedestalGeometry(), []);
  const bodyGeo = useMemo(() => buildLanternBodyGeometry(), []);
  const chimneyGeo = useMemo(() => buildChimneyGeometry(), []);

  const diffuserMatRef = useRef<MeshStandardMaterial>(null);
  const spillLightRef = useRef<PointLight>(null);
  const tempColor = useMemo(() => new Color(), []);
  const whiteColor = useMemo(() => new Color('#fff3d9'), []);
  const lastHexRef = useRef<string>('');
  const lastBlendRef = useRef<number>(-1);

  useEffect(() => {
    return () => {
      textures.dispose();
      pedestalGeo.dispose();
      bodyGeo.dispose();
      chimneyGeo.dispose();
    };
  }, [textures, pedestalGeo, bodyGeo, chimneyGeo]);

  // Apply initial colour before the first animation frame
  const initialHex = lightHexFromNm(wavelengthNm);

  useFrame(() => {
    const nm = setupRef?.current?.wavelengthNm ?? wavelengthNm;
    const blend = setupRef?.current?.imaginedBlend ?? imaginedBlend;
    const hex = lightHexFromNm(nm);
    if (hex === lastHexRef.current && Math.abs(blend - lastBlendRef.current) < 0.005) {
      return;
    }
    lastHexRef.current = hex;
    lastBlendRef.current = blend;

    tempColor.set(hex).lerp(whiteColor, blend * 0.22);
    const mat = diffuserMatRef.current;
    if (mat) {
      mat.color.copy(tempColor);
      mat.emissive.copy(tempColor);
    }
    const light = spillLightRef.current;
    if (light) {
      light.color.copy(tempColor);
    }
  });

  const pedestalBaseY = LAMP_COLLAR_TOP_Y;
  const saddleCenterY = BENCH.bedY + LAMP_SADDLE_HEIGHT * 0.5;
  const collarCenterY = LAMP_SADDLE_TOP_Y + LAMP_COLLAR_HEIGHT * 0.5;
  const clampCenterY = BENCH.bedY + LAMP_CLAMP_HEIGHT * 0.5;

  return (
    <group name="young-light-source">
      {/* Walnut rail saddle resting flush across both optical rails */}
      <mesh position={[BARREL_CENTER_X, saddleCenterY, 0]} castShadow receiveShadow>
        <boxGeometry args={[SLIT_HAND_LAYOUT.saddleWidthX + 0.14, LAMP_SADDLE_HEIGHT, LAMP_SADDLE_WIDTH_Z]} />
        <meshStandardMaterial
          {...MATERIALS.walnut}
          color="#ffffff"
          map={textures.walnutMap}
          bumpMap={textures.walnutBump}
          bumpScale={0.012}
        />
      </mesh>

      {/* Stepped brass collar plate seated flush on top of the walnut saddle */}
      <mesh position={[BARREL_CENTER_X, collarCenterY, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.62, LAMP_COLLAR_HEIGHT, 0.72]} />
        <meshStandardMaterial
          {...MATERIALS.brass}
          bumpMap={textures.brassBump}
          bumpScale={0.006}
        />
      </mesh>

      {/* Brass rail clamps and thumb screws on front and back rails (proud of saddle top to avoid z-fighting) */}
      {([-1, 1] as const).map((sign) => (
        <group key={sign} position={[BARREL_CENTER_X, clampCenterY, sign * BENCH.railHalfZ]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.74, LAMP_CLAMP_HEIGHT, 0.28]} />
            <meshStandardMaterial
              {...MATERIALS.brass}
              color={PALETTE.brassDark}
              bumpMap={textures.brassBump}
              bumpScale={0.008}
            />
          </mesh>
          {/* Side clamping screw */}
          <mesh position={[0, 0.02, sign * 0.18]} rotation={[Math.PI * 0.5, 0, 0]} castShadow>
            <cylinderGeometry args={[0.045, 0.045, 0.1, 14]} />
            <meshStandardMaterial {...MATERIALS.brass} />
          </mesh>
          <mesh position={[0, 0.02, sign * 0.24]} rotation={[Math.PI * 0.5, 0, 0]} castShadow>
            <cylinderGeometry args={[0.075, 0.075, 0.045, 16]} />
            <meshStandardMaterial {...MATERIALS.brass} roughness={0.26} />
          </mesh>
        </group>
      ))}

      {/* Lathe-turned brass pedestal supporting the lantern cradle */}
      <mesh
        geometry={pedestalGeo}
        position={[BARREL_CENTER_X, pedestalBaseY, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          {...MATERIALS.brass}
          bumpMap={textures.brassBump}
          bumpScale={0.008}
        />
      </mesh>

      {/* Yoke cradle holding the horizontal brass lantern body */}
      <mesh position={[BARREL_CENTER_X, SLIT_HAND_LAYOUT.opticY - 0.34, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.42, 0.08, 0.62]} />
        <meshStandardMaterial {...MATERIALS.brass} color={LAMP_BRASS_DARK} />
      </mesh>
      {([-1, 1] as const).map((sign) => (
        <mesh
          key={sign}
          position={[BARREL_CENTER_X, SLIT_HAND_LAYOUT.opticY - 0.14, sign * 0.39]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[0.14, 0.38, 0.06]} />
          <meshStandardMaterial {...MATERIALS.brass} color={LAMP_BRASS_DARK} />
        </mesh>
      ))}
      {/* Trunnion pivot pins */}
      {([-1, 1] as const).map((sign) => (
        <mesh
          key={`pin-${sign}`}
          position={[BARREL_CENTER_X, SLIT_HAND_LAYOUT.opticY, sign * 0.43]}
          rotation={[Math.PI * 0.5, 0, 0]}
          castShadow
        >
          <cylinderGeometry args={[0.05, 0.05, 0.09, 14]} />
          <meshStandardMaterial {...MATERIALS.brass} />
        </mesh>
      ))}

      {/* Horizontal turned brass lantern body ending right at SOURCE_X */}
      <mesh
        geometry={bodyGeo}
        position={[SLIT_HAND_LAYOUT.sourceX - 0.94, SLIT_HAND_LAYOUT.opticY, 0]}
        rotation={[0, 0, -Math.PI * 0.5]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          {...MATERIALS.brass}
          roughness={0.28}
          bumpMap={textures.brassBump}
          bumpScale={0.008}
        />
      </mesh>

      {/* Darker brass rear trim ring */}
      <mesh
        position={[SLIT_HAND_LAYOUT.sourceX - 0.88, SLIT_HAND_LAYOUT.opticY, 0]}
        rotation={[0, Math.PI * 0.5, 0]}
        castShadow
      >
        <torusGeometry args={[0.37, 0.025, 12, 28]} />
        <meshStandardMaterial {...MATERIALS.brass} color={LAMP_CHIMNEY_DARK} roughness={0.48} />
      </mesh>

      {/* Bevelled collimating lens aperture ring at SOURCE_X */}
      <mesh
        position={[SLIT_HAND_LAYOUT.sourceX - 0.01, SLIT_HAND_LAYOUT.opticY, 0]}
        rotation={[0, Math.PI * 0.5, 0]}
        castShadow
      >
        <torusGeometry args={[SLIT_HAND_LAYOUT.apertureRadius + 0.03, 0.035, 14, 32]} />
        <meshStandardMaterial {...MATERIALS.brass} roughness={0.22} />
      </mesh>

      {/* Cooling chimney on top of the lantern body */}
      <mesh
        geometry={chimneyGeo}
        position={[BARREL_CENTER_X - 0.06, SLIT_HAND_LAYOUT.opticY + 0.36, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          {...MATERIALS.brass}
          color={LAMP_CHIMNEY_DARK}
          roughness={0.44}
          bumpMap={textures.brassBump}
          bumpScale={0.009}
        />
      </mesh>
      <mesh
        position={[BARREL_CENTER_X - 0.06, SLIT_HAND_LAYOUT.opticY + 0.74, 0]}
        rotation={[Math.PI * 0.5, 0, 0]}
        castShadow
      >
        <torusGeometry args={[0.21, 0.022, 10, 24]} />
        <meshStandardMaterial {...MATERIALS.brass} roughness={0.28} />
      </mesh>

      {/* Inner glowing diffuser disc tinted smoothly to the current wavelength */}
      <mesh
        position={[SLIT_HAND_LAYOUT.sourceX - 0.035, SLIT_HAND_LAYOUT.opticY, 0]}
        rotation={[0, Math.PI * 0.5, 0]}
      >
        <circleGeometry args={[SLIT_HAND_LAYOUT.apertureRadius - 0.01, 32]} />
        <meshStandardMaterial
          ref={diffuserMatRef}
          color={initialHex}
          emissive={initialHex}
          emissiveIntensity={2.1}
          roughness={0.25}
          metalness={0}
          toneMapped={false}
        />
      </mesh>

      {/* Thin curved collimating glass lens face catching room reflections */}
      <mesh
        position={[SLIT_HAND_LAYOUT.sourceX - 0.02, SLIT_HAND_LAYOUT.opticY, 0]}
        scale={[0.28, 1, 1]}
      >
        <sphereGeometry args={[SLIT_HAND_LAYOUT.apertureRadius - 0.015, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
        <meshPhysicalMaterial
          color="#f7f4ec"
          roughness={0.08}
          metalness={0}
          transparent
          opacity={0.24}
          clearcoat={1}
          clearcoatRoughness={0.06}
          depthWrite={false}
        />
      </mesh>

      {/* Subtle spectral spill light illuminating the front of the slit plate */}
      <pointLight
        ref={spillLightRef}
        position={[SLIT_HAND_LAYOUT.sourceX + 0.28, SLIT_HAND_LAYOUT.opticY, 0]}
        color={initialHex}
        intensity={2.4}
        distance={4.2}
        decay={2}
      />
    </group>
  );
}
