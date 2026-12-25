/** Galileo's MathML formulas, rendered through the shared Formula component in src/story/. */
import type { ReactNode } from 'react';
import { Formula as SharedFormula, frac, m, mi, mn, mo, row, sub } from '../../../../story/Formula';
import type { FormulaId } from '../../content/types';

export { FormulaSymbolName } from '../../../../story/Formula';

const topSpeed = () => sub('v', 't');

/** Every Galileo formula as one or two lines. */
const LINES: Record<FormulaId, readonly ReactNode[]> = {
  force: [
    row(mi('F'), mo('='), mi('m'), mi('g')),
    row(mi('a'), mo('='), frac(mi('F'), mi('m')), mo('='), frac(row(mi('m'), mi('g')), mi('m')), mo('='), mi('g')),
  ],
  withoutAir: [
    row(mi('h'), mo('='), frac(mn('1'), mn('2')), mi('g'), m('msup', mi('t'), mn('2'))),
    row(mi('t'), mo('='), m('msqrt', frac(row(mn('2'), mi('h')), mi('g')))),
  ],
  terminal: [
    row(topSpeed(), mo('='), m('msqrt', frac(row(mn('2'), mi('m'), mi('g')), row(mi('ρ'), sub('C', 'd'), mi('A'))))),
  ],
  time: [
    row(
      mi('t'), mo('='), frac(topSpeed(), mi('g')), mi('arcosh'), mo('('),
      m('msup', mi('e'), row(mi('g'), mi('h'), mo('/'), m('msubsup', mi('v'), mi('t'), mn('2')))), mo(')'),
    ),
  ],
};

/** Draws one Galileo formula, one line below the other. */
export function Formula({ id }: { id: FormulaId }) {
  return <SharedFormula lines={LINES[id]} />;
}
