/**
 * The store of the Mendel and the Peas lesson: visitor-controlled settings (React state)
 * and the lab clock (NOT React state). Follows the same pattern as `young/state/youngStore.ts`.
 */
import { createLabClock } from '../../../lab/clock';
import { createStoreHook } from '../../../lab/storeHook';
import { BATCH_SIZES, DEFAULT_SEED } from '../layout';
import { phenotypeOf, runCross } from '../physics/genetics';
import type {
  BatchSize,
  CrossHistoryEntry,
  Generation,
  Genotype,
  MendelState,
  SeedRecord,
  TraitCounts,
} from '../types';

export type { MendelState } from '../types';

/** Public shape of the Mendel store. All methods can be passed around without `this`. */
export interface MendelStore {
  getState: () => MendelState;
  /** Calls `listener` after every state change (never for clock ticks); returns the unsubscribe function. */
  subscribe: (listener: () => void) => () => void;
  /** Current lab time in seconds. */
  now: () => number;
  /** Moves the clock by one real frame. */
  advance: (realDeltaS: number) => void;
  /** Lab seconds per real second (0 while paused). */
  rate: () => number;
  /** Sets the playback speed multiplier. Ignores non-finite or negative values. */
  setSpeed: (speed: number) => void;
  /** Pauses or resumes the lab clock. */
  setPaused: (paused: boolean) => void;
  /** Sweeps pollen between the parent flowers and generates a closed pod for the cross. */
  pollinate: () => void;
  /** Splits the pea pod open and spills the seeds into the sorting tray (auto-pollinating if needed). */
  openPod: () => void;
  /** Breeds the F1 hybrids (`Yy × Yy`) as generation F2, runs a fresh cross, and opens the pod. */
  crossNextGeneration: () => void;
  /** Changes the harvest size (`4 | 16 | 64 | 200`). Re-runs the current cross if already pollinated. */
  setBatchSize: (size: BatchSize) => void;
  /** Sets both parent plant genotypes. Re-runs the current cross if already pollinated. */
  setParents: (parentA: Genotype, parentB: Genotype) => void;
  /** Switches between real discrete genetics (`false`) and imagined blending paint (`true`). */
  setImagined: (imagined: boolean) => void;
  /** Updates the deterministic RNG seed. Re-runs the current cross if already pollinated. */
  setSeed: (seed: number) => void;
  /** Restores the initial garden bench state and resets playback speed/pause. */
  reset: () => void;
}

const EMPTY_COUNTS: TraitCounts = { yellow: 0, green: 0, blended: 0, total: 0 };

/** Initial garden bench state: pure yellow `YY` × pure green `yy`, F1 not yet crossed. */
const INITIAL: MendelState = {
  parentA: 'YY',
  parentB: 'yy',
  batchSize: 16,
  seed: DEFAULT_SEED,
  generation: 'F1',
  imagined: false,
  crossed: false,
  podOpen: false,
  counts: EMPTY_COUNTS,
  seeds: [],
  history: [],
  crossCount: 0,
  pollinateAt: null,
  podOpenAt: null,
};

/** Computes the deterministic seed used for a given base seed and cross index. */
function seedForCross(baseSeed: number, crossIndex: number): number {
  return baseSeed + crossIndex * 31;
}

/** Builds a history entry from a completed cross. */
function makeHistoryEntry(
  generation: Generation,
  parentA: Genotype,
  parentB: Genotype,
  counts: TraitCounts,
): CrossHistoryEntry {
  return {
    generation,
    parentA,
    parentB,
    yellow: counts.yellow,
    green: counts.green,
    blended: counts.blended,
    total: counts.total,
  };
}

/** Re-applies visible phenotypes for the same underlying genotypes without re-rolling RNG. */
function relabelSeeds(
  seeds: readonly SeedRecord[],
  imagined: boolean,
): { seeds: SeedRecord[]; counts: TraitCounts } {
  const counts: TraitCounts = { yellow: 0, green: 0, blended: 0, total: seeds.length };
  const relabeled = seeds.map((seed) => {
    const phenotype = phenotypeOf(seed.genotype, imagined);
    counts[phenotype] += 1;
    return { ...seed, phenotype };
  });
  return { seeds: relabeled, counts };
}

