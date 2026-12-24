/**
 * A small handle on `window.__lab` for pictures of exact moments and browser tests. Exists in development, and in the
 * published build only when the address contains `?e2e`. Every experiment adds its own places and stores to it.
 */
import type { RootState } from '@react-three/fiber';

/** The part every experiment offers; the picture scripts of the skill use only this. */
export interface BaseTestHandle {
  store: { now: () => number };
  /** Stops or restarts the lab clock without the visitor-visible pause. */
  freeze: (frozen: boolean) => void;
  /** Moves the lab clock forward to an exact time. It cannot go back, and does nothing while the visitor has paused. */
  setLabTime: (timeS: number) => void;
  /** Number of frames drawn since the scene appeared, to wait for a new picture. */
  frames: () => number;
  /** Camera, renderer and scene. The camera rig may move the camera again on the next frame. */
  three: () => RootState;
}

/** What the handle needs to move time; `rate` is the present speed in lab seconds per real second, 0 while paused. */
export interface TestedStore {
  now: () => number;
  advance: (realDeltaS: number) => void;
  rate: () => number;
}

declare global {
  interface Window { __lab?: BaseTestHandle }
}

/** Longest step while moving to a time: the clock ignores anything beyond it. */
const STEP_S = 0.1;

let frozen = false;
let frames = 0;

/** Counts a frame; true while a test holds the clock. Call it once per frame, before the clock moves. */
export function countFrame(): boolean {
  frames += 1;
  return frozen;
}

/** Installs the handle when allowed; returns the function that removes it. `extend` adds what one experiment offers. */
export function installTestHandle<H extends BaseTestHandle>(
  get: () => RootState, store: TestedStore, extend: (base: BaseTestHandle) => H,
): () => void {
  if (!import.meta.env.DEV && !new URLSearchParams(window.location.search).has('e2e')) return () => undefined;
  frozen = false;
  frames = 0;
  const handle = extend({
    store: { now: store.now },
    freeze: (value) => { frozen = value; },
    setLabTime: (timeS) => {
      for (let rate = store.rate(); rate > 0 && timeS - store.now() > 1e-9; rate = store.rate()) {
        store.advance(Math.min(STEP_S, (timeS - store.now()) / rate));
      }
    },
    frames: () => frames,
    three: get,
  });
  window.__lab = handle;
  return () => {
    // The next scene may already have put its own handle here; then neither handle nor clock are ours any more.
    if (window.__lab !== handle) return;
    delete window.__lab;
    frozen = false;
  };
}
