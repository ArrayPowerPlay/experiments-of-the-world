/** Galileo's "Dig deeper" disclosure, built from the shared DigDeeper component in src/story/. */
import { useMemo } from 'react';
import { useI18n } from '../../../../i18n';
import { en } from '../../../../i18n/en';
import { vi } from '../../../../i18n/vi';
import { DigDeeper as SharedDigDeeper } from '../../../../story/DigDeeper';
import { deepDiveFor } from '../../content/deepDive';
import { SOURCES } from '../../content/sources';
import { useLab } from '../../state/labStore';
import type { ObjectId } from '../../types';
import { useLesson } from '../lessonStore';
import { Formula } from './Formula';

const objectName = (id: ObjectId, lang: 'en' | 'vi') => (lang === 'vi' ? vi : en)[`object.${id}`];

/** Renders Galileo's formulas, worked example (with the visitor's own numbers and place) and simplifications inside the shared disclosure. */
export function DigDeeper() {
  useI18n();
  const world = useLab((state) => state.world);
  const outcome = useLesson((state) => state.outcome);
  const deepDive = useMemo(() => deepDiveFor(world, outcome, objectName), [world, outcome]);
  return <SharedDigDeeper deepDive={deepDive} sources={SOURCES} renderFormula={(id) => <Formula id={id} />} />;
}
