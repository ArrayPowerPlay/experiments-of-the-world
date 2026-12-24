/**
 * The value a slider shows: where the thing is going, not where it is drawn, so that the knob never trails behind the finger.
 * Belongs to the hands (owner: core); used by the visible tools and by the keyboard controls.
 */
import { useReducer, useSyncExternalStore } from 'react';
import { DISTANCE_RANGE } from '../layout';
import { hands, type HandTarget } from '../scene/hands/hands';
import { eraStore } from '../state/labStore';

/** Steps of the sliders: half a degree, 100 stadia. */
export const SLIDER_STEP = { sun: 0.5, city: DISTANCE_RANGE.step } as const;

/** Wanted value on a step of the slider, and the function that sends the thing somewhere. */
export function useWanted(target: HandTarget): [value: number, lead: (value: number) => void] {
  const step = SLIDER_STEP[target];
  const value = useSyncExternalStore(eraStore.subscribe, () => Math.round(hands.wanted(target) / step) * step + 0);
  // The new goal must show at once, before the thing has begun to move and the store has heard of it.
  const [, refresh] = useReducer((count: number) => count + 1, 0);
  return [value, (next) => {
    hands.goTo(target, next);
    refresh();
  }];
}
