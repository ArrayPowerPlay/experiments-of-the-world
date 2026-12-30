/**
 * The complete Rutherford gold-foil scene: composes the Edwardian Manchester dark brass-and-walnut
 * laboratory, circular slate apparatus plate with engraved degree ring, lead alpha source,
 * brass collimator, gleaming gold leaf, curved ZnS scintillation ring screen, magnified inside-the-atom
 * lens view, camera rig, pointer hands, and accessible keyboard controls.
 */
import { useCallback, useSyncExternalStore } from 'react';
import { LabCanvas } from '../../../lab/LabCanvas';
import { Table } from '../../../scene/table/Table';
import { TABLE_Y } from '../layout';
import { rutherfordStore, useRutherford } from '../state/rutherfordStore';
import { AlphaSource, Collimator, DetectorScreen, GoldFoil } from './apparatus';
import { AtomicView, ParticleBeams } from './atom';
import { CameraRig } from './camera/CameraRig';
import { HandControls } from './hands/HandControls';
import { HandPointer } from './hands/HandPointer';
import { hands, setupRef } from './hands/hands';
import { LabBench, LabLife, LabLights } from './lab';
import { installTestHandle } from './testHandle';

/** Subscribes only to hover/focus target changes so apparatus parts never re-render per frame. */
function ApparatusWithHover() {
  const hovered = useSyncExternalStore(hands.subscribeHover, hands.getHovered, hands.getHovered);
  const sourceHighlight = hovered === 'source' || hovered === 'aim' ? hovered : null;

  return (
    <>
      <AlphaSource setupRef={setupRef} highlight={sourceHighlight} />
      <Collimator setupRef={setupRef} highlight={hovered === 'aim'} />
      <GoldFoil setupRef={setupRef} highlight={hovered === 'foil'} />
    </>
  );
}

/** Subscribes only to `tracks` changes so `AtomicView` updates geometry on new shots, never per frame. */
function AtomicLensConnected() {
  const tracks = useRutherford((s) => s.tracks);
  return <AtomicView setupRef={setupRef} tracks={tracks} readTime={rutherfordStore.now} />;
}

/** Full-screen 3D canvas for Rutherford and the gold foil. */
export function RutherfordScene() {
  const getFlashes = useCallback(() => rutherfordStore.getState().flashes, []);
  const getTracks = useCallback(() => rutherfordStore.getState().tracks, []);

  return (
    <>
      <LabCanvas
        advance={rutherfordStore.advance}
        afterTick={hands.step}
        installHandle={installTestHandle}
      >
        <LabLights />
        <Table topY={TABLE_Y} />
        <LabBench />
        <LabLife />
        <ApparatusWithHover />
        <DetectorScreen getFlashes={getFlashes} readTime={rutherfordStore.now} />
        <ParticleBeams setupRef={setupRef} getTracks={getTracks} readTime={rutherfordStore.now} />
        <AtomicLensConnected />
        <HandPointer />
        <CameraRig />
      </LabCanvas>
      <HandControls />
    </>
  );
}
