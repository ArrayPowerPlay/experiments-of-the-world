/**
 * Young double-slit miniature for the home page: reuses the real OpticalBench, LightSource,
 * SlitPlate, WaveField, PatternScreen, and optional BenchLife at the static start state
 * (550 nm green light, 200 µm slit separation, both slits open, real wave mode).
 * Shifts the bench up by `-TABLE_Y` so its brass levelling feet rest cleanly on the home table at y = 0.
 * Never reads or mutates any lesson store, and never mounts BenchLights, so the row's shared sun,
 * environment map, and other miniatures stay untouched.
 */
import { useFrame } from '@react-three/fiber';
import { useCallback, useRef } from 'react';
import { SEPARATION_RANGE_UM, TABLE_Y, WAVELENGTH_RANGE_NM } from '../../../experiments/young/layout';
import { BenchLife, OpticalBench } from '../../../experiments/young/scene/bench';
import { LightSource, SlitPlate } from '../../../experiments/young/scene/slits';
import { PatternScreen, WaveField } from '../../../experiments/young/scene/waves';
import type { ShownYoungSetup } from '../../../experiments/young/types';

/** Vertical lift placing the bench brass feet flush on the home page wooden table (y = 0). */
const LIFT_Y = -TABLE_Y;

/** Advances the local wave clock only while this miniature is the active centre stop. */
function WaveLife({ timeRef, live }: { timeRef: { current: number }; live: boolean }) {
  useFrame((_, deltaS) => {
    if (!live) return;
    timeRef.current += Math.min(0.1, deltaS);
  });
  return null;
}

/**
 * Young double-slit diorama in its start state: 550 nm green light passing through two open slits
 * (200 µm apart) to form live interference ripples and bright/dark fringes on the parchment screen.
 */
export function YoungMini({ live }: { live: boolean }) {
  const setupRef = useRef<ShownYoungSetup>({
    wavelengthNm: WAVELENGTH_RANGE_NM.start,
    slitSeparationUm: SEPARATION_RANGE_UM.start,
    leftOpenness: 1,
    rightOpenness: 1,
    imaginedBlend: 0,
  });
  const timeRef = useRef(0);
  const readTime = useCallback(() => timeRef.current, []);

  return (
    <group name="young-mini" position={[0, LIFT_Y, 0]}>
      <OpticalBench />
      <LightSource setupRef={setupRef} />
      <SlitPlate setupRef={setupRef} />
      <WaveField setupRef={setupRef} timeRef={readTime} />
      <PatternScreen setupRef={setupRef} timeRef={readTime} />
      <WaveLife timeRef={timeRef} live={live} />
      {live && <BenchLife />}
    </group>
  );
}
