/** Whether the story panel is open. The camera makes room for it, so both read it here. It outlives the page like the lesson does. */
import { createStoreHook } from '../../../lab/storeHook';

/** What is remembered about the panel. */
interface StoryState {
  open: boolean;
}

let state: StoryState = { open: true };
const listeners = new Set<() => void>();

/** The panel of the Eratosthenes page. */
export const storyState = {
  getState: (): StoryState => state,
  /** Calls `listener` after every change; returns the unsubscribe function. */
  subscribe: (listener: () => void): (() => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  /** Opens or folds the panel. */
  setOpen: (open: boolean): void => {
    if (open === state.open) return;
    state = { open };
    listeners.forEach((listener) => listener());
  },
};

/** Reads the state of the panel in a component. */
export const useStoryState = createStoreHook(storyState);
