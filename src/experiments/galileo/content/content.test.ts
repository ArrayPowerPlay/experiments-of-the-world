/** Tests of the fixed lesson texts: both languages complete and saying the same numbers, sources in order, examples true to the physics. */
import { describe, expect, it } from 'vitest';
import notes from '../../../../docs/sources.md?raw';
import type { Localized } from '../../../i18n';
import { EARTH, OBJECTS, fallSpeed, fallTime, imaginedFallTime, terminalSpeed } from '../physics';
import { DEEP_DIVE } from './deepDive';
import { SOURCES } from './sources';
import { CHANGED_WORLD, TRUE_STORY } from './story';
import { countWords, numbersIn } from '../../../story/testing';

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
    expect(wordsOf(TRUE_STORY)).toBeLessThanOrEqual(230);
    expect(wordsOf(CHANGED_WORLD)).toBeGreaterThanOrEqual(80);
    expect(wordsOf(CHANGED_WORLD)).toBeLessThanOrEqual(130);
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
});
