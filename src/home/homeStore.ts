/**
 * Where the visitor stands in the row, and into which diorama the camera is flying. It outlives the page, so a visitor who
 * comes back from an experiment stands in front of it. What moves in every frame belongs to the scene, not here.
 */
import { createStoreHook } from '../lab/storeHook';
import type { ExperimentId } from '../router/routes';
import { STOPS } from './catalogue';

export interface HomeState {
  /** Index in STOPS of the diorama in the middle. */
  stop: number;
  /** The experiment the camera is flying into, or null. While flying nothing else can be chosen. */
  entering: ExperimentId | null;
  /** True right after coming back from an experiment so the home camera flies back out to the row. */
  returning: boolean;
}

/** Public shape of the store. All methods can be passed around without `this`. */
export interface HomeStore {
  getState: () => HomeState;
  /** Calls `listener` after every change; returns the unsubscribe function. */
  subscribe: (listener: () => void) => () => void;
  /** Goes to a stop, limited to the row. */
  goTo: (stop: number) => void;
  /** Starts the flight into the diorama in the middle. Does nothing in front of a covered one. */
  enter: () => void;
  /** Ends the flight: the experiment's page has taken over, or the home page appears again. */
  arrive: () => void;
  /** Stands in front of an experiment at once, for a visitor who comes back from it. */
  standAt: (id: ExperimentId) => void;
  /** Stands in front of an experiment and asks the home scene to fly smoothly back out to the row. */
  returnTo: (id: ExperimentId) => void;
}

/** Creates an independent row, at its oldest experiment. */
export function createHomeStore(): HomeStore {
  let state: HomeState = { stop: 0, entering: null, returning: false };
  const listeners = new Set<() => void>();

  /** Merges a change and tells the listeners, unless nothing is different. */
  const set = (change: Partial<HomeState>): void => {
    const next = { ...state, ...change };
    if (next.stop === state.stop && next.entering === state.entering && next.returning === state.returning) return;
    state = next;
    listeners.forEach((listener) => listener());
  };

  return {
    getState: () => state,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    goTo: (stop) => {
      if (state.entering !== null || !Number.isFinite(stop)) return;
      set({ stop: Math.min(STOPS.length - 1, Math.max(0, Math.round(stop))), returning: false });
    },
    enter: () => {
      if (state.entering === null) set({ entering: STOPS[state.stop]!.opens, returning: false });
    },
    arrive: () => set({ entering: null, returning: false }),
    standAt: (id) => set({ stop: STOPS.findIndex((stop) => stop.opens === id), entering: null, returning: false }),
    returnTo: (id) => set({ stop: STOPS.findIndex((stop) => stop.opens === id), entering: null, returning: true }),
  };
}

/** The row on the home page. */
export const homeStore = createHomeStore();

/** Reads part of the state in a component. */
export const useHome = createStoreHook(homeStore);
