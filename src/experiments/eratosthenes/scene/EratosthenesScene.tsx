/** The complete Eratosthenes scene: all parts on the shared canvas, the hands on them, and the keyboard controls beside it. */
import { LabCanvas } from '../../../lab/LabCanvas';
import { Table } from '../../../scene/table/Table';
import { TABLE_Y } from '../layout';
import { eraStore } from '../state/labStore';
import { CameraRig } from './camera/CameraRig';
import { HandControls } from './hands/HandControls';
import { HandPointer } from './hands/HandPointer';
import { hands } from './hands/hands';
import { Alexandria } from './land/Alexandria';
import { Backdrop } from './land/Backdrop';
import { EarthCurve } from './land/EarthCurve';
import { Land } from './land/Land';
import { Life } from './land/Life';
import { RealEarthSign } from './land/RealEarthSign';
import { Syene } from './land/Syene';
import { ThirdCity } from './land/ThirdCity';
import { Well } from './land/Well';
import { ScreenBridge } from './ScreenBridge';
import { EarthDisc } from './stage/EarthDisc';
import { FlatWorld } from './stage/FlatWorld';
import { AngleWedges } from './sun/AngleWedges';
import { MovingSun } from './sun/MovingSun';
import { Rays } from './sun/Rays';
import { Sticks } from './sun/Sticks';
import { SunArc } from './sun/SunArc';
import { SunBall } from './sun/SunBall';
import { installTestHandle } from './testHandle';

/** Full-size canvas with the diorama. The hands move first in every frame, so all parts read the same finished moment. */
export function EratosthenesScene() {
  return (
    <>
      <LabCanvas advance={eraStore.advance} afterTick={hands.step} installHandle={installTestHandle}>
        <MovingSun />
        <Backdrop />
        <Table topY={TABLE_Y} />
        <Land />
        <Well />
        <Alexandria />
        <Syene />
        <ThirdCity />
        <EarthCurve />
        <RealEarthSign />
        <Life />
        <Sticks />
        <SunArc />
        <SunBall />
        <Rays />
        <AngleWedges />
        <EarthDisc />
        <FlatWorld />
        <HandPointer />
        <CameraRig />
        <ScreenBridge />
      </LabCanvas>
      <HandControls />
    </>
  );
}
