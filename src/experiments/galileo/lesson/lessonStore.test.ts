/** Tests of the lesson: every way a visitor can go through the story, on a lab with a running clock. */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EARTH, OBJECTS, fallTime } from '../physics';
import { createLabStore, type LabStore } from '../state/labStore';
import { createLessonStore, type LessonStore } from './lessonStore';

let lab: LabStore;
let lesson: LessonStore;
let isSheet: boolean;

beforeEach(() => {
  isSheet = false;
  lab = createLabStore();
  lesson = createLessonStore(lab, () => isSheet);
});

/** Runs the clock for `seconds` real seconds in 60 fps frames. */
function run(seconds: number): void {
  for (let i = 0; i < Math.round(seconds * 60); i += 1) lab.advance(1 / 60);
}

/** Cuts both ropes and waits until even slow dense objects have landed. */
function dropBoth(): void {
  lab.cutRopes([0, 1]);
  run(4);
}

describe('the usual way', () => {
  it('starts with the question, open', () => {
    expect(lesson.getState()).toEqual({
      step: 'guess', open: true, guess: null, skipped: false, outcome: null, imagined: false, hasScene: true, done: [],
    });
  });

  it('goes from the guess to the cut to the explanation', () => {
    lesson.makeGuess(0);
    expect(lesson.getState()).toMatchObject({ step: 'do', guess: 0, open: true });
    lab.cutRopes([0, 1]);
    run(1);
    expect(lesson.getState()).toMatchObject({ step: 'do', outcome: null });
    run(3);
    expect(lesson.getState()).toMatchObject({ step: 'explain', guess: 0, outcome: { kind: 'together' } });
  });

  it('knows the outcome in the very frame of the second landing', () => {
    lab.cutRopes([0, 1]);
    const lands = fallTime(OBJECTS.musketBall, EARTH, 40);
    while (lab.now() + 0.01 < lands) lab.advance(0.01);
    expect(lesson.getState().outcome).toBeNull();
    lab.advance(0.01);
    expect(lesson.getState().outcome).not.toBeNull();
  });

  it('tells its listeners nothing while the clock runs, except once at the landing', () => {
    lab.cutRopes([0, 1]);
    const listener = vi.fn();
    lesson.subscribe(listener);
    run(10);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('can be skipped, and works without any answer', () => {
    lesson.skipGuess();
    expect(lesson.getState()).toMatchObject({ step: 'do', guess: null, skipped: true });
    dropBoth();
    expect(lesson.getState()).toMatchObject({ step: 'explain', guess: null });
  });

  it('accepts a cut before any answer', () => {
    lab.cutRopes([0, 1]);
    expect(lesson.getState()).toMatchObject({ step: 'do', guess: null, skipped: false });
    run(4);
    expect(lesson.getState()).toMatchObject({ step: 'explain', guess: null });
  });

  it('waits for the feather', () => {
    lab.setObject(1, 'feather');
    dropBoth();
    expect(lesson.getState()).toMatchObject({ step: 'do', outcome: null });
    run(25);
    expect(lesson.getState()).toMatchObject({ step: 'explain', outcome: { kind: 'apart', first: 0 } });
  });
});

describe('cutting, carrying and grabbing', () => {
  it('waits while only one rope is cut, and calls a later second cut unfair', () => {
    lab.cutRopes([0]);
    run(10);
    expect(lesson.getState()).toMatchObject({ step: 'do', outcome: null });
    lab.cutRopes([1]);
    run(4);
    expect(lesson.getState().outcome?.kind).toBe('unfair');
  });

  it('recognises an object carried to another height', () => {
    lab.grab(1);
    expect(lesson.getState().step).toBe('guess');
    lab.carry(1, 10, 2.6);
    lab.letGo(1);
    lab.cutRopes([0]);
    run(4);
    expect(lesson.getState().outcome).toMatchObject({ kind: 'unfair', results: [{ heightM: 40 }, { heightM: 10 }] });
  });

  it('forgets the outcome when a landed object is picked up again', () => {
    dropBoth();
    lab.grab(0);
    expect(lesson.getState()).toMatchObject({ step: 'do', outcome: null });
    lab.carry(0, 20, 1.4);
    lab.letGo(0);
    run(4);
    expect(lesson.getState()).toMatchObject({ step: 'explain', outcome: { kind: 'unfair' } });
  });

  it('has no outcome when one is caught in mid-fall', () => {
    lab.cutRopes([0, 1]);
    run(1);
    lab.grab(0);
    run(10);
    expect(lesson.getState()).toMatchObject({ step: 'do', outcome: null });
  });

  it('notices a landing that needs no time: let go on the ground', () => {
    dropBoth();
    lab.grab(0);
    lab.letGo(0);
    expect(lesson.getState()).toMatchObject({ step: 'explain', outcome: { kind: 'unfair' } });
  });

  it('waits during a pause and in slow motion', () => {
    lab.cutRopes([0, 1]);
    lab.togglePause();
    run(10);
    expect(lesson.getState().outcome).toBeNull();
    lab.togglePause();
    lab.setSpeed(0.1);
    run(10);
    expect(lesson.getState().outcome).toBeNull();
    run(20);
    expect(lesson.getState().outcome).not.toBeNull();
  });
});

describe('dropping again', () => {
  it('forgets the outcome but keeps the guess when the objects are hung up again', () => {
    lesson.makeGuess('same');
    dropBoth();
    lab.reset();
    expect(lesson.getState()).toMatchObject({ step: 'do', guess: 'same', outcome: null });
    dropBoth();
    expect(lesson.getState()).toMatchObject({ step: 'explain', guess: 'same', outcome: { kind: 'together' } });
  });

  it('does not take a reader away from the later steps', () => {
    dropBoth();
    lesson.goTo('story');
    lab.reset();
    expect(lesson.getState().step).toBe('story');
    lab.cutRopes([0, 1]);
    lesson.goTo('change');
    run(4);
    expect(lesson.getState()).toMatchObject({ step: 'change', outcome: { kind: 'together' } });
  });

  it('leaves step and outcome alone when only speed or pause change', () => {
    dropBoth();
    const { outcome } = lesson.getState();
    lesson.goTo('guess');
    lab.setSpeed(0.5);
    lab.togglePause();
    expect(lesson.getState().step).toBe('guess');
    expect(lesson.getState().outcome).toBe(outcome);
  });
});

describe('the guess never lies', () => {
  it('is forgotten when another object is chosen, and the question comes back', () => {
    lesson.makeGuess(0);
    lab.setObject(1, 'feather');
    expect(lesson.getState()).toMatchObject({ step: 'guess', guess: null });
  });

  it('is forgotten when an object is changed after the landing or in mid-fall', () => {
    for (const seconds of [1, 4]) {
      lesson.makeGuess(0);
      lab.cutRopes([0, 1]);
      run(seconds);
      lab.setObject(1, seconds === 1 ? 'feather' : 'apple');
      expect(lesson.getState()).toMatchObject({ step: 'guess', guess: null, outcome: null });
    }
  });

  it('asks again after a skipped question when the objects change', () => {
    lesson.skipGuess();
    lab.setObject(0, 'apple');
    expect(lesson.getState()).toMatchObject({ step: 'guess', skipped: false });
  });

  it('survives a new height and the choice of the same object', () => {
    lesson.makeGuess(1);
    lab.setRigHeight(12);
    lab.setObject(0, 'cannonball');
    expect(lesson.getState()).toMatchObject({ step: 'do', guess: 1 });
  });

  it('cannot be made about a drop that is already running or over: the objects go back up first', () => {
    for (const seconds of [1, 4]) {
      lab.cutRopes([0, 1]);
      run(seconds);
      lesson.goTo('guess');
      lesson.makeGuess('same');
      expect(lab.getState().bodies.map((body) => body.mode)).toEqual(['hanging', 'hanging']);
      expect(lesson.getState()).toMatchObject({ step: 'do', guess: 'same', outcome: null });
    }
  });
});

describe('next steps', () => {
  it('shows the imagined world with the same objects back on their ropes', () => {
    lesson.makeGuess(0);
    dropBoth();
    lab.togglePause();
    lesson.dropInImaginedWorld();
    expect(lesson.getState()).toMatchObject({ imagined: true, step: 'do', guess: 0, outcome: null });
    expect(lab.getState().bodies).toMatchObject([
      { objectId: 'cannonball', mode: 'hanging' }, { objectId: 'musketBall', mode: 'hanging' },
    ]);
    expect(lab.getState().paused).toBe(false);
  });

  it('tries another pair from another height and asks for a new guess', () => {
    lesson.makeGuess(0);
    dropBoth();
    lesson.goTo('explain');
    lesson.setOpen(false);
    lesson.tryPair('cannonball', 'feather', 10);
    expect(lab.getState()).toMatchObject({
      rigHeightM: 10,
      bodies: [{ objectId: 'cannonball', mode: 'hanging', heightM: 10 }, { objectId: 'feather', mode: 'hanging', heightM: 10 }],
    });
    expect(lesson.getState()).toMatchObject({ step: 'guess', open: true, guess: null, skipped: false, outcome: null });
  });

  it('tries a pair also from the hand, and asks again even for the same pair', () => {
    lesson.makeGuess(0);
    lab.grab(0);
    lesson.tryPair('cannonball', 'musketBall', 40);
    expect(lab.getState().bodies[0].mode).toBe('hanging');
    expect(lesson.getState()).toMatchObject({ step: 'guess', guess: null });
  });

  it('lets the scene move the beam in its own way', () => {
    const mover = vi.fn();
    const restore = lesson.setRigMover(mover);
    lesson.tryPair('cannonball', 'feather', 10);
    expect(mover).toHaveBeenCalledWith(10);
    expect(lab.getState().rigHeightM).toBe(40);
    restore();
    lesson.tryPair('cannonball', 'feather', 10);
    expect(lab.getState().rigHeightM).toBe(10);
  });

  it('switches the imagined world without touching the drop', () => {
    dropBoth();
    const { outcome } = lesson.getState();
    lesson.setImagined(true);
    expect(lesson.getState()).toMatchObject({ imagined: true, step: 'explain' });
    expect(lesson.getState().outcome).toBe(outcome);
  });
});

describe('folding', () => {
  it('folds the sheet of a phone when the visitor has to use the scene, never the panel', () => {
    for (const act of [() => lesson.makeGuess(0), lesson.skipGuess, lesson.dropInImaginedWorld]) {
      for (const sheet of [true, false]) {
        isSheet = sheet;
        lesson.goTo('guess');
        act();
        expect(lesson.getState().open).toBe(!sheet);
      }
    }
  });

  it('does not unfold by itself after the landing', () => {
    isSheet = true;
    lesson.makeGuess(0);
    dropBoth();
    expect(lesson.getState()).toMatchObject({ step: 'explain', open: false });
  });

  it('unfolds when a step is chosen', () => {
    lesson.setOpen(false);
    lesson.goTo('story');
    expect(lesson.getState()).toMatchObject({ step: 'story', open: true });
  });
});

describe('without a scene', () => {
  it('answers the guess at once with the numbers of the physics, also with the feather', () => {
    lesson.setHasScene(false);
    lesson.makeGuess(0);
    expect(lesson.getState()).toMatchObject({ hasScene: false, step: 'explain', open: true, guess: 0, outcome: { kind: 'together' } });
    lesson.tryPair('cannonball', 'feather', 10);
    expect(lesson.getState()).toMatchObject({ step: 'guess', outcome: null });
    lesson.makeGuess(1);
    expect(lesson.getState()).toMatchObject({ step: 'explain', guess: 1, outcome: { kind: 'apart', first: 0 } });
    lesson.dropInImaginedWorld();
    expect(lesson.getState()).toMatchObject({ step: 'explain', imagined: true, outcome: { kind: 'apart' } });
  });

  it('finishes the drop when the scene breaks after the guess', () => {
    lesson.makeGuess(1);
    lesson.setHasScene(false);
    expect(lesson.getState()).toMatchObject({ step: 'explain', guess: 1, outcome: { kind: 'together' } });
  });

  it('keeps the question open while it is not answered', () => {
    lesson.setHasScene(false);
    expect(lesson.getState()).toMatchObject({ step: 'guess', outcome: null });
  });
});

describe('places, tuning, replay and imagined world', () => {
  it('asks for a new guess when the place or tuning changes', () => {
    lesson.makeGuess(0);
    lab.setPlace('moon');
    expect(lesson.getState()).toMatchObject({ step: 'guess', guess: null, outcome: null });

    lesson.makeGuess(1);
    lab.setTuning(0, { mass: 2, size: 1 });
    expect(lesson.getState()).toMatchObject({ step: 'guess', guess: null, outcome: null });

    lesson.makeGuess('same');
    lab.setTuning(1, { mass: 1, size: 1.5 });
    expect(lesson.getState()).toMatchObject({ step: 'guess', guess: null, outcome: null });
  });

  it('keeps outcome, guess and step across a replay', () => {
    lesson.makeGuess(0);
    dropBoth();
    const { outcome, guess, step } = lesson.getState();
    expect(outcome).not.toBeNull();
    expect(step).toBe('explain');

    lab.replay();
    expect(lesson.getState()).toMatchObject({ outcome, guess, step });
  });

  it('switches imagined world off when leaving Earth, and returns to Earth when turning imagined on', () => {
    lesson.setImagined(true);
    expect(lesson.getState().imagined).toBe(true);
    lab.setPlace('mars');
    expect(lab.getState().world.id).toBe('mars');
    expect(lesson.getState().imagined).toBe(false);

    lesson.setImagined(true);
    expect(lab.getState().world.id).toBe('earth');
    expect(lesson.getState().imagined).toBe(true);
  });

  it('records completed challenges, keeps them, and counts nothing new on a replay', () => {
    lesson.tryPlace('moon', 'hammer', 'feather', 2);
    expect(lab.getState().world.id).toBe('moon');
    expect(lab.getState().rigHeightM).toBe(2);
    expect(lesson.getState()).toMatchObject({ step: 'guess', guess: null, done: [] });

    lab.cutRopes([0, 1]);
    run(5);
    expect(lesson.getState().done).toEqual(['apollo15']);

    // Replaying keeps done and does not alter outcome or step.
    const { outcome, step } = lesson.getState();
    lab.replay();
    run(6);
    expect(lesson.getState().done).toEqual(['apollo15']);
    expect(lesson.getState().outcome).toBe(outcome);
    expect(lesson.getState().step).toBe(step);

    // Moving to another place keeps previously completed challenges.
    lesson.tryPlace('vacuum', 'cannonball', 'feather', 10);
    lab.cutRopes([0, 1]);
    run(5);
    expect(lesson.getState().done).toEqual(['apollo15', 'featherTogether']);

    // Starting over on Earth keeps completed challenges.
    lesson.tryPlace('earth', 'musketBall', 'basketball', 40);
    dropBoth();
    expect(lesson.getState().done).toEqual(['apollo15', 'featherTogether', 'lightBeatsHeavy']);
  });
});
