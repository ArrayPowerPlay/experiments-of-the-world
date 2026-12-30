/**
 * Camera controller for the Mendel and the Peas monastery garden diorama: frames both parent
 * pea plants, the suspended pea pod, and the front sorting tray inside the free viewport area
 * on desktop and mobile, orbits politely above the wooden table, and glides smoothly when the
 * story panel opens or folds.
 */
import { CameraControls, CameraControlsImpl } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { Box3, PerspectiveCamera, Vector3, type Camera } from 'three';
import { cameraControl } from '../../../../scene/camera/cameraControl';
import { FOV_DEG, insetsFor, viewShift, type ScreenSize } from '../../../../scene/camera/framing';
import { LayoutGlide } from '../../../../scene/camera/layoutGlide';
import { storyState } from '../../story/storyState';
import { prefersCalm } from '../hands/hands';
import { AIM_BOX, HOME, MIN_POLAR, TOOLS_PX, YAW_RANGE, homeView, maxPolar } from './framing';

/** Runs after orbit controls (-1) and before scene callbacks that read the camera. */
const PRIORITY = -0.5;
const MIN_DISTANCE = 5.5;
const MAX_ZOOM_OUT = 1.45;
const MAX_FRAME_S = 0.1;

/** Tracks layout glide and whether the visitor has orbited or zoomed away from the home view. */
class MendelCamera {
  private readonly aim = new Vector3();
  private layout: LayoutGlide | null = null;
  private readonly framed: ScreenSize = { width: 0, height: 0 };
  private atHome = true;

  /** Marks that the visitor moved the camera themselves. */
  visitorMoved(): void {
    this.atHome = false;
  }

  /** Steps camera framing for one frame and clamps polar angle above the table. */
  update(controls: CameraControlsImpl, camera: Camera, size: ScreenSize, realDeltaS: number): void {
    const deltaS = Math.min(realDeltaS, MAX_FRAME_S);
    const calm = prefersCalm();
    const wanted = insetsFor(size, storyState.getState().open, TOOLS_PX);
    const isFirst = this.layout === null;
    this.layout ??= new LayoutGlide(wanted, false);
    const { layout, framed } = this;

    const resized = framed.width !== size.width || framed.height !== size.height;
    const locked = cameraControl.isLocked();
    if (resized || !locked) layout.aim(wanted, false);
    const layoutMoved = calm ? layout.finish() : layout.step(deltaS);

    if (isFirst || layoutMoved || resized) {
      framed.width = size.width;
      framed.height = size.height;
      const home = homeView(size, layout.insets);
      controls.maxDistance = Math.max(home.distance * MAX_ZOOM_OUT, this.atHome ? 0 : controls.distance);
      if (isFirst) void controls.rotateTo(HOME.yaw, Math.PI / 2 - HOME.pitch, false);
      if (this.atHome) {
        void controls.moveTo(home.x, home.y, home.z, false);
        void controls.dollyTo(home.distance, false);
      }
    }

    controls.getTarget(this.aim, false);
    controls.maxPolarAngle = maxPolar(this.aim.y, controls.distance);
    this.place(controls, camera, size);
  }

  /** Syncs the Three.js camera with the controls and centres framing in the free viewport area. */
  private place(controls: CameraControlsImpl, camera: Camera, size: ScreenSize): void {
    camera.position.setFromSphericalCoords(controls.distance, controls.polarAngle, controls.azimuthAngle).add(this.aim);
    camera.lookAt(this.aim);
    if (!(camera instanceof PerspectiveCamera) || !this.layout) return;
    const { x, y } = viewShift(this.layout.insets);
    const old = camera.view;
    if (
      old?.enabled &&
      old.offsetX === x &&
      old.offsetY === y &&
      old.fullWidth === size.width &&
      old.fullHeight === size.height &&
      camera.fov === FOV_DEG
    ) {
      return;
    }
    camera.fov = FOV_DEG;
    camera.aspect = size.width / size.height;
    camera.setViewOffset(size.width, size.height, x, y, size.width, size.height);
  }
}

/** Orbit, zoom, and framed start view for the Mendel monastery garden diorama. */
export function CameraRig() {
  const controls = useRef<CameraControlsImpl>(null);
  const rig = useMemo(() => new MendelCamera(), []);
  const { ACTION } = CameraControlsImpl;

  useEffect(() => {
    controls.current?.setBoundary(new Box3(new Vector3().copy(AIM_BOX.min), new Vector3().copy(AIM_BOX.max)));
  }, []);

  useEffect(() => {
    const apply = () => {
      if (controls.current) controls.current.enabled = !cameraControl.isLocked();
    };
    apply();
    return cameraControl.subscribe(apply);
  }, []);

  useFrame((state, delta) => {
    if (controls.current) rig.update(controls.current, state.camera, state.size, delta);
  }, PRIORITY);

  const visitorMoved = useCallback(() => rig.visitorMoved(), [rig]);

  return (
    <CameraControls
      ref={controls}
      onControl={visitorMoved}
      smoothTime={0.28}
      draggingSmoothTime={0.09}
      minDistance={MIN_DISTANCE}
      minPolarAngle={MIN_POLAR}
      minAzimuthAngle={YAW_RANGE.min}
      maxAzimuthAngle={YAW_RANGE.max}
      dollySpeed={0.65}
      mouseButtons={{ left: ACTION.ROTATE, middle: ACTION.DOLLY, right: ACTION.TRUCK, wheel: ACTION.DOLLY }}
      touches={{ one: ACTION.TOUCH_ROTATE, two: ACTION.TOUCH_DOLLY_TRUCK, three: ACTION.NONE }}
    />
  );
}
