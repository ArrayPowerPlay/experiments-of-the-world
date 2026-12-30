/**
 * Upright framed parchment viewing screen at `SCREEN_X = 4.4` for Young's double-slit diorama.
 * Built like a museum optical bench instrument: oiled walnut outer frame, brass corner brackets
 * with dome rivets, twin brass rail clamps seated cleanly on the bench rails (`±BENCH.railHalfZ`),
 * an engraved brass millimetre scale bar (`-15 .. 0 .. +15 mm`) along the bottom lip, and the
 * live shader-painted parchment display plane facing `-x` toward the slits.
 */
import { useFrame } from '@react-three/fiber';
import { type RefObject, useEffect, useMemo, useRef } from 'react';
import {
  CanvasTexture,
  Color,
  LinearFilter,
  PlaneGeometry,
  type PointLight,
  ShaderMaterial,
  SRGBColorSpace,
} from 'three';
import { MATERIALS, PALETTE } from '../../../../scene/look';
import {
  BENCH,
  SCREEN,
  SCREEN_REAL_HALF_WIDTH_MM,
  SCREEN_X,
  SEPARATION_RANGE_UM,
  SLIT_DRAWN_SPAN,
} from '../../layout';
import type { ShownYoungSetup } from '../../types';
import { DEFAULT_YOUNG_SETUP, type Rgb, wavelengthToRgb } from './spectrum';
import { SCREEN_FRAGMENT, SCREEN_VERTEX } from './waveShaders';

/** Props for the {@link PatternScreen} component. */
export interface PatternScreenProps {
  /** Optional ref holding the smoothly interpolated optical bench setup. */
  setupRef?: RefObject<ShownYoungSetup>;
  /** Optional lab clock reader returning elapsed seconds; kept for symmetry with WaveField. */
  timeRef?: () => number;
}

/** Walnut frame bar width around the viewing parchment. */
const FRAME_BORDER = 0.14;

/** Backing board thickness behind the parchment display plane. */
const FRAME_DEPTH = SCREEN.thickness;

/** Maps physical slit separation (µm) linearly to drawn half-span on the bench (scene units). */
function separationToHalfSpan(sepUm: number): number {
  const t = Math.max(
    0,
    Math.min(1, (sepUm - SEPARATION_RANGE_UM.min) / (SEPARATION_RANGE_UM.max - SEPARATION_RANGE_UM.min)),
  );
  return SLIT_DRAWN_SPAN.minHalfZ + t * (SLIT_DRAWN_SPAN.maxHalfZ - SLIT_DRAWN_SPAN.minHalfZ);
}

/** Paints the engraved brass millimetre scale texture (`-15 .. 0 .. +15 mm`, 1024×128). */
function createScaleTexture(): CanvasTexture {
  const width = 1024;
  const height = 128;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Brushed antique brass background gradient.
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, '#c8a258');
    grad.addColorStop(0.5, '#dab76d');
    grad.addColorStop(1, '#a9853e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Fine top & bottom inset grooves.
    ctx.strokeStyle = 'rgba(52, 36, 12, 0.55)';
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, width - 8, height - 8);

    // Tick marks & crisp dark engraved numerals (-15 .. +15 mm).
    const totalMm = SCREEN_REAL_HALF_WIDTH_MM * 2;
    ctx.fillStyle = '#2d1e0c';
    ctx.strokeStyle = '#2d1e0c';
    ctx.font = '600 32px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';

    for (let mm = -SCREEN_REAL_HALF_WIDTH_MM; mm <= SCREEN_REAL_HALF_WIDTH_MM; mm += 1) {
      const u = (mm + SCREEN_REAL_HALF_WIDTH_MM) / totalMm;
      const x = 16 + u * (width - 32);
      const isMajor = mm % 5 === 0;
      const isCenter = mm === 0;
      const tickH = isCenter ? 46 : isMajor ? 36 : 20;

      ctx.lineWidth = isCenter ? 4 : isMajor ? 3 : 2;
      ctx.beginPath();
      ctx.moveTo(x, 6);
      ctx.lineTo(x, 6 + tickH);
      ctx.stroke();

      if (isMajor) {
        const label = mm === 0 ? '0 mm' : mm > 0 ? `+${mm}` : `${mm}`;
        ctx.fillText(label, x, 56);
      }
    }
  }

  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.minFilter = LinearFilter;
  tex.magFilter = LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/** Writes RGB components directly into a shader uniform array without allocating per frame. */
function setRgbUniform(material: ShaderMaterial, name: string, r: number, g: number, b: number): void {
  const arr = material.uniforms[name]?.value as number[] | undefined;
  if (!arr) return;
  arr[0] = r;
  arr[1] = g;
  arr[2] = b;
}

