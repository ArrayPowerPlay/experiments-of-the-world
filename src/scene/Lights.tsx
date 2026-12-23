/**
 * Light of a scene: a low warm sun with shadows, a cool soft fill from the sky, and reflections of the painted
 * surroundings for metal and polished wood. Also applies the shared tone mapping. All values come from look.ts.
 */
import { Environment, Lightformer } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { useLayoutEffect, useMemo } from 'react';
import { PCFShadowMap } from 'three';
import { BASE_RADIUS, SUN_POSITION, TABLE_Y, TOWER } from '../experiments/galileo/layout';
import { SkyDome } from './SkyDome';
import { LIGHT, TONE } from './look';
import { fitShadowFrustum } from './shadowFit';
import { installSmoothShadows } from './smoothShadows';

// Before any material is compiled.
installSmoothShadows();

/** The sun light stands this many times farther away than SUN_POSITION, so the tower is never behind it. */
const SUN_DISTANCE_FACTOR = 2.4;
/** Everything that casts a shadow lies in this cylinder; the extra radius leaves room for the soft edge. */
const SHADOW_SCENE = { radius: BASE_RADIUS + 0.2, bottom: TABLE_Y, top: TOWER.height + 1.6 };
/** Shadow map width in pixels: large screens, then small ones (phones). */
const SHADOW_MAP_SIZE = { large: 4096, small: 2048 };
/**
 * How far a surface is pushed out before its shadow is looked up, in scene units. Must stay tiny: at 0.02 and more a bright
 * crescent opens under small resting objects and they seem to float.
 */
const SHADOW_NORMAL_BIAS = 0.003;
/** Canvas width in CSS pixels below which the small shadow map is used. */
const SMALL_SCREEN = 700;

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

/** Warm late-afternoon sun, sky light, reflections and shadows. */
export function Lights() {
  const mapSize = useThree((s) => (s.size.width < SMALL_SCREEN ? SHADOW_MAP_SIZE.small : SHADOW_MAP_SIZE.large));
  const { sun, frustum } = useMemo(() => {
    const [x, y, z] = SUN_POSITION;
    const position = [x * SUN_DISTANCE_FACTOR, y * SUN_DISTANCE_FACTOR, z * SUN_DISTANCE_FACTOR] as const;
    return { sun: position, frustum: fitShadowFrustum(position, SHADOW_SCENE) };
  }, []);

  return (
    <>
      <RendererLook />
      <directionalLight
        key={mapSize}
        castShadow
        position={sun}
        color={LIGHT.sunColor}
        intensity={LIGHT.sunIntensity}
        shadow-mapSize={[mapSize, mapSize]}
        shadow-radius={2.2}
        shadow-bias={-0.0002}
        shadow-normalBias={SHADOW_NORMAL_BIAS}
      >
        <orthographicCamera
          attach="shadow-camera"
          args={[frustum.left, frustum.right, frustum.top, frustum.bottom, frustum.near, frustum.far]}
        />
      </directionalLight>
      <hemisphereLight color={LIGHT.skyColor} groundColor={LIGHT.bounceColor} intensity={LIGHT.skyIntensity} />
      <Environment frames={1} resolution={256} environmentIntensity={LIGHT.environmentIntensity}>
        <SkyDome sun={SUN_POSITION} reflectionOnly />
        {/* The sun as a soft window, so polished edges get a warm highlight; and a cool one opposite for the shadow side. */}
        <Lightformer form="circle" color={LIGHT.sunColor} intensity={9} scale={5} position={[9, 12, 8]} target={[0, 0, 0]} />
        <Lightformer form="rect" color={LIGHT.skyColor} intensity={1.6} scale={[12, 5]} position={[-12, 7, -3]} target={[0, 0, 0]} />
      </Environment>
    </>
  );
}
