/** Paragraphs with small source numbers behind them and the list of these sources below. */
import { useI18n } from '../i18n';
import { glueUnits } from './glue';
import styles from './StoryContent.module.css';
import type { Paragraph, Source } from './types';

/** The sources of some paragraphs, each once, in the order in which the reader meets them. */
function sourcesOf(paragraphs: readonly Paragraph[], allSources: readonly Source[]): Source[] {
  const ids = new Set(paragraphs.flatMap((paragraph) => paragraph.sources ?? []));
  return [...ids].flatMap((id) => allSources.find((source) => source.id === id) ?? []);
}

/** Shows the text with numbered references. Links open beside the experiment, so nothing the visitor set up gets lost. */
export function SourcedText({ paragraphs, sources: allSources = [] }: { paragraphs: readonly Paragraph[]; sources?: readonly Source[] }) {
  const { t, pick } = useI18n();
  const sources = sourcesOf(paragraphs, allSources);
  return (
    <>
      {paragraphs.map((paragraph) => (
        <p key={paragraph.text.en}>
          {glueUnits(pick(paragraph.text))}
          {sources.map((source, index) =>
            paragraph.sources?.includes(source.id) ? (
              <a
                key={source.id}
                className={styles.reference}
                href={source.url}
                target="_blank"
                rel="noreferrer"
                aria-label={t('lesson.source', { number: index + 1, label: pick(source.label) })}
              >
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
