/** Galileo's "Dig deeper" disclosure, built from the shared DigDeeper component in src/story/. */
import { DigDeeper as SharedDigDeeper } from '../../../../story/DigDeeper';
import { DEEP_DIVE } from '../../content/deepDive';
import { SOURCES } from '../../content/sources';
import { Formula } from './Formula';

/** Renders Galileo's formulas, worked example and simplifications inside the shared disclosure. */
export function DigDeeper() {
  return <SharedDigDeeper deepDive={DEEP_DIVE} sources={SOURCES} renderFormula={(id) => <Formula id={id} />} />;
}
