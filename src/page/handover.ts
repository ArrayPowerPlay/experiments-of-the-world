/**
 * Carries the last drawn picture of a scene across a page change so the visitor never sees a flash while the next
 * scene starts up. The picture stays until the new scene has drawn three frames, then fades out in 0.45 s.
 */
import { createStoreHook } from '../lab/storeHook';

/** Number of frames the new scene must draw before the curtain begins fading. */
export const HANDOVER_FRAMES = 3;
/** Fade-out duration in milliseconds once the new scene is ready. */
export const HANDOVER_FADE_MS = 450;
/** Safety limit in milliseconds before giving up and clearing the curtain. */
export const HANDOVER_TIMEOUT_MS = 8000;

/** Current stage of the transition curtain. */
export type HandoverPhase = 'idle' | 'holding' | 'fading';

export interface HandoverState {
  /** Data URL of the captured canvas frame, or null when idle. */
  image: string | null;
  phase: HandoverPhase;
  /** Frames reported by the arriving scene since captureScene ran. */
  drawnFrames: number;
}

/** Public shape of the handover store. All methods can be passed around without `this`. */
export interface HandoverStore {
  getState: () => HandoverState;
  /** Calls `listener` after every state change; returns the unsubscribe function. */
  subscribe: (listener: () => void) => () => void;
  /** Captures the current canvas picture and starts holding it. Returns false if capture fails. */
  captureScene: (canvas: HTMLCanvasElement) => boolean;
  /**
   * Counts one frame drawn on `canvas`; starts fading after HANDOVER_FRAMES. Frames of the captured canvas itself do not
   * count: the old scene goes on drawing for a moment, until its page is taken away.
   */
  reportSceneFrame: (canvas: HTMLCanvasElement) => void;
  /** Clears the curtain and cancels any pending timers right away. */
  clear: () => void;
}

const IDLE: HandoverState = { image: null, phase: 'idle', drawnFrames: 0 };

/** Creates an independent handover store, useful for unit tests. */
export function createHandoverStore(): HandoverStore {
  let state: HandoverState = IDLE;
  /** The canvas the picture was taken from. */
  let captured: HTMLCanvasElement | null = null;
  let giveUpTimer: ReturnType<typeof setTimeout> | null = null;
  let fadeTimer: ReturnType<typeof setTimeout> | null = null;
  const listeners = new Set<() => void>();

  /** Cancels any active timeout or fade timer. */
  const cancelTimers = (): void => {
    if (giveUpTimer !== null) {
      clearTimeout(giveUpTimer);
      giveUpTimer = null;
    }
    if (fadeTimer !== null) {
      clearTimeout(fadeTimer);
      fadeTimer = null;
    }
  };

  /** Replaces state and notifies subscribers. */
  const set = (next: HandoverState): void => {
    state = next;
    listeners.forEach((listener) => listener());
  };

  /** Clears the curtain immediately. */
  const clear = (): void => {
    cancelTimers();
    captured = null;
    if (state.phase === 'idle' && state.image === null) return;
    set(IDLE);
  };

  /** Moves from holding to fading and schedules cleanup after the fade finishes. */
  const startFade = (): void => {
    if (giveUpTimer !== null) {
      clearTimeout(giveUpTimer);
      giveUpTimer = null;
    }
    set({ ...state, phase: 'fading', drawnFrames: HANDOVER_FRAMES });
    fadeTimer = setTimeout(clear, HANDOVER_FADE_MS);
  };

  return {
    getState: () => state,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    captureScene: (canvas) => {
      let image: string;
      try {
        image = canvas.toDataURL('image/png');
      } catch {
        return false;
      }
      if (!image || image === 'data:,') return false;
      cancelTimers();
      captured = canvas;
      set({ image, phase: 'holding', drawnFrames: 0 });
      giveUpTimer = setTimeout(clear, HANDOVER_TIMEOUT_MS);
      return true;
    },
    reportSceneFrame: (canvas) => {
      if (state.phase !== 'holding' || canvas === captured) return;
      const drawnFrames = state.drawnFrames + 1;
      if (drawnFrames >= HANDOVER_FRAMES) startFade();
      else set({ ...state, drawnFrames });
    },
    clear,
  };
}

/** Shared handover store used across pages. */
export const handoverStore = createHandoverStore();

/** Keeps the last drawn picture of `canvas` for the incoming page's curtain. */
export const captureScene = handoverStore.captureScene;

/** Reports that the incoming scene has drawn another frame. */
export const reportSceneFrame = handoverStore.reportSceneFrame;

/** Clears the handover curtain immediately. */
export const clearHandover = handoverStore.clear;

/** Reads part of the handover state inside a React component. */
export const useHandover = createStoreHook(handoverStore);
