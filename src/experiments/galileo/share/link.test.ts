/** Tests for building, reading, applying, and copying Galileo share links. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HEIGHT_MAX_M, HEIGHT_MIN_M, HEIGHT_START_M } from '../layout';
import { OBJECTS, WORLDS } from '../physics';
import { createLabStore } from '../state/labStore';
import type { ObjectId, PlaceId } from '../types';
import { applyLink, copyLink, linkTo, readLink } from './link';

const BASE = 'https://example.com/experiments-of-the-world/';

/** Simple seeded generator (mulberry32) so the random round-trip test is repeatable. */
function makeRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Rounds to 3 decimal places to match the link format. */
function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

describe('share link', () => {
  it('omits every value that matches the start state', () => {
    const store = createLabStore();
    expect(linkTo(store.getState(), BASE)).toBe(`${BASE}#/galileo`);
  });

  it('includes only values that differ from the start state', () => {
    const store = createLabStore();
    store.setPlace('moon');
    store.setObject(0, 'hammer');
    store.setObject(1, 'feather');
    store.setRigHeight(10);
    store.setTuning(0, { mass: 2.5, size: 1 });
    store.setSpeed(0.25);

    const url = linkTo(store.getState(), BASE);
    const query = url.slice(url.indexOf('?') + 1);
    const params = new URLSearchParams(query);

    expect(url.startsWith(`${BASE}#/galileo?`)).toBe(true);
    expect(params.get('place')).toBe('moon');
    expect(params.get('a')).toBe('hammer');
    expect(params.get('b')).toBe('feather');
    expect(params.get('h')).toBe('10');
    expect(params.get('ma')).toBe('2.5');
    expect(params.get('sa')).toBeNull();
    expect(params.get('mb')).toBeNull();
    expect(params.get('sb')).toBeNull();
    expect(params.get('speed')).toBe('0.25');
  });

  it('ignores unknown keys and bad values in readLink', () => {
    const choices = readLink(
      '?place=pluto&a=anvil&b=feather&h=999&ma=0&sa=5&mb=abc&sb=1.5&speed=-1&unknown=yes&extra=2',
    );
    expect(choices).toEqual({ b: 'feather', sb: 1.5 });
  });

  it('rejects empty, whitespace, and non-numeric values', () => {
    expect(readLink('h=&ma=%20&sa=10m&mb=NaN&sb=Infinity&speed=0.5')).toEqual({ speed: 0.5 });
  });

  it('applies in order: place, objects, tuning, height, speed', () => {
    const store = createLabStore();
    const calls: string[] = [];
    const spyStore = {
      ...store,
      setPlace: (id: PlaceId) => {
        calls.push(`place:${id}`);
        store.setPlace(id);
      },
      setObject: (lane: 0 | 1, id: ObjectId) => {
        calls.push(`object:${lane}:${id}`);
        store.setObject(lane, id);
      },
      setTuning: (lane: 0 | 1, tuning: { mass: number; size: number }) => {
        calls.push(`tuning:${lane}:${tuning.mass}:${tuning.size}`);
        store.setTuning(lane, tuning);
      },
      setRigHeight: (heightM: number) => {
        calls.push(`height:${heightM}`);
        store.setRigHeight(heightM);
      },
      setSpeed: (speed: number) => {
        calls.push(`speed:${speed}`);
        store.setSpeed(speed);
      },
    };

    applyLink(spyStore, {
      speed: 0.5,
      h: 15,
      ma: 3,
      sa: 1.2,
      mb: 0.5,
      sb: 0.8,
      a: 'hammer',
      b: 'feather',
      place: 'mars',
    });

    expect(calls).toEqual([
      'place:mars',
      'object:0:hammer',
      'object:1:feather',
      'tuning:0:3:1.2',
      'tuning:1:0.5:0.8',
      'height:15',
      'speed:0.5',
    ]);

    const state = store.getState();
    expect(state.world.id).toBe('mars');
    expect(state.bodies[0].objectId).toBe('hammer');
    expect(state.bodies[0].tuning).toEqual({ mass: 3, size: 1.2 });
    expect(state.bodies[1].objectId).toBe('feather');
    expect(state.bodies[1].tuning).toEqual({ mass: 0.5, size: 0.8 });
    expect(state.rigHeightM).toBe(15);
    expect(state.speed).toBe(0.5);
  });

  it('keeps the other tuning factor when only one is given in the link', () => {
    const store = createLabStore();
    store.setTuning(0, { mass: 2, size: 1.5 });
    applyLink(store, { ma: 4 });
    expect(store.getState().bodies[0].tuning).toEqual({ mass: 4, size: 1.5 });
  });

  it('survives a round trip over many random states', () => {
    const rand = makeRandom(42);
    const places = Object.keys(WORLDS) as PlaceId[];
    const objects = Object.keys(OBJECTS) as ObjectId[];

    for (let i = 0; i < 200; i++) {
      const source = createLabStore();
      const place = places[Math.floor(rand() * places.length)]!;
      const a = objects[Math.floor(rand() * objects.length)]!;
      const b = objects[Math.floor(rand() * objects.length)]!;
      const ma = round3(0.1 + rand() * 9.9);
      const sa = round3(0.5 + rand() * 1.5);
      const mb = round3(0.1 + rand() * 9.9);
      const sb = round3(0.5 + rand() * 1.5);
      const h = rand() < 0.15 ? HEIGHT_START_M : round3(HEIGHT_MIN_M + rand() * (HEIGHT_MAX_M - HEIGHT_MIN_M));
      const speed = rand() < 0.2 ? 1 : round3(0.1 + rand() * 0.9);

      source.setPlace(place);
      source.setObject(0, a);
      source.setObject(1, b);
      source.setTuning(0, { mass: ma, size: sa });
      source.setTuning(1, { mass: mb, size: sb });
      source.setRigHeight(h);
      source.setSpeed(speed);

      const url = linkTo(source.getState(), BASE);
      const qIndex = url.indexOf('?');
      const query = qIndex === -1 ? '' : url.slice(qIndex + 1);
      const choices = readLink(query);

      const target = createLabStore();
      applyLink(target, choices);

      const expected = source.getState();
      const actual = target.getState();
      expect(actual.world.id).toBe(expected.world.id);
      expect(actual.rigHeightM).toBe(expected.rigHeightM);
      expect(actual.speed).toBe(expected.speed);
      expect(actual.bodies[0].objectId).toBe(expected.bodies[0].objectId);
      expect(actual.bodies[0].tuning).toEqual(expected.bodies[0].tuning);
      expect(actual.bodies[1].objectId).toBe(expected.bodies[1].objectId);
      expect(actual.bodies[1].tuning).toEqual(expected.bodies[1].tuning);
    }
  });
});

describe('copyLink', () => {
  const originalClipboard = navigator.clipboard;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    Object.defineProperty(navigator, 'clipboard', { value: originalClipboard, configurable: true });
  });

  it('uses navigator.clipboard when available', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });

    const url = `${BASE}#/galileo?place=moon`;
    const result = await copyLink(url);
    expect(writeText).toHaveBeenCalledWith(url);
    expect(result).toEqual({ copied: true, url });
  });

  it('falls back and returns the address when clipboard access is rejected', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('Permission denied'));
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });

    const url = `${BASE}#/galileo?place=mars`;
    const result = await copyLink(url);
    expect(result).toEqual({ copied: false, url });
  });

  it('falls back cleanly when clipboard API is missing', async () => {
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });

    const url = `${BASE}#/galileo?h=12`;
    const result = await copyLink(url);
    expect(result).toEqual({ copied: false, url });
  });
});
