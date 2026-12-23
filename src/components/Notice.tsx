/** A paper note pinned over the empty scene, used when the scene cannot be shown. */
import type { ReactNode } from 'react';
import { useI18n } from '../i18n';
import styles from './Notice.module.css';

/** Shows a message, announced at once by screen readers, with a button that loads the page again. */
export function Notice({ title, children }: { title?: string; children: ReactNode }) {
  const { t } = useI18n();
  return (
    <div role="alert" className={styles.notice}>
      {title && <h2>{title}</h2>}
      <p>{children}</p>
      <button type="button" onClick={() => window.location.reload()}>
        {t('site.reload')}
      </button>
    </div>
  );
}
