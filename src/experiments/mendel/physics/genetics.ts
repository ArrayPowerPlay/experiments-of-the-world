/**
 * Pure Mendelian genetics calculations for pea seed colour (dominant yellow `Y`, recessive green `y`).
 * Zero Three.js dependencies. All random draws use the repository's deterministic `createRandom`.
 */
import { createRandom } from '../../../scene/random';
import type {
  Allele,
  CrossResult,
  ExpectedRatios,
  Genotype,
  GenotypeCounts,
  Phenotype,
  SeedRecord,
  TraitCounts,
} from '../types';

/**
 * Gregor Mendel's published F2 pea counts (1865/1866) for comparison with the visitor's harvest.
 * Yellow vs. green is the primary trait shown in this diorama; round vs. wrinkled is included
 * for reference in story notes.
 */
export const MENDEL_HISTORICAL = {
  yellow: 6022,
  green: 2001,
  total: 8023,
  ratio: 6022 / 2001,
  round: 5474,
  wrinkled: 1850,
} as const;

/** Returns the canonical genotype string with dominant `Y` always written before recessive `y`. */
export function canonicalGenotype(a: Allele, b: Allele): Genotype {
  if (a === 'Y' && b === 'Y') return 'YY';
  if (a === 'y' && b === 'y') return 'yy';
  return 'Yy';
}

/**
 * Maps a genotype to its visible seed colour.
 * - Real genetics (`imagined = false`): `yy` is green; `YY` and `Yy` are yellow.
 * - Imagined blending-paint world (`imagined = true`): `YY` is yellow, `yy` is green, `Yy` is blended.
 */
export function phenotypeOf(g: Genotype, imagined = false): Phenotype {
  if (imagined) {
    if (g === 'YY') return 'yellow';
    if (g === 'yy') return 'green';
    return 'blended';
  }
  return g === 'yy' ? 'green' : 'yellow';
}

/** Picks one allele uniformly at random from `genotype` using `rng()`. */
function pickAllele(genotype: Genotype, rng: () => number): Allele {
  const index = rng() < 0.5 ? 0 : 1;
  return genotype[index] === 'Y' ? 'Y' : 'y';
}

/** Produces one offspring genotype by drawing one allele uniformly from each parent. */
export function crossOnce(parentA: Genotype, parentB: Genotype, rng: () => number): Genotype {
  return canonicalGenotype(pickAllele(parentA, rng), pickAllele(parentB, rng));
}

/**
 * Runs a deterministic seeded cross between two parent genotypes.
 * Returns individual seed records alongside visible colour counts and hidden genotype counts.
 */
export function runCross(
  parentA: Genotype,
  parentB: Genotype,
  count: number,
  seed: number,
  imagined = false,
): CrossResult {
  const safeCount = Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
  const rng = createRandom(Number.isFinite(seed) ? Math.floor(seed) : 1865);

  const seeds: SeedRecord[] = [];
  const counts: TraitCounts = { yellow: 0, green: 0, blended: 0, total: safeCount };
  const genotypeCounts: GenotypeCounts = { YY: 0, Yy: 0, yy: 0 };

  for (let i = 0; i < safeCount; i += 1) {
    const genotype = crossOnce(parentA, parentB, rng);
    const phenotype = phenotypeOf(genotype, imagined);
    seeds.push({ index: i, genotype, phenotype });
    genotypeCounts[genotype] += 1;
    counts[phenotype] += 1;
  }

  return { seeds, counts, genotypeCounts };
}

/**
 * Computes the exact Punnett-square probabilities for yellow, green, and blended seeds
 * from the four equally likely allele pairings of `parentA × parentB`.
 */
export function expectedRatios(parentA: Genotype, parentB: Genotype, imagined = false): ExpectedRatios {
  let yellow = 0;
  let green = 0;
  let blended = 0;

  for (let i = 0; i < 2; i += 1) {
    const a: Allele = parentA[i] === 'Y' ? 'Y' : 'y';
    for (let j = 0; j < 2; j += 1) {
      const b: Allele = parentB[j] === 'Y' ? 'Y' : 'y';
      const phenotype = phenotypeOf(canonicalGenotype(a, b), imagined);
      if (phenotype === 'yellow') yellow += 0.25;
      else if (phenotype === 'green') green += 0.25;
      else blended += 0.25;
    }
  }

  return { yellow, green, blended };
}

/** Returns the observed yellow-to-green ratio, or `null` when no green seeds are present. */
export function yellowToGreenRatio(counts: TraitCounts): number | null {
  if (counts.green <= 0) return null;
  return counts.yellow / counts.green;
}
