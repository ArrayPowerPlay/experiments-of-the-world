/** "Dig deeper": closed at first; opens the formulas with every letter explained, one example and the limits of the model. */
import { useI18n } from '../../../../i18n';
import { DEEP_DIVE } from '../../content/deepDive';
import { Formula, FormulaSymbolName } from './Formula';
import { glueUnits } from './glue';
import styles from './Lesson.module.css';
import { SourcedText } from './SourcedText';

/** A native disclosure, so keyboard, screen reader and "find in page" work by themselves. */
export function DigDeeper() {
  const { t, pick } = useI18n();
  return (
    <details className={styles.deep}>
      <summary>
        {t('lesson.deep.title')} <small>{t('lesson.deep.note')}</small>
      </summary>
      {DEEP_DIVE.formulas.map((formula) => (
        <section key={formula.id}>
          <h3>{pick(formula.title)}</h3>
          <p>{glueUnits(pick(formula.text))}</p>
          <Formula id={formula.id} />
          <dl className={styles.symbols}>
            {formula.symbols.map(({ symbol, meaning }) => (
              <div key={symbol}>
                <dt><FormulaSymbolName symbol={symbol} /></dt>
                <dd>{glueUnits(pick(meaning))}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
      <h3>{t('lesson.deep.example')}</h3>
      <SourcedText paragraphs={DEEP_DIVE.example} />
      <h3>{t('lesson.deep.simplified')}</h3>
      <SourcedText paragraphs={DEEP_DIVE.simplifications} />
    </details>
  );
}
