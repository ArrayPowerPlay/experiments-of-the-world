/**
 * Shared range input driving either the first prism turn or the aperture board colour.
 * Used by both the visible brass tool bar and the keyboard controls beside the canvas.
 */
import { useEffect, type KeyboardEvent } from 'react';
import { useI18n } from '../../../i18n';
import { colourNameFor, formatAngle, formatNm } from '../content/format';
import { LIGHT_NM, TURN_RANGE } from '../layout';
import { handFocus, hands, type HandTarget } from '../scene/hands/hands';
import { useNewton } from '../state/newtonStore';
import { NEWTON_TEXTS } from '../texts';

const STEP = { prism: 0.5, board: 1 } as const;
const PAGE_STEP = { prism: 5, board: 25 } as const;

export interface RangeInputProps {
  target: HandTarget;
  id?: string;
  className?: string;
}

/** Accessible slider for prism rotation (degrees) or aperture wavelength (nm). */
export function RangeInput({ target, id, className }: RangeInputProps) {
  const { pick, language } = useI18n();
  const prismTurnDeg = useNewton((s) => s.prismTurnDeg);
  const boardNm = useNewton((s) => s.boardNm);

  const isPrism = target === 'prism';
  const min = isPrism ? TURN_RANGE.min : LIGHT_NM.violet;
  const max = isPrism ? TURN_RANGE.max : LIGHT_NM.red;
  const value = isPrism ? prismTurnDeg : boardNm;

  useEffect(
    () => () => {
      if (handFocus.keyboard === target) handFocus.keyboard = null;
    },
    [target],
  );

  const onKeyDown = (event: KeyboardEvent) => {
    const dir = event.key === 'PageUp' ? 1 : event.key === 'PageDown' ? -1 : 0;
    if (dir === 0) return;
    event.preventDefault();
    hands.goTo(target, Math.min(max, Math.max(min, value + dir * PAGE_STEP[target])));
  };

  const signedTurn =
    Math.abs(prismTurnDeg) < 0.05
      ? formatAngle(0, language)
      : `${prismTurnDeg > 0 ? '+' : '−'}${formatAngle(prismTurnDeg, language)}`;

  const valueText = isPrism
    ? signedTurn
    : `${colourNameFor(boardNm, language)} (${formatNm(boardNm, language)})`;

  return (
    <input
      type="range"
      id={id}
      className={className}
      min={min}
      max={max}
      step={STEP[target]}
      value={value}
      aria-label={pick(isPrism ? NEWTON_TEXTS.turn : NEWTON_TEXTS.boardColour)}
      aria-valuetext={valueText}
      onChange={(event) => hands.goTo(target, event.target.valueAsNumber)}
      onKeyDown={onKeyDown}
      onFocus={() => {
        handFocus.keyboard = target;
      }}
      onBlur={() => {
        if (handFocus.keyboard === target) handFocus.keyboard = null;
      }}
    />
  );
}
