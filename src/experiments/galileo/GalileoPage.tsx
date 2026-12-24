/**
 * The page of the Galileo experiment: the 3D scene fills the window, title, language and tools lie on top.
 * The scene (and Three.js with it) is downloaded separately, so the page itself appears at once.
 */
import { lazy, Suspense, useEffect, useState } from 'react';
import { ErrorBoundary } from '../../components/ErrorBoundary';
import { LanguageButton } from '../../components/LanguageButton';
import { Notice } from '../../components/Notice';
import { useI18n } from '../../i18n';
import { supportsWebGL } from '../../lib/webgl';
import styles from './GalileoPage.module.css';
import { lessonStore } from './lesson/lessonStore';
import { GalileoStory } from './lesson/ui/GalileoStory';
import { WorldSwitch } from './lesson/ui/WorldSwitch';

const GalileoScene = lazy(() => import('./scene/GalileoScene').then((module) => ({ default: module.GalileoScene })));
/** The tools share code with the scene's rig, so they are downloaded with it. */
const Hud = lazy(() => import('./hud/Hud').then((module) => ({ default: module.Hud })));

/** Shows the experiment, or a clear message when the 3D scene cannot be drawn. */
export function GalileoPage() {
  const { t } = useI18n();
  const [canDraw] = useState(supportsWebGL);
  const [failed, setFailed] = useState(false);
  // The scene drives the lab clock, so without it the tools would do nothing.
  const hasTools = canDraw && !failed;
  const title = t('galileo.title');

  useEffect(() => {
    document.title = t('site.pageTitle', { page: title });
  }, [t, title]);

  useEffect(() => lessonStore.setHasScene(hasTools), [hasTools]);

  return (
    <main className={styles.page}>
      {canDraw ? (
        <div className={styles.scene}>
          <ErrorBoundary fallback={<Notice>{t('site.loadError')}</Notice>} onFail={() => setFailed(true)}>
            <Suspense fallback={<p role="status" className={styles.loading}>{t('site.loading')}</p>}>
              <GalileoScene />
            </Suspense>
          </ErrorBoundary>
        </div>
      ) : (
        <Notice title={t('site.noWebGL.title')}>{t('site.noWebGL.body')}</Notice>
      )}
      <header className={styles.header}>
        <h1 className={styles.plaque}>{title}</h1>
        {hasTools && <WorldSwitch />}
        <LanguageButton />
      </header>
      {hasTools && (
        <ErrorBoundary fallback={null} onFail={() => setFailed(true)}>
          <Suspense fallback={null}>
            <Hud />
          </Suspense>
        </ErrorBoundary>
      )}
      {/* Also without WebGL: the story can be read on its own. */}
      <GalileoStory />
    </main>
  );
}
