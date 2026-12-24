/**
 * Decides who moves the camera: the visitor, or the follow shot during a fall. Knows nothing about React or Three.js.
 *
 *   visitor  - the visitor's own view; the director does not touch it.
 *   directed - the view glides between the visitor's view and the follow shot, or back to the visitor's view.
 *   coasting - the visitor has just taken over: the glide runs out softly, then the view is the visitor's.
 *
 * Only the point looked at and the distance are directed. The angle always belongs to the visitor.
 */
import type { Shot } from './followShot';
import { coast, createSpring, resetSpring, stepSpring, type Spring } from '../../../../scene/motion/spring';

/** The part of the camera pose that the director moves. */
export interface View {
  x: number;
  y: number;
  z: number;
  distance: number;
}

/** Softness of the point looked at, and of the distance, in real seconds. */
export const AIM_SMOOTH_S = 0.35;
const DISTANCE_SMOOTH_S = 0.55;
/** Fastest change of the shot's weight per real second, so that pressing "again" in close-up is a glide, not a jump. */
const WEIGHT_RATE_UP = 2;
const WEIGHT_RATE_DOWN = 0.9;
/** Real seconds of a plain glide back to the visitor's view (not at the end of a shot, which has its own pace). */
const GLIDE_S = 2;
/** Below this difference and speed a glide counts as finished. */
const SETTLED = 0.003;

const KEYS = ['x', 'y', 'z', 'distance'] as const;

/** What the director needs to know each frame. */
export interface DirectorInput {
  /** The visitor's present view, as held by the orbit controls. */
  current: View;
  shot: Shot;
  /** Distance from which the shot fits the free screen area. */
  shotDistance: number;
  /** True while the visitor handles something in the scene: the camera must stand still. */
  locked: boolean;
}

/** Glides one view towards another with critically damped springs. */
export class CameraDirector {
  phase: 'visitor' | 'directed' | 'coasting' = 'visitor';
  /** The visitor's own view: where a directed glide ends. */
  private rest: View = { x: 0, y: 0, z: 0, distance: 1 };
  private readonly springs: Record<keyof View, Spring> = {
    x: createSpring(0),
    y: createSpring(0),
    z: createSpring(0),
    distance: createSpring(1),
  };
  private readonly goal: View = { x: 0, y: 0, z: 0, distance: 1 };
  private weight = 0;
  /** Where a plain glide started, and how far it is (0..1). At 1 only the shot's weight counts. */
  private readonly from: View = { x: 0, y: 0, z: 0, distance: 1 };
  private glide = 1;
  /** True after the visitor took over during a fall: no more following until everything has come to rest. */
  private declined = false;
  /** True when the view should go back to `rest` once the objects hang on their ropes again. */
  private returnLater = false;

  /** The visitor turned, moved or zoomed the camera. Any directed movement gives way at once. */
  takeOver(): void {
    if (this.phase !== 'directed') return;
    this.phase = 'coasting';
    this.goal.x = coast(this.springs.x, AIM_SMOOTH_S);
    this.goal.y = coast(this.springs.y, AIM_SMOOTH_S);
    this.goal.z = coast(this.springs.z, AIM_SMOOTH_S);
    // The distance stops at once: the visitor may be zooming, and must not feel any pull.
    resetSpring(this.springs.distance, this.springs.distance.value);
    this.goal.distance = this.springs.distance.value;
    this.returnLater = this.weight > 0;
    this.declined = this.weight > 0;
    this.weight = 0;
  }

  /**
   * Changes the view a directed movement ends at, for example because the story opened during a fall. May be called
   * every frame with a gliding view; it never starts a movement.
   */
  setRest(view: View): void {
    Object.assign(this.rest, view);
  }

  /** Glides to `rest` on request, from the visitor's own view or out of any movement, without losing its speed. */
  glideToRest(current: View): void {
    this.returnLater = false;
    if (this.phase === 'visitor') this.begin(current, 0);
    else this.aimAgain(current, 0);
  }

  /** True after a takeover during a fall: the view will go back to `rest` when the objects hang again. */
  get willReturn(): boolean {
    return this.returnLater;
  }

  /**
   * `anyReleased` tells whether an object is falling or lying on the ground. Returns true in the one frame in which
   * the way back to the old view begins.
   */
  noteObjects(anyReleased: boolean, current: View): boolean {
    if (anyReleased) return false;
    this.declined = false;
    if (!this.returnLater) return false;
    this.returnLater = false;
    this.begin(current, 0);
    return true;
  }

  /** One frame. Returns the view to show, or null when the visitor's own view stays as it is. */
  step(deltaS: number, { current, shot, shotDistance, locked }: DirectorInput): View | null {
    const wanted = this.declined ? 0 : shot.weight;
    if (this.phase === 'visitor' && wanted > 0 && !locked) {
      Object.assign(this.rest, current);
      this.begin(current, 1);
    }
    if (this.phase === 'visitor') return null;

    if (this.phase === 'directed') {
      if (locked) {
        this.goal.x = coast(this.springs.x, AIM_SMOOTH_S);
        this.goal.y = coast(this.springs.y, AIM_SMOOTH_S);
        this.goal.z = coast(this.springs.z, AIM_SMOOTH_S);
        this.goal.distance = coast(this.springs.distance, DISTANCE_SMOOTH_S);
      } else {
        const change = Math.min(WEIGHT_RATE_UP * deltaS, Math.max(-WEIGHT_RATE_DOWN * deltaS, wanted - this.weight));
        this.weight += change;
        const w = this.weight;
        this.glide = Math.min(1, this.glide + deltaS / GLIDE_S);
        const eased = this.glide * this.glide * (3 - 2 * this.glide);
        for (const key of KEYS) this.goal[key] = this.from[key] + (this.rest[key] - this.from[key]) * eased;
        this.goal.x += (shot.x - this.goal.x) * w;
        this.goal.y += (shot.y - this.goal.y) * w;
        this.goal.z *= 1 - w;
        // The shot never moves the camera farther away than the visitor chose to be.
        this.goal.distance += (Math.min(shotDistance, this.goal.distance) - this.goal.distance) * w;
      }
    }

    const { springs, goal } = this;
    stepSpring(springs.x, goal.x, AIM_SMOOTH_S, deltaS);
    stepSpring(springs.y, goal.y, AIM_SMOOTH_S, deltaS);
    stepSpring(springs.z, goal.z, AIM_SMOOTH_S, deltaS);
    stepSpring(springs.distance, goal.distance, DISTANCE_SMOOTH_S, deltaS);
    const arrived = this.phase === 'coasting' || this.glide === 1;
    const done = !locked && arrived && this.weight === 0 && wanted === 0 && this.isSettled();
    if (done) this.phase = 'visitor';
    return { x: springs.x.value, y: springs.y.value, z: springs.z.value, distance: springs.distance.value };
  }

  /** Starts a directed movement from the present view, at rest. `glide` 0 = first glide to `rest`, 1 = already there. */
  private begin(current: View, glide: 0 | 1): void {
    for (const key of KEYS) resetSpring(this.springs[key], current[key]);
    this.aimAgain(current, glide);
  }

  /** Makes the present view the start of a new glide; the springs keep their speed. */
  private aimAgain(current: View, glide: 0 | 1): void {
    Object.assign(this.from, current);
    this.glide = glide;
    this.phase = 'directed';
  }

  /** True when all springs have practically reached their goals. */
  private isSettled(): boolean {
    return KEYS.every(
      (key) => Math.abs(this.springs[key].value - this.goal[key]) < SETTLED && Math.abs(this.springs[key].velocity) < SETTLED,
    );
  }
}
