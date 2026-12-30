/**
 * The complete Newton prism scene: composes the 1666 dark room, both glass prisms and aperture
 * board, the incoming sunbeam, colour fan, wall band and dust on the shared LabCanvas, plus
 * the camera rig, hands, gentle hover highlights, and accessible keyboard controls.
 */
import { LabCanvas } from '../../../lab/LabCanvas';
import { Table } from '../../../scene/table/Table';
import { TABLE_Y } from '../layout';
import { newtonStore } from '../state/newtonStore';
import { BeamDust, ColourFan, SunBeam, WallBand } from './beam';
import { CameraRig } from './camera/CameraRig';
import { HandControls } from './hands/HandControls';
import { HandHighlight } from './hands/HandHighlight';
import { HandPointer } from './hands/HandPointer';
import { hands } from './hands/hands';
import { FirstPrism, HoleBoard, SecondPrism } from './prism';
import { Room } from './room/Room';
import { RoomLife } from './room/RoomLife';
import { RoomLights } from './room/RoomLights';
import { installTestHandle } from './testHandle';

/** Full-screen canvas for Newton and the prism. Hands step before every frame render. */
export function NewtonScene() {
  return (
    <>
      <LabCanvas advance={newtonStore.advance} afterTick={hands.step} installHandle={installTestHandle}>
        <RoomLights />
        <Table topY={TABLE_Y} />
        <Room />
        <RoomLife />
        <FirstPrism />
        <HoleBoard />
        <SecondPrism />
        <SunBeam />
        <ColourFan />
        <WallBand />
        <BeamDust />
        <HandHighlight />
        <HandPointer />
        <CameraRig />
      </LabCanvas>
      <HandControls />
    </>
  );
}
