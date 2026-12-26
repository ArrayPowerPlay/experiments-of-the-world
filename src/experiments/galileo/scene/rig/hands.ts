/**
 * What the visitor's hands do: carried objects and the beam follow their target on a damped spring, so that heavy
 * things feel heavy. The spring result is written to the lab store every frame; the scene draws from the store, so an
 * object always falls from exactly where it is seen.
 * Uses REAL time: the visitor's hand is not in slow motion, and works while the lab is paused.
 */
import { CARRY_X_MAX, CARRY_X_MIN, HEIGHT_MAX_M, HEIGHT_MIN_M } from '../../layout';
import { DEFAULT_TUNING, objectOf } from '../../physics';
import type { LabStore } from '../../state/labStore';
import type { Lane, ObjectId, Tuning } from '../../types';
import { stepSpring, type SpringState } from '../../../../scene/motion/dampedSpring';

/** Quickest and slowest follow-up of the hand, rad/s, for the lightest and the heaviest object. */
const CARRY_OMEGA = { light: 26, heavy: 8 };
const CARRY_DAMPING = { light: 1, heavy: 0.72 };
/** Masses (kg) at which those limits are reached; in between the change is logarithmic, like our sense of weight. */
const MASS_RANGE = { light: 0.003, heavy: 5 };
/** The beam: a heavy carriage with a counterweight. */
const BEAM_OMEGA = 9;
const BEAM_DAMPING = 0.88;
/** The beam has arrived when closer than this (metres) and slower than this (m/s). */
const ARRIVED_M = 0.004;
const ARRIVED_MPS = 0.02;

/** Limits a value to [min, max]. */
function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** How quickly an object of this weight follows the hand. */
export function carryFeel(objectId: ObjectId, tuning: Tuning = DEFAULT_TUNING): { omega: number; damping: number } {
  const { light, heavy } = MASS_RANGE;
  const weight = clamp(Math.log(objectOf({ objectId, tuning }).massKg / light) / Math.log(heavy / light), 0, 1);
  return {
    omega: CARRY_OMEGA.light + (CARRY_OMEGA.heavy - CARRY_OMEGA.light) * weight,
    damping: CARRY_DAMPING.light + (CARRY_DAMPING.heavy - CARRY_DAMPING.light) * weight,
  };
}

/** One carried object. */
interface Carry {
  targetHeightM: number;
  targetX: number;
  /** Current place on the spring. `x` in scene units, `height` in metres. */
  readonly height: SpringState;
  readonly x: SpringState;
}

/** Hands of the visitor on one lab. */
export interface Hands {
  /** Takes an object in the hand where it is drawn (`x` includes decoration such as the feather's drift). */
  grab: (lane: Lane, x: number) => void;
  /** Where the hand wants the object: lowest point (m) and scene x. Out-of-range values are limited. */
  moveTo: (lane: Lane, heightM: number, x: number) => void;
  /** Moves the wanted place by a step (keyboard). */
  moveBy: (lane: Lane, heightM: number, x: number) => void;
  letGo: (lane: Lane) => void;
  /** Sideways speed of a carried object, scene units/s; 0 when not carried. Used to tilt it. */
  sidewaysSpeed: (lane: Lane) => number;
  /**
   * Wanted height of the rig, metres. The beam goes there with some inertia, and fallen objects are hung back first.
   * A cut or a dropped object always wins: it stops the beam where it is. `drag` is any object that stands for one
   * continuous drag: once something has fallen during that drag, its later moves are ignored.
   */
  moveBeamTo: (heightM: number, drag?: object) => void;
  /** Height the beam is on its way to, or null when it rests or was stopped by a drop. */
  beamTarget: () => number | null;
  /** Advances all springs by one real frame and writes the results to the store. */
  step: (realDeltaS: number) => void;
}