/** Renders the framed parchment viewing screen, brass scale bar, corner brackets, and rail clamps. */
export function PatternScreen({ setupRef }: PatternScreenProps) {
  const defaultSetupRef = useRef<ShownYoungSetup>({ ...DEFAULT_YOUNG_SETUP });
  const glowRef = useRef<PointLight>(null);
  const tmpRgb = useMemo<Rgb>(() => [0, 0, 0], []);
  const tmpColor = useMemo(() => new Color(), []);

  const screenWidth = SCREEN.halfWidth * 2;
  const screenHeight = SCREEN.topY - SCREEN.bottomY;
  const centerY = (SCREEN.topY + SCREEN.bottomY) * 0.5;
  const backCenterX = SCREEN_X + FRAME_DEPTH * 0.5;

  const res = useMemo(() => {
    const scaleTex = createScaleTexture();
    const displayGeo = new PlaneGeometry(screenWidth, screenHeight, 1, 1);

    const screenMat = new ShaderMaterial({
      vertexShader: SCREEN_VERTEX,
      fragmentShader: SCREEN_FRAGMENT,
      uniforms: {
        uWavelengthNm: { value: DEFAULT_YOUNG_SETUP.wavelengthNm },
        uSeparationUm: { value: DEFAULT_YOUNG_SETUP.slitSeparationUm },
        uHalfSpan: { value: separationToHalfSpan(DEFAULT_YOUNG_SETUP.slitSeparationUm) },
        uLeftOpen: { value: DEFAULT_YOUNG_SETUP.leftOpenness },
        uRightOpen: { value: DEFAULT_YOUNG_SETUP.rightOpenness },
        uImagined: { value: DEFAULT_YOUNG_SETUP.imaginedBlend },
        uColor: { value: [0.35, 0.95, 0.35] },
      },
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });

    return { scaleTex, displayGeo, screenMat };
  }, [screenHeight, screenWidth]);

  const resRef = useRef(res);
  useEffect(() => {
    resRef.current = res;
  }, [res]);

  useEffect(() => {
    return () => {
      res.scaleTex.dispose();
      res.displayGeo.dispose();
      res.screenMat.dispose();
    };
  }, [res]);

  useFrame(() => {
    const setup = setupRef?.current ?? defaultSetupRef.current;
    const halfSpan = separationToHalfSpan(setup.slitSeparationUm);
    const { screenMat } = resRef.current;
    wavelengthToRgb(setup.wavelengthNm, tmpRgb);

    const u = screenMat.uniforms;
    if (u.uWavelengthNm) u.uWavelengthNm.value = setup.wavelengthNm;
    if (u.uSeparationUm) u.uSeparationUm.value = setup.slitSeparationUm;
    if (u.uHalfSpan) u.uHalfSpan.value = halfSpan;
    if (u.uLeftOpen) u.uLeftOpen.value = setup.leftOpenness;
    if (u.uRightOpen) u.uRightOpen.value = setup.rightOpenness;
    if (u.uImagined) u.uImagined.value = setup.imaginedBlend;
    setRgbUniform(screenMat, 'uColor', tmpRgb[0], tmpRgb[1], tmpRgb[2]);

    const glow = glowRef.current;
    if (glow) {
      tmpColor.setRGB(tmpRgb[0], tmpRgb[1], tmpRgb[2]);
      glow.color.copy(tmpColor);
      const openness = (setup.leftOpenness + setup.rightOpenness) * 0.5;
      glow.intensity = 0.32 * openness;
    }
  });

  // Corner bracket positions relative to the screen frame (front & rear corners).
  const cornerOffsets: ReadonlyArray<readonly [number, number]> = [
    [-SCREEN.halfWidth - FRAME_BORDER * 0.45, SCREEN.topY + FRAME_BORDER * 0.45],
    [SCREEN.halfWidth + FRAME_BORDER * 0.45, SCREEN.topY + FRAME_BORDER * 0.45],
    [-SCREEN.halfWidth - FRAME_BORDER * 0.45, SCREEN.bottomY - FRAME_BORDER * 0.45],
    [SCREEN.halfWidth + FRAME_BORDER * 0.45, SCREEN.bottomY - FRAME_BORDER * 0.45],
  ];

  // Clamp positions resting cleanly on the two optical bench rails at ±BENCH.railHalfZ.
  const railZPositions = [-BENCH.railHalfZ, BENCH.railHalfZ] as const;

  return (
    <group name="young-pattern-screen">
      {/* Live shader-painted parchment display plane facing -x, proud of the backing board */}
      <mesh
        geometry={res.displayGeo}
        material={res.screenMat}
        position={[SCREEN_X, centerY, 0]}
        rotation={[0, -Math.PI * 0.5, 0]}
        receiveShadow
      />

      {/* Solid walnut backing board so rotating behind the screen looks finished */}
      <mesh position={[backCenterX + 0.008, centerY, 0]} castShadow receiveShadow>
        <boxGeometry args={[FRAME_DEPTH, screenHeight + 0.02, screenWidth + 0.02]} />
        <meshStandardMaterial {...MATERIALS.walnut} color={PALETTE.walnutDark} />
      </mesh>

      {/* Outer walnut frame rails (top, bottom, left, right) */}
      <mesh position={[backCenterX - 0.012, SCREEN.topY + FRAME_BORDER * 0.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[FRAME_DEPTH + 0.055, FRAME_BORDER, screenWidth + FRAME_BORDER * 2]} />
        <meshStandardMaterial {...MATERIALS.walnut} />
      </mesh>
      <mesh position={[backCenterX - 0.012, SCREEN.bottomY - FRAME_BORDER * 0.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[FRAME_DEPTH + 0.055, FRAME_BORDER, screenWidth + FRAME_BORDER * 2]} />
        <meshStandardMaterial {...MATERIALS.walnut} />
      </mesh>
      <mesh position={[backCenterX - 0.012, centerY, -SCREEN.halfWidth - FRAME_BORDER * 0.5]} castShadow receiveShadow>
        <boxGeometry args={[FRAME_DEPTH + 0.055, screenHeight, FRAME_BORDER]} />
        <meshStandardMaterial {...MATERIALS.walnut} />
      </mesh>
      <mesh position={[backCenterX - 0.012, centerY, SCREEN.halfWidth + FRAME_BORDER * 0.5]} castShadow receiveShadow>
        <boxGeometry args={[FRAME_DEPTH + 0.055, screenHeight, FRAME_BORDER]} />
        <meshStandardMaterial {...MATERIALS.walnut} />
      </mesh>

      {/* Brass corner reinforcement plates with subtle rivet studs */}
      {cornerOffsets.map(([z, y], idx) => (
        <group key={idx} position={[SCREEN_X - 0.028, y, z]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.045, 0.22, 0.22]} />
            <meshStandardMaterial {...MATERIALS.brass} />
          </mesh>
          <mesh position={[-0.026, 0, 0]} rotation={[0, 0, Math.PI * 0.5]}>
            <cylinderGeometry args={[0.024, 0.024, 0.016, 12]} />
            <meshStandardMaterial {...MATERIALS.brass} color={PALETTE.brassDark} />
          </mesh>
        </group>
      ))}

      {/* Engraved brass millimetre scale bar mounted along the lower front lip */}
      <mesh
        position={[SCREEN_X - 0.048, SCREEN.bottomY - FRAME_BORDER * 0.5, 0]}
        rotation={[0, -Math.PI * 0.5, 0]}
        receiveShadow
      >
        <planeGeometry args={[screenWidth - 0.36, 0.125]} />
        <meshStandardMaterial
          map={res.scaleTex}
          roughness={0.34}
          metalness={0.62}
          polygonOffset
          polygonOffsetFactor={-1}
        />
      </mesh>

      {/* Brass rail clamps & feet seating the screen securely onto the bench rails (±railHalfZ) */}
      {railZPositions.map((z, idx) => (
        <group key={idx} position={[backCenterX, BENCH.bedY, z]}>
          {/* Lower saddle hugging the optical rail */}
          <mesh position={[0, 0.05, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.42, 0.18, 0.34]} />
            <meshStandardMaterial {...MATERIALS.brass} />
          </mesh>
          {/* Side clamping thumbscrew */}
          <mesh position={[0, 0.08, idx === 0 ? -0.21 : 0.21]} rotation={[Math.PI * 0.5, 0, 0]} castShadow>
            <cylinderGeometry args={[0.055, 0.055, 0.1, 14]} />
            <meshStandardMaterial {...MATERIALS.brass} color={PALETTE.brassDark} />
          </mesh>
          {/* Rear gusset brace connecting saddle to the upright walnut frame */}
          <mesh position={[0.14, 0.22, 0]} rotation={[0, 0, -0.35]} castShadow>
            <boxGeometry args={[0.1, 0.34, 0.16]} />
            <meshStandardMaterial {...MATERIALS.brass} />
          </mesh>
        </group>
      ))}

      {/* Soft bounce glow just in front of the parchment screen reflecting onto the brass lip */}
      <pointLight
        ref={glowRef}
        position={[SCREEN_X - 0.72, centerY - 0.15, 0]}
        distance={3.6}
        decay={2}
        castShadow={false}
        intensity={0.32}
      />
    </group>
  );
}
