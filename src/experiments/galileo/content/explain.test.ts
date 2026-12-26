/** Tests of the explanation, over every pair of objects, several heights, every guess and both languages. */
import { describe, expect, it } from 'vitest';
import type { Language } from '../../../i18n';
import { en } from '../../../i18n/en';
import { vi } from '../../../i18n/vi';
import { readOutcome, type Guess, type Outcome } from '../lesson/outcome';
import { DEFAULT_TUNING, OBJECTS, WORLDS } from '../physics';
import { initialLabState } from '../state/labReducer';
import type { ObjectId, PlaceId, Tuning } from '../types';
import { explainOutcome, type ExplainWords } from './explain';
import { countWords, numbersIn } from '../../../story/testing';

const IDS = Object.keys(OBJECTS) as ObjectId[];
const GUESSES: (Guess | null)[] = [null, 0, 1, 'same'];
const LANGUAGES: Language[] = ['en', 'vi'];

/** The same wording as the interface. */
function wordsIn(language: Language): ExplainWords {
  const texts = language === 'vi' ? vi : en;
  /** A number with between `min` and `max` decimals. */
  const number = (value: number, min: number, max: number) =>
    value.toLocaleString(language, { minimumFractionDigits: min, maximumFractionDigits: max });
  return {
    language,
    objectName: (id) => texts[`object.${id}`],
    metres: (value) => `${number(value, 1, 1)} m`,
    shortMetres: (value) =>
      `${value < 1 ? value.toLocaleString(language, { maximumSignificantDigits: 2 }) : number(value, 1, 1)} m`,
    seconds: (value) => `${number(value, 2, 2)} ${language === 'vi' ? 'giây' : 's'}`,
    mass: (kg) => (kg < 1 ? `${number(kg * 1000, 0, 1)} g` : `${number(kg, 0, 1)} kg`),
    times: (value) => number(value, 0, 2),
  };
}

/** The outcome of dropping these two. */
function drop(
  a: ObjectId,
  b: ObjectId,
  heightA = 40,
  heightB = heightA,
  laterS = 0,
  place: PlaceId = 'earth',
  tuningA: Tuning = DEFAULT_TUNING,
  tuningB: Tuning = DEFAULT_TUNING,
): Outcome {
  const outcome = readOutcome(
    {
      ...initialLabState(),
      world: WORLDS[place],
      bodies: [
        { lane: 0, objectId: a, tuning: tuningA, mode: 'released', heightM: heightA, x: 1.4, releasedAtS: 5 },
        { lane: 1, objectId: b, tuning: tuningB, mode: 'released', heightM: heightB, x: 3, releasedAtS: 5 + laterS },
      ],
    },
    10_000,
  );
  if (!outcome) throw new Error('both should have landed');
  return outcome;
}

/** The explanation as one text. */
const tell = (outcome: Outcome, guess: Guess | null, language: Language = 'en') =>
  explainOutcome(outcome, guess, wordsIn(language)).join('\n');

/** Every drop worth looking at. */
const DROPS = IDS.flatMap((a) =>
  IDS.flatMap((b) => [drop(a, b, 40), drop(a, b, 10), drop(a, b, 2), drop(a, b, 40, 10), drop(a, b, 40, 40, 1), drop(a, b, 0.4)]),
);

