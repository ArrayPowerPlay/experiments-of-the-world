/** The words that stand in the scene itself: on the brass plate and on the sign in the gap. */
import type { Localized } from '../../../../i18n';
import { DISTANCE_RANGE, THIRD_STADIA } from '../../layout';
import { ERA_TEXTS } from '../../texts';

/** Engraved on the plinth: which part of the model may be believed. */
export const PLATE_WORDS: Localized = {
  en: 'Angles are true. Sizes are not.',
  vi: 'Góc là đúng thật. Kích thước thì không.',
};

/** On the sign between the slab and the third city; `{value}` is `gapStadia`. */
export const GAP_WORDS: Localized = ERA_TEXTS.gap;

/** Stadia between Alexandria and the third city that the model leaves out; full steps, so a sliding city does not repaint the sign all the time. */
export function gapStadia(distanceStadia: number): number {
  return THIRD_STADIA - Math.round(distanceStadia / DISTANCE_RANGE.step) * DISTANCE_RANGE.step;
}
