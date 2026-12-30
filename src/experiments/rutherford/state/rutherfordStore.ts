/**
 * The store of the Rutherford gold-foil lesson: visitor-controlled apparatus state (React state)
 * and the lab clock (NOT React state). Follows the same pattern as `young/state/youngStore.ts`.
 */
import { createLabClock } from '../../../lab/clock';
import { createStoreHook } from '../../../lab/storeHook';
import {
  BURST_SIZES,
  ENERGY_RANGE_MEV,
  IMPACT_RANGE,
  MAX_FLASHES,
  MAX_TRACKS,
} from '../layout';
import { classifyAngle, deflectionDeg, runBurst } from '../physics';
import type {
  AtomModel,
  DetectorFlash,
  ParticleTrack,
  RutherfordState,
  ShotCount,
} from '../types';

export type { RutherfordState } from '../types';

/** Public shape of the Rutherford store. All methods can be passed around without `this`. */
export interface RutherfordStore {
  getState: () => RutherfordState;
  /** Calls `listener` after every state change (never for clock ticks); returns the unsubscribe function. */
  subscribe: (listener: () => void) => () => void;
  /** Current lab time in seconds. */
  now: () => number;
  /** Moves the lab clock forward by one real frame. */
  advance: (realDeltaS: number) => void;
  /** Lab seconds per real second (0 while paused). */
  rate: () => number;
  /** Sets the playback speed multiplier. Ignores non-finite or negative values. */
  setSpeed: (speed: number) => void;
  /** Pauses or resumes the lab clock without touching apparatus state. */
  setPaused: (paused: boolean) => void;
  /** Fires a single alpha particle using the current `impactParam` and `model`. */
  fireSingle: () => void;
  /** Fires a deterministic seeded burst of `count` particles (defaults to `state.burstSize`). */
  fireBurst: (count?: number) => void;
  /** Sets the normalised impact parameter `b / d0`, clamped to `IMPACT_RANGE`. */
  setImpactParam: (b: number) => void;
  /** Sets the alpha particle kinetic energy in MeV, clamped to `ENERGY_RANGE_MEV`. */
  setEnergyMev: (energyMev: number) => void;
  /** Switches the active atomic model between `'nuclear'` and `'plum'`. */
  setModel: (model: AtomModel) => void;
  /** Convenience wrapper for the real/imagined world toggle (`true` -> `'plum'`, `false` -> `'nuclear'`). */
  setImagined: (imagined: boolean) => void;
  /** Switches between the lab bench view (`false`) and inside-the-atom view (`true`). */
  setZoomAtomic: (zoom: boolean) => void;
  /** Sets the default burst size used by `fireBurst()`. */
  setBurstSize: (size: ShotCount) => void;
  /** Restores the initial apparatus state and clears recorded hits. The clock keeps going. */
  reset: () => void;
}

/** Initial apparatus state: real nuclear atom, slight offset aim, 5.5 MeV alpha beam, lab bench view. */
const INITIAL: RutherfordState = {
  model: 'nuclear',
  impactParam: IMPACT_RANGE.start,
  energyMev: ENERGY_RANGE_MEV.start,
  burstSize: 20,
  zoomAtomic: false,
  seed: 1909,
  shotSeq: 0,
  totalShots: 0,
  straightCount: 0,
  deflectedCount: 0,
  backscatterCount: 0,
  lastAngleDeg: null,
  lastShotAt: null,
  triedNuclear: false,
  triedPlum: false,
  flashes: [],
  tracks: [],
};

/** Clamps `value` to `[min, max]`. */
function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Keeps only the last `limit` items of an array. */
function capTail<T>(items: readonly T[], limit: number): readonly T[] {
  return items.length <= limit ? items : items.slice(items.length - limit);
}

/** Validates whether a number is one of the allowed `ShotCount` presets. */
function isShotCount(value: number): value is ShotCount {
  return (BURST_SIZES as readonly number[]).includes(value);
}

