/** Step 3 of the story: what the visitor's own measurement showed, why it works, and the doubt about a flat Earth. */
import { formatMessage, useI18n } from '../../../i18n';
import { DigDeeper } from '../../../story/DigDeeper';
import { glueUnits } from '../../../story/glue';
import shared from '../../../story/StoryContent.module.css';
import { deepDiveFor } from '../content/deepDive';
import { explainMeasurement } from '../content/explain';
import { SOURCES } from '../content/sources';
import { useEraFormat } from '../hud/useEraFormat';
import { useEra } from '../state/labStore';
import { readingsOf } from '../state/readings';
import { storyState, useStoryState } from '../state/storyState';
import { ERA_TEXTS } from '../texts';
import { Challenges } from './Challenges';
import { EraFormula } from './EraFormula';
import styles from './EraStory.module.css';
import { STORY_TEXTS } from './texts';
import { usePrompt } from './usePrompt';
import { YourGuess } from './YourGuess';

/** The live sentence of the scene. Without a scene nothing is ever counted, so the sum of noon stands there at once. */
function Headline({ distance }: { distance: number }) {
  const { pick } = useI18n();
  const format = useEraFormat();
  const { text } = usePrompt();
  const hasScene = useStoryState((state) => state.hasScene);
  const { slices } = readingsOf({ sunAngleDeg: 0, distanceStadia: distance });
  const sum = formatMessage(pick(ERA_TEXTS.promptResult), { distance: format.whole(distance), ...format.slicesInSum(slices) });
  return <p className={styles.live}>{glueUnits(hasScene ? text : sum)}</p>;
}

/** The explanation with the numbers of noon at the present distance, or an invitation to measure first. */
export function ExplainStep() {
  const { t, pick, language } = useI18n();
  const measured = useStoryState((state) => state.measured);
  const hasScene = useStoryState((state) => state.hasScene);
  const guess = useStoryState((state) => state.guess);
  // Whole stadia, as they are shown: nothing is written anew for less.
  const distance = useEra((state) => Math.round(state.distanceStadia));

  if (!measured && hasScene) {
    return (
      <>
        <p>{pick(STORY_TEXTS.notMeasured)}</p>
        <p>
          <button type="button" className={shared.main} onClick={() => storyState.goTo('do')}>
            {t('lesson.do.title')}
          </button>
        </p>
      </>
    );
  }
  const { paragraphs, question, answer } = explainMeasurement(distance, guess, language);
  return (
    <>
      <YourGuess />
      <Headline distance={distance} />
      {/* The place is the identity: while the city is dragged the numbers change inside the same paragraph. */}
      {paragraphs.map((text, index) => <p key={index}>{glueUnits(text)}</p>)}
      <h3>{glueUnits(question)}</h3>
      <p>{glueUnits(answer)}</p>
      <DigDeeper deepDive={deepDiveFor(distance)} sources={SOURCES} renderFormula={(id) => <EraFormula id={id} />} />
      {hasScene && <Challenges />}
    </>
  );
}
