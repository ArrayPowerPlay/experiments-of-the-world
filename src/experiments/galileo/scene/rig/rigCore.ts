/**
 * The shared, per-frame state of the rig: one place that computes where the beam and both objects are drawn.
 * `GalileoScene` calls `updateRig` once per frame right after the lab clock; Rig, Bodies and the pointer code only read
 * the result. Kept outside React on purpose: it changes every frame.
 */
import { LANE_X, MAST, metresToUnits, ROPE_LENGTH } from '../../layout';
import { momentAt, OBJECTS } from '../../physics';
import { labStore } from '../../state/labStore';
import type { BodyState, Lane } from '../../types';
import { createHands } from './hands';
import { bodyPose, halfHeight, type BodyPose } from './pose';
import { createRopeTracker } from './ropeTracker';
import { stepSpring, type SpringState } from '../../../../scene/motion/dampedSpring';
import { createSwipe } from './swipe';

/** Things the visitor can handle. */
export type RigTarget = 'object0' | 'object1' | 'rope0' | 'rope1' | 'beam';
export const RIG_TARGETS: readonly RigTarget[] = ['object0', 'object1', 'rope0', 'rope1', 'beam'];
export const LANES: readonly Lane[] = [0, 1];

/** History of both ropes, and the visitor's hands, for the lab on the page. */
export const ropeTracker = createRopeTracker(labStore);
export const hands = createHands(labStore);
/** The blade; every group of crossed ropes is cut at one lab instant. */
export const swipe = createSwipe((lanes) => labStore.cutRopes(lanes));

/** What the visitor points at, has focused with the keyboard, or is holding right now. */
export const rigFocus: { hover: RigTarget | null; keyboard: RigTarget | null; readonly active: Set<RigTarget> } = {
  hover: null,
  keyboard: null,
  active: new Set(),
};

/** One object as drawn: its pose plus things that only the picture knows. */
export interface DrawnBody extends BodyPose {
  /** 0..1, grows when the object is hung back on its rope. */
  scale: number;
  /** Seconds since it touched the ground, fading back when it is picked up again; negative while in the air. */
  restingS: number;
}

/** Everything drawn this frame. */
export interface RigView {
  /** Middle of the beam at the mast. */
  beamY: number;
  /** Slight turn of the beam after it lost its load, rad. */
  beamTilt: number;
  readonly bodies: readonly [DrawnBody, DrawnBody];
  /** Eased 0..1 highlight for every target. */
  readonly glow: Record<RigTarget, number>;
}

/** A body before the first frame. */
const drawnBody = (lane: Lane): DrawnBody => ({ x: LANE_X[lane], y: 0, z: 0, roll: 0, scale: 1, restingS: -1 });
export const rigView: RigView = {
  beamY: 0,
  beamTilt: 0,
  bodies: [drawnBody(0), drawnBody(1)],
  glow: { object0: 0, object1: 0, rope0: 0, rope1: 0, beam: 0 },
};

/** A carried object is drawn this much closer to the visitor, so it passes in front of the beam and the other object. */
const HELD_Z = 0.5;
const HELD_Z_OMEGA = 14;
/** Largest tilt of a carried object and tilt per unit of sideways speed. */
const CARRY_TILT_MAX = 0.5;
const CARRY_TILT = 0.05;
/** How fast a left-over turn fades when an object changes hands, 1/s. */
const TURN_FADE = 9;
/** Time to hang an object back on its rope, ms. */
const REHANG_MS = 380;
/** Speed of the highlight, 1/s, and its strength for hover, keyboard focus and holding. */
const GLOW_RATE = 12;
const GLOW = { hover: 0.75, keyboard: 1, active: 0.5 };

const depth: readonly [SpringState, SpringState] = [{ value: 0, velocity: 0 }, { value: 0, velocity: 0 }];
const extraRoll: [number, number] = [0, 0];
const modeBefore: [BodyState['mode'] | null, BodyState['mode'] | null] = [null, null];
const loadSize = { value: -1, velocity: 0 };
const scratch: BodyPose = { x: 0, y: 0, z: 0, roll: 0 };

/** Growth with a small overshoot, 0..1, for hanging an object back. */
function popIn(t: number): number {
  if (t >= 1) return 1;
  const back = t - 1;
  return 1 + 2.2 * back * back * back + 1.2 * back * back;
}

