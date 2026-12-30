/**
 * Dimmed warm workshop lighting for the Young 1801 optical bench diorama:
 * - One warm low key directional light casting crisp soft shadows (fitted frustum + smooth 3x3 filter).
 * - Cool sky / warm walnut hemisphere fill so shadows keep rich readable detail.
 * - Soft side fill and rear rim light to separate oiled walnut and brass rails from the dark workshop backdrop.
 * - Built-in `<Environment>` with `<Lightformer>` panels (no external HDR) so brass and wood gleam authentically.
 */
import { Environment, Lightformer } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { useLayoutEffect, useMemo } from 'react';
import { PCFShadowMap } from 'three';
import { TONE } from '../../../../scene/look';
import { SHADOW, fitShadowFrustum } from '../../../../scene/shadowFit';
import { installSmoothShadows } from '../../../../scene/smoothShadows';
import { BENCH_LAYOUT } from './benchLayout';

// Replace random shadow sampling with the smooth fixed 3x3 grid before materials compile.
installSmoothShadows();

/** Tight bounding cylinder around the optical bench plinth, slit frame, and viewing screen. */
const BENCH_CYLINDER = { radius: 6.8, bottom: -0.6, top: 3.6 } as const;

/** Applies the shared ACES tone mapping and PCF shadow setup to the WebGL renderer. */
function BenchRendererLook() {
  const get = useThree((s) => s.get);
  useLayoutEffect(() => {
    const { gl } = get();
    gl.toneMapping = TONE.mapping;
    gl.toneMappingExposure = TONE.exposure;
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = PCFShadowMap;
  }, [get]);
  return null;
}

/** Workshop lights, backdrop fog, and procedural reflections for the Young optical bench. */
export function BenchLights() {
  const mapSize = useThree((s) => (s.size.width < SHADOW.smallScreenPx ? SHADOW.mapSize.small : SHADOW.mapSize.large));
  const frustum = useMemo(
    () => fitShadowFrustum(BENCH_LAYOUT.backdrop.keySunPos, BENCH_CYLINDER, 0.5),
    [],
  );
  const B = BENCH_LAYOUT.backdrop;

  return (
    <>
      <BenchRendererLook />
      <color attach="background" args={[B.background]} />
      <fog attach="fog" args={[B.fogColor, B.fogNear, B.fogFar]} />

      {/* Cool upper window hint balanced by warm oiled-walnut bounce from the table. */}
      <hemisphereLight
        color={B.hemiSkyColor}
        groundColor={B.hemiGroundColor}
        intensity={B.hemiIntensity}
      />

      {/* Primary warm workshop key light casting tight, crisp soft shadows across the bench. */}
      <directionalLight
        key={mapSize}
        castShadow
        position={B.keySunPos}
        color={B.keySunColor}
        intensity={B.keySunIntensity}
        shadow-mapSize={[mapSize, mapSize]}
        shadow-radius={SHADOW.radius}
        shadow-bias={SHADOW.bias}
        shadow-normalBias={SHADOW.normalBias}
      >
        <orthographicCamera
          attach="shadow-camera"
          args={[frustum.left, frustum.right, frustum.top, frustum.bottom, frustum.near, frustum.far]}
        />
      </directionalLight>

      {/* Soft front-right fill keeping the engraved brass scale and walnut bevels legible without washing out fringes. */}
      <directionalLight
        position={B.fillPos}
        color={B.fillColor}
        intensity={B.fillIntensity}
      />

      {/* Subtle warm back rim separating the brass rails, slit frame, and lantern silhouette from the dim wall. */}
      <directionalLight
        position={B.rimPos}
        color={B.rimColor}
        intensity={B.rimIntensity}
      />

      {/* Built-in procedural reflections so machined brass, slate bevels, and oiled walnut read tactile. */}
      <Environment frames={1} resolution={256} environmentIntensity={B.environmentIntensity}>
        <Lightformer
          form="circle"
          color="#ffe3b5"
          intensity={9}
          scale={6}
          position={[-12, 10, 8]}
          target={[0, 1.2, 0]}
        />
        <Lightformer
          form="rect"
          color="#b8cbe0"
          intensity={1.6}
          scale={[16, 8]}
          position={[8, 7, 10]}
          target={[0, 1.2, 0]}
        />
        <Lightformer
          form="rect"
          color="#7c5636"
          intensity={1.4}
          scale={[20, 12]}
          position={[0, -5, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        />
      </Environment>
    </>
  );
}
