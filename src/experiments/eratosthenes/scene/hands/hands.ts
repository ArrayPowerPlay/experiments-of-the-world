/**
 * What the visitor's hands do in the Eratosthenes scene, and what is drawn in this frame.
 * Sun and city follow their goal on critically damped springs in REAL time. The result is written to the store once per frame,
 * here and nowhere else, so the numbers of `view.readings`, the store and the picture can never disagree.
 *
 * Who wins: a hand beats every glide. Tools and keys (`goTo`) lead the thing softly, unless a hand holds it. When the store is
 * changed from outside (start over), the model is led back softly to the new values instead of jumping.
 */
import { createSpring, resetSpring, stepSpring, type Spring } from '../../../../scene/motion/spring';
import { DISTANCE_RANGE, SUN_RANGE } from '../../layout';
import { NOON_DEG, eraStore, type EraStore } from '../../state/labStore';
import { countAt, readingsOf, type CountMoment, type Readings } from '../../state/readings';

/** The two things a visitor can move. */
export type HandTarget = 'sun' | 'city';

/** Softness in real seconds: in the hand, led by a slider or key, pulled to a resting place, led back by the lesson itself. */
const SMOOTH_S = { hand: 0.12, led: 0.24, settle: 0.4, lesson: 0.6 } as const;
/** Softness of the third city's arrival, of the change between disc and flat world, of the sinking disc and of the glow. */
const SHOW_SMOOTH_S = { third: 0.7, flat: 0.6, sink: 0.5, glow: 0.12 } as const;
/** Let go closer to noon than this, the sun glides to exactly 0, degrees. */
const NOON_PULL_DEG = 1.2;
/** Closer than this, and slower than this per second, counts as arrived. */
const SETTLED = { sun: 0.002, city: 0.5, share: 0.0005 } as const;
/** Brightness of the glow: under the mouse, with the keyboard focus, in the hand. */
const GLOW = { hover: 0.5, keyboard: 0.7, held: 1 } as const;

/** What the hands offer to pointer, keyboard, tools and tests. */
export interface Hands {
  /** Takes the thing where it is drawn; any glide ends. */
  grab: (target: HandTarget) => void;
  /** Where the hand wants it: degrees for the sun, stadia for the city. Does nothing without a grip. */
  moveTo: (target: HandTarget, value: number) => void;
  /** Ends the grip. The sun is pulled to noon when close to it; the city settles on a full step. */
  letGo: (target: HandTarget) => void;
  /** Leads the thing to a value softly (sliders, keys). A hand that holds it wins. */
  goTo: (target: HandTarget, value: number) => void;
  /** The value it is going to, or where it rests: for the knobs of the sliders. */
  wanted: (target: HandTarget) => number;
  /** Puts it somewhere at once and at rest: for harnesses and exact pictures, not for the page. */
  put: (target: HandTarget, value: number) => void;
  /** Advances everything by one real frame and writes the result to the store. */
  step: (realDeltaS: number) => void;
}

/** What is drawn in this frame. One object that is changed in place: read it inside `useFrame`, do not keep its parts. */
export interface SceneView {
  sunAngleDeg: number;
  distanceStadia: number;
  readings: Readings;
  /** 0 = the third city is away, 1 = it stands in its place. */
  third: number;
  /** 0 = round Earth on the back stage, 1 = flat world. */
  flat: number;
  glow: Record<HandTarget, number>;
  /** The disc behind the slab: how far it has risen, and how many slices lie on it. After "start over" it sinks softly. */
  count: CountMoment;
}

/** What lies under the mouse and what has the keyboard focus. Written by HandPointer and HandControls. */
export interface HandFocus {
  hover: HandTarget | null;
  keyboard: HandTarget | null;
}

/** Both things, for loops that run in every frame. */
const TARGETS = ['sun', 'city'] as const;

/** One movable thing on its spring. */
interface Movable {
  readonly spring: Spring;
  goal: number;
  smoothS: number;
  held: boolean;
  /** The value last written to the store; another value there means that somebody else has changed it. */
  written: number;
}

