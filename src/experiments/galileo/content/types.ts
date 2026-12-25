/** Shapes of the Galileo lesson texts, re-exporting shared story types with Galileo's formula ids. */
export type { FormulaSymbol, Paragraph, Source } from '../../../story/types';
import type { DeepDive as SharedDeepDive, DeepFormula as SharedDeepFormula } from '../../../story/types';

/** The formulas of Galileo's "Dig deeper"; the interface draws each one by its id. */
export type FormulaId = 'force' | 'withoutAir' | 'terminal' | 'time';

/** One formula of Galileo with the words around it. */
export type DeepFormula = SharedDeepFormula<FormulaId>;

/** All of Galileo's "Dig deeper". */
export type DeepDive = SharedDeepDive<FormulaId>;
