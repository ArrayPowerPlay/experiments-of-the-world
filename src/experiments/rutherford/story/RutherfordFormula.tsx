/** The formulas of the Rutherford gold-foil lesson, drawn with the shared MathML helpers. */
import { createElement, type ReactNode } from 'react';
import { Formula, frac, m, mi, mn, mo, row, sub } from '../../../story/Formula';
import type { FormulaId } from '../content/types';

/** Renders `tan(θ/2)` with clean spacing. */
const fnOf = (name: string, arg: ReactNode) =>
  row(mi(name), mo('\u2061'), createElement('mspace', { width: '0.12em' }), arg);

/** Every formula by its id: hyperbolic deflection angle and closest approach d₀. */
const LINES: Record<FormulaId, readonly ReactNode[]> = {
  deflection: [
    row(
      fnOf('tan', row(mo('('), frac(mi('θ'), mn('2')), mo(')'))),
      mo('='),
      frac(sub('d', '0'), row(mn('2'), mi('b'))),
    ),
  ],
  closestApproach: [
    row(
      sub('d', '0'),
      mo('='),
      frac(
        row(mn('2'), mi('Z'), m('msup', mi('e'), mn('2'))),
        row(mn('4'), mi('π'), sub('ε', '0'), sub('E', 'k')),
      ),
    ),
  ],
};

/** Draws one formula by id. */
export function RutherfordFormula({ id }: { id: FormulaId }) {
  return <Formula lines={LINES[id]} />;
}
