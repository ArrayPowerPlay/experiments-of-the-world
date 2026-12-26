/**
 * Unit tests for pure Galileo sound planning functions.
 */
import { describe, expect, it } from 'vitest';
import { DEFAULT_TUNING, OBJECTS, WORLDS, fallTime } from '../physics';
import type { BodyState } from '../types';
import { impactLoudness, planBodyEvents, planDropEvents, planWind, selectDueEvents } from './plan';

function makeBody(overrides: Partial<BodyState> = {}): BodyState {
  return {
    lane: 0,
    objectId: 'cannonball',
    tuning: DEFAULT_TUNING,
    mode: 'released',
    heightM: 20,
    x: 1.4,
    releasedAtS: 1,
    ...overrides,
  };
}

describe('planWind', () => {
  it('has gentle wind on Earth, faint and dull wind on Mars, and none in vacuum or on the Moon', () => {
    const earth = planWind('earth', false);
    const mars = planWind('mars', false);
    const vacuum = planWind('vacuum', false);
    const moon = planWind('moon', false);

    expect(earth.active).toBe(true);
    expect(earth.gain).toBeGreaterThan(mars.gain);
    expect(earth.cutoffHz).toBeGreaterThan(mars.cutoffHz);

    expect(mars.active).toBe(true);
    expect(mars.gain).toBeGreaterThan(0);

    expect(vacuum.active).toBe(false);
    expect(vacuum.gain).toBe(0);

    expect(moon.active).toBe(false);
    expect(moon.gain).toBe(0);
  });

  it('silences wind when paused', () => {
    expect(planWind('earth', true).active).toBe(false);
    expect(planWind('earth', true).gain).toBe(0);
    expect(planWind('mars', true).active).toBe(false);
  });
});

describe('impactLoudness', () => {
  it('orders cannonball loudest, hammer/basketball loud, apple medium, ping-pong light, feather nearly silent', () => {
    const cannon = impactLoudness(OBJECTS.cannonball.massKg, 18, 'earth');
    const hammer = impactLoudness(OBJECTS.hammer.massKg, 18, 'earth');
    const basketball = impactLoudness(OBJECTS.basketball.massKg, 16, 'earth');
    const apple = impactLoudness(OBJECTS.apple.massKg, 18, 'earth');
    const pingPong = impactLoudness(OBJECTS.pingPongBall.massKg, 9, 'earth');
    const feather = impactLoudness(OBJECTS.feather.massKg, 1.5, 'earth');

    expect(cannon).toBeGreaterThan(hammer);
    expect(hammer).toBeGreaterThan(basketball);
    expect(basketball).toBeGreaterThan(apple);
    expect(apple).toBeGreaterThan(pingPong);
    expect(pingPong).toBeGreaterThan(feather);
    expect(feather).toBeLessThan(0.12);
    expect(cannon).toBeLessThanOrEqual(1);
  });

  it('increases with speed and tuned mass', () => {
    expect(impactLoudness(1, 20, 'earth')).toBeGreaterThan(impactLoudness(1, 5, 'earth'));
    expect(impactLoudness(5, 10, 'earth')).toBeGreaterThan(impactLoudness(0.5, 10, 'earth'));
  });

  it('is much quieter on Mars and very soft in vacuum and on the Moon', () => {
    const earth = impactLoudness(OBJECTS.cannonball.massKg, 20, 'earth');
    const mars = impactLoudness(OBJECTS.cannonball.massKg, 20, 'mars');
    const moon = impactLoudness(OBJECTS.cannonball.massKg, 20, 'moon');
    const vacuum = impactLoudness(OBJECTS.cannonball.massKg, 20, 'vacuum');

    expect(mars).toBeLessThan(earth);
    expect(moon).toBeLessThan(mars);
    expect(vacuum).toBeCloseTo(moon);
    expect(moon).toBeGreaterThan(0);
  });
});

