/** The line shown while a page or a scene is being downloaded. */
import { useI18n } from '../i18n';
import styles from './ExperimentPage.module.css';

/** Says that something is on its way; appears only when it takes a moment. */
export function Loading() {
  const { t } = useI18n();
  return <p role="status" className={styles.loading}>{t('site.loading')}</p>;
}
