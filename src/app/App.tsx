/** The application shell: keeps the document language in step and shows the page of the current address. */
import { lazy, Suspense, useEffect, useRef } from 'react';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { Notice } from '../components/Notice';
import { PAGES } from '../experiments/registry';
import { homeStore } from '../home/homeStore';
import { useI18n } from '../i18n';
import { Loading } from '../page/Loading';
import type { Route } from '../router/routes';
import { useRoute } from '../router/useRoute';

const HomePage = lazy(() => import('../home/HomePage').then((module) => ({ default: module.HomePage })));

/** Shows the page of the current route: the home row or an experiment page. */
export function App() {
  const { language, t } = useI18n();
  const { page } = useRoute();
  const prevPageRef = useRef<Route['page'] | null>(null);
  const Page = page === 'home' ? HomePage : PAGES[page];

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => {
    const prevPage = prevPageRef.current;
    prevPageRef.current = page;
    if (page === 'home') {
      if (prevPage !== null && prevPage !== 'home') homeStore.returnTo(prevPage);
      else homeStore.arrive();
    } else {
      homeStore.standAt(page);
    }
  }, [page]);

  return (
    // The key gives every page its own boundary, so a page that failed to download does not block the others.
    <ErrorBoundary key={page} fallback={<Notice>{t('site.loadError')}</Notice>}>
      <Suspense fallback={<Loading />}>
        <Page />
      </Suspense>
    </ErrorBoundary>
  );
}