/** Creates the hands for `store`. */
export function createHands(store: LabStore): Hands {
  const carries: [Carry | null, Carry | null] = [null, null];
  const beam: SpringState = { value: 0, velocity: 0 };
  let beamTarget: number | null = null;
  let beamWritten = 0;
  let lastDrag: object | undefined;

  /** True while the store says this body is in the hand; a reset or another part of the page may have taken it away. */
  const isHeld = (lane: Lane): boolean => store.getState().bodies[lane].mode === 'held';

  /** True while an object is falling or lies on the ground. */
  const hasDropped = (): boolean => store.getState().bodies.some((body) => body.mode === 'released');

  const moveTo = (lane: Lane, heightM: number, x: number): void => {
    const carry = carries[lane];
    if (!carry || !Number.isFinite(heightM) || !Number.isFinite(x)) return;
    carry.targetHeightM = clamp(heightM, 0, HEIGHT_MAX_M);
    carry.targetX = clamp(x, CARRY_X_MIN, CARRY_X_MAX);
  };

  /** Moves one carried object along its spring. */
  const stepCarry = (lane: Lane, deltaS: number): void => {
    const carry = carries[lane];
    if (!carry) return;
    if (!isHeld(lane)) {
      carries[lane] = null;
      return;
    }
    const held = store.getState().bodies[lane];
    const { omega, damping } = carryFeel(held.objectId, held.tuning);
    stepSpring(carry.height, carry.targetHeightM, omega, damping, deltaS);
    stepSpring(carry.x, carry.targetX, omega, damping, deltaS);
    // The ground stops the spring instead of letting it swing below.
    if (carry.height.value < 0) {
      carry.height.value = 0;
      carry.height.velocity = Math.max(0, carry.height.velocity);
    }
    store.carry(lane, carry.height.value, carry.x.value);
  };

  /** Moves the beam along its spring until it has arrived, or until something is dropped: moving on would hang it back up. */
  const stepBeam = (deltaS: number): void => {
    if (beamTarget === null) return;
    if (hasDropped() || store.getState().rigHeightM !== beamWritten) {
      // Also stops when somebody else has set the height: they win.
      beamTarget = null;
      return;
    }
    stepSpring(beam, beamTarget, BEAM_OMEGA, BEAM_DAMPING, deltaS);
    beam.value = clamp(beam.value, HEIGHT_MIN_M, HEIGHT_MAX_M);
    const arrived = Math.abs(beam.value - beamTarget) < ARRIVED_M && Math.abs(beam.velocity) < ARRIVED_MPS;
    if (arrived) beam.value = beamTarget;
    store.setRigHeight(beam.value);
    beamWritten = store.getState().rigHeightM;
    if (arrived) beamTarget = null;
  };

  return {
    grab(lane, x) {
      store.grab(lane);
      const { heightM } = store.getState().bodies[lane];
      const startX = clamp(x, CARRY_X_MIN, CARRY_X_MAX);
      carries[lane] = {
        targetHeightM: heightM, targetX: startX, height: { value: heightM, velocity: 0 }, x: { value: startX, velocity: 0 },
      };
      store.carry(lane, heightM, startX);
    },
    moveTo,
    moveBy(lane, heightM, x) {
      const carry = carries[lane];
      if (carry) moveTo(lane, carry.targetHeightM + heightM, carry.targetX + x);
    },
    letGo(lane) {
      carries[lane] = null;
      store.letGo(lane);
    },
    sidewaysSpeed: (lane) => carries[lane]?.x.velocity ?? 0,
    moveBeamTo(heightM, drag) {
      if (!Number.isFinite(heightM)) return;
      const sameDrag = drag !== undefined && drag === lastDrag;
      lastDrag = drag;
      if (hasDropped()) {
        beamTarget = null;
        if (sameDrag) return;
        // By the rule of the store this hangs dropped objects back, here at the present height.
        store.setRigHeight(store.getState().rigHeightM);
      }
      if (beamTarget === null) {
        beam.value = beamWritten = store.getState().rigHeightM;
        beam.velocity = 0;
      }
      beamTarget = clamp(heightM, HEIGHT_MIN_M, HEIGHT_MAX_M);
    },
    beamTarget: () => (hasDropped() ? null : beamTarget),
    step(realDeltaS) {
      stepCarry(0, realDeltaS);
      stepCarry(1, realDeltaS);
      stepBeam(realDeltaS);
    },
  };
}
