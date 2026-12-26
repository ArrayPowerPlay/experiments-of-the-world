/**
 * The camera of the Galileo scene: the visitor's orbit and zoom, the start view, the follow shot and the impact shake.
 *
 * Each frame has three layers. (1) camera-controls holds the visitor's view, with inertia. (2) CameraDirector moves the
 * point looked at and the distance during a fall. (3) Limits, idle drift and shake are added on top without being
 * stored, so they can never push the visitor's view away.
 *
 * Below all three lies the layout: which part of the screen is free, and whether the imagined world is shown. LayoutGlide
 * moves it softly. A start view that is still in use follows it; a view chosen by the visitor is only shifted.
 * One exception: switching the imagined world on is a wish to see it, so it always leads to the start view.
 */
import { CameraControls, CameraControlsImpl } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { Box3, PerspectiveCamera, Spherical, Vector3, type Camera } from 'three';
import { momentAt, objectOf } from '../../physics';
import { lessonStore } from '../../lesson/lessonStore';
import { labStore } from '../../state/labStore';
import type { BodyState } from '../../types';
import { impactStrength } from '../fall/impact';
import { FOV_DEG, distanceFor, insetsFor, viewShift, type ScreenSize } from '../../../../scene/camera/framing';
import { cameraControl } from '../../../../scene/camera/cameraControl';
import { AIM_SMOOTH_S, CameraDirector, type View } from './cameraDirector';
import { createShot, followShot } from './followShot';
import { AIM_BOX, HOME, TOOLS_PX, clearDistance, homeView, maxPolar } from './framing';
import { HomeTurn } from '../../../../scene/camera/homeTurn';
import { LayoutGlide } from '../../../../scene/camera/layoutGlide';
import { SHAKE_LIFE_S, shakeAt } from './shake';
import { followLag } from '../../../../scene/motion/spring';

/** Runs after the orbit controls (-1) and before ordinary frame callbacks, which may read the camera. */
const PRIORITY = -0.5;
/** Closest zoom, and farthest zoom as a multiple of the start distance. */
const MIN_DISTANCE = 4;
const MAX_ZOOM_OUT = 1.25;
/** Highest view: almost from straight above. */
const MIN_POLAR = 0.25;
/** Idle drift: size (radians), pace (radians of its slow sine per second) and quiet time before it begins. */
const DRIFT = { yaw: 0.03, pitch: 0.008, pace: 0.13, afterS: 4 } as const;
/** Longest frame used for movement; a longer pause must not make the camera leap. */
const MAX_FRAME_S = 0.1;

/** Strength of a landing, remembered per release because it needs the fall formula. */
function createStrengthCache(): (body: BodyState) => number {
  const known = new WeakMap<BodyState, number>();
  return (body) => {
    let strength = known.get(body);
    if (strength === undefined) {
      strength = impactStrength(objectOf(body), body.heightM, labStore.getState().world);
      known.set(body, strength);
    }
    return strength;
  };
}

/** Everything the camera remembers between frames, with one `update` per frame. */
class RigCamera {
  readonly director = new CameraDirector();
  private readonly turn = new HomeTurn(HOME);
  private readonly shot = createShot();
  private readonly strengthOf = createStrengthCache();
  private readonly aim = new Vector3();
  private readonly orbit = new Spherical();
  private readonly view: View = { x: 0, y: 0, z: 0, distance: 1 };
  private readonly shake = { x: 0, y: 0 };
  private readonly shakePart = { x: 0, y: 0 };
  /** The moving layout; created with the first frame, when the window size is known. */
  private layout: LayoutGlide | null = null;
  /** Window size the start view was computed for. */
  private readonly framed: ScreenSize = { width: 0, height: 0 };
  /** False once the visitor has chosen a view of their own; the layout then only shifts the picture. */
  private atHome = true;
  /** True when a takeover during a fall interrupted the start view: the way back leads to it again. */
  private homeLater = false;
  /** Whether the imagined world was shown in the last frame, and whether the way to its start view is still to begin. */
  private sawImagined = lessonStore.getState().imagined;
  private wantsHome = false;
  private quietS = 0;
  private driftPace = 0;
  private driftClock = 0;

  /** Called for every visitor movement of the camera. */
  visitorMoved(): void {
    this.quietS = 0;
    this.turn.cancel();
    this.director.takeOver();
    if (this.atHome) this.homeLater = this.director.willReturn;
    this.atHome = false;
  }

