/**
 * Light-wave visuals across the Young optical bench:
 * 1. Gentle collimated plane wavefronts travelling from `SOURCE_X` to `SLIT_X`.
 * 2. Subdivided horizontal interference ripple field (`SLIT_X` to `SCREEN_X`) with true 3D crest
 *    relief and calm nodal cancellation lines, smoothly blending into straight corpuscle streams
 *    with fast moving sparks when imagined mode is enabled.
 * 3. Subtle wavelength-tinted fill light so brass and dark slate reflect the active light colour.
 */
import { useFrame } from '@react-three/fiber';
import { type RefObject, useEffect, useMemo, useRef } from 'react';
import {
  AdditiveBlending,
  Color,
  DoubleSide,
  NormalBlending,
  PlaneGeometry,
  type PointLight,
  ShaderMaterial,
} from 'three';
import {
  BENCH,
  SCREEN_X,
  SEPARATION_RANGE_UM,
  SLIT_DRAWN_SPAN,
  SLIT_X,
  SOURCE_X,
  WAVE_DRAWN,
  WAVE_FIELD_Y,
  WAVELENGTH_RANGE_NM,
} from '../../layout';
import type { ShownYoungSetup } from '../../types';
import { DEFAULT_YOUNG_SETUP, type Rgb, wavelengthToRgb } from './spectrum';
import {
  PLANE_WAVE_FRAGMENT,
  PLANE_WAVE_VERTEX,
  RIPPLE_FRAGMENT,
  RIPPLE_VERTEX,
} from './waveShaders';

/** Props for the {@link WaveField} component. */
export interface WaveFieldProps {
  /** Optional ref holding the smoothly interpolated optical bench setup. */
  setupRef?: RefObject<ShownYoungSetup>;
  /** Optional lab clock reader returning elapsed seconds; falls back to R3F clock time. */
  timeRef?: () => number;
}

/** Half-width (across z) of the ripple field, seated strictly inside the dark slate bed between the rails. */
const RIPPLE_HALF_W = BENCH.railHalfZ - 0.12;

/** Width (across z) of the collimated plane-wave sheet approaching the slit plate. */
const PLANE_WIDTH_Z = 2.4;

/** Maps physical slit separation (µm) linearly to drawn half-span on the bench (scene units). */
function separationToHalfSpan(sepUm: number): number {
  const t = Math.max(
    0,
    Math.min(1, (sepUm - SEPARATION_RANGE_UM.min) / (SEPARATION_RANGE_UM.max - SEPARATION_RANGE_UM.min)),
  );
  return SLIT_DRAWN_SPAN.minHalfZ + t * (SLIT_DRAWN_SPAN.maxHalfZ - SLIT_DRAWN_SPAN.minHalfZ);
}

/** Maps physical wavelength (nm) linearly to drawn ripple wavelength (scene units). */
function wavelengthToDrawnLambda(nm: number): number {
  const t = Math.max(
    0,
    Math.min(1, (nm - WAVELENGTH_RANGE_NM.min) / (WAVELENGTH_RANGE_NM.max - WAVELENGTH_RANGE_NM.min)),
  );
  return WAVE_DRAWN.minLambda + t * (WAVE_DRAWN.maxLambda - WAVE_DRAWN.minLambda);
}

/** Writes RGB components directly into a shader uniform array without allocating per frame. */
function setRgbUniform(material: ShaderMaterial, name: string, r: number, g: number, b: number): void {
  const arr = material.uniforms[name]?.value as number[] | undefined;
  if (!arr) return;
  arr[0] = r;
  arr[1] = g;
  arr[2] = b;
}