describe('planBodyEvents', () => {
  it('lets no rope snap when a hand lets the object go', () => {
    const kinds = (body: BodyState, rigHeightM: number) => planBodyEvents(body, WORLDS.earth, rigHeightM).map((event) => event.kind);
    expect(kinds(makeBody(), 20)).toContain('ropeSnap');
    expect(kinds(makeBody({ x: 3.1 }), 20)).not.toContain('ropeSnap');
    expect(kinds(makeBody({ heightM: 12 }), 20)).not.toContain('ropeSnap');
    expect(kinds(makeBody({ heightM: 12 }), 20)).toContain('landing');
  });

  it('returns nothing when the body is hanging or held', () => {
    expect(planBodyEvents(makeBody({ mode: 'hanging', releasedAtS: null }), WORLDS.earth)).toEqual([]);
    expect(planBodyEvents(makeBody({ mode: 'held', releasedAtS: null }), WORLDS.earth)).toEqual([]);
  });

  it('schedules rope snap at releasedAtS and landing at exact lab fall time on Earth', () => {
    const body = makeBody({ objectId: 'cannonball', heightM: 20, releasedAtS: 2.5 });
    const events = planBodyEvents(body, WORLDS.earth);
    const snap = events.find((e) => e.kind === 'ropeSnap');
    const landing = events.find((e) => e.kind === 'landing');
    const expectedLand = 2.5 + fallTime(OBJECTS.cannonball, WORLDS.earth, 20);

    expect(snap?.labTimeS).toBeCloseTo(2.5);
    expect(snap?.pitch).toBe(1);
    expect(landing?.labTimeS).toBeCloseTo(expectedLand);
    expect(landing?.groundConducted).toBe(false);
  });

  it('plans bounces for basketball and faster bounces for ping-pong ball', () => {
    const basketballEvents = planBodyEvents(makeBody({ objectId: 'basketball', heightM: 10, releasedAtS: 0 }), WORLDS.earth);
    const pingPongEvents = planBodyEvents(makeBody({ objectId: 'pingPongBall', heightM: 10, releasedAtS: 0 }), WORLDS.earth);

    const bBounces = basketballEvents.filter((e) => e.kind === 'bounce');
    const pBounces = pingPongEvents.filter((e) => e.kind === 'bounce');

    expect(bBounces.length).toBeGreaterThan(2);
    expect(pBounces.length).toBeGreaterThan(2);

    // Ping-pong first bounce gap should be shorter than basketball first bounce gap
    const bGap = bBounces[1]!.labTimeS - bBounces[0]!.labTimeS;
    const pGap = pBounces[1]!.labTimeS - pBounces[0]!.labTimeS;
    expect(pGap).toBeLessThan(bGap);

    // Bounce loudness decreases monotonically
    expect(bBounces[0]!.gain).toBeGreaterThan(bBounces[1]!.gain);
  });

  it('on vacuum and Moon plans NO rope snap and NO bounces, only a soft ground-conducted thud', () => {
    for (const place of ['vacuum', 'moon'] as const) {
      const events = planBodyEvents(makeBody({ objectId: 'basketball', heightM: 10, releasedAtS: 1 }), WORLDS[place]);
      expect(events).toHaveLength(1);
      expect(events[0]?.kind).toBe('landing');
      expect(events[0]?.groundConducted).toBe(true);
      expect(events[0]?.cutoffHz).toBeLessThan(200);
    }
  });

  it('on Mars muffles cutoff and lowers gain compared to Earth', () => {
    const earth = planBodyEvents(makeBody({ objectId: 'cannonball', heightM: 10, releasedAtS: 0 }), WORLDS.earth);
    const mars = planBodyEvents(makeBody({ objectId: 'cannonball', heightM: 10, releasedAtS: 0 }), WORLDS.mars);
    const earthLand = earth.find((e) => e.kind === 'landing')!;
    const marsLand = mars.find((e) => e.kind === 'landing')!;

    expect(marsLand.cutoffHz).toBeLessThan(earthLand.cutoffHz);
    expect(marsLand.gain).toBeLessThan(earthLand.gain);
  });

  it('scales loudness with tuned mass', () => {
    const light = planBodyEvents(makeBody({ tuning: { mass: 0.2, size: 1 } }), WORLDS.earth);
    const heavy = planBodyEvents(makeBody({ tuning: { mass: 5, size: 1 } }), WORLDS.earth);
    expect(heavy.find((e) => e.kind === 'landing')!.gain).toBeGreaterThan(light.find((e) => e.kind === 'landing')!.gain);
  });

  it('gives distinct ids after replay (new releasedAtS) and sorts both lanes by labTimeS', () => {
    const bodies: readonly [BodyState, BodyState] = [
      makeBody({ lane: 0, objectId: 'feather', releasedAtS: 1 }),
      makeBody({ lane: 1, objectId: 'cannonball', releasedAtS: 1 }),
    ];
    const first = planDropEvents(bodies, WORLDS.earth);
    const replayed = planDropEvents(
      [makeBody({ lane: 0, objectId: 'feather', releasedAtS: 5 }), makeBody({ lane: 1, objectId: 'cannonball', releasedAtS: 5 })],
      WORLDS.earth,
    );

    expect(first[0]!.labTimeS).toBeLessThanOrEqual(first.at(-1)!.labTimeS);
    expect(first.some((e) => replayed.some((r) => r.id === e.id))).toBe(false);
  });
});

describe('selectDueEvents', () => {
  it('selects events crossed in (prev, now] and skips stale events older than maxLateS', () => {
    const events = planBodyEvents(makeBody({ objectId: 'cannonball', heightM: 20, releasedAtS: 1 }), WORLDS.earth);
    const land = events.find((e) => e.kind === 'landing')!;

    // Slow motion step right across landing
    expect(selectDueEvents(events, land.labTimeS - 0.01, land.labTimeS + 0.01, 0.15)).toEqual([land]);

    // Late jump well past landing: never played late
    expect(selectDueEvents(events, 0, land.labTimeS + 1.0, 0.15)).toEqual([]);

    // Events in the future are not played yet
    expect(selectDueEvents(events, 0, 0.5, 0.15)).toEqual([]);
  });
});
