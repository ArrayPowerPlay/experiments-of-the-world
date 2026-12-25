/**
 * The last moment of the flight: draws the picture once more at the exact start view of the experiment, hands it to the curtain
 * that covers the change of pages, and opens the experiment's page. Must be the last part of the scene, so that all others
 * have finished this frame.
 */
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { captureScene } from '../../../page/handover';
import { navigate } from '../../../router/useRoute';
import { homeStore } from '../../homeStore';
import { useSession } from './session';

/** Opens the page when the camera has arrived. */
export function Arrival() {
  const session = useSession();
  const done = useRef(false);
  useFrame(({ gl, scene, camera }) => {
    const { entering } = homeStore.getState();
    if (entering === null) done.current = false;
    if (entering === null || done.current || !session.journey.arrived) return;
    done.current = true;
    // A picture can only be taken in the same moment in which it is drawn.
    gl.render(scene, camera);
    captureScene(gl.domElement);
    navigate({ page: entering });
  });
  return null;
}