  /**
   * Leads back to the start view when the imagined world has just been switched on: it hangs at one side, and the
   * visitor's own view may not show it. Waits while a hand holds something in the scene.
   */
  private noteImagined(controls: CameraControlsImpl, calm: boolean): void {
    const { imagined } = lessonStore.getState();
    if (imagined !== this.sawImagined) this.wantsHome = imagined;
    this.sawImagined = imagined;
    if (!this.wantsHome || cameraControl.isLocked()) return;
    this.wantsHome = false;
    this.turn.start(controls.azimuthAngle, controls.polarAngle);
    if (calm) this.turn.finish();
    if (this.atHome) return;
    this.atHome = true;
    this.homeLater = false;
    if (!calm) this.director.glideToRest(this.readView(controls));
  }

  /**
   * Moves the layout one step and lets the start view follow it, as long as that view is in use. During a fall only
   * the place to return to moves, and the follow shot goes on. Returns the free edges of this moment.
   */
  private followLayout(controls: CameraControlsImpl, size: ScreenSize, deltaS: number, calm: boolean): LayoutGlide {
    const { open, imagined } = lessonStore.getState();
    const isFirst = this.layout === null;
    this.layout ??= new LayoutGlide(insetsFor(size, open, TOOLS_PX), imagined);
    const { layout, framed } = this;
    const resized = framed.width !== size.width || framed.height !== size.height;
    // The picture must not start to move under a hand that holds something.
    if (resized || !cameraControl.isLocked()) layout.aim(insetsFor(size, open, TOOLS_PX), imagined);
    const moved = calm ? layout.finish() : layout.step(deltaS);
    if (!isFirst && !moved && !resized) return layout;

    framed.width = size.width;
    framed.height = size.height;
    const home: View = homeView(size, layout.insets, layout.extra);
    const inUse = this.atHome && this.director.phase === 'visitor';
    // A view of the visitor's own may be farther away than the new limit; it must not be pulled in.
    controls.maxDistance = Math.max(home.distance * MAX_ZOOM_OUT, inUse ? 0 : controls.distance);
    if (isFirst) void controls.rotateTo(HOME.yaw, Math.PI / 2 - HOME.pitch, false);
    if (this.atHome || this.homeLater) this.director.setRest(home);
    if (inUse) {
      void controls.moveTo(home.x, home.y, home.z, false);
      void controls.dollyTo(home.distance, false);
    }
    return layout;
  }

  /** Computes the picture of this frame. */
  update(controls: CameraControlsImpl, camera: Camera, size: ScreenSize, realDeltaS: number, calm: boolean): void {
    const deltaS = Math.min(realDeltaS, MAX_FRAME_S);
    const { bodies, world, speed, paused } = labStore.getState();
    const now = labStore.now();
    this.noteImagined(controls, calm);
    const { insets } = this.followLayout(controls, size, deltaS, calm);
    const locked = cameraControl.isLocked();

    const lead = paused ? 0 : followLag(AIM_SMOOTH_S) * speed;
    followShot(bodies, world, now, now + lead, this.shot);
    // Beside the imagined world the whole height must stay visible: one copy has landed, the other still hangs at the top.
    if (calm || lessonStore.getState().imagined) this.shot.weight = 0;
    const anyReleased = bodies[0].mode === 'released' || bodies[1].mode === 'released';
    if (this.director.noteObjects(anyReleased, this.readView(controls))) {
      this.atHome = this.homeLater;
      this.homeLater = false;
    }
    const directed = this.director.step(deltaS, {
      current: this.readView(controls),
      shot: this.shot,
      shotDistance: distanceFor(this.shot.width, this.shot.height, size, insets),
      locked,
    });
    if (directed) {
      void controls.moveTo(directed.x, directed.y, directed.z, false);
      if (this.director.phase !== 'coasting') void controls.dollyTo(directed.distance, false);
    }

    const angle = locked ? null : this.turn.step(deltaS);
    if (angle) void controls.rotateTo(angle.yaw, angle.polar, false);

    this.quietS = locked || directed || angle ? 0 : this.quietS + deltaS;
    const pace = this.quietS > DRIFT.afterS && !calm ? DRIFT.pace : 0;
    this.driftPace += (pace - this.driftPace) * (1 - Math.exp(-deltaS * (pace > 0 ? 0.6 : 4)));
    this.driftClock += this.driftPace * deltaS;

    this.place(controls, camera);
    this.shiftPicture(camera, size, viewShift(insets), calm ? null : bodies);
  }