describe('explainOutcome', () => {
  it('is a readable text without holes or formulas in every case', () => {
    for (const outcome of DROPS) {
      for (const guess of GUESSES) {
        for (const language of LANGUAGES) {
          const paragraphs = explainOutcome(outcome, guess, wordsIn(language));
          const text = paragraphs.join('\n');
          expect(paragraphs.length, text).toBeGreaterThanOrEqual(3);
          expect(paragraphs.length, text).toBeLessThanOrEqual(4);
          expect(text).not.toMatch(/undefined|NaN|Infinity|null|\{|\}|=|×| {2}|\.\.| ,| \./);
          for (const sentence of text.split(/(?<=[.?!])\s+/)) expect(sentence, text).toMatch(/^[\p{Lu}\d]/u);
        }
        const words = countWords(tell(outcome, guess));
        expect(words, tell(outcome, guess)).toBeGreaterThanOrEqual(75);
        expect(words, tell(outcome, guess)).toBeLessThanOrEqual(190);
      }
    }
  });

  it('says the same numbers in both languages', () => {
    for (const outcome of DROPS) {
      for (const guess of GUESSES) {
        expect(numbersIn(tell(outcome, guess, 'vi'), 'vi')).toEqual(numbersIn(tell(outcome, guess), 'en'));
      }
    }
  });

  it('uses the visitor’s own height and times, and a gap that can be subtracted from them', () => {
    const text = tell(drop('cannonball', 'musketBall'), null);
    for (const part of ['2.7 kg', '31.8 g', '40.0 m', '2.87 s', '2.90 s', '0.03 s', '86 times']) expect(text).toContain(part);
    for (const outcome of DROPS.filter(({ kind }) => kind === 'apart')) {
      const [a, b] = outcome.results.map((result) => Math.round(result.fallS * 100)) as [number, number];
      expect(tell(outcome, null)).toContain(`${wordsIn('en').seconds(Math.abs(a - b) / 100)}`);
    }
  });

  it('writes large ratios with two significant digits', () => {
    expect(tell(drop('cannonball', 'feather', 10), null)).toContain('5,400 times');
    expect(tell(drop('cannonball', 'feather', 10), null, 'vi')).toContain('5.400 lần');
  });

  it('blames the air for the slower one, also when that is the heavier one', () => {
    const text = tell(drop('musketBall', 'basketball'), 1);
    expect(text).toContain('for its weight, the basketball has more air to push aside than the musket ball');
    expect(text).toContain('The basketball landed');
  });

  it('answers each guess in its own way', () => {
    const outcome = drop('cannonball', 'musketBall');
    expect(new Set(GUESSES.map((guess) => tell(outcome, guess))).size).toBe(4);
    const apart = drop('cannonball', 'feather', 10);
    expect(new Set(GUESSES.map((guess) => tell(apart, guess))).size).toBe(4);
    expect(tell(apart, 'same')).toContain('Without air you would be exactly right');
    expect(tell(outcome, 0)).toContain('sensible');
  });

  it('never blames the visitor', () => {
    for (const outcome of DROPS) {
      for (const guess of GUESSES) {
        expect(tell(outcome, guess)).not.toMatch(/\bwrong\b|mistake|incorrect/i);
        expect(tell(outcome, guess, 'vi')).not.toMatch(/đoán sai|bạn sai|nhầm/i);
      }
    }
  });

  it('does not claim a visible difference where the clock shows none', () => {
    const text = tell(drop('cannonball', 'musketBall', 2), null);
    expect(text).toContain('not even a hundredth of a second');
    expect(text).not.toContain('0.00 s');
  });

  it('explains equal objects, and suggests a partner of very different weight', () => {
    expect(tell(drop('cannonball', 'cannonball'), 'same')).toContain('musket ball');
    expect(tell(drop('feather', 'feather'), 0)).toContain('cannonball');
  });

  it('leaves the guess open when the drop was not fair, and says how to make it fair', () => {
    const heights = tell(drop('cannonball', 'musketBall', 40, 10), 0);
    for (const part of ['40.0 m', '10.0 m', 'guess is still open', 'Start over']) expect(heights).toContain(part);
    const moments = tell(drop('cannonball', 'musketBall', 40, 40, 1), null);
    expect(moments).toContain('at the same moment');
    expect(moments).not.toContain('guess is still open');
    expect(tell(drop('apple', 'apple', 40, 10), null)).toContain('left apple');
  });

  it('notices when something never fell', () => {
    expect(tell(drop('cannonball', 'musketBall', 0), null)).toContain('nothing fell');
    expect(tell(drop('cannonball', 'cannonball', 0), 1, 'vi')).toContain('chưa có vật nào rơi');
    expect(tell(drop('cannonball', 'musketBall', 0, 40), null)).toContain('did not fall at all');
  });

  it('reports the sunk distance in the imagined world with two significant digits below 1 m', () => {
    expect(tell(drop('cannonball', 'musketBall'), 0)).toContain('0.47 m');
    expect(tell(drop('cannonball', 'musketBall'), 0, 'vi')).toContain('0,47 m');
  });

  it('names the buttons as the interface does', () => {
    const unfair = drop('cannonball', 'musketBall', 40, 10);
    expect(tell(unfair, null)).toContain(en['lab.reset']);
    expect(tell(unfair, null, 'vi')).toContain(vi['lab.reset']);
  });
});

