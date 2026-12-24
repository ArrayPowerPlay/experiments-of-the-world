/** The complete Galileo scene: all parts on the shared canvas, and what the lab clock moves in it. */
import { useEffect } from 'react';
import { LabCanvas } from '../../../lab/LabCanvas';
import { Lights } from '../../../scene/Lights';
import { SHADOW_SCENE, SUN_POSITION } from '../layout';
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
import { installTestHandle } from './rig/testHandle';
import { WarmUp } from './rig/WarmUp';
import { Tower } from './tower/Tower';
import { releaseSharedMaterials } from './objects/library';

/** Lets the story move the beam with the same inertia as a hand does. Draws nothing. */
function StoryMovesBeam() {
  useEffect(() => lessonStore.setRigMover((heightM) => hands.moveBeamTo(heightM)), []);
  return null;
}

/** Full-size canvas with the diorama, and the keyboard controls that belong to it. */
export function GalileoScene() {
  useEffect(() => () => releaseSharedMaterials(), []);
  return (
    <>
      <LabCanvas advance={labStore.advance} afterTick={updateRig} installHandle={installTestHandle}>
        <StoryMovesBeam />
        <Lights sun={SUN_POSITION} shadowScene={SHADOW_SCENE} />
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
      </LabCanvas>
      <RigControls />
    </>
  );
}
