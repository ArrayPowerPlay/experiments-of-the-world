/** Step 3 of the story: plain-language explanation with the visitor's own numbers and "Dig deeper". */
import { useMemo } from 'react';
import { useI18n } from '../../../i18n';
import { DigDeeper } from '../../../story/DigDeeper';
import { glueUnits } from '../../../story/glue';
import { deepDiveFor } from '../content/deepDive';
import { explainSetup } from '../content/explain';
import { SOURCES } from '../content/sources';
import { traceLight } from '../physics';
import { useNewton } from '../state/newtonStore';
import { NEWTON_TEXTS } from '../texts';
import { Challenges } from './Challenges';
import { NewtonFormula } from './NewtonFormula';
import styles from './NewtonStory.module.css';
import { useStoryState } from './storyState';
import { YourGuess } from './YourGuess';

/** Explains the current prism set-up using real numbers from traceLight, with no formulas above "Dig deeper". */
export function ExplainStep() {
  const { pick, language } = useI18n();
  const guess = useStoryState((state) => state.guess);
  const hasScene = useStoryState((state) => state.hasScene);
  const state = useNewton((s) => s);

  const trace = useMemo(() => traceLight(state), [state]);
  const explanation = useMemo(
    () => explainSetup(state, trace, guess, language),
    [state, trace, guess, language],
  );
  const deepDive = useMemo(() => deepDiveFor(state.glass), [state.glass]);

  return (
    <>
      <YourGuess />
      {state.imagined && (
        <p className={styles.imaginedNote} role="status">
          {pick(NEWTON_TEXTS.imaginedBadge)}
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
        renderFormula={(id) => <NewtonFormula id={id} />}
      />
      {hasScene && <Challenges />}
    </>
  );
}
