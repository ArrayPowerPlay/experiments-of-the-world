/** The two measured fall times as bars, so that the difference (or its absence) can be seen before it is read. */
import { useI18n } from '../../../../i18n';
import { useFormat } from '../../hud/useFormat';
import type { Outcome } from '../outcome';
import { useNames } from './names';
import styles from './Lesson.module.css';

/** Rounds to the two decimals shown, so that visitors who subtract the numbers get the difference shown. */
const shown = (seconds: number) => Math.round(seconds * 100) / 100;

/** Both bars start at zero and share one scale. Heights are added when they differ. */
export function FallTimes({ outcome }: { outcome: Outcome }) {
  const { t } = useI18n();
  const format = useFormat();
  const names = useNames();
  const { results } = outcome;
  const longest = Math.max(results[0].fallS, results[1].fallS);
  const sameHeight = format.metres(results[0].heightM) === format.metres(results[1].heightM);
  return (
    <figure className={styles.times}>
      <figcaption>{t('lesson.explain.fallTimes')}</figcaption>
      <dl>
        {results.map((result) => (
          <div key={result.lane}>
            <dt>
              {names.inLane(results, result.lane)}
              {!sameHeight && ` ${t('lesson.explain.from', { height: format.metres(result.heightM) })}`}
            </dt>
            <dd>
              <span className={styles.bar} style={{ inlineSize: `${longest > 0 ? (100 * result.fallS) / longest : 0}%` }} />
              <span className={styles.seconds}>{format.seconds(result.fallS)}</span>
            </dd>
          </div>
        ))}
        <div className={styles.gap}>
          <dt>{t('lesson.explain.gap')}</dt>
          <dd>{format.seconds(Math.abs(shown(results[0].fallS) - shown(results[1].fallS)))}</dd>
        </div>
      </dl>
    </figure>
  );
}
