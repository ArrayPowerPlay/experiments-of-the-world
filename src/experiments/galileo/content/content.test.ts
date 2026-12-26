/** Tests of the fixed lesson texts: both languages complete and saying the same numbers, sources in order, examples true to the physics. */
import { describe, expect, it } from 'vitest';
import notes from '../../../../docs/sources.md?raw';
import type { Localized } from '../../../i18n';
import { EARTH, OBJECTS, WORLDS, fallSpeed, fallTime, imaginedFallTime, terminalSpeed } from '../physics';
import { DEEP_DIVE, deepDiveFor } from './deepDive';
import { SOURCES } from './sources';
import { CHANGED_WORLD, TRUE_STORY } from './story';
import { countWords, numbersIn } from '../../../story/testing';
import { readOutcome } from '../lesson/outcome';
import { initialLabState } from '../state/labReducer';
import { DEFAULT_TUNING } from '../physics';

const PARAGRAPHS = [...TRUE_STORY, ...CHANGED_WORLD, ...DEEP_DIVE.example, ...DEEP_DIVE.simplifications];
const TEXTS: Localized[] = [
  ...PARAGRAPHS.map((paragraph) => paragraph.text),
  ...DEEP_DIVE.formulas.flatMap((formula) => [formula.title, formula.text, ...formula.symbols.map((symbol) => symbol.meaning)]),
];
/** All English words of some paragraphs. */
const wordsOf = (paragraphs: typeof TRUE_STORY) => paragraphs.reduce((sum, paragraph) => sum + countWords(paragraph.text.en), 0);
/** The English example as one text. */
const example = DEEP_DIVE.example.map((paragraph) => paragraph.text.en).join(' ');

describe('lesson texts', () => {
  it('exist in both languages with the same numbers', () => {
    for (const text of TEXTS) {
      expect(text.en.trim().length).toBeGreaterThan(0);
      expect(text.vi.trim().length).toBeGreaterThan(0);
      expect(numbersIn(text.vi, 'vi'), text.vi).toEqual(numbersIn(text.en, 'en'));
    }
  });

  it('are long enough to be understood and short enough to be read', () => {
    expect(wordsOf(TRUE_STORY)).toBeGreaterThanOrEqual(150);
    expect(wordsOf(TRUE_STORY)).toBeLessThanOrEqual(290);
    expect(wordsOf(CHANGED_WORLD)).toBeGreaterThanOrEqual(80);
    expect(wordsOf(CHANGED_WORLD)).toBeLessThanOrEqual(130);
  });

  it('tells Apollo 15 with date, David Scott and his words, and never gives 30 g as the feather mass', () => {
    const storyEn = TRUE_STORY.map((p) => p.text.en).join(' ');
    const storyVi = TRUE_STORY.map((p) => p.text.vi).join(' ');
    expect(storyEn).toContain('August 2, 1971');
    expect(storyEn).toContain('David Scott');
    expect(storyEn).toContain('How about that!');
    expect(storyEn).not.toMatch(/30\s*g|0\.03\s*kg/i);
    expect(storyVi).toContain('2 tháng Tám năm 1971');
    expect(storyVi).toContain('David Scott');
    expect(storyVi).not.toMatch(/30\s*g|0[.,]03\s*kg/i);
  });
});

