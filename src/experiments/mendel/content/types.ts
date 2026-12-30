/** Shapes of the Mendel and the Peas lesson texts that are not shared with other lessons. */
import type { DeepDive } from '../../../story/types';

/** What the visitor may guess: what happens to the green colour when crossing pure yellow and pure green peas. */
export type Guess = 'blend' | 'gone' | 'hide';

/** The formula/diagram ids of this lesson's "Dig deeper"; the interface draws each one by its id. */
export type FormulaId = 'punnett' | 'ratio';

/** All of this lesson's "Dig deeper", including symbols, worked example, and simplifications. */
export type MendelDeepDive = DeepDive<FormulaId>;

/** The always-visible explanation in the visitor's language, ready to be shown. */
export interface Explanation {
  /** Always shown, everyday language, zero formulas. */
  paragraphs: readonly string[];
  /** Direct answers to the questions visitors ask most often. */
  questions: readonly { question: string; answer: string }[];
}
