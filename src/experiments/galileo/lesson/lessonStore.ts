/**
 * The lesson store: where the visitor is in the story, what they guessed and what the last drop showed.
 * It listens to the lab store; it holds React state only and never changes per frame.
 */
import { useSyncExternalStore } from 'react';
import { storyLayout } from '../../../story/metrics';
import { labStore, type LabStore } from '../state/labStore';
import type { ObjectId, PlaceId } from '../types';
import { challengesOf, type ChallengeId } from './challenges';
import { readOutcome, type Guess, type Outcome } from './outcome';

/** The five steps of the story. */
export type StepId = 'guess' | 'do' | 'explain' | 'story' | 'change';

/** Everything the story needs to draw itself. */
export interface LessonState {
  step: StepId;
  /** True while the panel or sheet is unfolded. */
  open: boolean;
  /** The answer for the present pair of objects, or null. */
  guess: Guess | null;
  /** True when the visitor chose not to guess. */
  skipped: boolean;
  /** Result of the last finished drop, or null while anything hangs, is held or falls. */
  outcome: Outcome | null;
  /** True while the imagined world is shown beside the real one. */
  imagined: boolean;
  /** False when the 3D scene cannot be shown. Then a guess is answered at once, because nobody can cut the ropes. */
  hasScene: boolean;
  /** Challenges completed so far; replays never add new ones, and completed ones stay. */
  done: readonly ChallengeId[];
}

/** Public shape of the lesson store. All methods can be passed around without `this`. */
export interface LessonStore {
  getState: () => LessonState;
  subscribe: (listener: () => void) => () => void;
  /** Opens a step; it also unfolds the story. */
  goTo: (step: StepId) => void;
  setOpen: (open: boolean) => void;
  /** Answers the question for the present pair. Objects already dropped go back up: a guess comes before its drop. */
  makeGuess: (guess: Guess) => void;
  skipGuess: () => void;
  setImagined: (on: boolean) => void;
  /** Hangs up this pair at this height and asks for a new guess. */
  tryPair: (a: ObjectId, b: ObjectId, heightM: number) => void;
  /** Switches to `place`, hangs up this pair at this height (default tuning) and asks for a new guess. */
  tryPlace: (place: PlaceId, a: ObjectId, b: ObjectId, heightM: number) => void;
  /** Shows the imagined world and hangs the present objects up again, ready to cut. */
  dropInImaginedWorld: () => void;
  /** Lets the scene move the beam with inertia instead of at once; returns the function that undoes it. */
  setRigMover: (move: (heightM: number) => void) => () => void;
  setHasScene: (hasScene: boolean) => void;
}

/** True when the story is a sheet that covers the tools at the present size of the window. */
function isSheetNow(): boolean {
  return storyLayout({ width: window.innerWidth, height: window.innerHeight }) === 'sheet';
}

/** One real frame while a drop is finished without a scene, seconds. */
const BLIND_FRAME_S = 0.1;

