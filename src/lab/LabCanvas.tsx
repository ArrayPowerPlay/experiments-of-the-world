/**
 * The canvas every experiment is drawn on, and the single place that moves the lab clock: renderer settings, sharpness,
 * rest while the browser tab is hidden, and one clock component that runs before everybody else.
 */
import { Canvas, useFrame, useThree, type RootState } from '@react-three/fiber';
import { Suspense, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react';
import { reportSceneFrame } from '../page/handover';
import { TONE } from '../scene/look';
import { createSharpness } from './sharpness';
import { countFrame } from './testHandle';

/** Runs before every other frame callback (negative priority keeps automatic rendering on). */
const CLOCK_PRIORITY = -100;
/** Sharpness limits: never blurry, and never more pixels than a phone or laptop can fill at 60 frames per second. */
const DPR: [number, number] = [1, 1.75];

interface LabClockProps {
  /** Moves the lab clock by one real frame. Not called while a test holds the clock. */
  advance: (realDeltaS: number) => void;
  /** Runs right after the clock, in every frame: for state that everybody else reads. */
  afterTick?: (realDeltaS: number) => void;
  /** Installs the test handle of the experiment; returns the function that removes it. Pass a constant function. */
  installHandle: (get: () => RootState) => () => void;
}

export interface LabCanvasProps extends LabClockProps {
  children: ReactNode;
}

/** Advances the lab clock once per frame, so that everybody else reads finished values. */
function LabClock({ advance, afterTick, installHandle }: LabClockProps) {
  const get = useThree((state) => state.get);
  useEffect(() => installHandle(get), [get, installHandle]);
  useFrame(({ gl }, delta) => {
    if (!countFrame()) advance(delta);
    afterTick?.(delta);
    reportSceneFrame(gl.domElement);
  }, CLOCK_PRIORITY);
  return null;
}

/** Makes the picture a little less sharp on a device that cannot keep up. Draws nothing. */
function SlowDeviceHelp({ onSoften }: { onSoften: (dpr: number) => void }) {
  const get = useThree((state) => state.get);
  const sharpness = useMemo(() => createSharpness(get().viewport.dpr), [get]);
  useFrame((_, delta) => {
    const next = sharpness.frame(delta);
    if (next !== null) onSoften(next);
  });
  return null;
}

/** Tells React when the browser tab is hidden or shown again. */
function onVisibility(listener: () => void): () => void {
  document.addEventListener('visibilitychange', listener);
  return () => document.removeEventListener('visibilitychange', listener);
}

/** Full-size canvas with the clock and the parts of one scene. The camera belongs to the scene's own rig. */
export function LabCanvas({ children, ...clock }: LabCanvasProps) {
  const isHidden = useSyncExternalStore(onVisibility, () => document.hidden);
  // Kept here, because the canvas goes back to the value given to it whenever it is rendered again.
  const [dpr, setDpr] = useState<number | [number, number]>(DPR);
  return (
    <Canvas
      shadows
      dpr={dpr}
      frameloop={isHidden ? 'never' : 'always'}
      gl={{ antialias: true, powerPreference: 'high-performance', toneMapping: TONE.mapping, toneMappingExposure: TONE.exposure }}
      camera={{ position: [3, 9, 26], fov: 38, near: 0.5, far: 220 }}
      aria-hidden="true"
    >
      <Suspense fallback={null}>
        <LabClock {...clock} />
        <SlowDeviceHelp onSoften={setDpr} />
        {children}
      </Suspense>
    </Canvas>
  );
}
