/** Numbers with units, written the way the current language writes them (2.86 s, 2,86 giây). */
import { useMemo } from 'react';
import { useI18n } from '../../../i18n';

/** Returns formatters for every quantity in the tool bar. They change only with the language. */
export function useFormat() {
  const { language, t } = useI18n();
  return useMemo(() => {
    /** Writes a number with exactly `digits` decimals. */
    const fixed = (value: number, digits: number) =>
      value.toLocaleString(language, { minimumFractionDigits: digits, maximumFractionDigits: digits });
    /** Writes a number with only the decimals it needs, up to `digits`. */
    const short = (value: number, digits: number) => value.toLocaleString(language, { maximumFractionDigits: digits });
    return {
      metres: (value: number) => t('lab.metres', { value: fixed(value, 1) }),
      metresPerSecond: (value: number) => t('lab.metresPerSecond', { value: fixed(value, 1) }),
      seconds: (value: number) => t('lab.seconds', { value: fixed(value, 2) }),
      /** Grams below one kilogram, so light objects do not become 0.0005 kg. */
      mass: (kg: number) =>
        kg < 1 ? t('lab.grams', { value: short(kg * 1000, 1) }) : t('lab.kilograms', { value: short(kg, 1) }),
      times: (speed: number) => t('lab.speedValue', { value: short(speed, 2) }),
    };
  }, [language, t]);
}
