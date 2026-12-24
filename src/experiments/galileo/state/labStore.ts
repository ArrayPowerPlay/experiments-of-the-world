/**
 * The lab store: visitor choices (React state) plus the lab clock (deliberately NOT React state).
 * GalileoScene calls `advance` once per frame; everybody else reads `now()` inside their own frame loop.
 */
import { useMemo, useSyncExternalStore } from 'react';
import { momentAt } from '../physics';
import type { LabState, Lane, ObjectId } from '../types';
import { initialLabState, labReducer, type LabAction } from './labReducer';

/** Longest real frame that counts, seconds. Coming back to a hidden tab must not skip the fall. */
const MAX_FRAME_S = 0.1;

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
  /** Chooses the object of a lane; released bodies go back on their ropes. */
  setObject: (lane: Lane, id: ObjectId) => void;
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
  let timeS = 0;
  /** Kept ready, so that the clock needs a single comparison per frame. */
  let landingS = Infinity;
  const listeners = new Set<() => void>();
  const landingListeners = new Set<() => void>();

  /** Runs the reducer and tells listeners only when something really changed. */
  const dispatch = (action: LabAction): void => {
    const next = labReducer(state, action, timeS);
    if (next === state) return;
    if (next.bodies !== state.bodies) landingS = bothLandAt(next, timeS);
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
    now: () => timeS,
    advance: (realDeltaS) => {
      if (state.paused || !(realDeltaS > 0)) return;
      const before = timeS;
      timeS += Math.min(realDeltaS, MAX_FRAME_S) * state.speed;
      if (before < landingS && timeS >= landingS) landingListeners.forEach((listener) => listener());
    },
    setObject: (lane, id) => dispatch({ type: 'setObject', lane, id }),
    setRigHeight: (heightM) => dispatch({ type: 'setRigHeight', heightM }),
    cutRopes: (lanes) => dispatch({ type: 'cutRopes', lanes }),
    grab: (lane) => dispatch({ type: 'grab', lane }),
    carry: (lane, heightM, x) => dispatch({ type: 'carry', lane, heightM, x }),
    letGo: (lane) => dispatch({ type: 'letGo', lane }),
    reset: () => dispatch({ type: 'reset' }),
    setSpeed: (speed) => dispatch({ type: 'setSpeed', speed }),
    togglePause: () => dispatch({ type: 'togglePause' }),
  };
}

/** The lab shown on the Galileo page. */
export const labStore = createLabStore();

/** True when two selected values are the same, or are plain objects/arrays with the same entries. */
function sameSelection(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  const keys = Object.keys(a);
  if (keys.length !== Object.keys(b).length) return false;
  return keys.every((key) => Object.is(Reflect.get(a, key), Reflect.get(b, key)));
}

/** Wraps a selector so that an equal result keeps its identity: React then sees "no change". */
function stableSelection<T>(selector: (state: LabState) => T): () => T {
  let last: { state: LabState; value: T } | null = null;
  return () => {
    const state = labStore.getState();
    if (last?.state === state) return last.value;
    const value = selector(state);
    last = { state, value: last && sameSelection(last.value, value) ? last.value : value };
    return last.value;
  };
}

/** Reads part of the lab state; the component re-renders only when that part changes. Never use it for time. */
export function useLab<T>(selector: (state: LabState) => T): T {
  const getSelection = useMemo(() => stableSelection(selector), [selector]);
  return useSyncExternalStore(labStore.subscribe, getSelection, getSelection);
}
