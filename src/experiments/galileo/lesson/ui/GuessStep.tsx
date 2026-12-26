/** Step 1 of the story: which of the two hanging objects lands first? */
import type { ReactNode } from 'react';
import { formatMessage, useI18n } from '../../../../i18n';
import { useFormat } from '../../hud/useFormat';
import { objectOf } from '../../physics';
import { useLab } from '../../state/labStore';
import type { Lane } from '../../types';
import { lessonStore, useLesson } from '../lessonStore';
import type { Guess } from '../outcome';
import { GALILEO_WORDS, PLACE_NAMES } from '../texts';
import { capitalise, selectBodies, useNames } from './names';
import { ObjectDrawing } from './ObjectDrawing';
import styles from './Lesson.module.css';
import shared from '../../../../story/StoryContent.module.css';

/** One answer. An answer given before stays pressed; choosing again hangs the objects up again. */
function Answer({ guess, picture, name, note }: { guess: Guess; picture: ReactNode; name: string; note: string }) {
  const chosen = useLesson((state) => state.guess);
  return (
    <button type="button" className={guess === 'same' ? `${shared.answer} ${styles.together}` : shared.answer} data-guess={guess} aria-pressed={chosen === guess} onClick={() => lessonStore.makeGuess(guess)}>
      <span className={styles.pictures}>{picture}</span>
      <span>
        <strong>{name}</strong> <small>{note}</small>
      </span>
    </button>
  );
}

/** Asks the question with the facts that matter for it: place, how much heavier, changed mass/size, and how high. */
export function GuessStep() {
  const { t, pick } = useI18n();
  const format = useFormat();
  const names = useNames();
  const bodies = useLab(selectBodies);
  const place = useLab((state) => state.world.id);
  const height = format.metres(useLab((state) => state.rigHeightM));
  const [a, b] = [objectOf(bodies[0]), objectOf(bodies[1])];
  const [heavy, light] = a.massKg >= b.massKg ? [a, b] : [b, a];

  const tunedNotes = bodies
    .filter((body) => body.tuning.mass !== 1 || body.tuning.size !== 1)
    .map((body) => {
      const changes: string[] = [];
      if (body.tuning.mass !== 1) {
        changes.push(formatMessage(pick(GALILEO_WORDS.guessMassFactor), { value: format.ratio(body.tuning.mass) }));
      }
      if (body.tuning.size !== 1) {
        changes.push(formatMessage(pick(GALILEO_WORDS.guessSizeFactor), { value: format.ratio(body.tuning.size) }));
      }
      return formatMessage(pick(GALILEO_WORDS.guessTuned), {
        object: names.inSentence(body.objectId),
        changes: changes.join(', '),
      });
    });

  /** The answer for one lane. */
  const lane = (index: Lane) => {
    const body = bodies[index];
    const { objectId } = body;
    return (
      <Answer
        guess={index}
        picture={<ObjectDrawing id={objectId} />}
        name={names.title(objectId)}
        note={t('lesson.guess.place', { rope: t(`lab.rope.${index}`), mass: format.mass(objectOf(body).massKg) })}
      />
    );
  };

  return (
    <>
      <p className={shared.question}>{t('lesson.guess.question')}</p>
      <p>
        {heavy.massKg === light.massKg
          ? t('lesson.guess.sameWeight', { height })
          : capitalise(
              t('lesson.guess.heavier', {
                heavy: names.inSentence(heavy.id),
                light: names.inSentence(light.id),
                times: format.ratio(heavy.massKg / light.massKg),
                height,
              }),
            )}
      </p>
      {place !== 'earth' && <p>{formatMessage(pick(GALILEO_WORDS.guessPlace), { place: pick(PLACE_NAMES[place]) })}</p>}
      {tunedNotes.map((note) => <p key={note}>{note}</p>)}
      <div role="group" aria-label={t('lesson.guess.question')} className={shared.answers}>
        {lane(0)}
        {lane(1)}
        <Answer
          guess="same"
          picture={<><ObjectDrawing id={a.id} /><ObjectDrawing id={b.id} /></>}
          name={t('lesson.guess.together')}
          note={t('lesson.guess.togetherNote')}
        />
      </div>
      <button type="button" className={shared.quiet} onClick={lessonStore.skipGuess}>
        {t('lesson.guess.skip')}
      </button>
    </>
  );
}
