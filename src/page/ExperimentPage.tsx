/**
 * The frame every experiment page shares: the 3D scene fills the window; title, language, tools and story lie on top.
 * Scene and tools are handed over as lazy components, so the page itself appears at once and Three.js comes later.
 */
import { Suspense, useEffect, useState, type ReactNode } from 'react';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { LanguageButton } from '../components/LanguageButton';
import { Notice } from '../components/Notice';
import { useI18n } from '../i18n';
import { supportsWebGL } from '../lib/webgl';
import styles from './ExperimentPage.module.css';
import { Loading } from './Loading';

export interface ExperimentPageProps {
  title: string;
  /** Lazy components. Not rendered, so not downloaded, when WebGL is missing. */
  scene: ReactNode;
  tools: ReactNode;
  /** Stands between title and language button while there is a scene, for example the switch between two worlds. */
  headerExtra?: ReactNode;
  /** Also shown without WebGL: the story can be read on its own. */
  story: ReactNode;
  /** Told whether there is a scene: false without WebGL or after a failed download. Pass a constant function. */
  onHasScene?: (hasScene: boolean) => void;
}

/** Shows an experiment, or a clear message when the 3D scene cannot be drawn. */
export function ExperimentPage({ title, scene, tools, headerExtra, story, onHasScene }: ExperimentPageProps) {
  const { t } = useI18n();
  const [canDraw] = useState(supportsWebGL);
  const [failed, setFailed] = useState(false);
  // The scene drives the lab clock, so without it the tools would do nothing.
  const hasScene = canDraw && !failed;

  useEffect(() => {
    document.title = t('site.pageTitle', { page: title });
  }, [t, title]);

  useEffect(() => onHasScene?.(hasScene), [hasScene, onHasScene]);

  return (
    <main className={styles.page}>
      {canDraw ? (
        <div className={styles.scene}>
          <ErrorBoundary fallback={<Notice>{t('site.loadError')}</Notice>} onFail={() => setFailed(true)}>
            <Suspense fallback={<Loading />}>{scene}</Suspense>
          </ErrorBoundary>
        </div>
      ) : (
        <Notice title={t('site.noWebGL.title')}>{t('site.noWebGL.body')}</Notice>
      )}
      <header className={styles.header}>
        <h1 className={styles.plaque}>{title}</h1>
        {hasScene && headerExtra}
        <LanguageButton />
      </header>
      {hasScene && (
        <ErrorBoundary fallback={null} onFail={() => setFailed(true)}>
          <Suspense fallback={null}>{tools}</Suspense>
        </ErrorBoundary>
      )}
      {story}
    </main>
  );
}
