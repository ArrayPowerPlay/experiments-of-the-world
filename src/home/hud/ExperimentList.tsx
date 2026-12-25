/**
 * Text list of every experiment on the table. Rendered in two modes:
 * - overlay: a manila paper panel toggled from the header button (Escape closes it);
 * - standalone: the full page when WebGL is missing or the 3D scene fails to load.
 */
import { useEffect, useRef } from 'react';
import { useI18n } from '../../i18n';
import { formatRoute } from '../../router/routes';
import type { Stop } from '../catalogue';
import styles from './ExperimentList.module.css';
import { HOME_TEXTS } from './texts';

export interface ExperimentListProps {
  /** All stops in chronological order. */
  stops: readonly Stop[];
  /** 'overlay' sits over the 3D scene with a close button; 'standalone' fills the page without WebGL. */
  mode: 'overlay' | 'standalone';
  /** Called to dismiss the overlay list. */
  onClose?: () => void;
}

/** Accessible chronological list with real links for open experiments and clear labels for covered ones. */
export function ExperimentList({ stops, mode, onClose }: ExperimentListProps) {
  const { pick } = useI18n();
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (mode !== 'overlay') return;
    headingRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose?.();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, onClose]);

  const listMarkup = (
    <ol className={styles.list}>
      {stops.map((stop) => {
        const isOpen = stop.opens !== null;
        return (
          <li key={stop.id} className={styles.item}>
            {isOpen && stop.opens ? (
              <a className={styles.link} href={formatRoute({ page: stop.opens })}>
                <span className={styles.meta}>
                  <span className={styles.when}>{pick(stop.when)}</span>
                  <span className={styles.badgeReady}>{pick(HOME_TEXTS.openBadge)}</span>
                </span>
                <span className={styles.title}>{pick(stop.title)}</span>
                <span className={styles.question}>{pick(stop.question)}</span>
              </a>
            ) : (
              <div className={styles.covered} aria-disabled="true">
                <span className={styles.meta}>
                  <span className={styles.when}>{pick(stop.when)}</span>
                  <span className={styles.badgeWaiting}>{pick(HOME_TEXTS.coveredBadge)}</span>
                </span>
                <span className={styles.title}>{pick(stop.title)}</span>
                <span className={styles.question}>{pick(stop.question)}</span>
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );

  if (mode === 'standalone') {
    return (
      <section className={styles.standalone} aria-labelledby="home-list-heading">
        <div className={styles.standaloneCard}>
          <h2 id="home-list-heading" className={styles.heading}>{pick(HOME_TEXTS.listTitle)}</h2>
          <p className={styles.intro}>{pick(HOME_TEXTS.noWebGLIntro)}</p>
          {listMarkup}
        </div>
      </section>
    );
  }

  return (
    <div className={styles.backdrop} role="presentation" onClick={(e) => { if (e.target === e.currentTarget) onClose?.(); }}>
      <section
        className={styles.drawer}
        role="dialog"
        aria-modal="true"
        aria-labelledby="home-list-heading"
      >
        <div className={styles.drawerHeader}>
          <h2 id="home-list-heading" ref={headingRef} tabIndex={-1} className={styles.heading}>
            {pick(HOME_TEXTS.listTitle)}
          </h2>
          <button type="button" className={styles.close} onClick={onClose} aria-label={pick(HOME_TEXTS.closeList)}>
            {pick(HOME_TEXTS.closeList)}
          </button>
        </div>
        <p className={styles.intro}>{pick(HOME_TEXTS.listIntro)}</p>
        {listMarkup}
      </section>
    </div>
  );
}
