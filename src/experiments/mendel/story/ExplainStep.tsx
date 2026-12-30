/** Step 3 of the story: plain-language explanation with exact live counts and collapsible "Dig deeper". */
import { useMemo } from 'react';
import { useI18n } from '../../../i18n';
import { DigDeeper } from '../../../story/DigDeeper';
import { glueUnits } from '../../../story/glue';
import { buildDeepDive } from '../content/deepDive';
import { buildExplanation } from '../content/explain';
import { SOURCES } from '../content/sources';
import { MENDEL_TEXTS } from '../texts';
import type { MendelState } from '../types';
import { Challenges } from './Challenges';
import { MendelFormula } from './MendelFormula';
import styles from './MendelStory.module.css';
import { useStoryState } from './storyState';
import { YourGuess } from './YourGuess';

/** Explains the current pea harvest in everyday words above "Dig deeper" and the Punnett square inside it. */
export function ExplainStep({ state }: { state: MendelState }) {
  const { pick, language } = useI18n();
  const guess = useStoryState((s) => s.guess);
  const hasScene = useStoryState((s) => s.hasScene);

  const explanation = useMemo(
    () => buildExplanation(state, guess, language),
    [state, guess, language],
  );
  const deepDive = useMemo(() => buildDeepDive(), []);

  return (
    <>
      <YourGuess />
      {state.imagined && (
        <p className={styles.imaginedNote} role="status">
          {pick(MENDEL_TEXTS.imaginedBadge)}
        </p>
      )}
      {explanation.paragraphs.map((text, index) => (
        <p key={index}>{glueUnits(text)}</p>
      ))}
      {explanation.questions.map((item, index) => (
        <div key={index}>
          <h3>{glueUnits(item.question)}</h3>
          <p>{glueUnits(item.answer)}</p>
        </div>
      ))}
      <DigDeeper
        deepDive={deepDive}
        sources={SOURCES}
        renderFormula={(id) => <MendelFormula id={id} />}
      />
      {hasScene && <Challenges />}
    </>
  );
}
