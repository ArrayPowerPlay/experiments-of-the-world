/**
 * Moody warm Victorian-Edwardian lighting for the Rutherford gold-foil laboratory:
 * - Warm brass desk-lamp key directional light with tight fitted soft shadows (smooth 3x3 PCF).
 * - Cool slate ambient hemisphere fill balanced by warm walnut bounce (never pitch black).
 * - Soft side fill and warm back rim so lead, brass, and beaten gold foil gleam clearly.
 * - Built-in `<Environment>` with `<Lightformer>` panels (zero external HDR files).
 */
import { Environment, Lightformer } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { useLayoutEffect, useMemo } from 'react';
import { PCFShadowMap } from 'three';
import { TONE } from '../../../../scene/look';
import { SHADOW, fitShadowFrustum } from '../../../../scene/shadowFit';
import { installSmoothShadows } from '../../../../scene/smoothShadows';
import { LAB_LAYOUT } from './labLayout';

installSmoothShadows();

/** Tight bounding cylinder around the circular slate plate, detector ring, and source pillar. */
const LAB_CYLINDER = { radius: 5.8, bottom: -0.6, top: 3.4 } as const;

/** Configures ACES tone mapping and smooth PCF shadows on the WebGL renderer. */
function LabRendererLook() {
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

/** Edwardian Manchester laboratory lights, backdrop fog, and procedural reflections. */
export function LabLights() {
  const mapSize = useThree((s) => (s.size.width < SHADOW.smallScreenPx ? SHADOW.mapSize.small : SHADOW.mapSize.large));
  const frustum = useMemo(
    () => fitShadowFrustum(LAB_LAYOUT.backdrop.keyPos, LAB_CYLINDER, 0.5),
    [],
  );
  const B = LAB_LAYOUT.backdrop;

  return (
    <>
      <LabRendererLook />
      <color attach="background" args={[B.background]} />
      <fog attach="fog" args={[B.fogColor, B.fogNear, B.fogFar]} />

      <hemisphereLight
        color={B.hemiSkyColor}
        groundColor={B.hemiGroundColor}
        intensity={B.hemiIntensity}
      />

      <directionalLight
        key={mapSize}
        castShadow
        position={B.keyPos}
        color={B.keyColor}
        intensity={B.keyIntensity}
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

      <directionalLight
        position={B.fillPos}
        color={B.fillColor}
        intensity={B.fillIntensity}
      />

      <directionalLight
        position={B.rimPos}
        color={B.rimColor}
        intensity={B.rimIntensity}
      />

      <Environment frames={1} resolution={256} environmentIntensity={B.environmentIntensity}>
        <Lightformer
          form="circle"
          color="#ffe1b0"
          intensity={10}
          scale={6}
          position={[-10, 10, 8]}
          target={[0, 1.2, 0]}
        />
        <Lightformer
          form="rect"
          color="#9cb4cc"
          intensity={2.0}
          scale={[16, 8]}
          position={[9, 7, 10]}
          target={[0, 1.2, 0]}
        />
        <Lightformer
          form="circle"
          color="#f7c87e"
          intensity={4.5}
          scale={5}
          position={[0, 8, -9]}
          target={[0, 1.2, 0]}
        />
        <Lightformer
          form="rect"
          color="#6b4a30"
          intensity={1.5}
          scale={[20, 12]}
          position={[0, -5, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        />
      </Environment>
    </>
  );
}
