/** Tests of the lesson as a visitor meets it: guess, cut, explanation, next steps, and the switch between the worlds. */
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { en } from '../../../../i18n/en';
import { EARTH, OBJECTS, fallTime } from '../../physics';
import { labStore } from '../../state/labStore';
import type { ObjectId } from '../../types';
import { lessonStore } from '../lessonStore';
import { GalileoStory } from './GalileoStory';
import { GalileoSwitch } from './GalileoSwitch';

/** Hangs up a pair with everything at its beginning. */
function start(a: ObjectId = 'cannonball', b: ObjectId = 'musketBall') {
  act(() => {
    lessonStore.setImagined(false);
    lessonStore.tryPair(a, b, 40);
  });
}

/** Cuts both ropes and lets the clock run until everything lies on the ground. */
function drop(seconds = 5) {
  act(() => {
    labStore.cutRopes([0, 1]);
    for (let i = 0; i < seconds * 10; i += 1) labStore.advance(0.1);
  });
}

const button = (name: string | RegExp) => screen.getByRole('button', { name });

beforeEach(() => {
  localStorage.clear();
  Object.assign(window, { innerWidth: 1440, innerHeight: 900 });
  lessonStore.setHasScene(true);
  start();
});

describe('the usual way', () => {
  it('asks with the facts, takes the guess and asks for the cut', async () => {
    render(<GalileoStory />);
    expect(screen.getByText('The cannonball is 86 times as heavy as the musket ball. Both hang 40.0 m above the ground.')).toBeInTheDocument();
    await userEvent.click(button(/^Cannonball/));
    expect(lessonStore.getState()).toMatchObject({ guess: 0, step: 'do' });
    expect(screen.getByText('Cannonball first')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: en['lab.cut'] })).not.toBeInTheDocument();
  });

  it('explains the drop with the times of the physics', async () => {
    render(<GalileoStory />);
    await userEvent.click(button(/^Both together/));
    drop();
    expect(screen.getByRole('heading', { name: en['lesson.explain.title'] })).toBeInTheDocument();
    const chart = within(screen.getByRole('figure'));
    const seconds = (['cannonball', 'musketBall'] as const).map((id) => fallTime(OBJECTS[id], EARTH, 40).toFixed(2));
    for (const value of seconds) expect(chart.getByText(`${value} s`)).toBeInTheDocument();
    // Visitors who subtract the two numbers must get the difference shown.
    expect(chart.getByText(`${Math.abs(Number(seconds[0]) - Number(seconds[1])).toFixed(2)} s`)).toBeInTheDocument();
  });

  it('can be skipped', async () => {
    render(<GalileoStory />);
    await userEvent.click(button(en['lesson.guess.skip']));
    expect(lessonStore.getState()).toMatchObject({ guess: null, skipped: true, step: 'do' });
    expect(screen.queryByText(en['lesson.do.yourGuess'])).not.toBeInTheDocument();
  });

  it('tells two equal objects apart by their ropes', async () => {
    start('apple', 'apple');
    render(<GalileoStory />);
    expect(screen.getByText('Both hang 40.0 m above the ground.')).toBeInTheDocument();
    await userEvent.click(button(/Right rope/));
    expect(screen.getByText('Apple (right rope) first')).toBeInTheDocument();
  });
});

