/**
 * Light of a scene with a fixed sun: a low warm sun with shadows, plus the shared sky light and reflections.
 * It knows no experiment: the scene says where its sun stands and which space its shadows need. All other values come from look.ts.
 */
import { useThree } from '@react-three/fiber';
import { useMemo } from 'react';
import { SkyLight } from './SkyLight';
import { LIGHT } from './look';
import { SHADOW, fitShadowFrustum, type SceneCylinder } from './shadowFit';

/** The sun light stands this many times farther away than `sun`, so a tall building is never behind it. */
const SUN_DISTANCE_FACTOR = 2.4;

export interface LightsProps {
  /** Position of the sun, shining towards the origin. Pass a constant: a new array works everything out again. */
  sun: readonly [number, number, number];
  /** Everything that casts a shadow lies in this cylinder, with a little room for the soft edge. Pass a constant too. */
  shadowScene: SceneCylinder;
}

/** Warm late-afternoon sun, sky light, reflections and shadows. */
export function Lights({ sun, shadowScene }: LightsProps) {
  const mapSize = useThree((s) => (s.size.width < SHADOW.smallScreenPx ? SHADOW.mapSize.small : SHADOW.mapSize.large));
  const { position, frustum } = useMemo(() => {
    const [x, y, z] = sun;
    const far = [x * SUN_DISTANCE_FACTOR, y * SUN_DISTANCE_FACTOR, z * SUN_DISTANCE_FACTOR] as const;
    return { position: far, frustum: fitShadowFrustum(far, shadowScene) };
  }, [sun, shadowScene]);

  return (
    <>
      <SkyLight sun={sun} />
      <directionalLight
        key={mapSize}
        castShadow
        position={position}
        color={LIGHT.sunColor}
        intensity={LIGHT.sunIntensity}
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
    </>
  );
}
