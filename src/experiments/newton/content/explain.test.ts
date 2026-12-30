/**
 * Tests for the plain-language explanation module covering reachable room set-ups,
 * both languages, guess handling, exact switch labels, and the two direct Q&A items.
 */
import { describe, expect, it } from 'vitest';
import { LIGHT_NM, TURN_RANGE } from '../layout';
import { traceLight } from '../physics';
import type { LightTrace, NewtonState } from '../types';
import { explainSetup, setupKindOf } from './explain';

const BASE: NewtonState = {
  glass: 'flint',
  prismTurnDeg: 0,
  board: false,
  boardNm: 650,
  second: false,
  imagined: false,
};

const JUDGMENT_PATTERNS_EN = [
  /you are right/i,
  /makes complete sense/i,
  /sensible thought/i,
];

const JUDGMENT_PATTERNS_VI = [
  /đúng như vậy/i,
  /nghĩ vậy rất dễ hiểu/i,
  /suy đoán có lý/i,
];

describe('traceLight sweep over TURN_RANGE', () => {
  it('never reaches total internal reflection (endsOn prism) or dark wall in real world', () => {
    const trapped: string[] = [];
    const dark: string[] = [];
    const elsewhere: string[] = [];

    for (const glass of ['crown', 'flint'] as const) {
      for (let turn = TURN_RANGE.min; turn <= TURN_RANGE.max; turn += 0.5) {
        for (const board of [false, true]) {
          for (const second of [false, true]) {
            const nms = board ? [LIGHT_NM.red, LIGHT_NM.middle, LIGHT_NM.violet] : [LIGHT_NM.middle];
            for (const boardNm of nms) {
              const state: NewtonState = { glass, prismTurnDeg: turn, board, boardNm, second, imagined: false };
              const trace = traceLight(state);
              if (trace.paths.some((p) => p.endsOn === 'prism')) {
                trapped.push(`${glass} turn=${turn} board=${board} second=${second} nm=${boardNm}`);
              }
              if (trace.wall === 'dark') {
                dark.push(`${glass} turn=${turn} board=${board} second=${second} nm=${boardNm}`);
              }
              if (trace.paths.some((p) => p.endsOn === 'elsewhere')) {
                elsewhere.push(
                  `${glass} turn=${turn} board=${board} second=${second} nm=${boardNm} wall=${trace.wall} count=${trace.paths.filter((p) => p.endsOn === 'elsewhere').length}`,
                );
              }
            }
          }
        }
      }
    }

    expect(trapped, `trapped rays: ${trapped.slice(0, 5).join('; ')}`).toEqual([]);
    expect(dark, `dark walls: ${dark.slice(0, 5).join('; ')}`).toEqual([]);
    // Record if elsewhere is reachable in this comment-free check via console when non-empty.
    if (elsewhere.length > 0) {
      console.log(`elsewhere reachable (${elsewhere.length} cases), sample:`, elsewhere.slice(0, 5));
    }
  });
});