describe('sources', () => {
  it('have unique ids, both labels and a secure link that docs/sources.md also lists', () => {
    expect(new Set(SOURCES.map((source) => source.id)).size).toBe(SOURCES.length);
    for (const source of SOURCES) {
      expect(source.label.en && source.label.vi).toBeTruthy();
      expect(source.url).toMatch(/^https:\/\//);
      expect(notes, source.id).toContain(source.url);
    }
  });

  it('are given for every paragraph of the story, exist, and are all used', () => {
    for (const paragraph of [...TRUE_STORY, ...CHANGED_WORLD]) expect(paragraph.sources?.length).toBeGreaterThan(0);
    const used = new Set(PARAGRAPHS.flatMap((paragraph) => paragraph.sources ?? []));
    expect([...used].sort()).toEqual(SOURCES.map((source) => source.id).sort());
  });
});

describe('dig deeper', () => {
  it('has the four formulas, each with explained symbols', () => {
    expect(DEEP_DIVE.formulas.map((formula) => formula.id)).toEqual(['force', 'withoutAir', 'terminal', 'time']);
    for (const { symbols } of DEEP_DIVE.formulas) {
      expect(symbols.length).toBeGreaterThan(0);
      expect(new Set(symbols.map((symbol) => symbol.symbol)).size).toBe(symbols.length);
    }
  });

  it('puts the same numbers into the example as the simulation', () => {
    const { cannonball, musketBall, feather } = OBJECTS;
    const vacuum = { ...EARTH, airDensity: 0 };
    const expected = [
      fallTime(cannonball, vacuum, 40).toFixed(2),
      terminalSpeed(cannonball, EARTH).toFixed(1),
      terminalSpeed(musketBall, EARTH).toFixed(1),
      terminalSpeed(feather, EARTH).toFixed(1),
      fallSpeed(cannonball, EARTH, fallTime(cannonball, EARTH, 40)).toFixed(1),
      fallTime(cannonball, EARTH, 40).toFixed(2),
      fallTime(musketBall, EARTH, 40).toFixed(2),
      fallTime(feather, EARTH, 40).toFixed(2),
    ];
    for (const number of expected) expect(example).toContain(number);
  });

  it('tells the right numbers about the imagined world', () => {
    const share = fallTime(OBJECTS.cannonball, EARTH, 40) / imaginedFallTime(OBJECTS.musketBall, OBJECTS.cannonball, EARTH, 40);
    const text = DEEP_DIVE.simplifications.map((paragraph) => paragraph.text.en).join(' ');
    expect(text).toContain(`${(40 * share).toFixed(2)} m`);
  });

  it('builds a place-specific deep dive with the visitor’s own numbers', () => {
    const outcome = readOutcome({
      ...initialLabState(),
      world: WORLDS.moon,
      bodies: [
        { lane: 0, objectId: 'hammer', tuning: DEFAULT_TUNING, mode: 'released', heightM: 2, x: 1.4, releasedAtS: 5 },
        { lane: 1, objectId: 'feather', tuning: DEFAULT_TUNING, mode: 'released', heightM: 2, x: 2.6, releasedAtS: 5 },
      ],
    }, 10_000);
    if (!outcome) throw new Error('expected finished outcome');
    const dive = deepDiveFor(WORLDS.moon, outcome, (id) => id);
    const exampleEn = dive.example.map((p) => p.text.en).join(' ');
    const exampleVi = dive.example.map((p) => p.text.vi).join(' ');
    expect(exampleEn).toContain('the Moon');
    expect(exampleEn).toContain('1.62');
    expect(exampleEn).toContain('1.57 s');
    expect(exampleVi).toContain('Mặt Trăng');
    expect(exampleVi).toContain('1,62');
    expect(numbersIn(exampleVi, 'vi')).toEqual(numbersIn(exampleEn, 'en'));
  });

  it('keeps the approved text on the Earth, also after a drop, as long as nothing was tuned', () => {
    const state = initialLabState();
    const [a, b] = state.bodies;
    const landed = [a, b].map((body) => ({ ...body, mode: 'released' as const, releasedAtS: 0 }));
    const outcome = readOutcome({ ...state, bodies: [landed[0]!, landed[1]!] }, 1000);
    expect(deepDiveFor(WORLDS.earth, outcome, (id) => id)).toBe(DEEP_DIVE);
    const tuned = readOutcome({ ...state, bodies: [{ ...landed[0]!, tuning: { mass: 2, size: 1 } }, landed[1]!] }, 1000);
    expect(deepDiveFor(WORLDS.earth, tuned, (id) => id).simplifications).toEqual(DEEP_DIVE.simplifications);
  });

  it('has the same numbers in both languages at every place', () => {
    for (const world of Object.values(WORLDS)) {
      for (const { text } of deepDiveFor(world, null, (id) => id).simplifications) {
        expect(numbersIn(text.vi, 'vi'), text.vi).toEqual(numbersIn(text.en, 'en'));
      }
    }
  });
});
