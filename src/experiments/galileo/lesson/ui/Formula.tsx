/** The formulas of "Dig deeper" as MathML, which every current browser draws and screen readers can read. */
import { createElement, type ReactNode } from 'react';
import type { FormulaId } from '../../content/types';
import styles from './Lesson.module.css';

/** Creates one MathML element. */
const m = (tag: string, ...children: ReactNode[]) => createElement(tag, null, ...children);
/** Letter, number, operator. */
const mi = (text: string) => m('mi', text);
const mn = (text: string) => m('mn', text);
const mo = (text: string) => m('mo', text);
/** Builds that are used more than once. */
const row = (...children: ReactNode[]) => m('mrow', ...children);
const frac = (top: ReactNode, bottom: ReactNode) => m('mfrac', top, bottom);
const sub = (base: string, index: string) => m('msub', mi(base), mi(index));
const topSpeed = () => sub('v', 't');

/** Every formula as one or two lines. */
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

/** Draws one formula, one line below the other. */
export function Formula({ id }: { id: FormulaId }) {
  return (
    <div className={styles.formula}>
      {LINES[id].map((line, index) => createElement('math', { key: index, display: 'block' }, line))}
    </div>
  );
}

/** Writes a symbol such as `v_t` with a lowered index, as the formula does. */
export function FormulaSymbolName({ symbol }: { symbol: string }) {
  const [base, index] = symbol.split('_');
  return (
    <i>
      {base}
      {index && <sub>{index}</sub>}
    </i>
  );
}
