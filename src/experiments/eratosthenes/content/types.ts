/** Shapes of the Eratosthenes lesson texts that are not shared with other lessons. */
import type { DeepDive } from '../../../story/types';

/** What the visitor may guess: how much of the way round the Earth must be measured on foot. */
export type Guess = 'whole' | 'half' | 'piece';

/** The formulas of this lesson's "Dig deeper"; the interface draws each one by its id. */
export type FormulaId = 'circumference' | 'shadow' | 'flatSun';

/** All of this lesson's "Dig deeper", with the visitor's own numbers in the example. */
export type EraDeepDive = DeepDive<FormulaId>;

/** The explanation in the visitor's language, ready to be shown. */
export interface Explanation {
  /** Always shown, no formulas. */
  paragraphs: readonly string[];
  /** The question a visitor is most likely to ask, and its plain answer. */
  question: string;
  answer: string;
}
