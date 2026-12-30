/**
 * Shared types for the Rutherford gold-foil lesson texts that are not shared with other lessons.
 */
import type { DeepDive } from '../../../story/types';

/** What the visitor may guess: what happens when heavy alpha particles strike ultra-thin gold foil. */
export type Guess = 'all' | 'stop' | 'bounce';

/** Identifiers for the formulas drawn inside "Dig deeper". */
export type FormulaId = 'deflection' | 'closestApproach';

/** Full "Dig deeper" specification for the Rutherford lesson. */
export type RutherfordDeepDive = DeepDive<FormulaId>;

/** Always-visible plain-language explanation built from the visitor's live counts. */
export interface Explanation {
  /** Everyday-language paragraphs with zero formulas. */
  paragraphs: readonly string[];
  /** Direct answers to the questions visitors ask most often. */
  questions: readonly { question: string; answer: string }[];
}
