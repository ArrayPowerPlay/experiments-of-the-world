/** The application shell: keeps the document language in step and shows the page of the current address. */
import { Suspense, useEffect } from 'react';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { Notice } from '../components/Notice';
import { PAGES } from '../experiments/registry';
import { useI18n } from '../i18n';
import { Loading } from '../page/Loading';
import { useRoute } from '../router/useRoute';

/** Shows the page of the current route. Until the home page exists, the site opens on its first experiment. */
export function App() {
  const { language, t } = useI18n();
  const { page } = useRoute();
  const id = page === 'home' ? 'galileo' : page;
  const Page = PAGES[id];

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  return (
    // The key gives every page its own boundary, so a page that failed to download does not block the others.
    <ErrorBoundary key={id} fallback={<Notice>{t('site.loadError')}</Notice>}>
      <Suspense fallback={<Loading />}>
        <Page />
      </Suspense>
    </ErrorBoundary>
  );
}
