/** Shapes of the Newton lesson texts that are not shared with other lessons. */
import type { DeepDive } from '../../../story/types';

/** What the visitor may guess: what comes out when one colour goes through a second prism. */
export type Guess = 'all' | 'same' | 'white';

/** The formulas of this lesson's "Dig deeper"; the interface draws each one by its id. */
export type FormulaId = 'snell' | 'minDeviation';

/** All of this lesson's "Dig deeper", with the visitor's own glass in the worked example. */
export type NewtonDeepDive = DeepDive<FormulaId>;

/** Which reachable situation the visitor has currently set up in the room. */
export type SetupKind = 'single' | 'board' | 'crucial' | 'white' | 'imagined';

/** The explanation in the visitor's language, ready to be shown. */
export interface Explanation {
  /** Always shown, no formulas. */
  paragraphs: readonly string[];
  /** Direct answers to the two questions visitors ask most often. */
  questions: readonly { question: string; answer: string }[];
}
