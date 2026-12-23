/** Button that switches the whole site between English and Vietnamese. */
import { useI18n } from '../i18n';
import styles from './LanguageButton.module.css';

/** Shows the name of the OTHER language, written in that language, so its readers recognise it. */
export function LanguageButton() {
  const { language, setLanguage } = useI18n();
  const other = language === 'en' ? 'vi' : 'en';
  return (
    <button type="button" lang={other} className={styles.button} onClick={() => setLanguage(other)}>
      {other === 'vi' ? 'Tiếng Việt' : 'English'}
    </button>
  );
}
