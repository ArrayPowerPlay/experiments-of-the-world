/** Works out view and light of this frame, before any other part reads them, and puts the camera there. */
import { useFrame } from '@react-three/fiber';
import { PerspectiveCamera } from 'three';
import { useSession } from './session';
import { applyView } from './views';

/** After the clock (-100), before ordinary frame callbacks. */
const PRIORITY = -50;

/** The camera of the home page. */
export function WalkCamera() {
  const session = useSession();
  useFrame(({ camera, size, gl }) => {
    const view = session.compose(size);
    if (camera instanceof PerspectiveCamera) applyView(camera, view, size);
    // Visitors who asked for less motion change the stop behind a short fade.
    const opacity = session.journey.opacity.toFixed(3);
    const { style } = gl.domElement;
    if (style.opacity !== opacity) style.opacity = opacity;
  }, PRIORITY);
  return null;
}
