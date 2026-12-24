/**
 * Turns the camera back to the angle of the start view, softly. Normally the angle belongs to the visitor; this runs
 * only when they ask to see something that their own angle may hide (the imagined world). No React, no Three.js.
 */
import { HOME } from './framing';
import { createSpring, resetSpring, stepSpring } from './spring';

/** Softness in real seconds, matched to the glide of the point looked at, which runs at the same time. */
const TURN_SMOOTH_S = 0.9;
/** Closer than this, and slower than this per second, counts as arrived, radians. */
const SETTLED = 0.0005;
const HOME_POLAR = Math.PI / 2 - HOME.pitch;

/** One turn from the present angle to the start angle. */
export class HomeTurn {
  private readonly yaw = createSpring(0);
  private readonly polar = createSpring(0);
  private goalYaw: number = HOME.yaw;
  private active = false;
  /** Reused answer of `step`. */
  private readonly angle = { yaw: 0, polar: 0 };

  /** Starts from the present angle; after several full turns it takes the short way. */
  start(yaw: number, polar: number): void {
    resetSpring(this.yaw, yaw);
    resetSpring(this.polar, polar);
    this.goalYaw = HOME.yaw + Math.round((yaw - HOME.yaw) / (2 * Math.PI)) * 2 * Math.PI;
    this.active = true;
  }

  /** The visitor moved the camera: the angle is theirs again. */
  cancel(): void {
    this.active = false;
  }

  /** Arrives with the next step, for visitors who asked for less motion. */
  finish(): void {
    resetSpring(this.yaw, this.goalYaw);
    resetSpring(this.polar, HOME_POLAR);
  }

  /** One frame. Returns the angle to show, or null when nothing turns. The object is reused; do not keep it. */
  step(deltaS: number): { yaw: number; polar: number } | null {
    if (!this.active) return null;
    this.angle.yaw = stepSpring(this.yaw, this.goalYaw, TURN_SMOOTH_S, deltaS);
    this.angle.polar = stepSpring(this.polar, HOME_POLAR, TURN_SMOOTH_S, deltaS);
    const off = Math.max(Math.abs(this.angle.yaw - this.goalYaw), Math.abs(this.angle.polar - HOME_POLAR));
    if (off < SETTLED && Math.max(Math.abs(this.yaw.velocity), Math.abs(this.polar.velocity)) < SETTLED) {
      this.angle.yaw = this.goalYaw;
      this.angle.polar = HOME_POLAR;
      this.active = false;
    }
    return this.angle;
  }
}
