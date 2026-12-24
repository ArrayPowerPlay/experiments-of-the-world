/** The complete Galileo scene: one Canvas with all parts, and the single place that moves the lab clock. */
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Suspense, useEffect, useSyncExternalStore } from 'react';
import { Lights } from '../../../scene/Lights';
import { TONE } from '../../../scene/look';
import { lessonStore } from '../lesson/lessonStore';
import { labStore } from '../state/labStore';
import { CameraRig } from './camera/CameraRig';
import { FallEffects } from './fall/FallEffects';
import { Backdrop } from './ground/Backdrop';
import { Ground } from './ground/Ground';
import { ImaginedWorld } from './imagined/ImaginedWorld';
import { Life } from './life/Life';
import { Bodies } from './rig/Bodies';
import { Rig } from './rig/Rig';
import { RigControls } from './rig/RigControls';
import { hands, updateRig } from './rig/rigCore';
import { installTestHandle, isClockFrozen } from './rig/testHandle';
import { WarmUp } from './rig/WarmUp';
import { Tower } from './tower/Tower';

/** Runs before every other frame callback (negative priority keeps automatic rendering on). */
const CLOCK_PRIORITY = -100;
/** Sharpness limits: never blurry, and never more pixels than a phone or laptop can fill at 60 frames per second. */
const DPR: [number, number] = [1, 1.75];

/** Advances the lab clock once per frame, then the rig, so that everybody else reads finished values. */
function LabClock() {
  const get = useThree((state) => state.get);
  useEffect(() => installTestHandle(get), [get]);
  useEffect(() => lessonStore.setRigMover((heightM) => hands.moveBeamTo(heightM)), []);
  useFrame((_, delta) => {
    if (!isClockFrozen()) labStore.advance(delta);
    updateRig(delta);
  }, CLOCK_PRIORITY);
  return null;
}

/** Tells React when the browser tab is hidden or shown again. */
function onVisibility(listener: () => void): () => void {
  document.addEventListener('visibilitychange', listener);
  return () => document.removeEventListener('visibilitychange', listener);
}

/** Full-size canvas with the diorama, and the keyboard controls that belong to it. */
export function GalileoScene() {
  const isHidden = useSyncExternalStore(onVisibility, () => document.hidden);
  return (
    <>
      <Canvas
        shadows
        dpr={DPR}
        frameloop={isHidden ? 'never' : 'always'}
        gl={{ antialias: true, powerPreference: 'high-performance', toneMapping: TONE.mapping, toneMappingExposure: TONE.exposure }}
        camera={{ position: [3, 9, 26], fov: 38, near: 0.5, far: 220 }}
        aria-hidden="true"
      >
        <Suspense fallback={null}>
          <LabClock />
          <Lights />
          <Backdrop />
          <Ground />
          <Tower />
          <Life />
          <Rig />
          <Bodies />
          <FallEffects />
          <ImaginedWorld />
          <CameraRig />
          <WarmUp />
        </Suspense>
      </Canvas>
      <RigControls />
    </>
  );
}
