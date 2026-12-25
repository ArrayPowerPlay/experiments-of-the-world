/** Shared MathML formula renderer and helpers for "Dig deeper", readable by current browsers and screen readers. */
import { createElement, type ReactNode } from 'react';
import styles from './StoryContent.module.css';

/** Creates one MathML element. */
export const m = (tag: string, ...children: ReactNode[]) => createElement(tag, null, ...children);
/** A single Greek letter. */
const GREEK = /^\p{Script=Greek}$/u;
/**
 * MathML identifier (letter or name). Browsers turn a single letter into a "mathematical italic" character, and many devices have
 * no picture for the Greek ones: they stay blank. So a Greek letter stays the plain one of every font, slanted by the style sheet.
 */
export const mi = (text: string) =>
  GREEK.test(text) ? createElement('mi', { mathvariant: 'normal', className: styles.greek }, text) : m('mi', text);
/** MathML number. */
export const mn = (text: string) => m('mn', text);
/** MathML operator. */
export const mo = (text: string) => m('mo', text);
/** MathML horizontal row. */
export const row = (...children: ReactNode[]) => m('mrow', ...children);
/** MathML fraction. */
export const frac = (top: ReactNode, bottom: ReactNode) => m('mfrac', top, bottom);
/** MathML subscript. */
export const sub = (base: string, index: string) => m('msub', mi(base), mi(index));

/** Draws one or more MathML formula lines, one below the other. */
export function Formula({ lines }: { lines: readonly ReactNode[] }) {
  return (
    <div className={styles.formula}>
      {lines.map((line, index) => createElement('math', { key: index, display: 'block' }, line))}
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
