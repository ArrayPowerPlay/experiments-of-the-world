/** Shapes of the Young double-slit lesson texts that are not shared with other lessons. */
import type { DeepDive } from '../../../story/types';

/** What the visitor may guess: what appears on the screen when both slits are open. */
export type Guess = 'two' | 'fringes' | 'blur';

/** The formulas of this lesson's "Dig deeper"; the interface draws each one by its id. */
export type FormulaId = 'intensity' | 'spacing';

/** All of this lesson's "Dig deeper", including symbols, worked example, and simplifications. */
export type YoungDeepDive = DeepDive<FormulaId>;

/** Which reachable situation the visitor has currently set up on the optical bench. */
export type SetupKind = 'dark' | 'single' | 'fringes' | 'stripes';

/** The always-visible explanation in the visitor's language, ready to be shown. */
export interface Explanation {
  /** Always shown, everyday language, zero formulas. */
  paragraphs: readonly string[];
  /** Direct answers to the questions visitors ask most often. */
  questions: readonly { question: string; answer: string }[];
}
