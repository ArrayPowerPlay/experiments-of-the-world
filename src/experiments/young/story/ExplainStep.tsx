/** Step 3 of the story: plain-language explanation with the visitor's own numbers and "Dig deeper". */
import { useMemo } from 'react';
import { useI18n } from '../../../i18n';
import { DigDeeper } from '../../../story/DigDeeper';
import { glueUnits } from '../../../story/glue';
import { buildDeepDive } from '../content/deepDive';
import { buildExplanation } from '../content/explain';
import { SOURCES } from '../content/sources';
import { YOUNG_TEXTS } from '../texts';
import type { YoungState } from '../types';
import { Challenges } from './Challenges';
import { useStoryState } from './storyState';
import { YoungFormula } from './YoungFormula';
import styles from './YoungStory.module.css';
import { YourGuess } from './YourGuess';

/** Explains the current optical-bench setup with everyday words above "Dig deeper" and formulas inside it. */
export function ExplainStep({ state }: { state: YoungState }) {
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
          {pick(YOUNG_TEXTS.imaginedBadge)}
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
        renderFormula={(id) => <YoungFormula id={id} />}
      />
      {hasScene && <Challenges />}
    </>
  );
}