/** Creates a lesson at its beginning, following `lab`. `isSheet` tells whether the open story covers the tools. */
export function createLessonStore(lab: LabStore, isSheet: () => boolean = isSheetNow): LessonStore {
  let state: LessonState = {
    step: 'guess', open: true, guess: null, skipped: false, outcome: null, imagined: false, hasScene: true, done: [],
  };
  let bodies = lab.getState().bodies;
  let place = lab.getState().world.id;
  let replays = lab.getState().replays;
  let moveRig = lab.setRigHeight;
  const listeners = new Set<() => void>();

  /** Merges a change and tells the listeners, unless nothing is different. */
  const set = (change: Partial<LessonState>): void => {
    const next = { ...state, ...change };
    if ((Object.keys(next) as (keyof LessonState)[]).every((key) => next[key] === state[key])) return;
    state = next;
    listeners.forEach((listener) => listener());
  };

  /** The step to show next. Somebody reading the later steps is not called away. */
  const unlessReading = (step: StepId): StepId => (state.step === 'story' || state.step === 'change' ? state.step : step);

  /** Notes the result once both have landed. A replay counts nothing new. */
  const noteLanding = (): void => {
    const labState = lab.getState();
    if (labState.replays > 0) return;
    const outcome = readOutcome(labState, lab.now());
    if (!outcome) return;
    const found = challengesOf(outcome, labState.world.id);
    const missing = found.filter((id) => !state.done.includes(id));
    const done = missing.length > 0 ? [...state.done, ...missing] : state.done;
    set({ outcome, done, step: unlessReading('explain') });
  };

  /** Follows everything that happens to the place, the replays and the two objects. */
  const followLab = (): void => {
    const labState = lab.getState();
    const beforeBodies = bodies;
    const beforePlace = place;
    const beforeReplays = replays;
    bodies = labState.bodies;
    place = labState.world.id;
    replays = labState.replays;

    // A replay keeps the outcome, guess and step unchanged.
    if (replays > beforeReplays) return;

    const placeChanged = place !== beforePlace;
    const imagined = place !== 'earth' ? false : state.imagined;
    if (placeChanged || (bodies !== beforeBodies && bodies.some((body) => {
      const old = beforeBodies[body.lane];
      return body.objectId !== old.objectId || body.tuning.mass !== old.tuning.mass || body.tuning.size !== old.tuning.size;
    }))) {
      set({ guess: null, skipped: false, outcome: null, imagined, step: unlessReading('guess') });
      return;
    }
    if (bodies === beforeBodies) {
      if (imagined !== state.imagined) set({ imagined });
      return;
    }
    const isDropped = bodies.some((body) => body.mode === 'released' && beforeBodies[body.lane].mode !== 'released');
    set({ outcome: null, imagined, step: isDropped || state.step === 'explain' ? 'do' : state.step });
    noteLanding();
  };

  /** Puts everything back on the ropes with a running clock, so that the next cut really drops something. */
  const getReady = (): void => {
    lab.reset();
    if (lab.getState().paused) lab.togglePause();
  };

  /** Asks for the cut. Without a scene nobody can cut, so the drop is done here, straight to its end. */
  const askForDrop = (change: Partial<LessonState>): void => {
    getReady();
    set({ ...change, step: 'do', open: state.hasScene ? !isSheet() : true });
    if (state.hasScene) return;
    lab.cutRopes([0, 1]);
    while (!state.outcome) lab.advance(BLIND_FRAME_S);
  };

  lab.subscribe(followLab);
  lab.onBothLanded(noteLanding);

  return {
    getState: () => state,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    goTo: (step) => set({ step, open: true }),
    setOpen: (open) => set({ open }),
    makeGuess: (guess) => askForDrop({ guess, skipped: false }),
    skipGuess: () => askForDrop({ guess: null, skipped: true }),
    setImagined: (imagined) => {
      if (imagined && lab.getState().world.id !== 'earth') lab.setPlace('earth');
      set({ imagined });
    },
    tryPair: (a, b, heightM) => {
      getReady();
      lab.setObject(0, a);
      lab.setObject(1, b);
      moveRig(heightM);
      set({ guess: null, skipped: false, step: 'guess', open: true });
    },
    tryPlace: (targetPlace, a, b, heightM) => {
      if (lab.getState().world.id !== targetPlace) lab.setPlace(targetPlace);
      getReady();
      lab.setObject(0, a);
      lab.setObject(1, b);
      moveRig(heightM);
      set({ guess: null, skipped: false, outcome: null, imagined: targetPlace === 'earth' ? state.imagined : false, step: 'guess', open: true });
    },
    dropInImaginedWorld: () => {
      if (lab.getState().world.id !== 'earth') lab.setPlace('earth');
      askForDrop({ imagined: true });
    },
    setRigMover: (move) => {
      moveRig = move;
      return () => { moveRig = lab.setRigHeight; };
    },
    setHasScene: (hasScene) => {
      set({ hasScene });
      if (!hasScene && state.step === 'do') askForDrop({});
    },
  };
}

/** The lesson shown on the Galileo page. */
export const lessonStore = createLessonStore(labStore);

/** Reads part of the lesson; the component re-renders only when that part changes. Select single values or stable objects. */
export function useLesson<T>(selector: (state: LessonState) => T): T {
  const get = () => selector(lessonStore.getState());
  return useSyncExternalStore(lessonStore.subscribe, get, get);
}
