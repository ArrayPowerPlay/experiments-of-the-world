/** The formulas of the Newton lesson, drawn with the shared MathML helpers. */
import { createElement, type ReactNode } from 'react';
import { Formula, frac, mi, mn, mo, row, sub } from '../../../story/Formula';
import type { FormulaId } from '../content/types';

/** sin x, with the small space a function name needs. */
const sinOf = (arg: ReactNode) => row(mi('sin'), mo('\u2061'), createElement('mspace', { width: '0.15em' }), arg);

/** Every formula by its id: Snell's law and minimum deviation through a prism. */
const LINES: Record<FormulaId, readonly ReactNode[]> = {
  snell: [row(sub('n', '1'), sinOf(sub('θ', '1')), mo('='), sub('n', '2'), sinOf(sub('θ', '2')))],
  minDeviation: [
    row(
      mi('n'),
      mo('='),
      frac(
        sinOf(frac(row(mi('A'), mo('+'), mi('δ')), mn('2'))),
        sinOf(frac(mi('A'), mn('2'))),
      ),
    ),
  ],
};

/** Draws one formula by id. */
export function NewtonFormula({ id }: { id: FormulaId }) {
  return <Formula lines={LINES[id]} />;
}