  /** The view held by the orbit controls right now. Reuses one object. */
  private readView(controls: CameraControlsImpl): View {
    controls.getTarget(this.aim, false);
    this.view.x = this.aim.x;
    this.view.y = this.aim.y;
    this.view.z = this.aim.z;
    this.view.distance = controls.distance;
    return this.view;
  }

  /** Puts the camera where the controls say, plus drift, minus forbidden places. */
  private place(controls: CameraControlsImpl, camera: Camera): void {
    const { aim, orbit } = this;
    controls.getTarget(aim, false);
    controls.getSpherical(orbit, false);
    controls.maxPolarAngle = maxPolar(aim.y, orbit.radius);
    const yaw = orbit.theta + DRIFT.yaw * Math.sin(this.driftClock);
    const wanted = orbit.phi - DRIFT.pitch * Math.sin(this.driftClock * 1.7);
    const distance = clearDistance(aim.x, aim.y, aim.z, yaw, wanted, orbit.radius);
    const polar = Math.max(MIN_POLAR, Math.min(wanted, maxPolar(aim.y, distance)));
    camera.position.setFromSphericalCoords(distance, polar, yaw).add(aim);
    camera.lookAt(aim);
  }

  /** Moves the picture into the free part of the screen and adds the shake of recent landings. */
  private shiftPicture(camera: Camera, size: ScreenSize, shift: { x: number; y: number }, bodies: readonly BodyState[] | null): void {
    if (!(camera instanceof PerspectiveCamera)) return;
    this.shake.x = 0;
    this.shake.y = 0;
    if (bodies) {
      const { world } = labStore.getState();
      const now = labStore.now();
      for (const body of bodies) {
        const { landsAtS } = momentAt(body, world, now);
        if (landsAtS === null || now < landsAtS || now > landsAtS + SHAKE_LIFE_S) continue;
        shakeAt(now - landsAtS, this.strengthOf(body), this.shakePart);
        this.shake.x += this.shakePart.x;
        this.shake.y += this.shakePart.y;
      }
    }
    const x = shift.x + this.shake.x * size.height;
    const y = shift.y + this.shake.y * size.height;
    const old = camera.view;
    if (old?.enabled && old.offsetX === x && old.offsetY === y && old.fullWidth === size.width && old.fullHeight === size.height && camera.fov === FOV_DEG) return;
    camera.fov = FOV_DEG;
    camera.aspect = size.width / size.height;
    camera.setViewOffset(size.width, size.height, x, y, size.width, size.height);
  }
}

/** Visitor orbit and zoom, start view, follow camera and shake. */
export function CameraRig() {
  const controls = useRef<CameraControlsImpl>(null);
  const rig = useMemo(() => new RigCamera(), []);
  /** Live answer of the system setting "less motion": then no follow shot, no drift and no shake. */
  const calm = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)'), []);
  const { ACTION } = CameraControlsImpl;

  useEffect(() => {
    if (!controls.current) return;
    controls.current.setBoundary(new Box3(new Vector3().copy(AIM_BOX.min), new Vector3().copy(AIM_BOX.max)));
  }, []);

  // A lock must act inside the same pointer event, before the controls see the next movement.
  useEffect(() => {
    /** Copies the lock to the controls. Touches stay ours in both states: the page must never scroll instead. */
    const apply = () => {
      const current = controls.current;
      if (!current || current.enabled === !cameraControl.isLocked()) return;
      current.enabled = !cameraControl.isLocked();
    };
    apply();
    return cameraControl.subscribe(apply);
  }, []);

  useFrame((state, delta) => {
    if (controls.current) rig.update(controls.current, state.camera, state.size, delta, calm.matches);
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
      dollySpeed={0.6}
      mouseButtons={{ left: ACTION.ROTATE, middle: ACTION.DOLLY, right: ACTION.TRUCK, wheel: ACTION.DOLLY }}
      touches={{ one: ACTION.TOUCH_ROTATE, two: ACTION.TOUCH_DOLLY_TRUCK, three: ACTION.NONE }}
    />
  );
}
