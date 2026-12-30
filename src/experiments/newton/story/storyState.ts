/**
 * Where the visitor is in the story of the Newton lesson, what they guessed,
 * and which challenges they have completed. Outlives the page like the lesson store does.
 */
import { createStoreHook } from '../../../lab/storeHook';
import { storyLayout } from '../../../story/metrics';
import type { Guess } from '../content/types';
import { newtonStore } from '../state/newtonStore';
import type { ChallengeId } from './challenges';

/** The five steps of the story. */
export type StepId = 'guess' | 'do' | 'explain' | 'story' | 'change';

/** Everything the story panel needs to render itself. */
export interface StoryState {
  step: StepId;
  /** True while the panel or sheet is unfolded. */
  open: boolean;
  guess: Guess | null;
  /** True when the visitor chose to skip guessing. */
  skipped: boolean;
  /** True once the visitor has turned the first prism far enough away from 0° to seek least deviation. */
  turnedAway: boolean;
  /** Challenges completed so far, in the order they were completed. */
  done: readonly ChallengeId[];
  /** False when the 3D scene cannot be shown; then a guess leads straight to the explanation. */
  hasScene: boolean;
}

/** Public shape of the Newton story store. All methods can be passed around without `this`. */
export interface StoryStore {
  getState: () => StoryState;
  /** Calls `listener` after every change; returns the unsubscribe function. */
  subscribe: (listener: () => void) => () => void;
  /** Opens a step and unfolds the story. */
  goTo: (step: StepId) => void;
  setOpen: (open: boolean) => void;
  /** Saves the visitor's guess and moves on to the scene (or explanation when there is no scene). */
  makeGuess: (guess: Guess) => void;
  /** Skips guessing and moves on to the scene (or explanation when there is no scene). */
  skipGuess: () => void;
  /** Marks that the visitor turned the prism away from minimum deviation. */
  noteTurnedAway: () => void;
  /** Marks one or more challenges as done. */
  noteChallenges: (ids: readonly ChallengeId[]) => void;
  /** Resets the lesson and story back to the start; readers of later steps stay there. */
  startOver: () => void;
  setHasScene: (hasScene: boolean) => void;
}

const NOTHING_DONE = { guess: null, skipped: false, turnedAway: false, done: [] } as const satisfies Partial<StoryState>;

/** True when the story renders as a bottom sheet at the current window size. */
function isSheetNow(): boolean {
  return storyLayout({ width: window.innerWidth, height: window.innerHeight }) === 'sheet';
}

/** Creates an independent Newton story store. */
export function createStoryState(resetLab: () => void, isSheet: () => boolean = isSheetNow): StoryStore {
  let state: StoryState = { step: 'guess', open: true, ...NOTHING_DONE, hasScene: true };
  const listeners = new Set<() => void>();

  const set = (change: Partial<StoryState>): void => {
    const next = { ...state, ...change };
    if ((Object.keys(next) as (keyof StoryState)[]).every((key) => next[key] === state[key])) return;
    state = next;
    listeners.forEach((listener) => listener());
  };

  const unlessReading = (step: StepId): StepId => (state.step === 'story' || state.step === 'change' ? state.step : step);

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
    noteTurnedAway: () => {
      if (!state.turnedAway) set({ turnedAway: true });
    },
    noteChallenges: (ids) => {
      if (ids.length === 0) return;
      const next = [...state.done];
      let added = false;
      for (const id of ids) {
        if (!next.includes(id)) {
          next.push(id);
          added = true;
        }
      }
      if (added) set({ done: next });
    },
    startOver: () => {
      resetLab();
      set({ ...NOTHING_DONE, step: unlessReading('guess') });
    },
    setHasScene: (hasScene) => set({ hasScene, step: !hasScene && state.step === 'do' ? 'explain' : state.step }),
  };
}

/** Shared Newton story store. */
export const storyState = createStoryState(newtonStore.reset);

/** Reads part of the Newton story store inside a component. */
export const useStoryState = createStoreHook(storyState);
