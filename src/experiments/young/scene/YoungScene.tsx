/**
 * The complete Young double-slit scene: composes the warm workshop optical bench, lantern,
 * adjustable slit plate with shutters and micrometer knob, live interference ripple field,
 * upright parchment viewing screen, camera rig, pointer hands, and accessible keyboard controls.
 */
import { useSyncExternalStore } from 'react';
import { LabCanvas } from '../../../lab/LabCanvas';
import { Table } from '../../../scene/table/Table';
import { TABLE_Y } from '../layout';
import { youngStore } from '../state/youngStore';
import { BenchLife, BenchLights, OpticalBench } from './bench';
import { CameraRig } from './camera/CameraRig';
import { HandControls } from './hands/HandControls';
import { HandPointer } from './hands/HandPointer';
import { hands, setupRef } from './hands/hands';
import { LightSource, SlitPlate } from './slits';
import { installTestHandle } from './testHandle';
import { PatternScreen, WaveField } from './waves';

/** Subscribes only to hover/focus target changes so `SlitPlate` never re-renders per frame. */
function SlitPlateWithHover() {
  const hovered = useSyncExternalStore(hands.subscribeHover, hands.getHovered, hands.getHovered);
  return <SlitPlate setupRef={setupRef} hovered={hovered} />;
}

/** Full-screen 3D canvas for Young and the two slits. */
export function YoungScene() {
  return (
    <>
      <LabCanvas
        advance={youngStore.advance}
        afterTick={hands.step}
        installHandle={installTestHandle}
      >
        <BenchLights />
        <Table topY={TABLE_Y} />
        <OpticalBench />
        <BenchLife />
        <LightSource setupRef={setupRef} />
        <SlitPlateWithHover />
        <WaveField setupRef={setupRef} timeRef={youngStore.now} />
        <PatternScreen setupRef={setupRef} />
        <HandPointer />
        <CameraRig />
      </LabCanvas>
      <HandControls />
    </>
  );
}
