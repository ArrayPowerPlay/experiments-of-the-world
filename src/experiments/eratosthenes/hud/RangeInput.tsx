/**
 * One real range input that leads the sun or the city: arrows one step, Page keys a large step, Home and End to the ends.
 * Belongs to the hands (owner: core). The visible tools and the invisible controls over the canvas are both made of it, so they
 * behave the same. While it has the focus, its thing glows in the scene.
 */
import { useEffect, type KeyboardEvent } from 'react';
import { formatMessage, useI18n } from '../../../i18n';
import { DISTANCE_RANGE, SUN_RANGE } from '../layout';
import { handFocus, type HandTarget } from '../scene/hands/hands';
import { useEra } from '../state/labStore';
import { readingsOf } from '../state/readings';
import { ERA_TEXTS } from '../texts';
import { useEraFormat } from './useEraFormat';
import { SLIDER_STEP, useWanted } from './useWanted';

/** What Page Up and Page Down add or take away. */
const PAGE_STEP = { sun: 5, city: 500 } as const;

export interface RangeInputProps {
  target: HandTarget;
  id?: string;
  className?: string;
}

/** The slider with its name, its limits and a spoken value that tells angle and shadow. */
export function RangeInput({ target, id, className }: RangeInputProps) {
  const { pick } = useI18n();
  const format = useEraFormat();
  const [value, lead] = useWanted(target);
  const [sun] = useWanted('sun');
  const [distance] = useWanted('city');
  const third = useEra((state) => state.third);
  const min = target === 'city' ? DISTANCE_RANGE.min : third ? SUN_RANGE.minWithThird : SUN_RANGE.min;
  const max = target === 'city' ? DISTANCE_RANGE.max : SUN_RANGE.max;
  // Where sun and city are going, not where they are drawn: the spoken value belongs to the knob.
  const { alexandriaDeg } = readingsOf({ sunAngleDeg: sun, distanceStadia: distance });
  const shadow = formatMessage(pick(ERA_TEXTS.spokenShadow), { angle: format.angle(alexandriaDeg) });

  // Leaving the page removes the input without a blur.
  useEffect(() => () => {
    if (handFocus.keyboard === target) handFocus.keyboard = null;
  }, [target]);

  /** Browsers choose their own size for the Page keys, so they are handled here. */
  const onKeyDown = (event: KeyboardEvent) => {
    const direction = event.key === 'PageUp' ? 1 : event.key === 'PageDown' ? -1 : 0;
    if (direction === 0) return;
    event.preventDefault();
    lead(Math.min(max, Math.max(min, value + direction * PAGE_STEP[target])));
  };
  return (
    <input
      type="range" id={id} className={className} min={min} max={max} step={SLIDER_STEP[target]} value={value}
      aria-label={pick(target === 'sun' ? ERA_TEXTS.sun : ERA_TEXTS.distance)}
      aria-valuetext={`${target === 'sun' ? format.signedAngle(value) : format.stadia(value)}, ${shadow}`}
      onChange={(event) => lead(event.target.valueAsNumber)}
      onKeyDown={onKeyDown}
      onFocus={() => { handFocus.keyboard = target; }}
      onBlur={() => { if (handFocus.keyboard === target) handFocus.keyboard = null; }}
    />
  );
}
