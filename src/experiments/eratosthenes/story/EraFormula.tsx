/** The formulas of this lesson, drawn with the shared MathML helpers. */
import { createElement, type ReactNode } from 'react';
import { Formula, frac, mi, mn, mo, row } from '../../../story/Formula';
import type { FormulaId } from '../content/types';

/** tan α, with the small space a function name needs. */
const tanAlpha = () => row(mi('tan'), mo('\u2061'), createElement('mspace', { width: '0.17em' }), mi('α'));

/** Every formula by its id: way round the Earth, length of a shadow, height of the sun over a flat Earth. */
const LINES: Record<FormulaId, readonly ReactNode[]> = {
  circumference: [row(mi('C'), mo('='), mi('D'), mo('×'), frac(mn('360°'), mi('α')))],
  shadow: [row(mi('s'), mo('='), mi('L'), mo('×'), tanAlpha())],
  flatSun: [row(mi('H'), mo('='), frac(mi('D'), tanAlpha()))],
};

/** Draws one formula. */
export function EraFormula({ id }: { id: FormulaId }) {
  return <Formula lines={LINES[id]} />;
}