/** Moves a spring one step and stops it exactly on its goal when it is practically there. */
function glide(spring: Spring, goal: number, smoothS: number, settled: number, deltaS: number): void {
  if (spring.value === goal && spring.velocity === 0) return;
  stepSpring(spring, goal, smoothS, deltaS);
  if (Math.abs(spring.value - goal) < settled && Math.abs(spring.velocity) < settled * 10) resetSpring(spring, goal);
}

/** Creates hands for one store. `isCalm` tells whether the visitor asked for less motion: then every result is there at once. */
export function createHands(store: EraStore, isCalm: () => boolean): { hands: Hands; view: SceneView; focus: HandFocus } {
  const first = store.getState();
  /** A thing at rest. */
  const resting = (value: number): Movable => ({ spring: createSpring(value), goal: value, smoothS: SMOOTH_S.led, held: false, written: value });
  const things: Record<HandTarget, Movable> = { sun: resting(first.sunAngleDeg), city: resting(first.distanceStadia) };
  const third = createSpring(first.third ? 1 : 0);
  const flat = createSpring(first.flat ? 1 : 0);
  const disc = createSpring(0);
  const glow: Record<HandTarget, Spring> = { sun: createSpring(0), city: createSpring(0) };
  /** Start and total of the count that is already finished, so that a finished one costs nothing. */
  let finished: { from: number; total: number } | null = null;

  const focus: HandFocus = { hover: null, keyboard: null };
  const view: SceneView = {
    sunAngleDeg: first.sunAngleDeg, distanceStadia: first.distanceStadia, readings: readingsOf(first),
    third: third.value, flat: flat.value, glow: { sun: 0, city: 0 }, count: { rise: 0, slices: 0, done: false },
  };

  /** What the store says about a thing. */
  const stored = (target: HandTarget): number => (target === 'sun' ? store.getState().sunAngleDeg : store.getState().distanceStadia);
  /** The nearest value the thing may take now. With the third city the sun stays where that city's shadow fits on its block. */
  const allowed = (target: HandTarget, value: number): number => {
    const { min, max } = target === 'sun' ? SUN_RANGE : DISTANCE_RANGE;
    const low = target === 'sun' && store.getState().third ? SUN_RANGE.minWithThird : min;
    return Math.min(max, Math.max(low, value));
  };

  /** Tells the store where a thing is. A sun that is only passing noon on its way to another goal is marked as such. */
  const write = (target: HandTarget): void => {
    const thing = things[target];
    // First: listeners of the store may ask for `wanted` at once.
    thing.written = thing.spring.value;
    if (target === 'city') store.setDistance(thing.written);
    else store.setSun(thing.written, !thing.held && Math.abs(thing.goal) > NOON_DEG);
  };

  /** Moves one thing and tells the store. */
  const stepThing = (target: HandTarget, deltaS: number, calm: boolean): void => {
    const thing = things[target];
    if (stored(target) !== thing.written) {
      // Somebody else has changed it (start over): the hand opens, and the model is led there from where it is drawn.
      thing.held = false;
      thing.goal = stored(target);
      thing.smoothS = SMOOTH_S.lesson;
    }
    const goal = allowed(target, thing.goal);
    if (goal !== thing.goal) {
      thing.goal = goal;
      thing.smoothS = SMOOTH_S.lesson;
    }
    if (calm) resetSpring(thing.spring, goal);
    else glide(thing.spring, goal, thing.held ? SMOOTH_S.hand : thing.smoothS, SETTLED[target], deltaS);
    write(target);
  };

  /** Raises, counts and sinks the disc. */
  const stepCount = (deltaS: number, calm: boolean): void => {
    const { countFromS } = store.getState();
    const { count } = view;
    const total = view.readings.slices;
    if (countFromS === null) {
      finished = null;
      if (calm) resetSpring(disc, 0);
      else glide(disc, 0, SHOW_SMOOTH_S.sink, SETTLED.share, deltaS);
      count.rise = disc.value;
      count.done = false;
      if (disc.value === 0) count.slices = 0;
      return;
    }
    if (finished?.from === countFromS && finished.total === total) return;
    const moment = countAt(calm ? Infinity : store.now() - countFromS, total);
    // A new success while the old disc is still sinking: it turns round where it is instead of starting below.
    glide(disc, 0, SHOW_SMOOTH_S.sink, SETTLED.share, deltaS);
    if (moment.rise >= disc.value) resetSpring(disc, moment.rise);
    count.rise = disc.value;
    count.slices = moment.slices;
    count.done = moment.done;
    finished = moment.done ? { from: countFromS, total } : null;
  };

  /** Leads one share to 1 (shown) or 0 (away). */
  const show = (share: Spring, on: boolean, smoothS: number, deltaS: number, calm: boolean): void => {
    if (calm) resetSpring(share, on ? 1 : 0);
    else glide(share, on ? 1 : 0, smoothS, SETTLED.share, deltaS);
  };

  /** Moves the shares that only follow a choice: third city, flat world, glow. */
  const stepShares = (deltaS: number, calm: boolean): void => {
    const state = store.getState();
    show(third, state.third, SHOW_SMOOTH_S.third, deltaS, calm);
    show(flat, state.flat, SHOW_SMOOTH_S.flat, deltaS, calm);
    view.third = third.value;
    view.flat = flat.value;
    for (const target of TARGETS) {
      const wanted = things[target].held ? GLOW.held : focus.keyboard === target ? GLOW.keyboard : focus.hover === target ? GLOW.hover : 0;
      glide(glow[target], wanted, SHOW_SMOOTH_S.glow, SETTLED.share, deltaS);
      view.glow[target] = glow[target].value;
    }
  };

  const hands: Hands = {
    grab(target) {
      const thing = things[target];
      resetSpring(thing.spring, thing.spring.value);
      thing.goal = thing.spring.value;
      thing.held = true;
    },
    moveTo(target, value) {
      const thing = things[target];
      if (thing.held && Number.isFinite(value)) thing.goal = allowed(target, value);
    },
    letGo(target) {
      const thing = things[target];
      if (!thing.held) return;
      thing.held = false;
      const rest = target === 'city'
        ? Math.round(thing.goal / DISTANCE_RANGE.step) * DISTANCE_RANGE.step
        : Math.abs(thing.goal) <= NOON_PULL_DEG ? 0 : thing.goal;
      thing.smoothS = rest === thing.goal ? SMOOTH_S.hand : SMOOTH_S.settle;
      thing.goal = rest;
    },
    goTo(target, value) {
      const thing = things[target];
      if (thing.held || !Number.isFinite(value)) return;
      thing.goal = allowed(target, value);
      thing.smoothS = SMOOTH_S.led;
    },
    wanted: (target) => allowed(target, stored(target) === things[target].written ? things[target].goal : stored(target)),
    put(target, value) {
      const thing = things[target];
      thing.held = false;
      thing.goal = allowed(target, value);
      resetSpring(thing.spring, thing.goal);
      write(target);
    },
    step(realDeltaS) {
      const calm = isCalm();
      stepThing('city', realDeltaS, calm);
      stepThing('sun', realDeltaS, calm);
      const { sunAngleDeg, distanceStadia } = store.getState();
      if (sunAngleDeg !== view.sunAngleDeg || distanceStadia !== view.distanceStadia) {
        view.sunAngleDeg = sunAngleDeg;
        view.distanceStadia = distanceStadia;
        view.readings = readingsOf(store.getState());
      }
      stepCount(realDeltaS, calm);
      stepShares(realDeltaS, calm);
    },
  };
  return { hands, view, focus };
}

/** Live answer of the system setting "less motion"; asked for once, because it is read in every frame. */
let calmQuery: MediaQueryList | undefined;
/** True when the visitor asked for less motion. */
export function prefersCalm(): boolean {
  calmQuery ??= window.matchMedia('(prefers-reduced-motion: reduce)');
  return calmQuery.matches;
}

/** The hands, the drawn moment and the focus of the Eratosthenes page. */
export const { hands, view, focus: handFocus } = createHands(eraStore, prefersCalm);
