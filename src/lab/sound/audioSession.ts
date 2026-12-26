/**
 * Shared WebAudio session for any experiment: lazily creates one AudioContext only
 * when unlocked by a visitor gesture, manages master volume, and supports suspend/dispose.
 */

/** Minimal AudioContext surface used by the session (allows lightweight fakes in tests). */
export interface AudioContextLike {
  state: AudioContextState;
  readonly destination: AudioDestinationNode;
  createGain: () => GainNode;
  resume: () => Promise<void>;
  suspend: () => Promise<void>;
  close: () => Promise<void>;
}

/** Options for creating an audio session. */
export interface AudioSessionOptions {
  /** Factory that constructs the browser AudioContext; invoked only inside `unlock()`. */
  createContext?: () => AudioContextLike | null;
  /** Initial master gain (0..1). Defaults to 0.7. */
  initialVolume?: number;
}

/** Public API of a shared audio session. */
export interface AudioSession {
  /** Returns the current AudioContext, or null if the visitor has not enabled sound yet. */
  getContext: () => AudioContextLike | null;
  /** Returns the master gain node every experiment connects to, or null before unlock. */
  getMasterGain: () => GainNode | null;
  /** Creates (if needed) and resumes the AudioContext. Call only from a user click/gesture. */
  unlock: () => AudioContextLike | null;
  /** Returns the current master volume (0..1). */
  getMasterVolume: () => number;
  /** Sets and clamps master volume (0..1). Safe to call before unlock. */
  setMasterVolume: (volume: number) => void;
  /** Suspends the context if running. Safe no-op before unlock. */
  suspend: () => void;
  /** Resumes the context if suspended. Safe no-op before unlock. */
  resume: () => void;
  /** Disconnects master gain, closes the context, and clears references. */
  dispose: () => void;
}

/** Clamps a number to [0, 1]. */
function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

/** Default factory using the browser's AudioContext when available. */
function defaultCreateContext(): AudioContextLike | null {
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  try {
    return new Ctor();
  } catch {
    return null;
  }
}

/** Creates an independent AudioSession instance. */
export function createAudioSession(options: AudioSessionOptions = {}): AudioSession {
  const createContext = options.createContext ?? defaultCreateContext;
  let volume = clamp01(options.initialVolume ?? 0.7);
  let context: AudioContextLike | null = null;
  let masterGain: GainNode | null = null;

  /** Lazily creates the context and master gain on first user gesture, or resumes if suspended. */
  const unlock = (): AudioContextLike | null => {
    if (!context || context.state === 'closed') {
      const created = createContext();
      if (!created) return null;
      context = created;
      masterGain = context.createGain();
      masterGain.gain.value = volume;
      masterGain.connect(context.destination);
    }
    if (context.state === 'suspended') {
      void context.resume().catch(() => {
        /* Browser may still block resume until a trusted gesture. */
      });
    }
    return context;
  };

  /** Sets master volume and updates the live gain node if it exists. */
  const setMasterVolume = (next: number): void => {
    volume = clamp01(next);
    if (masterGain) masterGain.gain.value = volume;
  };

  /** Suspends the audio context without destroying it. */
  const suspend = (): void => {
    if (!context || context.state !== 'running') return;
    void context.suspend().catch(() => {
      /* Ignore suspend errors during teardown. */
    });
  };

  /** Resumes a previously suspended audio context. */
  const resume = (): void => {
    if (!context || context.state !== 'suspended') return;
    void context.resume().catch(() => {
      /* Ignore resume errors without a gesture. */
    });
  };

  /** Releases the master gain node and closes the audio context. */
  const dispose = (): void => {
    if (masterGain) {
      try {
        masterGain.disconnect();
      } catch {
        /* Already disconnected. */
      }
      masterGain = null;
    }
    if (context) {
      const toClose = context;
      context = null;
      if (toClose.state !== 'closed') {
        void toClose.close().catch(() => {
          /* Ignore close errors during teardown. */
        });
      }
    }
  };

  return {
    getContext: () => context,
    getMasterGain: () => masterGain,
    unlock,
    getMasterVolume: () => volume,
    setMasterVolume,
    suspend,
    resume,
    dispose,
  };
}

/** Shared audio session used across experiments on the site. */
export const audioSession = createAudioSession();