describe('after the drop', () => {
  it('hangs the objects up again in the imagined world and compares both worlds afterwards', async () => {
    render(<GalileoStory />);
    drop();
    await userEvent.click(button(en['lesson.explain.old']));
    expect(lessonStore.getState()).toMatchObject({ imagined: true, step: 'do' });
    expect(labStore.getState().bodies.every((body) => body.mode === 'hanging')).toBe(true);
    drop();
    expect(screen.getByText(/the musket ball has sunk only 0\.47 m\. It would need 4\.1 minutes/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: en['lesson.explain.old'] })).not.toBeInTheDocument();
  });

  it('says "hardly moved" instead of 0.0 m, and gives very long times in hours', () => {
    start('cannonball', 'feather');
    act(() => lessonStore.setImagined(true));
    render(<GalileoStory />);
    drop(30);
    expect(screen.getByText(/the feather has hardly left its place\. It would need 4\.3 hours/)).toBeInTheDocument();
  });

  it('offers the feather, with a new guess', async () => {
    render(<GalileoStory />);
    drop();
    await userEvent.click(button(en['lesson.explain.feather']));
    expect(lessonStore.getState()).toMatchObject({ step: 'guess', guess: null });
    expect(labStore.getState().bodies.map((body) => body.objectId)).toEqual(['cannonball', 'feather']);
    expect(labStore.getState().rigHeightM).toBe(10);
  });

  it('says on the folded paper what to do now', () => {
    act(() => lessonStore.skipGuess());
    act(() => lessonStore.setOpen(false));
    render(<GalileoStory />);
    const paper = () => document.querySelector('[aria-expanded]')!;
    expect(paper()).toHaveTextContent(en['lesson.prompt.do']);
    act(() => labStore.cutRopes([0, 1]));
    expect(paper()).toHaveTextContent(en['lesson.prompt.falling']);
    act(() => {
      for (let i = 0; i < 50; i += 1) labStore.advance(0.1);
    });
    expect(paper()).toHaveTextContent(en['lesson.prompt.together']);
  });
});

describe('at any time', () => {
  it('opens every step, also before anything was dropped', async () => {
    render(<GalileoStory />);
    for (const [number, title] of [[3, 'lesson.explain.title'], [4, 'lesson.story.title'], [5, 'lesson.change.title']] as const) {
      await userEvent.click(button(`${number}. ${en[title]}`));
      expect(screen.getByRole('heading', { name: en[title] })).toBeInTheDocument();
    }
  });

  it('works out the drop when there is no scene', async () => {
    act(() => lessonStore.setHasScene(false));
    render(<GalileoStory />);
    await userEvent.click(button(/^Musket ball/));
    expect(screen.getByRole('figure')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: en['lesson.explain.old'] })).not.toBeInTheDocument();
  });
});

describe('WorldSwitch', () => {
  it('turns the imagined world on and off, and always calls it imagined', async () => {
    render(<GalileoSwitch />);
    const believed = screen.getByRole('radio', { name: 'What people believed imagined' });
    expect(believed).not.toBeChecked();
    await userEvent.click(believed);
    expect(lessonStore.getState().imagined).toBe(true);
    await userEvent.click(screen.getByRole('radio', { name: en['world.real'] }));
    expect(lessonStore.getState().imagined).toBe(false);
  });
});

describe('challenges, places and tuning', () => {
  it('shows place and tuned mass in the guess step', () => {
    act(() => {
      labStore.setPlace('mars');
      labStore.setTuning(0, { mass: 2, size: 1 });
    });
    render(<GalileoStory />);
    expect(screen.getByText('Place: Mars.')).toBeInTheDocument();
    expect(screen.getByText(/mass ×2/)).toBeInTheDocument();
  });

  it('shows challenges and stamps completed ones, with buttons to vacuum chamber and Apollo 15', async () => {
    act(() => {
      lessonStore.tryPlace('moon', 'hammer', 'feather', 2);
    });
    render(<GalileoStory />);
    drop(5);
    const apolloItem = document.querySelector('[data-challenge="apollo15"]');
    expect(apolloItem).toHaveAttribute('data-done', 'true');
    expect(screen.getByRole('button', { name: 'Try the feather in the vacuum chamber' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Re-enact Apollo 15' })).toBeInTheDocument();
    expect(screen.getByText(/about 1\.6 m/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Try the feather in the vacuum chamber' }));
    expect(labStore.getState().world.id).toBe('vacuum');
    expect(labStore.getState().bodies.map((b) => b.objectId)).toEqual(['cannonball', 'feather']);
  });
});