/** Height of the larger object: it decides how high the beam must be. */
function loadHeight(): number {
  const [a, b] = labStore.getState().bodies;
  return 2 * Math.max(OBJECTS[a.objectId].displayRadius, OBJECTS[b.objectId].displayRadius);
}

/** Turn of the beam: it springs up when a rope parts, more for a heavy load. */
function beamKick(nowS: number): number {
  let tilt = 0;
  for (const lane of LANES) {
    const rope = ropeTracker.ropes[lane];
    if (rope.state !== 'cut') continue;
    const t = Math.max(0, nowS - rope.atS);
    const weight = Math.min(1, 0.25 + OBJECTS[labStore.getState().bodies[lane].objectId].massKg / 5);
    tilt += 0.011 * weight * Math.exp(-4.5 * t) * Math.sin(19 * t);
  }
  return tilt;
}

/** Computes the drawn state of one body. */
function updateBody(lane: Lane, nowS: number, nowMs: number, deltaS: number): void {
  const state = labStore.getState();
  const body = state.bodies[lane];
  const drawn = rigView.bodies[lane];
  const moment = momentAt(body, state.world, nowS);
  bodyPose(body, moment, nowS, scratch);

  let roll = scratch.roll;
  if (body.mode === 'held') roll += Math.max(-CARRY_TILT_MAX, Math.min(CARRY_TILT_MAX, hands.sidewaysSpeed(lane) * -CARRY_TILT));
  // Changing hands must not make the object jump to another angle: keep the difference and let it fade.
  const mode = modeBefore[lane];
  if (mode !== null && mode !== body.mode) extraRoll[lane] = body.mode === 'hanging' ? 0 : drawn.roll - roll;
  modeBefore[lane] = body.mode;
  extraRoll[lane] *= Math.exp(-TURN_FADE * deltaS);
  roll += extraRoll[lane];

  stepSpring(depth[lane], body.mode === 'held' ? HELD_Z : 0, HELD_Z_OMEGA, 1, deltaS);
  if (body.mode === 'hanging') depth[lane].value = depth[lane].velocity = 0;

  drawn.x = scratch.x;
  // Whatever the turn, the lowest point stays exactly at the physical height.
  drawn.y = metresToUnits(moment.heightM) + halfHeight(body.objectId, roll);
  drawn.z = depth[lane].value;
  drawn.roll = roll;
  drawn.scale = body.mode === 'hanging' ? Math.max(0.02, popIn((nowMs - ropeTracker.ropes[lane].rehungAtMs) / REHANG_MS)) : 1;
  if (body.mode === 'released') drawn.restingS = moment.landsAtS === null ? -1 : nowS - moment.landsAtS;
  else drawn.restingS = Math.min(0.45, drawn.restingS) - deltaS;
}

/** Eases every highlight towards what the visitor is doing. */
function updateGlow(deltaS: number): void {
  const ease = 1 - Math.exp(-GLOW_RATE * deltaS);
  for (const target of RIG_TARGETS) {
    const wanted = Math.max(
      rigFocus.keyboard === target ? GLOW.keyboard : 0,
      rigFocus.hover === target ? GLOW.hover : 0,
      rigFocus.active.has(target) ? GLOW.active : 0,
    );
    rigView.glow[target] += (wanted - rigView.glow[target]) * ease;
  }
}

/** Advances the hands and computes this frame. Call once per frame, after the lab clock and before anything reads `rigView`. */
export function updateRig(realDeltaS: number): void {
  const nowMs = performance.now();
  swipe.tick(nowMs);
  hands.step(realDeltaS);
  const nowS = labStore.now();
  if (loadSize.value < 0) loadSize.value = loadHeight();
  stepSpring(loadSize, loadHeight(), 16, 1, realDeltaS);
  rigView.beamY = metresToUnits(labStore.getState().rigHeightM) + loadSize.value + ROPE_LENGTH;
  rigView.beamTilt = beamKick(nowS);
  for (const lane of LANES) updateBody(lane, nowS, nowMs, realDeltaS);
  updateGlow(realDeltaS);
}

/** Height of the point where the rope of a lane leaves the beam. */
export function ropeTopY(lane: Lane): number {
  return rigView.beamY + (LANE_X[lane] - MAST.x) * rigView.beamTilt;
}

/** Full length of the rope of a lane between the beam and its hanging object. */
export function ropeLength(lane: Lane): number {
  const { rigHeightM, bodies } = labStore.getState();
  return rigView.beamY - metresToUnits(rigHeightM) - 2 * OBJECTS[bodies[lane].objectId].displayRadius;
}
