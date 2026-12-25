/** "Dig deeper": closed at first; opens the formulas with every letter explained, one example and the limits of the model. */
import type { ReactNode } from 'react';
import { useI18n } from '../i18n';
import { FormulaSymbolName } from './Formula';
import { glueUnits } from './glue';
import { SourcedText } from './SourcedText';
import styles from './StoryContent.module.css';
import type { DeepDive, Source } from './types';

/** Props for the shared native disclosure block. */
export interface DigDeeperProps<Id extends string = string> {
  deepDive: DeepDive<Id>;
  renderFormula: (id: Id) => ReactNode;
  sources?: readonly Source[];
}

/** A native disclosure, so keyboard, screen reader and "find in page" work by themselves. */
export function DigDeeper<Id extends string = string>({ deepDive, renderFormula, sources = [] }: DigDeeperProps<Id>) {
  const { t, pick } = useI18n();
  return (
    <details className={styles.deep}>
      <summary>
        {t('lesson.deep.title')} <small>{t('lesson.deep.note')}</small>
      </summary>
      {deepDive.formulas.map((formula) => (
        <section key={formula.id}>
          <h3>{pick(formula.title)}</h3>
          <p>{glueUnits(pick(formula.text))}</p>
          {renderFormula(formula.id)}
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
      <SourcedText paragraphs={deepDive.example} sources={sources} />
      <h3>{t('lesson.deep.simplified')}</h3>
      <SourcedText paragraphs={deepDive.simplifications} sources={sources} />
    </details>
  );
}
