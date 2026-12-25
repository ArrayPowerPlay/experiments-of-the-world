/**
 * Where the visitor is in the story of the Eratosthenes lesson, what they guessed and whether they have measured the Earth.
 * The camera and the tools read `open` here too, because they make room for the panel. It outlives the page like the lesson does.
 */
import { createStoreHook } from '../../../lab/storeHook';
import { storyLayout } from '../../../story/metrics';
import type { Guess } from '../content/types';
import { eraStore } from './labStore';

/** The five steps of the story. */
export type StepId = 'guess' | 'do' | 'explain' | 'story' | 'change';

/** Everything the story needs to draw itself. */
export interface StoryState {
  step: StepId;
  /** True while the panel or sheet is unfolded. */
  open: boolean;
  guess: Guess | null;
  /** True when the visitor chose not to guess. */
  skipped: boolean;
  /** True once the sun stood above the well and the count around the Earth has ended. */
  measured: boolean;
  /** False when the 3D scene cannot be shown. Then a guess is answered at once, because nobody can drag the sun. */
  hasScene: boolean;
}

/** Public shape of the story. All methods can be passed around without `this`. */
export interface StoryStore {
  getState: () => StoryState;
  /** Calls `listener` after every change; returns the unsubscribe function. */
  subscribe: (listener: () => void) => () => void;
  /** Opens a step; it also unfolds the story. */
  goTo: (step: StepId) => void;
  setOpen: (open: boolean) => void;
  /** Answers the question, or changes the answer. Nothing in the scene is reset: the answer does not depend on it. */
  makeGuess: (guess: Guess) => void;
  skipGuess: () => void;
  /** To be called when the count has ended. Only the first time leads on to the explanation; it never folds or unfolds. */
  noteMeasured: () => void;
  /** Everything as at the first visit, in the scene too. Somebody reading the later steps stays there. */
  startOver: () => void;
  setHasScene: (hasScene: boolean) => void;
}

/** What a visitor has not done yet. */
const NOTHING_DONE = { guess: null, skipped: false, measured: false } as const satisfies Partial<StoryState>;

/** True when the story is a sheet that covers the tools at the present size of the window. */
function isSheetNow(): boolean {
  return storyLayout({ width: window.innerWidth, height: window.innerHeight }) === 'sheet';
}

/** Creates a story at its beginning. `resetLab` puts the scene back; `isSheet` tells whether the open story covers the tools. */
export function createStoryState(resetLab: () => void, isSheet: () => boolean = isSheetNow): StoryStore {
  let state: StoryState = { step: 'guess', open: true, ...NOTHING_DONE, hasScene: true };
  const listeners = new Set<() => void>();

  /** Merges a change and tells the listeners, unless nothing is different. */
  const set = (change: Partial<StoryState>): void => {
    const next = { ...state, ...change };
    if ((Object.keys(next) as (keyof StoryState)[]).every((key) => next[key] === state[key])) return;
    state = next;
    listeners.forEach((listener) => listener());
  };

  /** The step to show next. Somebody reading the later steps is not called away. */
  const unlessReading = (step: StepId): StepId => (state.step === 'story' || state.step === 'change' ? state.step : step);

  /** After the question: on to the scene, with a free view of it, or straight to the explanation when there is none. */
  const leaveQuestion = (change: Pick<StoryState, 'guess' | 'skipped'>): void => {
    set({ ...change, ...(state.hasScene ? { step: 'do', open: !isSheet() } : { step: 'explain', open: true }) });
  };

  return {
    getState: () => state,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    goTo: (step) => set({ step, open: true }),
    setOpen: (open) => set({ open }),
    makeGuess: (guess) => leaveQuestion({ guess, skipped: false }),
    skipGuess: () => leaveQuestion({ guess: null, skipped: true }),
    noteMeasured: () => {
      if (!state.measured) set({ measured: true, step: unlessReading('explain') });
    },
    startOver: () => {
      resetLab();
      set({ ...NOTHING_DONE, step: unlessReading('guess') });
    },
    setHasScene: (hasScene) => set({ hasScene, step: !hasScene && state.step === 'do' ? 'explain' : state.step }),
  };
}

/** The story of the Eratosthenes page. */
export const storyState = createStoryState(eraStore.reset);

/** Reads part of the story in a component. */
export const useStoryState = createStoreHook(storyState);
