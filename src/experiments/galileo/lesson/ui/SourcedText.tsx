/** Paragraphs with small source numbers behind them and the list of these sources below. */
import { useI18n } from '../../../../i18n';
import { SOURCES } from '../../content/sources';
import type { Paragraph, Source } from '../../content/types';
import { glueUnits } from './glue';
import styles from './Lesson.module.css';

/** The sources of some paragraphs, each once, in the order in which the reader meets them. */
function sourcesOf(paragraphs: readonly Paragraph[]): Source[] {
  const ids = new Set(paragraphs.flatMap((paragraph) => paragraph.sources ?? []));
  return [...ids].flatMap((id) => SOURCES.find((source) => source.id === id) ?? []);
}

/** Shows the text. Links open beside the experiment, so nothing the visitor set up gets lost. */
export function SourcedText({ paragraphs }: { paragraphs: readonly Paragraph[] }) {
  const { t, pick } = useI18n();
  const sources = sourcesOf(paragraphs);
  return (
    <>
      {paragraphs.map((paragraph) => (
        <p key={paragraph.text.en}>
          {glueUnits(pick(paragraph.text))}
          {sources.map((source, index) =>
            paragraph.sources?.includes(source.id) ? (
              <a key={source.id} className={styles.reference} href={source.url} target="_blank" rel="noreferrer" aria-label={t('lesson.source', { number: index + 1, label: pick(source.label) })}>
                {index + 1}
              </a>
            ) : null,
          )}
        </p>
      ))}
      {sources.length > 0 && (
        <>
          <h3>{t('lesson.sources')}</h3>
          <ol className={styles.sources}>
            {sources.map((source) => (
              <li key={source.id}>
                <a href={source.url} target="_blank" rel="noreferrer">
                  {pick(source.label)}
                </a>
              </li>
            ))}
          </ol>
        </>
      )}
    </>
  );
}
