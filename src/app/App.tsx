/** The application shell: keeps the document language in step and shows the page of the current address. */
import { useEffect } from 'react';
import { GalileoPage } from '../experiments/galileo/GalileoPage';
import { useI18n } from '../i18n';
import { useRoute } from '../router/useRoute';

/** Shows the page of the current route. Until the home page exists, the site opens on its only experiment. */
export function App() {
  const { language } = useI18n();
  const { page } = useRoute();

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  switch (page) {
    case 'home':
    case 'galileo':
      return <GalileoPage />;
  }
}
