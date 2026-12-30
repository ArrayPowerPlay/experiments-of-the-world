/** Tests of the walk along the row of dioramas. */
import { beforeEach, expect, it } from 'vitest';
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
  expect(home.getState()).toEqual({ stop: 0, entering: null, returning: false });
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
  expect(home.getState()).toEqual({ stop: 1, entering: 'galileo', returning: false });
  home.goTo(0);
  expect(home.getState().stop).toBe(1);
  home.arrive();
  expect(home.getState()).toEqual({ stop: 1, entering: null, returning: false });
});

it('flies into newton, young, mendel, and rutherford now that all are open', () => {
  const openStops: readonly [number, string][] = [
    [2, 'newton'],
    [3, 'young'],
    [4, 'mendel'],
    [5, 'rutherford'],
  ];
  for (const [index, id] of openStops) {
    home.goTo(index);
    home.enter();
    expect(home.getState()).toEqual({ stop: index, entering: id, returning: false });
    home.arrive();
    home.standAt(id as 'newton' | 'young' | 'mendel' | 'rutherford');
    expect(STOPS[home.getState().stop]!.id).toBe(id);
  }
});

it('stands in front of the experiment the visitor comes back from', () => {
  home.standAt('galileo');
  expect(STOPS[home.getState().stop]!.id).toBe('galileo');
  expect(home.getState().returning).toBe(false);
});

it('marks returning when flying back out from an experiment and clears it on arrival or movement', () => {
  home.returnTo('galileo');
  expect(home.getState()).toEqual({ stop: 1, entering: null, returning: true });
  home.arrive();
  expect(home.getState()).toEqual({ stop: 1, entering: null, returning: false });

  home.returnTo('eratosthenes');
  expect(home.getState().returning).toBe(true);
  home.goTo(2);
  expect(home.getState()).toEqual({ stop: 2, entering: null, returning: false });
});
