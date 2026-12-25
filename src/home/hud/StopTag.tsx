/**
 * Manila paper tag showing the experiment currently in the middle of the table: year, title (h2), question,
 * and either the aged-copper "Step inside" button or a muted "Still being built" notice for covered stops.
 */
import type { Stop } from '../catalogue';
import { useI18n } from '../../i18n';
import styles from './StopTag.module.css';
import { HOME_TEXTS } from './texts';

export interface StopTagProps {
  /** The stop currently centred in front of the visitor. */
  stop: Stop;
  /** Called when the visitor chooses to enter an open experiment. */
  onEnter: () => void;
}

/** Displays the central stop's details on a cut-corner manila paper card with a brass eyelet. */
export function StopTag({ stop, onEnter }: StopTagProps) {
  const { pick } = useI18n();
  const isOpen = stop.opens !== null;

  return (
    <section className={styles.tag} aria-label={pick(HOME_TEXTS.stopSummaryLabel)} aria-live="polite">
      <div className={styles.body}>
        <p className={styles.when}>{pick(stop.when)}</p>
        <h2 className={styles.title}>{pick(stop.title)}</h2>
        <p className={styles.question}>{pick(stop.question)}</p>
      </div>
      <div className={styles.action}>
        {isOpen ? (
          <button type="button" className={styles.enter} onClick={onEnter}>
            {pick(HOME_TEXTS.stepInside)}
          </button>
        ) : (
          <button type="button" className={styles.waiting} disabled aria-disabled="true">
            {pick(HOME_TEXTS.stillBuilding)}
          </button>
        )}
      </div>
    </section>
  );
}
