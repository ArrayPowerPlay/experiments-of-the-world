/**
 * Numbers of this lesson the way the current language writes them (7.2 / 7,2; 5,000 / 5.000). Angles always have one decimal.
 * Owner: front. This is a stub, though what it does is meant to stay.
 */
import { useMemo } from 'react';
import { formatMessage, useI18n } from '../../../i18n';
import { ERA_TEXTS } from '../texts';

/** True when two numbers differ by nothing but computer rounding. */
const isSame = (a: number, b: number) => Math.abs(a - b) < 1e-6;

/** Formatters for tools, labels and story; they change only with the language. */
export function useEraFormat() {
  const { language, pick } = useI18n();
  return useMemo(() => {
    /** One decimal, and never "-0.0". */
    const tenth = (value: number) => (Math.round(value * 10) / 10 + 0).toLocaleString(language, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    const whole = (value: number) => Math.round(value).toLocaleString(language);
    return {
      /** An angle without a sign: which way the shadow falls is seen in the picture. */
      angle: (deg: number) => `${tenth(Math.abs(deg))}°`,
      /** The same number without the degree sign, for texts that bring their own. */
      degrees: (deg: number) => tenth(Math.abs(deg)),
      signedAngle: (deg: number) => `${tenth(deg)}°`,
      percent: (share: number) => whole(share * 100),
      whole,
      stadia: (value: number) => formatMessage(pick(ERA_TEXTS.stadia), { value: whole(value) }),
      /** Whole when it is whole, otherwise "≈" and one decimal. */
      slices: (value: number) => (isSame(value, Math.round(value)) ? whole(value) : `≈ ${tenth(value)}`),
      /** The same number as part of a sum: "×" and "≈" must not stand side by side, so the sum gets "≈" instead of "=" when it is rounded. */
      slicesInSum: (value: number) => ({
        slices: isSame(value, Math.round(value)) ? whole(value) : tenth(value),
        equals: isSame(value * 10, Math.round(value * 10)) ? '=' : '≈',
      }),
    };
  }, [language, pick]);
}
