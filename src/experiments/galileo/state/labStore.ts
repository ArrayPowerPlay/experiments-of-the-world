/**
 * The lab store: visitor choices (React state) plus the lab clock (deliberately NOT React state).
 * GalileoScene calls `advance` once per frame; everybody else reads `now()` inside their own frame loop.
 */
import { createLabClock } from '../../../lab/clock';
import { createStoreHook } from '../../../lab/storeHook';
import { momentAt } from '../physics';
import type { LabState, Lane, ObjectId, PlaceId, Tuning } from '../types';
import { initialLabState, labReducer, type LabAction } from './labReducer';

/** Public shape of a lab store. All methods can be passed around without `this`. */
export interface LabStore {
  getState: () => LabState;
  /** Calls `listener` after every state change (never for clock ticks); returns the unsubscribe function. */
  subscribe: (listener: () => void) => () => void;
  /**
   * Calls `listener` once per drop, in the clock tick in which the second object touches the ground.
   * An object let go on the ground needs no tick: then only `subscribe` is called.
   */
  onBothLanded: (listener: () => void) => () => void;
  /** Current lab time in seconds. */
  now: () => number;
  /** Moves the clock by one real frame, scaled by `speed`; does nothing while paused. */
  advance: (realDeltaS: number) => void;
  /** Switches to another place, hangs both objects up again, and keeps the rest. */
  setPlace: (id: PlaceId) => void;
  /** Chooses the object of a lane; resets its tuning to 1,1; released bodies go back on their ropes. */
  setObject: (lane: Lane, id: ObjectId) => void;
  /** Sets mass (0.1..10) and size (0.5..2) factors for a lane; a released body goes back on its rope. */
  setTuning: (lane: Lane, tuning: Tuning) => void;
  /** Moves the rig (clamped); released bodies go back on their ropes, a held one stays in the hand. */
  setRigHeight: (heightM: number) => void;
  /** Releases every listed hanging body at the same instant. */
  cutRopes: (lanes: readonly Lane[]) => void;
  /** Takes a body in the hand exactly where it is now, also in mid-fall. */
  grab: (lane: Lane) => void;
  /** Moves a held body: lowest point in metres (0 to 45), scene x. */
  carry: (lane: Lane, heightM: number, x: number) => void;
  /** Drops a held body from where it is. */
  letGo: (lane: Lane) => void;
  /** Replays the same drop from the same places with the same delay, starting 0.5 s from now. */
  replay: () => void;
  /** Puts both bodies back on their ropes and keeps all choices. */
  reset: () => void;
  /** Lab seconds per real second, 0.1 to 1. */
  setSpeed: (speed: number) => void;
  togglePause: () => void;
}

/** Lab time at which the second object touches the ground, or Infinity while one hangs or is held. */
function bothLandAt({ bodies, world }: LabState, nowS: number): number {
  return Math.max(...bodies.map((body) => momentAt(body, world, nowS).landsAtS ?? Infinity));
}

/** Creates an independent lab, starting at time 0 with both objects on their ropes. */
export function createLabStore(): LabStore {
  let state = initialLabState();
  const clock = createLabClock();
  /** Kept ready, so that the clock needs a single comparison per frame. */
  let landingS = Infinity;
  const listeners = new Set<() => void>();
  const landingListeners = new Set<() => void>();

  /** Runs the reducer and tells listeners only when something really changed. */
  const dispatch = (action: LabAction): void => {
    const next = labReducer(state, action, clock.now());
    if (next === state) return;
    if (next.bodies !== state.bodies || next.world !== state.world) landingS = bothLandAt(next, clock.now());
    state = next;
    listeners.forEach((listener) => listener());
  };

  return {
    getState: () => state,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    onBothLanded: (listener) => {
      landingListeners.add(listener);
      return () => landingListeners.delete(listener);
    },
    now: clock.now,
    advance: (realDeltaS) => {
      const before = clock.now();
      clock.advance(realDeltaS, state.paused ? 0 : state.speed);
      if (before < landingS && clock.now() >= landingS) landingListeners.forEach((listener) => listener());
    },
    setPlace: (id) => dispatch({ type: 'setPlace', id }),
    setObject: (lane, id) => dispatch({ type: 'setObject', lane, id }),
    setTuning: (lane, tuning) => dispatch({ type: 'setTuning', lane, tuning }),
    setRigHeight: (heightM) => dispatch({ type: 'setRigHeight', heightM }),
    cutRopes: (lanes) => dispatch({ type: 'cutRopes', lanes }),
    grab: (lane) => dispatch({ type: 'grab', lane }),
    carry: (lane, heightM, x) => dispatch({ type: 'carry', lane, heightM, x }),
    letGo: (lane) => dispatch({ type: 'letGo', lane }),
    replay: () => dispatch({ type: 'replay' }),
    reset: () => dispatch({ type: 'reset' }),
    setSpeed: (speed) => dispatch({ type: 'setSpeed', speed }),
    togglePause: () => dispatch({ type: 'togglePause' }),
  };
}

/** The lab shown on the Galileo page. */
export const labStore = createLabStore();

/** Reads part of the lab state; the component re-renders only when that part changes. Never use it for time. */
export const useLab = createStoreHook(labStore);