/** Renders the incoming plane waves, interfering circular ripples, and subtle spectral glow. */
export function WaveField({ setupRef, timeRef }: WaveFieldProps) {
  const fillLightRef = useRef<PointLight>(null);
  const defaultSetupRef = useRef<ShownYoungSetup>({ ...DEFAULT_YOUNG_SETUP });
  const tmpRgb = useMemo<Rgb>(() => [0, 0, 0], []);
  const tmpColor = useMemo(() => new Color(), []);

  const res = useMemo(() => {
    const planeLen = SLIT_X - SOURCE_X;
    const rippleLen = SCREEN_X - SLIT_X;
    const rippleWidth = RIPPLE_HALF_W * 2;

    const planeGeo = new PlaneGeometry(planeLen, PLANE_WIDTH_Z, 28, 18);
    const rippleGeo = new PlaneGeometry(rippleLen, rippleWidth, 96, 72);

    const planeMat = new ShaderMaterial({
      vertexShader: PLANE_WAVE_VERTEX,
      fragmentShader: PLANE_WAVE_FRAGMENT,
      uniforms: {
        uTime: { value: 0 },
        uLambda: { value: wavelengthToDrawnLambda(DEFAULT_YOUNG_SETUP.wavelengthNm) },
        uSpeed: { value: WAVE_DRAWN.speed },
        uImagined: { value: DEFAULT_YOUNG_SETUP.imaginedBlend },
        uColor: { value: [0.35, 0.95, 0.35] },
        uXMin: { value: SOURCE_X },
        uXMax: { value: SLIT_X },
        uWidthZ: { value: PLANE_WIDTH_Z },
      },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      side: DoubleSide,
    });

    const rippleMat = new ShaderMaterial({
      vertexShader: RIPPLE_VERTEX,
      fragmentShader: RIPPLE_FRAGMENT,
      uniforms: {
        uTime: { value: 0 },
        uLambda: { value: wavelengthToDrawnLambda(DEFAULT_YOUNG_SETUP.wavelengthNm) },
        uSpeed: { value: WAVE_DRAWN.speed },
        uHalfSpan: { value: separationToHalfSpan(DEFAULT_YOUNG_SETUP.slitSeparationUm) },
        uLeftOpen: { value: DEFAULT_YOUNG_SETUP.leftOpenness },
        uRightOpen: { value: DEFAULT_YOUNG_SETUP.rightOpenness },
        uImagined: { value: DEFAULT_YOUNG_SETUP.imaginedBlend },
        uColor: { value: [0.35, 0.95, 0.35] },
      },
      transparent: true,
      depthWrite: false,
      blending: NormalBlending,
      side: DoubleSide,
    });

    return { planeGeo, rippleGeo, planeMat, rippleMat };
  }, []);

  const resRef = useRef(res);
  useEffect(() => {
    resRef.current = res;
  }, [res]);

  useEffect(() => {
    return () => {
      res.planeGeo.dispose();
      res.rippleGeo.dispose();
      res.planeMat.dispose();
      res.rippleMat.dispose();
    };
  }, [res]);

  useFrame(({ clock }) => {
    const setup = setupRef?.current ?? defaultSetupRef.current;
    const t = timeRef ? timeRef() : clock.elapsedTime;
    const drawnLambda = wavelengthToDrawnLambda(setup.wavelengthNm);
    const halfSpan = separationToHalfSpan(setup.slitSeparationUm);
    const { planeMat, rippleMat } = resRef.current;

    wavelengthToRgb(setup.wavelengthNm, tmpRgb);

    const pUni = planeMat.uniforms;
    if (pUni.uTime) pUni.uTime.value = t;
    if (pUni.uLambda) pUni.uLambda.value = drawnLambda;
    if (pUni.uImagined) pUni.uImagined.value = setup.imaginedBlend;
    setRgbUniform(planeMat, 'uColor', tmpRgb[0], tmpRgb[1], tmpRgb[2]);

    const rUni = rippleMat.uniforms;
    if (rUni.uTime) rUni.uTime.value = t;
    if (rUni.uLambda) rUni.uLambda.value = drawnLambda;
    if (rUni.uHalfSpan) rUni.uHalfSpan.value = halfSpan;
    if (rUni.uLeftOpen) rUni.uLeftOpen.value = setup.leftOpenness;
    if (rUni.uRightOpen) rUni.uRightOpen.value = setup.rightOpenness;
    if (rUni.uImagined) rUni.uImagined.value = setup.imaginedBlend;
    setRgbUniform(rippleMat, 'uColor', tmpRgb[0], tmpRgb[1], tmpRgb[2]);

    const fill = fillLightRef.current;
    if (fill) {
      tmpColor.setRGB(tmpRgb[0], tmpRgb[1], tmpRgb[2]);
      fill.color.copy(tmpColor);
      const openness = (setup.leftOpenness + setup.rightOpenness) * 0.5;
      fill.intensity = 0.65 * openness;
    }
  });

  const planeCenterX = (SOURCE_X + SLIT_X) * 0.5;
  const rippleCenterX = (SLIT_X + SCREEN_X) * 0.5;

  return (
    <group name="young-wave-field">
      {/* Collimated incoming plane wavefronts from lamp to slit plate */}
      <mesh
        geometry={res.planeGeo}
        material={res.planeMat}
        position={[planeCenterX, WAVE_FIELD_Y + 0.015, 0]}
        rotation={[-Math.PI * 0.5, 0, 0]}
        renderOrder={4}
      />

      {/* Coherent circular interference ripple field with subtle 3D crest relief */}
      <mesh
        geometry={res.rippleGeo}
        material={res.rippleMat}
        position={[rippleCenterX, WAVE_FIELD_Y, 0]}
        rotation={[-Math.PI * 0.5, 0, 0]}
        renderOrder={5}
      />

      {/* Gentle spectral fill light over the slate bed for realistic brass reflections */}
      <pointLight
        ref={fillLightRef}
        position={[rippleCenterX - 0.5, WAVE_FIELD_Y + 0.62, 0]}
        distance={6.8}
        decay={2}
        castShadow={false}
        intensity={0.65}
      />
    </group>
  );
}
