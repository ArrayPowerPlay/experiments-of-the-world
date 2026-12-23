/**
 * A small remembered user preference (such as the language), shared by all components without a provider.
 * The chosen value lives in localStorage. Until one is chosen, a default is used, which may be detected from the browser.
 */
import { useSyncExternalStore } from 'react';

interface PreferenceOptions<T extends string> {
  /** localStorage key. */
  key: string;
  /** Every allowed value; anything else found in storage is ignored. */
  values: readonly T[];
  /** Returns the default, for example from the browser. Must be cheap: it runs on every read. */
  detect: () => T;
}

/** A readable, settable and observable preference. */
export interface Preference<T extends string> {
  get: () => T;
  set: (value: T) => void;
  /** React hook that returns the current value and re-renders when it changes. */
  use: () => T;
}

/**
 * Creates a preference. When storage is blocked (for example in a strict private window)
 * the choice is kept in memory, so it still works until the page is closed.
 */
export function createPreference<T extends string>(options: PreferenceOptions<T>): Preference<T> {
  const { key, values, detect } = options;
  const listeners = new Set<() => void>();
  let unsavedChoice: T | undefined;

  /** Returns the valid stored choice, if there is one and storage can be read. */
  function readStored(): T | undefined {
    try {
      const stored = localStorage.getItem(key);
      return values.find((value) => value === stored);
    } catch {
      return undefined;
    }
  }

  /** Returns the choice, or the detected default when nothing was chosen. */
  const get = () => unsavedChoice ?? readStored() ?? detect();

  /** Saves a choice and tells every subscriber. */
  function set(value: T) {
    try {
      localStorage.setItem(key, value);
      unsavedChoice = undefined;
    } catch {
      unsavedChoice = value;
    }
    listeners.forEach((notify) => notify());
  }

  /** Watches choices made here and in other browser tabs. */
  function subscribe(onChange: () => void) {
    listeners.add(onChange);
    window.addEventListener('storage', onChange);
    return () => {
      listeners.delete(onChange);
      window.removeEventListener('storage', onChange);
    };
  }

  return { get, set, use: () => useSyncExternalStore(subscribe, get) };
}