describe('explainOutcome per place and tuning', () => {
  const noAirPlaces: PlaceId[] = ['vacuum', 'moon'];

  it('never blames air for slowing anything down on the Moon or in the vacuum chamber (en and vi)', () => {
    for (const place of noAirPlaces) {
      for (const [a, b] of [['cannonball', 'feather'], ['hammer', 'feather'], ['cannonball', 'musketBall'], ['musketBall', 'basketball']] as const) {
        for (const guess of GUESSES) {
          const outcome = drop(a, b, 10, 10, 0, place);
          const enText = tell(outcome, guess, 'en');
          const viText = tell(outcome, guess, 'vi');

          // Must NOT claim air pushes aside / holds back / slows anything down / creates a difference.
          expect(enText, `${place} ${a}/${b} en`).not.toMatch(/push air aside|holds? it back|air holds|difference comes from the air|without air, both would|slowed one down/i);
          expect(viText, `${place} ${a}/${b} vi`).not.toMatch(/rẽ không khí|rẽ nhiều không khí|không khí cản|khác biệt là do không khí|giữ lại một chút|giữ một vật lại|nếu không có không khí, cả hai sẽ/i);

          // Must state there is no air.
          expect(enText, `${place} ${a}/${b} en`).toMatch(/no air/i);
          expect(viText, `${place} ${a}/${b} vi`).toMatch(/không có không khí/i);

          // Must NOT mention the tower on the Moon.
          if (place === 'moon') {
            expect(enText).not.toMatch(/tower/i);
            expect(viText).not.toMatch(/tháp/i);
          }

          // Numbers match across languages.
          expect(numbersIn(viText, 'vi')).toEqual(numbersIn(enText, 'en'));
        }
      }
    }
  });

  it('mentions weaker gravity and equal falling on the Moon and Mars', () => {
    const moonEn = tell(drop('cannonball', 'feather', 10, 10, 0, 'moon'), 'same', 'en');
    const moonVi = tell(drop('cannonball', 'feather', 10, 10, 0, 'moon'), 'same', 'vi');
    expect(moonEn).toContain('more gently than Earth');
    expect(moonEn).toContain('more slowly here, but equally so');
    expect(moonVi).toContain('kéo nhẹ hơn Trái Đất');
    expect(moonVi).toContain('chậm hơn, nhưng vẫn đều nhau');

    const marsEn = tell(drop('cannonball', 'feather', 10, 10, 0, 'mars'), 'same', 'en');
    const marsVi = tell(drop('cannonball', 'feather', 10, 10, 0, 'mars'), 'same', 'vi');
    expect(marsEn).toContain('1/77');
    expect(marsEn).toContain('more slowly here, but equally so');
    expect(marsVi).toContain('1/77');
    expect(marsVi).toContain('chậm hơn, nhưng vẫn đều nhau');
    expect(marsEn).not.toMatch(/tower/i);
    expect(marsVi).not.toMatch(/tháp/i);
  });

  it('highlights the feather and cannonball landing together without air, and Apollo 15 on the Moon', () => {
    expect(tell(drop('cannonball', 'feather', 10, 10, 0, 'vacuum'), 'same', 'en')).toContain('everything falls alike');
    expect(tell(drop('cannonball', 'feather', 10, 10, 0, 'vacuum'), 'same', 'vi')).toContain('mọi vật đều rơi như nhau');
    expect(tell(drop('hammer', 'feather', 2, 2, 0, 'moon'), 'same', 'en')).toContain('Apollo 15');
    expect(tell(drop('hammer', 'feather', 2, 2, 0, 'moon'), 'same', 'vi')).toContain('Apollo 15');
  });

  it('describes tuned mass or size and explains that mass alone changes nothing without air', () => {
    const tunedEn = tell(drop('cannonball', 'musketBall', 40, 40, 0, 'earth', { mass: 3, size: 1 }), null, 'en');
    const tunedVi = tell(drop('cannonball', 'musketBall', 40, 40, 0, 'earth', { mass: 3, size: 1 }), null, 'vi');
    expect(tunedEn).toContain('mass to 3 times normal');
    expect(tunedEn).toContain('Without air, a different mass would change nothing');
    expect(tunedVi).toContain('khối lượng gấp 3 lần bình thường');
    expect(tunedVi).toContain('đổi khối lượng chẳng làm vật rơi nhanh hay chậm đi');
    expect(numbersIn(tunedVi, 'vi')).toEqual(numbersIn(tunedEn, 'en'));
  });

  it('does not call two of the same kind equal when one was made heavier', () => {
    const outcome = drop('cannonball', 'cannonball', 40, 40, 0, 'earth', { mass: 0.1, size: 1 });
    expect(outcome.kind).not.toBe('sameObject');
    expect(tell(outcome, null, 'vi')).toContain('viên đạn thần công bên phải');
    expect(tell(outcome, null, 'vi')).not.toContain('giống hệt nhau');
  });

  it('speaks of no heavier one when both weigh the same', () => {
    for (const place of ['earth', 'vacuum', 'moon', 'mars'] as const) {
      const outcome = drop('cannonball', 'cannonball', 40, 40, 0, place, { mass: 1, size: 2 });
      for (const guess of GUESSES) {
        const [enText, viText] = [tell(outcome, guess, 'en'), tell(outcome, guess, 'vi')];
        expect(enText).not.toMatch(/heavier one is pulled|times as hard/);
        expect(viText).not.toMatch(/bị kéo mạnh hơn chứ/);
        expect(viText).toContain('nặng bằng nhau');
        expect(numbersIn(viText, 'vi')).toEqual(numbersIn(enText, 'en'));
      }
    }
  });
});
