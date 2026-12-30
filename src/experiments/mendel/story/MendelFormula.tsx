/** Renders the visual formula or Punnett square diagram requested by DigDeeper. */
import { useI18n } from '../../../i18n';
import type { FormulaId } from '../content/types';
import styles from './MendelStory.module.css';
import { PunnettDrawing } from './PunnettDrawing';

/** Dispatches between the Punnett square SVG and the compact 3:1 ratio box. */
export function MendelFormula({ id }: { id: FormulaId }) {
  const { language } = useI18n();
  if (id === 'punnett') return <PunnettDrawing />;
  return (
    <div className={styles.ratioBox}>
      {language === 'vi'
        ? '1 YY : 2 Yy : 1 yy  →  3 vàng : 1 xanh'
        : '1 YY : 2 Yy : 1 yy  →  3 yellow : 1 green'}
    </div>
  );
}
