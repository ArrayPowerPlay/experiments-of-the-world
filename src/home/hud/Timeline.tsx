/**
 * Walnut and brass timeline along the bottom of the home page: previous/next buttons (at least 44 px)
 * and one brass peg for each stop in the row.
 */
import type { Stop } from '../catalogue';
import { useI18n } from '../../i18n';
import styles from './Timeline.module.css';
import { HOME_TEXTS } from './texts';

export interface TimelineProps {
  /** Ordered list of all stops along the table. */
  stops: readonly Stop[];
  /** Index of the stop currently in the middle. */
  activeIndex: number;
  /** Moves the camera along the row to the chosen index. */
  onSelect: (index: number) => void;
}

/** Small chevron SVG; decorative because the enclosing button carries the accessible label. */
function Chevron({ direction }: { direction: 'prev' | 'next' }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={direction === 'prev' ? 'M14.5 5.5 8 12l6.5 6.5' : 'M9.5 5.5 16 12l-6.5 6.5'} />
    </svg>
  );
}

/** Renders the bottom brass rail with previous/next controls and one peg per experiment stop. */
export function Timeline({ stops, activeIndex, onSelect }: TimelineProps) {
  const { pick } = useI18n();
  const atStart = activeIndex <= 0;
  const atEnd = activeIndex >= stops.length - 1;

  return (
    <nav className={styles.timeline} aria-label={pick(HOME_TEXTS.timelineLabel)}>
      <button
        type="button"
        className={styles.step}
        disabled={atStart}
        aria-label={pick(HOME_TEXTS.previous)}
        onClick={() => onSelect(activeIndex - 1)}
      >
        <Chevron direction="prev" />
      </button>

      <ol className={styles.rail}>
        {stops.map((stop, index) => {
          const isCurrent = index === activeIndex;
          const isCovered = stop.opens === null;
          const label = pick(HOME_TEXTS.stopPosition)
            .replace('{current}', String(index + 1))
            .replace('{total}', String(stops.length))
            .replace('{title}', pick(stop.title));

          return (
            <li key={stop.id} className={styles.slot}>
              <button
                type="button"
                className={[styles.pegButton, isCurrent ? styles.current : '', isCovered ? styles.covered : ''].filter(Boolean).join(' ')}
                aria-label={label}
                aria-current={isCurrent ? 'step' : undefined}
                onClick={() => onSelect(index)}
              >
                <span className={styles.peg} aria-hidden="true" />
                <span className={styles.pegYear} aria-hidden="true">{pick(stop.when)}</span>
              </button>
            </li>
          );
        })}
      </ol>

      <button
        type="button"
        className={styles.step}
        disabled={atEnd}
        aria-label={pick(HOME_TEXTS.next)}
        onClick={() => onSelect(activeIndex + 1)}
      >
        <Chevron direction="next" />
      </button>
    </nav>
  );
}
