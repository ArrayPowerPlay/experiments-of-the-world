/**
 * How the visitor moves along the row and into a diorama: numbers only, no React, no Three.js.
 *
 * Two critically damped springs in a chain give the walk its weight: the first one runs ahead to the wanted stop, the second
 * one, which is what is seen, follows it. So the row gathers speed softly, never overshoots, and may be sent elsewhere half way.
 * How high the camera rises follows from the speed, not from the place: a walk over several stops is one arc, not one per stop.
 */
import { createSpring, resetSpring, stepSpring } from '../../../scene/motion/spring';

/** Duration of the flight into a diorama, seconds. */
export const FLIGHT_S = 1.4;

/** Softness of each spring for a walk to the neighbour, and how much is added for every stop more. */
const WALK_SMOOTH_S = 0.36;
const FARTHER_SMOOTH_S = 0.075;
/** Softness while a hand leads: close behind it, with a little weight. */
const HAND_SMOOTH_S = 0.09;
/** Softness of the rise, and the speed (stops per second) at which most of it is reached. */
const LIFT_SMOOTH_S = 0.5;
const LIFT_SPEED = 1.7;
/** Softness of the answer to a pointer over the diorama. */
const HOVER_SMOOTH_S = 0.22;
/** Closer than this, and slower than this per second, counts as arrived, in stops. */
const SETTLED = 0.0002;
/** Longest step solved at once: the chain is exact only while its first spring stands still. */
const STEP_S = 1 / 120;
/** Longest frame that counts; a longer pause must not make the row leap. */
const MAX_FRAME_S = 0.1;
/** For visitors who asked for less motion: seconds to fade out, and in again. */
const FADE_S = { out: 0.13, in: 0.2 } as const;

/** What the visitor wants in this frame. */
export interface JourneyWish {
  /** The stop to stand at. */
  goal: number;
  /** True while flying into the diorama at `goal`. */
  entering: boolean;
  /** True when the visitor asked for less motion. */
  calm: boolean;
  /** True while a pointer rests on the diorama in the middle. */
  hovered?: boolean;
}

/** Starts and ends at rest, with no kick in between (the path a hand takes from one place to another). */
export function easeFlight(t: number): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  return t * t * t * (10 + t * (6 * t - 15));
}

/** The moving state of the row. Read the fields; change them only through the methods. */
export class Journey {
  private readonly lead;
  private readonly body;
  private readonly rise = createSpring(0);
  private readonly glow = createSpring(0);
  private hand: number | null = null;
  private goal: number;
  private smoothS = WALK_SMOOTH_S;
  /** Seconds of the flight so far. */
  private flownS = 0;
  private fade = 1;
  private calmArrival = false;

  /** Stands still at a stop, or starts at the end of a flight when `startFlown` is true (for flying back out). */
  constructor(stop: number, startFlown = false) {
    this.lead = createSpring(stop);
    this.body = createSpring(stop);
    this.goal = stop;
    this.flownS = startFlown ? FLIGHT_S : 0;
  }

  /** Place in the row; whole numbers are stops. */
  get position(): number {
    return this.body.value;
  }

  /** Stops per second. */
  get speed(): number {
    return this.body.velocity;
  }

  /** 0 at rest .. 1 on a fast walk: how much farther away and higher the camera is. */
  get lift(): number {
    return this.rise.value;
  }

  /** 0 .. 1: how much the diorama in the middle answers to the pointer. */
  get hover(): number {
    return this.glow.value;
  }

  /** 0 = in the row, 1 = exactly at the start view of the experiment. */
  get flight(): number {
    return easeFlight(this.flownS / FLIGHT_S);
  }

  /** True when the experiment's own page can take over. */
  get arrived(): boolean {
    return this.calmArrival || this.flownS >= FLIGHT_S;
  }

  /** Visibility of the picture; below 1 only during a change of stops with less motion. */
  get opacity(): number {
    return this.fade;
  }

  /** A hand holds the row and wants this place in the middle. */
  hold(place: number): void {
    this.hand = place;
  }

  /** The hand lets go. The row goes on from its present place at its present speed. */
  letGo(): void {
    if (this.hand === null) return;
    this.hand = null;
    this.lead.value = this.body.value;
    this.lead.velocity = this.body.velocity;
    this.chooseSoftness();
  }

  /** One frame. */
  step(realDeltaS: number, wish: JourneyWish): void {
    const deltaS = Math.min(realDeltaS, MAX_FRAME_S);
    if (wish.goal !== this.goal) {
      this.goal = wish.goal;
      this.chooseSoftness();
    }
    stepSpring(this.glow, wish.hovered && !wish.entering ? 1 : 0, HOVER_SMOOTH_S, deltaS);
    this.calmArrival = wish.calm && wish.entering;
    if (wish.calm) {
      this.stepCalm(deltaS);
      return;
    }
    this.fade = 1;
    this.flownS = Math.min(FLIGHT_S, Math.max(0, this.flownS + (wish.entering ? deltaS : -deltaS)));
    // A frame may miss the end by a rounding error; that must not cost another frame.
    if (FLIGHT_S - this.flownS < 1e-6) this.flownS = FLIGHT_S;
    const steps = Math.max(1, Math.ceil(deltaS / STEP_S - 1e-6));
    for (let i = 0; i < steps; i++) this.walk(deltaS / steps);
  }

  /** Long walks are softer, so that the row does not rush past. */
  private chooseSoftness(): void {
    this.smoothS = WALK_SMOOTH_S + FARTHER_SMOOTH_S * Math.max(0, Math.abs(this.goal - this.body.value) - 1);
  }

  /** One small step of the springs. */
  private walk(deltaS: number): void {
    const { lead, body } = this;
    if (this.hand !== null) {
      resetSpring(lead, this.hand);
      stepSpring(body, this.hand, HAND_SMOOTH_S, deltaS);
    } else if (body.value !== this.goal || body.velocity !== 0) {
      stepSpring(lead, this.goal, this.smoothS, deltaS);
      stepSpring(body, lead.value, this.smoothS, deltaS);
      if (Math.abs(body.value - this.goal) < SETTLED && Math.abs(body.velocity) < SETTLED && Math.abs(lead.value - this.goal) < SETTLED) {
        resetSpring(lead, this.goal);
        resetSpring(body, this.goal);
      }
    }
    const fast = 1 - Math.exp(-((body.velocity / LIFT_SPEED) ** 2));
    stepSpring(this.rise, fast, LIFT_SMOOTH_S, deltaS);
    if (fast === 0 && this.rise.value < 1e-5) resetSpring(this.rise, 0);
  }

  /** Less motion: a hand still moves the row directly; everything else changes behind a short fade. */
  private stepCalm(deltaS: number): void {
    this.flownS = 0;
    resetSpring(this.rise, 0);
    if (this.hand !== null) {
      resetSpring(this.lead, this.hand);
      resetSpring(this.body, this.hand);
      this.fade = 1;
      return;
    }
    if (this.body.value === this.goal) {
      this.body.velocity = 0;
      this.fade = Math.min(1, this.fade + deltaS / FADE_S.in);
      return;
    }
    if (this.fade > 0) {
      this.fade = Math.max(0, this.fade - deltaS / FADE_S.out);
      return;
    }
    resetSpring(this.lead, this.goal);
    resetSpring(this.body, this.goal);
  }
}