/** Creates an independent Rutherford lesson store with its lab clock at 0. */
export function createRutherfordStore(): RutherfordStore {
  let state: RutherfordState = INITIAL;
  let speed = 1;
  let paused = false;
  let nextItemId = 1;
  const clock = createLabClock();
  const listeners = new Set<() => void>();

  /** Replaces state and notifies listeners only when at least one field changed. */
  const change = (part: Partial<RutherfordState>): void => {
    const next = { ...state, ...part };
    if ((Object.keys(next) as (keyof RutherfordState)[]).every((key) => Object.is(next[key], state[key]))) return;
    state = next;
    listeners.forEach((listener) => listener());
  };

  /** Current effective clock rate (lab seconds per real second). */
  const currentRate = (): number => (paused ? 0 : speed);

  const fireSingle = (): void => {
    const bornAt = clock.now();
    const angleDeg = deflectionDeg(state.impactParam, state.model);
    const kind = classifyAngle(angleDeg);
    const id = nextItemId++;

    const flash: DetectorFlash = {
      id,
      angleDeg,
      kind,
      model: state.model,
      bornAt,
    };
    const track: ParticleTrack = {
      id,
      bOverD0: state.impactParam,
      angleDeg,
      kind,
      model: state.model,
      bornAt,
    };

    change({
      shotSeq: state.shotSeq + 1,
      totalShots: state.totalShots + 1,
      straightCount: state.straightCount + (kind === 'straight' ? 1 : 0),
      deflectedCount: state.deflectedCount + (kind === 'deflected' ? 1 : 0),
      backscatterCount: state.backscatterCount + (kind === 'backscatter' ? 1 : 0),
      lastAngleDeg: angleDeg,
      lastShotAt: bornAt,
      triedNuclear: state.triedNuclear || state.model === 'nuclear',
      triedPlum: state.triedPlum || state.model === 'plum',
      flashes: capTail([...state.flashes, flash], MAX_FLASHES),
      tracks: capTail([...state.tracks, track], MAX_TRACKS),
    });
  };

  const fireBurst = (count?: number): void => {
    const rawCount = count ?? state.burstSize;
    if (!Number.isFinite(rawCount) || rawCount <= 0) return;
    const n = Math.max(1, Math.floor(rawCount));
    const bornAt = clock.now();
    const burstSeed = state.seed + state.shotSeq * 97 + n * 13;
    const result = runBurst(n, state.model, burstSeed);

    const flashTail = result.samples.slice(-MAX_FLASHES);
    const trackTail = result.samples.slice(-MAX_TRACKS);

    const newFlashes: DetectorFlash[] = flashTail.map((sample) => ({
      id: nextItemId++,
      angleDeg: sample.angleDeg,
      kind: sample.kind,
      model: state.model,
      bornAt,
    }));

    const newTracks: ParticleTrack[] = trackTail.map((sample) => ({
      id: nextItemId++,
      bOverD0: sample.bOverD0,
      angleDeg: sample.angleDeg,
      kind: sample.kind,
      model: state.model,
      bornAt,
    }));

    change({
      shotSeq: state.shotSeq + 1,
      totalShots: state.totalShots + result.count,
      straightCount: state.straightCount + result.straight,
      deflectedCount: state.deflectedCount + result.deflected,
      backscatterCount: state.backscatterCount + result.backscatter,
      lastAngleDeg: result.lastAngleDeg,
      lastShotAt: bornAt,
      triedNuclear: state.triedNuclear || state.model === 'nuclear',
      triedPlum: state.triedPlum || state.model === 'plum',
      flashes: capTail([...state.flashes, ...newFlashes], MAX_FLASHES),
      tracks: capTail([...state.tracks, ...newTracks], MAX_TRACKS),
    });
  };

  return {
    getState: () => state,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    now: clock.now,
    advance: (realDeltaS) => clock.advance(realDeltaS, currentRate()),
    rate: currentRate,
    setSpeed: (nextSpeed) => {
      if (!Number.isFinite(nextSpeed) || nextSpeed < 0) return;
      speed = nextSpeed;
    },
    setPaused: (nextPaused) => {
      paused = nextPaused;
    },
    fireSingle,
    fireBurst,
    setImpactParam: (b) => {
      if (!Number.isFinite(b)) return;
      change({ impactParam: clamp(b, IMPACT_RANGE.min, IMPACT_RANGE.max) });
    },
    setEnergyMev: (energyMev) => {
      if (!Number.isFinite(energyMev)) return;
      change({ energyMev: clamp(energyMev, ENERGY_RANGE_MEV.min, ENERGY_RANGE_MEV.max) });
    },
    setModel: (model) => change({ model }),
    setImagined: (imagined) => change({ model: imagined ? 'plum' : 'nuclear' }),
    setZoomAtomic: (zoomAtomic) => change({ zoomAtomic }),
    setBurstSize: (burstSize) => {
      if (!isShotCount(burstSize)) return;
      change({ burstSize });
    },
    reset: () => change(INITIAL),
  };
}

/** The shared Rutherford lesson store. Outlives the page so returning keeps the visitor's set-up. */
export const rutherfordStore = createRutherfordStore();

/** Reads part of the Rutherford state; re-renders only when that selected part changes. Never use for time. */
export const useRutherford = createStoreHook(rutherfordStore);
