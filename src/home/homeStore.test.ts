/** Tests of the walk along the row of dioramas. */
import { beforeEach, expect, it, vi } from 'vitest';
import { STOPS } from './catalogue';
import { createHomeStore, type HomeStore } from './homeStore';

let home: HomeStore;
beforeEach(() => { home = createHomeStore(); });

it('lists the experiments from the oldest to the newest, each once', () => {
  const years = STOPS.map((stop) => stop.year);
  expect(years).toEqual([...years].sort((a, b) => a - b));
  expect(new Set(STOPS.map((stop) => stop.id)).size).toBe(STOPS.length);
});

it('starts at the oldest and stays inside the row', () => {
  expect(home.getState()).toEqual({ stop: 0, entering: null });
  home.goTo(-3);
  expect(home.getState().stop).toBe(0);
  home.goTo(99);
  expect(home.getState().stop).toBe(STOPS.length - 1);
  home.goTo(Number.NaN);
  expect(home.getState().stop).toBe(STOPS.length - 1);
});

it('flies into an open diorama and cannot be turned away on the way', () => {
  home.goTo(1);
  home.enter();
  expect(home.getState()).toEqual({ stop: 1, entering: 'galileo' });
  home.goTo(0);
  expect(home.getState().stop).toBe(1);
  home.arrive();
  expect(home.getState()).toEqual({ stop: 1, entering: null });
});

it('does not fly into a covered one', () => {
  home.goTo(4);
  const listener = vi.fn();
  home.subscribe(listener);
  home.enter();
  expect(home.getState().entering).toBeNull();
  expect(listener).not.toHaveBeenCalled();
});

it('flies into newton and young once they are open', () => {
  home.goTo(2);
  home.enter();
  expect(home.getState()).toEqual({ stop: 2, entering: 'newton' });
  home.arrive();
  home.standAt('newton');
  expect(STOPS[home.getState().stop]!.id).toBe('newton');

  home.goTo(3);
  home.enter();
  expect(home.getState()).toEqual({ stop: 3, entering: 'young' });
  home.arrive();
  home.standAt('young');
  expect(STOPS[home.getState().stop]!.id).toBe('young');
});

it('stands in front of the experiment the visitor comes back from', () => {
  home.standAt('galileo');
  expect(STOPS[home.getState().stop]!.id).toBe('galileo');
});