/** Creates an independent Mendel lesson store with its lab clock at 0. */
export function createMendelStore(): MendelStore {
  let state: MendelState = INITIAL;
  let speed = 1;
  let paused = false;
  const clock = createLabClock();
  const listeners = new Set<() => void>();

  /** Replaces state and notifies listeners only when at least one field changed. */
  const change = (part: Partial<MendelState>): void => {
    const next = { ...state, ...part };
    if ((Object.keys(next) as (keyof MendelState)[]).every((key) => Object.is(next[key], state[key]))) return;
    state = next;
    listeners.forEach((listener) => listener());
  };

  /** Runs the cross for the given parameters and updates state. */
  const runFor = (
    parentA: Genotype,
    parentB: Genotype,
    batchSize: BatchSize,
    seed: number,
    crossIndex: number,
    imagined: boolean,
  ) => runCross(parentA, parentB, batchSize, seedForCross(seed, crossIndex), imagined);

  const pollinate = (): void => {
    const nextIndex = state.crossCount;
    const result = runFor(state.parentA, state.parentB, state.batchSize, state.seed, nextIndex, state.imagined);
    change({
      crossed: true,
      podOpen: false,
      counts: result.counts,
      seeds: result.seeds,
      crossCount: state.crossCount + 1,
      pollinateAt: clock.now(),
      podOpenAt: null,
    });
  };

  const openPod = (): void => {
    const now = clock.now();
    if (!state.crossed) {
      const result = runFor(state.parentA, state.parentB, state.batchSize, state.seed, state.crossCount, state.imagined);
      const entry = makeHistoryEntry(state.generation, state.parentA, state.parentB, result.counts);
      change({
        crossed: true,
        podOpen: true,
        counts: result.counts,
        seeds: result.seeds,
        history: [...state.history, entry],
        crossCount: state.crossCount + 1,
        pollinateAt: now,
        podOpenAt: now,
      });
      return;
    }

    if (state.podOpen) return;

    const entry = makeHistoryEntry(state.generation, state.parentA, state.parentB, state.counts);
    change({
      podOpen: true,
      podOpenAt: now,
      history: [...state.history, entry],
    });
  };

  const crossNextGeneration = (): void => {
    const now = clock.now();
    const nextCrossCount = state.crossCount + 1;
    const result = runFor('Yy', 'Yy', state.batchSize, state.seed, state.crossCount, state.imagined);
    const entry = makeHistoryEntry('F2', 'Yy', 'Yy', result.counts);
    change({
      parentA: 'Yy',
      parentB: 'Yy',
      generation: 'F2',
      crossed: true,
      podOpen: true,
      counts: result.counts,
      seeds: result.seeds,
      history: [...state.history, entry],
      crossCount: nextCrossCount,
      pollinateAt: now,
      podOpenAt: now,
    });
  };

  const setBatchSize = (size: BatchSize): void => {
    if (!BATCH_SIZES.includes(size)) return;
    if (!state.crossed) {
      change({ batchSize: size });
      return;
    }
    const crossIndex = Math.max(0, state.crossCount - 1);
    const result = runFor(state.parentA, state.parentB, size, state.seed, crossIndex, state.imagined);
    change({
      batchSize: size,
      counts: result.counts,
      seeds: result.seeds,
    });
  };

  const setParents = (parentA: Genotype, parentB: Genotype): void => {
    const generation: Generation = parentA === 'Yy' && parentB === 'Yy' ? 'F2' : 'F1';
    if (!state.crossed) {
      change({ parentA, parentB, generation });
      return;
    }
    const crossIndex = Math.max(0, state.crossCount - 1);
    const result = runFor(parentA, parentB, state.batchSize, state.seed, crossIndex, state.imagined);
    change({
      parentA,
      parentB,
      generation,
      counts: result.counts,
      seeds: result.seeds,
    });
  };

  const setImagined = (imagined: boolean): void => {
    if (state.imagined === imagined) return;
    if (!state.crossed) {
      change({ imagined });
      return;
    }
    const relabeled = relabelSeeds(state.seeds, imagined);
    change({
      imagined,
      counts: relabeled.counts,
      seeds: relabeled.seeds,
    });
  };

  const setSeed = (seed: number): void => {
    if (!Number.isFinite(seed)) return;
    const cleanSeed = Math.floor(seed);
    if (!state.crossed) {
      change({ seed: cleanSeed });
      return;
    }
    const crossIndex = Math.max(0, state.crossCount - 1);
    const result = runFor(state.parentA, state.parentB, state.batchSize, cleanSeed, crossIndex, state.imagined);
    change({
      seed: cleanSeed,
      counts: result.counts,
      seeds: result.seeds,
    });
  };

  return {
    getState: () => state,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    now: clock.now,
    advance: (realDeltaS) => clock.advance(realDeltaS, paused ? 0 : speed),
    rate: () => (paused ? 0 : speed),
    setSpeed: (nextSpeed) => {
      if (!Number.isFinite(nextSpeed) || nextSpeed < 0) return;
      speed = nextSpeed;
    },
    setPaused: (nextPaused) => {
      paused = nextPaused;
    },
    pollinate,
    openPod,
    crossNextGeneration,
    setBatchSize,
    setParents,
    setImagined,
    setSeed,
    reset: () => {
      speed = 1;
      paused = false;
      change(INITIAL);
    },
  };
}

/** The shared Mendel lesson store. Outlives the page so returning keeps the visitor's harvest. */
export const mendelStore = createMendelStore();

/** Reads part of the Mendel state; re-renders only when that selected part changes. Never use for time. */
export const useMendel = createStoreHook(mendelStore);
