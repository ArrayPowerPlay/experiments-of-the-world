/**
 * The camera of the Eratosthenes scene: start view in the free part of the screen, the visitor's orbit and zoom.
 * The layout (story open or folded, third city, and Alexandria's distance) moves softly on critically damped springs.
 * A start view that is still in use follows it; a view chosen by the visitor is only shifted.
 * Turning the third city on glides to a view from further left and higher so its 36° floor and shadows are clearly visible,
 * and turning it off glides smoothly back to the side-on start view.
 */
import { CameraControls, CameraControlsImpl } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { Box3, PerspectiveCamera, Vector3, type Camera } from 'three';
import { cameraControl } from '../../../../scene/camera/cameraControl';
import { FOV_DEG, insetsFor, viewShift, type ScreenSize } from '../../../../scene/camera/framing';
import { HomeTurn } from '../../../../scene/camera/homeTurn';
import { LayoutGlide } from '../../../../scene/camera/layoutGlide';
import { createSpring, resetSpring, stepSpring } from '../../../../scene/motion/spring';
import { eraStore } from '../../state/labStore';
import { storyState } from '../../state/storyState';
import { prefersCalm } from '../hands/hands';
import { AIM_BOX, HOME, THIRD_HOME, TOOLS_PX, YAW_RANGE, homeView, maxPolar } from './framing';

/** Runs after the orbit controls (-1) and before ordinary frame callbacks, which may read the camera. */
const PRIORITY = -0.5;
const MIN_DISTANCE = 5;
const MAX_ZOOM_OUT = 1.25;
const MIN_POLAR = 0.25;
/** Longest frame used for movement. */
const MAX_FRAME_S = 0.1;
/** Softness for gliding the framed distance when Alexandria moves along the curve. */
const DISTANCE_SMOOTH_S = 0.35;
const DISTANCE_SETTLED = 0.5;

/** What the camera remembers between frames. */
class EraCamera {
  private readonly homeTurn = new HomeTurn(HOME);
  private readonly thirdTurn = new HomeTurn(THIRD_HOME);
  private activeTurn: HomeTurn | null = null;
  private readonly distanceSpring = createSpring(eraStore.getState().distanceStadia);
  private readonly aim = new Vector3();
  private layout: LayoutGlide | null = null;
  private readonly framed: ScreenSize = { width: 0, height: 0 };
  /** False once the visitor has chosen a view of their own. */
  private atHome = true;
  private sawThird = eraStore.getState().third;

  /** Called for every visitor movement of the camera. */
  visitorMoved(): void {
    this.homeTurn.cancel();
    this.thirdTurn.cancel();
    this.activeTurn = null;
    this.atHome = false;
  }

  /** Glides the framed distance spring toward the current store distance; returns true while moving. */
  private stepDistance(goal: number, deltaS: number, calm: boolean): boolean {
    if (calm) {
      const changed = this.distanceSpring.value !== goal;
      resetSpring(this.distanceSpring, goal);
      return changed;
    }
    if (this.distanceSpring.value === goal && this.distanceSpring.velocity === 0) return false;
    stepSpring(this.distanceSpring, goal, DISTANCE_SMOOTH_S, deltaS);
    if (Math.abs(this.distanceSpring.value - goal) < DISTANCE_SETTLED && Math.abs(this.distanceSpring.velocity) < DISTANCE_SETTLED * 10) {
      resetSpring(this.distanceSpring, goal);
    }
    return true;
  }

