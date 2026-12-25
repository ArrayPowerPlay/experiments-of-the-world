/** Shapes of the story texts shared across lessons. Every text exists in both languages. */
import type { Localized } from '../i18n';

/** A page that was really read and backs up a statement. */
export interface Source {
  id: string;
  label: Localized;
  url: string;
}

/** One paragraph and the ids of its sources. */
export interface Paragraph {
  text: Localized;
  sources?: readonly string[];
}

/** One letter of a formula. */
export interface FormulaSymbol {
  symbol: string;
  meaning: Localized;
}

/** One formula with the words around it. */
export interface DeepFormula<Id extends string = string> {
  id: Id;
  title: Localized;
  text: Localized;
  symbols: readonly FormulaSymbol[];
}

/** All of "Dig deeper". */
export interface DeepDive<Id extends string = string> {
  formulas: readonly DeepFormula<Id>[];
  /** One example with numbers put in, step by step. */
  example: readonly Paragraph[];
  /** Where the simulation is simpler than nature. */
  simplifications: readonly Paragraph[];
}
