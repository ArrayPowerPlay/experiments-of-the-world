/** Step 3 of the story: plain-language explanation using the visitor's live counts plus "Dig deeper". */
import { useMemo } from 'react';
import { useI18n } from '../../../i18n';
import { DigDeeper } from '../../../story/DigDeeper';
import { glueUnits } from '../../../story/glue';
import { buildDeepDive } from '../content/deepDive';
import { buildExplanation } from '../content/explain';
import { SOURCES } from '../content/sources';
import { RUTHERFORD_TEXTS } from '../texts';
import type { RutherfordState } from '../types';
import { Challenges } from './Challenges';
import { RutherfordFormula } from './RutherfordFormula';
import styles from './RutherfordStory.module.css';
import { ScatteringDrawing } from './ScatteringDrawing';
import { useStoryState } from './storyState';
import { YourGuess } from './YourGuess';

/** Explains the current scattering counts in everyday words above "Dig deeper" and formulas inside it. */
export function ExplainStep({ state }: { state: RutherfordState }) {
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
      {state.model === 'plum' && (
        <p className={styles.imaginedNote} role="status">
          {pick(RUTHERFORD_TEXTS.plumBadge)}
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
        renderFormula={(id) => (
          <>
            {id === 'deflection' && <ScatteringDrawing />}
            <RutherfordFormula id={id} />
          </>
        )}
      />
      {hasScene && <Challenges />}
    </>
  );
}