  /** Computes the picture of this frame. */
  update(controls: CameraControlsImpl, camera: Camera, size: ScreenSize, realDeltaS: number): void {
    const deltaS = Math.min(realDeltaS, MAX_FRAME_S);
    const calm = prefersCalm();
    const { third, distanceStadia } = eraStore.getState();
    const wanted = insetsFor(size, storyState.getState().open, TOOLS_PX);
    const isFirst = this.layout === null;
    this.layout ??= new LayoutGlide(wanted, third);
    const { layout, framed } = this;
    if (third !== this.sawThird) {
      this.sawThird = third;
      if (third) {
        // Always glide to the clearer third-city viewpoint so its tilted shadow is visible.
        this.atHome = true;
        this.homeTurn.cancel();
        this.thirdTurn.start(controls.azimuthAngle, controls.polarAngle);
        if (calm) this.thirdTurn.finish();
        this.activeTurn = this.thirdTurn;
      } else {
        // Glide smoothly back to the side-on start view if still in the guided view.
        this.thirdTurn.cancel();
        if (this.atHome) {
          this.homeTurn.start(controls.azimuthAngle, controls.polarAngle);
          if (calm) this.homeTurn.finish();
          this.activeTurn = this.homeTurn;
        }
      }
    }
    const resized = framed.width !== size.width || framed.height !== size.height;
    // The picture must not start to move under a hand that holds something.
    const locked = cameraControl.isLocked();
    if (resized || !locked) layout.aim(wanted, third);
    const layoutMoved = calm ? layout.finish() : layout.step(deltaS);
    const distanceMoved = (resized || !locked) && this.stepDistance(distanceStadia, deltaS, calm);
    if (isFirst || layoutMoved || distanceMoved || resized) {
      framed.width = size.width;
      framed.height = size.height;
      const home = homeView(size, layout.insets, layout.extra, this.distanceSpring.value);
      controls.maxDistance = Math.max(home.distance * MAX_ZOOM_OUT, this.atHome ? 0 : controls.distance);
      if (isFirst) void controls.rotateTo(third ? THIRD_HOME.yaw : HOME.yaw, Math.PI / 2 - (third ? THIRD_HOME.pitch : HOME.pitch), false);
      if (this.atHome) {
        void controls.moveTo(home.x, home.y, home.z, false);
        void controls.dollyTo(home.distance, false);
      }
    }
    const angle = !locked && this.activeTurn ? this.activeTurn.step(deltaS) : null;
    if (angle) void controls.rotateTo(angle.yaw, angle.polar, false);
    controls.getTarget(this.aim, false);
    controls.maxPolarAngle = maxPolar(this.aim.y, controls.distance);
    this.place(controls, camera, size);
  }

  /** Puts the camera where the controls say, and the picture into the free part of the screen. */
  private place(controls: CameraControlsImpl, camera: Camera, size: ScreenSize): void {
    camera.position.setFromSphericalCoords(controls.distance, controls.polarAngle, controls.azimuthAngle).add(this.aim);
    camera.lookAt(this.aim);
    if (!(camera instanceof PerspectiveCamera) || !this.layout) return;
    const { x, y } = viewShift(this.layout.insets);
    const old = camera.view;
    if (old?.enabled && old.offsetX === x && old.offsetY === y && old.fullWidth === size.width && old.fullHeight === size.height && camera.fov === FOV_DEG) return;
    camera.fov = FOV_DEG;
    camera.aspect = size.width / size.height;
    camera.setViewOffset(size.width, size.height, x, y, size.width, size.height);
  }
}

/** Orbit, zoom and start view. */
export function CameraRig() {
  const controls = useRef<CameraControlsImpl>(null);
  const rig = useMemo(() => new EraCamera(), []);
  const { ACTION } = CameraControlsImpl;

  useEffect(() => {
    controls.current?.setBoundary(new Box3(new Vector3().copy(AIM_BOX.min), new Vector3().copy(AIM_BOX.max)));
  }, []);

  // A lock must act inside the same pointer event, before the controls see the next movement.
  useEffect(() => {
    /** Copies the lock to the controls. */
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
      dollySpeed={0.6}
      mouseButtons={{ left: ACTION.ROTATE, middle: ACTION.DOLLY, right: ACTION.TRUCK, wheel: ACTION.DOLLY }}
      touches={{ one: ACTION.TOUCH_ROTATE, two: ACTION.TOUCH_DOLLY_TRUCK, three: ACTION.NONE }}
    />
  );
}
