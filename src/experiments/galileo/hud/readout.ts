/**
 * The live numbers of one object, read from the physics a few times per second.
 * React must not re-render at 60 frames per second, so the source polls slowly and hands out a new object only when a
 * visible digit changed.
 */
import { useMemo, useSyncExternalStore } from 'react';
import { momentAt } from '../physics';
import { labStore, type LabStore } from '../state/labStore';
import type { Lane } from '../types';

/** Time between two looks at the clock. Ten per second reads as "live" without flickering digits. */
export const READOUT_INTERVAL_MS = 100;

/** What a tag shows. */
export interface Readout {
  /** Lowest point above the ground, rounded to 0.1 m. */
  heightM: number;
  /** Rounded to 0.1 m/s. */
  speedMps: number;
  /** Seconds from release to first contact. Null until the object has landed, so the answer is not given away. */
  fallS: number | null;
}

/** Rounds to one decimal, the precision on screen. */
function toTenth(value: number): number {
  return Math.round(value * 10) / 10;
}

/** Computes the numbers of a lane at the current lab time. */
function readLane(store: LabStore, lane: Lane): Readout {
  const { bodies, world } = store.getState();
  const body = bodies[lane];
  const { heightM, speedMps, landed, landsAtS } = momentAt(body, world, store.now());
  const fallS = landed && landsAtS !== null && body.releasedAtS !== null ? landsAtS - body.releasedAtS : null;
  return { heightM: toTenth(heightM), speedMps: toTenth(speedMps), fallS };
}

/** A subscribable source of the numbers of one lane, in the shape `useSyncExternalStore` expects. */
export function createReadoutSource(store: LabStore, lane: Lane) {
  let last = readLane(store, lane);
  return {
    /** Returns the current numbers; the same object as before when no digit changed. */
    get: (): Readout => {
      const next = readLane(store, lane);
      const same = next.heightM === last.heightM && next.speedMps === last.speedMps && next.fallS === last.fallS;
      if (!same) last = next;
      return last;
    },
    /** Calls `listener` at a slow steady beat and right after every action; returns the unsubscribe function. */
    subscribe: (listener: () => void): (() => void) => {
      const timer = setInterval(listener, READOUT_INTERVAL_MS);
      const unsubscribe = store.subscribe(listener);
      return () => {
        clearInterval(timer);
        unsubscribe();
      };
    },
  };
}

/** Live numbers of one lane of the lab on this page. */
export function useReadout(lane: Lane): Readout {
  const source = useMemo(() => createReadoutSource(labStore, lane), [lane]);
  return useSyncExternalStore(source.subscribe, source.get);
}
