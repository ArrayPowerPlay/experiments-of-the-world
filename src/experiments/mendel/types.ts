/**
 * Shared types for the Mendel and the Peas lesson: visitor-controlled settings,
 * pure genetics records, and smoothed animation values.
 * Coordinates live in the monastery garden bed frame (x left-to-right across the bed,
 * y up from soil top at y = 0, z back-to-front toward the viewer).
 */

/** One copy of the pea seed-colour gene: dominant yellow (`Y`) or recessive green (`y`). */
export type Allele = 'Y' | 'y';

/** Canonical two-allele genotype, always written with `Y` before `y`. */
export type Genotype = 'YY' | 'Yy' | 'yy';

/** Visible seed colour. `blended` only appears in the imagined blending-paint world. */
export type Phenotype = 'yellow' | 'green' | 'blended';

/** Which breeding generation the visitor is examining. */
export type Generation = 'F1' | 'F2';

/** Number of seeds harvested per cross. */
export type BatchSize = 4 | 16 | 64 | 200;

/** One pea seed produced by a single cross. */
export interface SeedRecord {
  /** Zero-based index within the harvested batch. */
  index: number;
  /** Canonical allele pair carried by the seed. */
  genotype: Genotype;
  /** Visible seed colour under the active world rules (real or imagined). */
  phenotype: Phenotype;
}

/** Tally of visible seed colours. */
export interface TraitCounts {
  yellow: number;
  green: number;
  blended: number;
  total: number;
}

/** Tally of underlying allele pairs (genotypes). */
export interface GenotypeCounts {
  YY: number;
  Yy: number;
  yy: number;
}

/** Complete deterministic result of crossing two parent plants. */
export interface CrossResult {
  seeds: readonly SeedRecord[];
  counts: TraitCounts;
  genotypeCounts: GenotypeCounts;
}

/** Exact Punnett-square probabilities for each visible seed colour. */
export interface ExpectedRatios {
  yellow: number;
  green: number;
  blended: number;
}

/** One recorded harvest stored in the lesson history. */
export interface CrossHistoryEntry {
  generation: Generation;
  parentA: Genotype;
  parentB: Genotype;
  yellow: number;
  green: number;
  blended: number;
  total: number;
}

/** Visitor-controlled state of the Mendel garden bench. Plain values only. */
export interface MendelState {
  /** Genotype of the left parent pea plant. */
  parentA: Genotype;
  /** Genotype of the right parent pea plant. */
  parentB: Genotype;
  /** Number of seeds produced in each harvest. */
  batchSize: BatchSize;
  /** Deterministic random seed used for repeatable crosses. */
  seed: number;
  /** Active generation label (`F1` for parental cross, `F2` for hybrid self-cross). */
  generation: Generation;
  /** Imagined blending-paint world (`true`) vs. real discrete-allele genetics (`false`). */
  imagined: boolean;
  /** Whether a cross has been performed for the current setup. */
  crossed: boolean;
  /** Whether the harvest pod has been split open to spill seeds into the sorting tray. */
  podOpen: boolean;
  /** Visible seed counts for the current cross (all zeros before first cross). */
  counts: TraitCounts;
  /** Individual seed records for the current cross. */
  seeds: readonly SeedRecord[];
  /** Previous opened harvests recorded during this visit. */
  history: readonly CrossHistoryEntry[];
  /** Monotonic counter incremented each time a new cross is triggered. */
  crossCount: number;
  /** Lab time (seconds) when the latest pollination started, or null if none yet. */
  pollinateAt: number | null;
  /** Lab time (seconds) when the latest pod opening started, or null if still closed. */
  podOpenAt: number | null;
}

/** Smoothly animated garden bench values read by 3D scene components inside `useFrame`. */
export interface ShownMendelSetup {
  /** Imagined blending-paint blend: 0 (real discrete genetics) to 1 (blended paint). */
  imaginedBlend: number;
  /** Pod openness: 0 (closed) to 1 (split open). */
  podOpenness: number;
}

/** Animated world-space position and uniform scale of one falling/settled pea seed. */
export interface SeedDropPose {
  x: number;
  y: number;
  z: number;
  scale: number;
}
