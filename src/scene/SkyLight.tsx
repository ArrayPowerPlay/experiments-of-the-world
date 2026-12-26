/**
 * The light every scene shares apart from the sun itself: tone mapping, shadow type, a cool soft fill from the sky, and
 * reflections of the painted surroundings for metal and polished wood. All values come from look.ts.
 * Scenes with a fixed sun use Lights.tsx; scenes that bring their own sun use this.
 */
import { Environment, Lightformer } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { useLayoutEffect, type RefObject } from 'react';
import { PCFShadowMap, type HemisphereLight } from 'three';
import { SkyDome } from './SkyDome';
import { LIGHT, TONE } from './look';
import type { PlaceLightLook } from './placeLights';
import { installSmoothShadows } from './smoothShadows';

// Before any material is compiled.
installSmoothShadows();

export interface SkyLightProps {
  /** Where the sun stands, for the glow in the reflected sky. */
  sun: readonly [number, number, number];
  /** Optional per-place light mood; defaults to `LIGHT` from look.ts. */
  look?: PlaceLightLook;
  /** Optional ref to drive hemisphere light colour/intensity per frame during transitions. */
  hemiRef?: RefObject<HemisphereLight | null>;
}

/** Applies tone mapping and shadow type to the renderer. */
function RendererLook() {
  const get = useThree((state) => state.get);
  useLayoutEffect(() => {
    const { gl } = get();
    gl.toneMapping = TONE.mapping;
    gl.toneMappingExposure = TONE.exposure;
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = PCFShadowMap;
  }, [get]);
  return null;
}

/** Sky light and reflections. */
export function SkyLight({ sun, look = LIGHT, hemiRef }: SkyLightProps) {
  return (
    <>
      <RendererLook />
      <hemisphereLight ref={hemiRef} color={look.skyColor} groundColor={look.bounceColor} intensity={look.skyIntensity} />
      <Environment frames={1} resolution={256} environmentIntensity={look.environmentIntensity}>
        <SkyDome sun={sun} reflectionOnly />
        {/* The sun as a soft window, so polished edges get a warm highlight; and a cool one opposite for the shadow side. */}
        <Lightformer form="circle" color={look.sunColor} intensity={9} scale={5} position={[9, 12, 8]} target={[0, 0, 0]} />
        <Lightformer form="rect" color={look.skyColor} intensity={1.6} scale={[12, 5]} position={[-12, 7, -3]} target={[0, 0, 0]} />
      </Environment>
    </>
  );
}
