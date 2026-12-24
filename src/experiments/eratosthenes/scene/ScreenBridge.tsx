/** Hands the camera of every frame to the labels that lie over the canvas. Must be the last child of the scene. Draws nothing. */
import { useFrame } from '@react-three/fiber';
import { useMemo } from 'react';
import { screenFrames, type Viewport } from './screen';

/** Runs after the camera rig, so that a label never trails behind its place in the scene. */
export function ScreenBridge() {
  const shared = useMemo(() => ({ current: null as Viewport | null }), []);
  useFrame(({ camera, size }) => {
    camera.updateMatrixWorld();
    const viewport = (shared.current ??= { camera, width: 0, height: 0 });
    viewport.camera = camera;
    viewport.width = size.width;
    viewport.height = size.height;
    screenFrames.tell(viewport);
  });
  return null;
}
