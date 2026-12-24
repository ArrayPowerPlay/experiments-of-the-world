/** Numbers with units, written the way the current language writes them (2.86 s, 2,86 giây). */
import { useMemo } from 'react';
import { useI18n } from '../../../i18n';

/** Returns formatters for every quantity in the tool bar and the story. They change only with the language. */
export function useFormat() {
  const { language, t } = useI18n();
  return useMemo(() => {
    /** Writes a number with exactly `digits` decimals. */
    const fixed = (value: number, digits: number) =>
      value.toLocaleString(language, { minimumFractionDigits: digits, maximumFractionDigits: digits });
    /** Writes a number with only the decimals it needs, up to `digits`. */
    const short = (value: number, digits: number) => value.toLocaleString(language, { maximumFractionDigits: digits });
    /** Writes a number with two digits that count: 86, 5,400, 4.3. More would pretend to be exact. */
    const rough = (value: number) => value.toLocaleString(language, { maximumSignificantDigits: 2 });
    return {
      metres: (value: number) => t('lab.metres', { value: fixed(value, 1) }),
      /** Short distances below 1 m with two significant digits (0.47 m) so text and side box agree. */
      shortMetres: (value: number) => t('lab.metres', { value: value < 1 ? rough(value) : fixed(value, 1) }),
      metresPerSecond: (value: number) => t('lab.metresPerSecond', { value: fixed(value, 1) }),
      seconds: (value: number) => t('lab.seconds', { value: fixed(value, 2) }),
      /** A long time in the unit people would use for it. */
      duration: (value: number) => {
        if (value < 100) return t('lab.seconds', { value: rough(value) });
        if (value < 6000) return t('lab.minutes', { value: rough(value / 60) });
        return t('lab.hours', { value: rough(value / 3600) });
      },
      /** Grams below one kilogram, so light objects do not become 0.0005 kg. */
      mass: (kg: number) =>
        kg < 1 ? t('lab.grams', { value: short(kg * 1000, 1) }) : t('lab.kilograms', { value: short(kg, 1) }),
      times: (speed: number) => t('lab.speedValue', { value: short(speed, 2) }),
      /** How many times as much, as a plain number for use in a sentence. */
      ratio: rough,
    };
  }, [language, t]);
}
