/** The formulas of the Young double-slit lesson, drawn with the shared MathML helpers. */
import { createElement, type ReactNode } from 'react';
import { Formula, frac, m, mi, mn, mo, row, sub } from '../../../story/Formula';
import type { FormulaId } from '../content/types';

/** cos x or sin x with the small space a function name needs. */
const fnOf = (name: string, arg: ReactNode) =>
  row(mi(name), mo('\u2061'), createElement('mspace', { width: '0.15em' }), arg);

/** Squares an expression using MathML msup. */
const sq = (base: ReactNode) => m('msup', base, mn('2'));

/** Every formula by its id: Fraunhofer two-slit intensity and fringe spacing. */
const LINES: Record<FormulaId, readonly ReactNode[]> = {
  intensity: [
    row(
      mi('I'),
      mo('('),
      mi('θ'),
      mo(')'),
      mo('='),
      sub('I', '0'),
      m('msup', mi('cos'), mn('2')),
      mo('('),
      frac(mi('δ'), mn('2')),
      mo(')'),
      sq(row(mo('('), frac(fnOf('sin', mi('β')), mi('β')), mo(')'))),
    ),
  ],
  spacing: [
    row(
      mi('Δ'),
      mi('y'),
      mo('='),
      frac(row(mi('λ'), mi('L')), mi('d')),
    ),
  ],
};

/** Draws one formula by id. */
export function YoungFormula({ id }: { id: FormulaId }) {
  return <Formula lines={LINES[id]} />;
}
