/**
 * The home page: the row of 3D dioramas fills the window, and the brass site plaque, list toggle, language button,
 * central paper tag and bottom brass timeline lie on top. Without WebGL (or when the scene fails to load), the
 * full text list of experiments becomes the whole page.
 */
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { LanguageButton } from '../components/LanguageButton';
import { useI18n } from '../i18n';
import { supportsWebGL } from '../lib/webgl';
import { Loading } from '../page/Loading';
import { STOPS } from './catalogue';
import { homeStore, useHome } from './homeStore';
import { ExperimentList } from './hud/ExperimentList';
import { StopTag } from './hud/StopTag';
import { Timeline } from './hud/Timeline';
import { HOME_TEXTS } from './hud/texts';
import styles from './HomePage.module.css';

const HomeScene = lazy(() => import('./scene/HomeScene'));

/** Small list icon drawn in place so no icon package is needed. */
function ListIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
      <path d="M5 7h14M5 12h14M5 17h14" />
    </svg>
  );
}

/** Shows the 3D diorama table with its HUD, or the standalone chronological list when WebGL is unavailable. */
export function HomePage() {
  const { t, pick } = useI18n();
  const [canDraw] = useState(supportsWebGL);
  const [failed, setFailed] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const listButtonRef = useRef<HTMLButtonElement>(null);

  const stopIndex = useHome((state) => state.stop);
  const entering = useHome((state) => state.entering);
  const activeStop = STOPS[stopIndex] ?? STOPS[0]!;
  const hasScene = canDraw && !failed;
  const isEntering = entering !== null;

  useEffect(() => {
    document.title = t('site.name');
  }, [t]);

  const closeList = useCallback(() => {
    setListOpen(false);
    listButtonRef.current?.focus();
  }, []);

  const handleEnter = useCallback(() => {
    setListOpen(false);
    homeStore.enter();
  }, []);

  const handleSelect = useCallback((index: number) => {
    homeStore.goTo(index);
  }, []);

  return (
    <main className={styles.page}>
      {hasScene ? (
        <div className={styles.scene}>
          <ErrorBoundary fallback={null} onFail={() => setFailed(true)}>
            <Suspense fallback={<Loading />}>
              <HomeScene />
            </Suspense>
          </ErrorBoundary>
        </div>
      ) : (
        <ExperimentList stops={STOPS} mode="standalone" />
      )}

      <header className={`${styles.header} ${isEntering ? styles.fading : ''}`}>
        <h1 className={styles.plaque}>{t('site.name')}</h1>
        <div className={styles.headerActions}>
          {hasScene && (
            <button
              ref={listButtonRef}
              type="button"
              className={styles.listButton}
              aria-expanded={listOpen}
              aria-haspopup="dialog"
              onClick={() => setListOpen(true)}
            >
              <ListIcon />
              <span>{pick(HOME_TEXTS.openList)}</span>
            </button>
          )}
          <LanguageButton />
        </div>
      </header>

      {hasScene && (
        <div className={`${styles.bottom} ${isEntering ? styles.fading : ''}`} data-entering={isEntering ? 'true' : undefined}>
          <StopTag stop={activeStop} onEnter={handleEnter} />
          <Timeline stops={STOPS} activeIndex={stopIndex} onSelect={handleSelect} />
        </div>
      )}

      {hasScene && listOpen && !isEntering && (
        <ExperimentList stops={STOPS} mode="overlay" onClose={closeList} />
      )}
    </main>
  );
}