describe('setupKindOf and explainSetup', () => {
  it('classifies single prism, board, crucial, white, and imagined cases', () => {
    expect(setupKindOf(BASE)).toBe('single');

    const withBoard = { ...BASE, board: true };
    expect(setupKindOf(withBoard)).toBe('board');

    const crucial = { ...BASE, board: true, second: true };
    expect(setupKindOf(crucial)).toBe('crucial');

    const white = { ...BASE, board: false, second: true };
    expect(setupKindOf(white)).toBe('white');

    const imagined = { ...crucial, imagined: true };
    expect(setupKindOf(imagined)).toBe('imagined');
  });

  it('judges the guess ONLY in the crucial real-world set-up', () => {
    const crucial = { ...BASE, board: true, second: true };
    const crucialTrace = traceLight(crucial);
    for (const guess of ['all', 'same', 'white'] as const) {
      const en = explainSetup(crucial, crucialTrace, guess, 'en').paragraphs.join(' ');
      const vi = explainSetup(crucial, crucialTrace, guess, 'vi').paragraphs.join(' ');
      expect(JUDGMENT_PATTERNS_EN.some((re) => re.test(en)), `en crucial ${guess}`).toBe(true);
      expect(JUDGMENT_PATTERNS_VI.some((re) => re.test(vi)), `vi crucial ${guess}`).toBe(true);
    }

    const otherSetups: NewtonState[] = [
      BASE,
      { ...BASE, board: true },
      { ...BASE, second: true },
      { ...crucial, imagined: true },
      { ...BASE, imagined: true },
    ];
    for (const setup of otherSetups) {
      const trace = traceLight(setup);
      for (const guess of ['all', 'same', 'white'] as const) {
        const en = explainSetup(setup, trace, guess, 'en').paragraphs.join(' ');
        const vi = explainSetup(setup, trace, guess, 'vi').paragraphs.join(' ');
        for (const re of JUDGMENT_PATTERNS_EN) expect(en, `en non-crucial ${setupKindOf(setup)}`).not.toMatch(re);
        for (const re of JUDGMENT_PATTERNS_VI) expect(vi, `vi non-crucial ${setupKindOf(setup)}`).not.toMatch(re);
        // Must mention what is still missing to test the guess.
        expect(en.toLowerCase()).toContain('guess');
        expect(vi.toLowerCase()).toContain('đoán');
      }
      // If no guess was made, nothing about a guess should be added in non-crucial set-ups.
      const enNoGuess = explainSetup(setup, trace, null, 'en').paragraphs.join(' ');
      const viNoGuess = explainSetup(setup, trace, null, 'vi').paragraphs.join(' ');
      expect(enNoGuess.toLowerCase()).not.toContain('guess');
      expect(viNoGuess.toLowerCase()).not.toContain('đoán');
    }
  });

  it('uses exact header switch names Reality / Thực tế and never Real world / Thế giới thật', () => {
    const imagined = { ...BASE, board: true, second: true, imagined: true };
    const en = explainSetup(imagined, traceLight(imagined), 'all', 'en').paragraphs.join(' ');
    const vi = explainSetup(imagined, traceLight(imagined), 'all', 'vi').paragraphs.join(' ');
    expect(en).toContain('Reality');
    expect(en).not.toContain('Real world');
    expect(vi).toContain('Thực tế');
    expect(vi).not.toContain('Thế giới thật');
  });

  it('explains why violet is bent more than red using speed in glass and the trolley-on-sand picture', () => {
    const trace = traceLight(BASE);
    const en = explainSetup(BASE, trace, null, 'en').questions[1]!;
    const vi = explainSetup(BASE, trace, null, 'vi').questions[1]!;

    expect(en.answer.toLowerCase()).toContain('slow');
    expect(en.answer.toLowerCase()).toContain('trolley');
    expect(en.answer.toLowerCase()).toContain('sand');
    expect(en.answer.toLowerCase()).not.toContain('newton did not know');

    expect(vi.answer.toLowerCase()).toContain('chậm');
    expect(vi.answer.toLowerCase()).toContain('xe đẩy');
    expect(vi.answer.toLowerCase()).toContain('cát');
    expect(vi.answer.toLowerCase()).not.toContain('newton chưa biết');
    expect(vi.answer.toLowerCase()).not.toContain('newton không biết');
  });

  it('always answers both common questions without formulas', () => {
    const trace = traceLight(BASE);
    for (const lang of ['en', 'vi'] as const) {
      const result = explainSetup(BASE, trace, 'all', lang);
      expect(result.questions.length).toBe(2);
      const joined = [...result.paragraphs, ...result.questions.flatMap((q) => [q.question, q.answer])].join(' ');
      expect(joined).not.toContain('sin');
      expect(joined).not.toContain('θ');
    }
  });

  it('stays truthful when some colours leave the room above the wall (endsOn elsewhere)', () => {
    const highTurn: NewtonState = { ...BASE, prismTurnDeg: TURN_RANGE.max, board: false, second: false };
    const trace = traceLight(highTurn);
    const hasElsewhere = trace.paths.some((p) => p.endsOn === 'elsewhere');
    const syntheticTrace: LightTrace = hasElsewhere
      ? trace
      : {
          ...trace,
          paths: trace.paths.map((p, i) => (i >= trace.paths.length - 3 ? { ...p, endsOn: 'elsewhere' } : p)),
        };

    const en = explainSetup(highTurn, syntheticTrace, null, 'en').paragraphs.join(' ');
    const vi = explainSetup(highTurn, syntheticTrace, null, 'vi').paragraphs.join(' ');
    expect(en.toLowerCase()).toMatch(/above|misses the wall|beyond the wall|leaves the room/);
    expect(vi.toLowerCase()).toMatch(/phía trên|vượt khỏi tường|ra khỏi phòng|lên trên/);
  });

  it('responds kindly to every guess option in both languages in the crucial set-up', () => {
    const crucial = { ...BASE, board: true, second: true };
    const trace = traceLight(crucial);
    for (const guess of ['all', 'same', 'white', null] as const) {
      expect(explainSetup(crucial, trace, guess, 'en').paragraphs.length).toBeGreaterThanOrEqual(2);
      expect(explainSetup(crucial, trace, guess, 'vi').paragraphs.length).toBeGreaterThanOrEqual(2);
    }
  });
});
