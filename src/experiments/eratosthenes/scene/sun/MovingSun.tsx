/**
 * The light of the scene: the one sun that casts shadows and turns with `view.sunAngleDeg`, the shared sky light, and a weak warm
 * light from the front so that the cut through the ground is not black.
 * The shadow camera keeps z as its "up" and never changes its size, so the shadow map cannot turn over when the sun stands overhead.
 */
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { DirectionalLight, OrthographicCamera } from 'three';
import { LIGHT } from '../../../../scene/look';
import { SHADOW } from '../../../../scene/shadowFit';
import { SkyLight } from '../../../../scene/SkyLight';
import { SKY_GLOW, sunDirection } from '../../layout';
import { view } from '../hands/hands';
import { useMoved } from './useMoved';

/** Middle of everything that casts or takes a shadow, and the distance of the light from it. */
const MIDDLE = { x: -3, y: -1, z: -0.6 } as const;
const DISTANCE = 26;
/** Half sizes of the space with shadows, seen from the sun: along the noon line and across it. The third city lies inside. */
const HALF = { along: 13, across: 3.6 } as const;
/** The weak front light: 12 degrees above the horizontal. */
const FRONT = { position: [1, 4.2, 20], intensity: 1.1 } as const;

/** Builds the light with its fixed shadow space. */
function createSun(mapSize: number): DirectionalLight {
  const light = new DirectionalLight(LIGHT.sunColor, LIGHT.sunIntensity);
  light.target.position.set(MIDDLE.x, MIDDLE.y, MIDDLE.z);
  light.castShadow = true;
  light.shadow.camera = new OrthographicCamera(-HALF.along, HALF.along, HALF.across, -HALF.across, 1, 2 * DISTANCE);
  light.shadow.camera.up.set(0, 0, 1);
  light.shadow.mapSize.set(mapSize, mapSize / 2);
  light.shadow.radius = SHADOW.radius;
  light.shadow.bias = SHADOW.bias;
  light.shadow.normalBias = SHADOW.normalBias;
  return light;
}

/** All lights of the scene. */
export function MovingSun() {
  const mapSize = useThree((state) => (state.size.width < SHADOW.smallScreenPx ? SHADOW.mapSize.small : SHADOW.mapSize.large));
  const sun = useMemo(() => createSun(mapSize), [mapSize]);
  const shown = useRef<DirectionalLight>(null);
  useEffect(() => () => sun.dispose(), [sun]);
  const moved = useMoved();
  useFrame(() => {
    if (!moved()) return;
    const [x, y, z] = sunDirection(view.sunAngleDeg);
    shown.current?.position.set(MIDDLE.x + x * DISTANCE, MIDDLE.y + y * DISTANCE, MIDDLE.z + z * DISTANCE);
  });
  return (
    <>
      <SkyLight sun={SKY_GLOW} />
      <primitive ref={shown} object={sun} dispose={null} />
      <primitive object={sun.target} dispose={null} />
      <directionalLight position={FRONT.position} color={LIGHT.sunColor} intensity={FRONT.intensity} />
    </>
  );
}
