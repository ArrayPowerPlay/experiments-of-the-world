/** The present layout of the story frame, kept in step with the window. The rule itself is in metrics.ts. */
import { useSyncExternalStore } from 'react';
import { storyLayout } from './metrics';

/** Calls `listener` whenever the window changes its size; returns the unsubscribe function. */
function subscribe(listener: () => void) {
  window.addEventListener('resize', listener);
  return () => window.removeEventListener('resize', listener);
}

/** Layout for the window as it is now. */
const read = () => storyLayout({ width: window.innerWidth, height: window.innerHeight });

/** Returns 'panel' or 'sheet'; the component re-renders only when the answer changes. */
export function useStoryLayout(): 'panel' | 'sheet' {
  return useSyncExternalStore(subscribe, read, read);
}
