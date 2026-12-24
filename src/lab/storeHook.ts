/** Turns a plain store (state plus listeners) into a React hook that reads one part of it. */
import { useMemo, useSyncExternalStore } from 'react';

/** What the hook needs of a store. The state must be a new object after every change. */
export interface ReadableStore<S> {
  getState: () => S;
  /** Calls `listener` after every change; returns the unsubscribe function. */
  subscribe: (listener: () => void) => () => void;
}

/** True when two selected values are the same, or are plain objects/arrays with the same entries. */
function sameSelection(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  const keys = Object.keys(a);
  if (keys.length !== Object.keys(b).length) return false;
  return keys.every((key) => Object.is(Reflect.get(a, key), Reflect.get(b, key)));
}

/** Wraps a selector so that an equal result keeps its identity: React then sees "no change". */
function stableSelection<S, T>(getState: () => S, selector: (state: S) => T): () => T {
  let last: { state: S; value: T } | null = null;
  return () => {
    const state = getState();
    if (last?.state === state) return last.value;
    const value = selector(state);
    last = { state, value: last && sameSelection(last.value, value) ? last.value : value };
    return last.value;
  };
}

/** Creates the hook of one store. A component re-renders only when the part it selects changes. Never use it for time. */
export function createStoreHook<S>(store: ReadableStore<S>): <T>(selector: (state: S) => T) => T {
  return function useStore<T>(selector: (state: S) => T): T {
    const getSelection = useMemo(() => stableSelection(store.getState, selector), [selector]);
    return useSyncExternalStore(store.subscribe, getSelection, getSelection);
  };
}
