/** The sun of the row with its gliding shadow box, the shared sky light, and the weak front light of the Egyptian scene. */
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { DirectionalLight, Object3D, OrthographicCamera } from 'three';
import { SUN_POSITION } from '../../../experiments/galileo/layout';
import { LIGHT } from '../../../scene/look';
import { SHADOW } from '../../../scene/shadowFit';
import { SkyLight } from '../../../scene/SkyLight';
import { placeSun } from './rowLight';
import { useSession } from './session';

/** The front light of the Eratosthenes scene (its MovingSun): direction and strength. */
const FRONT = { offset: [1, 4.2, 20], intensity: 1.1 } as const;

/** Builds the sun. */
function createSun(mapSize: number): DirectionalLight {
  const sun = new DirectionalLight(LIGHT.sunColor, LIGHT.sunIntensity);
  sun.castShadow = true;
  sun.shadow.camera = new OrthographicCamera();
  sun.shadow.camera.up.set(0, 0, 1);
  sun.shadow.mapSize.set(mapSize, mapSize);
  sun.shadow.bias = SHADOW.bias;
  sun.shadow.normalBias = SHADOW.normalBias;
  return sun;
}

/** All lights of the home page. */
export function RowLight() {
  const session = useSession();
  const mapSize = useThree((state) => (state.size.width < SHADOW.smallScreenPx ? SHADOW.mapSize.small : SHADOW.mapSize.large));
  const sun = useMemo(() => createSun(mapSize), [mapSize]);
  const front = useRef<DirectionalLight>(null);
  const frontTarget = useMemo(() => new Object3D(), []);
  useEffect(() => () => sun.dispose(), [sun]);

  useFrame(() => {
    placeSun(sun, session.light);
    if (front.current) front.current.intensity = FRONT.intensity * session.light.front;
  }, -40);

  return (
    <>
      <SkyLight sun={SUN_POSITION} />
      <primitive object={sun} dispose={null} />
      <primitive object={sun.target} dispose={null} />
      {/* Its light is parallel, so it needs no place in the row. It stays on at strength 0: another number of lights would rebuild all materials. */}
      <primitive object={frontTarget} dispose={null} />
      <directionalLight ref={front} position={FRONT.offset} target={frontTarget} color={LIGHT.sunColor} intensity={0} />
    </>
  );
}
