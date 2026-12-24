/**
 * Values that change in every frame (readings, the count), read about ten times a second for text.
 * Owner: front. This is a stub, though what it does is meant to stay.
 */
import { useSyncExternalStore } from 'react';
import { view, type SceneView } from '../scene/hands/hands';

const INTERVAL_MS = 100;

/** Looks again ten times a second. */
function tick(listener: () => void): () => void {
  const timer = window.setInterval(listener, INTERVAL_MS);
  return () => window.clearInterval(timer);
}

/** Reads one plain value (number, text, yes or no) of what is drawn. Round it in `select`, so that nothing renders in vain. */
export function useShown<T extends string | number | boolean>(select: (view: SceneView) => T): T {
  return useSyncExternalStore(tick, () => select(view));
}
