/**
 * Direct-manipulation hands for the Newton scene: dragging the first prism turns it with weight,
 * inertia and friction; dragging the board up and down picks the colour through its hole.
 * Also steps `physics/glide` once per frame so `shownSetup` and `liveTrace()` stay strictly in sync.
 */
import { createSpring, resetSpring, stepSpring, type Spring } from '../../../../scene/motion/spring';
import { LIGHT_NM, TURN_RANGE } from '../../layout';
import { resetGlide, stepGlide } from '../../physics/glide';
import { newtonStore, type NewtonStore } from '../../state/newtonStore';

/** The two things the visitor can grab in the scene. */
export type HandTarget = 'prism' | 'board';

/** Softness in real seconds: heavy glass prism in the hand, inertia coast after release, slider lead, and reset. */
const SMOOTH_S = {
  prismHand: 0.16,
  prismRelease: 0.34,
  prismLed: 0.22,
  boardHand: 0.11,
  boardRelease: 0.22,
  boardLed: 0.18,
  lesson: 0.45,
  glow: 0.12,
} as const;

/** Velocity decay/coasting multiplier when letting go of the prism (inertia + friction feel). */
const PRISM_COAST_S = 0.085;
/** Pull back to 0° (minimum deviation) when released close to it. */
const MIN_DEV_SNAP_DEG = 0.9;
/** Settling thresholds. */
const SETTLED = { prism: 0.005, board: 0.05, glow: 0.002 } as const;
/** Glow strength for hover, keyboard focus, and active drag. */
const GLOW = { hover: 0.52, keyboard: 0.72, held: 1.0 } as const;

/** Public API for pointer, keyboard, tools, and tests. */
export interface Hands {
  grab: (target: HandTarget) => void;
  moveTo: (target: HandTarget, value: number) => void;
  letGo: (target: HandTarget) => void;
  goTo: (target: HandTarget, value: number) => void;
  wanted: (target: HandTarget) => number;
  put: (target: HandTarget, value: number) => void;
  step: (realDeltaS: number) => void;
}

/** Live mutable values for the scene renderers; read inside `useFrame`. */
export interface NewtonView {
  prismTurnDeg: number;
  boardNm: number;
  glow: Record<HandTarget, number>;
}

/** Which object is hovered by the pointer or focused by the keyboard. */
export interface HandFocus {
  hover: HandTarget | null;
  keyboard: HandTarget | null;
}

const TARGETS = ['prism', 'board'] as const;

interface Movable {
  readonly spring: Spring;
  goal: number;
  smoothS: number;
  held: boolean;
  written: number;
}

/** Advances a spring toward `goal` and snaps cleanly when settled. */
function glide(spring: Spring, goal: number, smoothS: number, settled: number, deltaS: number): void {
  if (spring.value === goal && spring.velocity === 0) return;
  stepSpring(spring, goal, smoothS, deltaS);
  if (Math.abs(spring.value - goal) < settled && Math.abs(spring.velocity) < settled * 10) {
    resetSpring(spring, goal);
  }
}

/** Clamps a number to `[min, max]`. */
function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Creates the hands controller for one Newton store. */
export function createHands(store: NewtonStore, isCalm: () => boolean): { hands: Hands; view: NewtonView; focus: HandFocus } {
  const first = store.getState();
  const resting = (value: number, smoothS: number): Movable => ({
    spring: createSpring(value),
    goal: value,
    smoothS,
    held: false,
    written: value,
  });

  const things: Record<HandTarget, Movable> = {
    prism: resting(first.prismTurnDeg, SMOOTH_S.prismLed),
    board: resting(first.boardNm, SMOOTH_S.boardLed),
  };
  const glow: Record<HandTarget, Spring> = {
    prism: createSpring(0),
    board: createSpring(0),
  };
  const focus: HandFocus = { hover: null, keyboard: null };
  let wasBoardOn = first.board;
  const view: NewtonView = {
    prismTurnDeg: first.prismTurnDeg,
    boardNm: first.boardNm,
    glow: { prism: 0, board: 0 },
  };

  /** Reads the store's current value for a target. */
  const stored = (target: HandTarget): number =>
    target === 'prism' ? store.getState().prismTurnDeg : store.getState().boardNm;

  /** Clamps a target value into its valid range. */
  const allowed = (target: HandTarget, value: number): number =>
    target === 'prism'
      ? clamp(value, TURN_RANGE.min, TURN_RANGE.max)
      : clamp(value, LIGHT_NM.violet, LIGHT_NM.red);

  /** Writes the smoothed value back to the store so UI readouts match what is drawn. */
  const write = (target: HandTarget): void => {
    const thing = things[target];
    thing.written = thing.spring.value;
    if (target === 'prism') store.setTurn(thing.written);
    else store.setBoardNm(thing.written);
  };

  /** Steps one movable thing and reconciles external store updates (like Start over). */
  const stepThing = (target: HandTarget, deltaS: number, calm: boolean): void => {
    const thing = things[target];
    if (stored(target) !== thing.written) {
      thing.held = false;
      thing.goal = stored(target);
      thing.smoothS = SMOOTH_S.lesson;
    }
    const goal = allowed(target, thing.goal);
    thing.goal = goal;
    if (calm) {
      resetSpring(thing.spring, goal);
    } else {
      const smooth = thing.held
        ? target === 'prism'
          ? SMOOTH_S.prismHand
          : SMOOTH_S.boardHand
        : thing.smoothS;
      glide(thing.spring, goal, smooth, SETTLED[target], deltaS);
    }
    write(target);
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
      if (!thing.held || !Number.isFinite(value)) return;
      thing.goal = allowed(target, value);
    },
    letGo(target) {
      const thing = things[target];
      if (!thing.held) return;
      thing.held = false;
      if (target === 'prism') {
        // Carry a touch of momentum forward with gentle friction, snapping near least deviation.
        const coasted = allowed('prism', thing.goal + thing.spring.velocity * PRISM_COAST_S);
        thing.goal = Math.abs(coasted) <= MIN_DEV_SNAP_DEG ? 0 : coasted;
        thing.smoothS = SMOOTH_S.prismRelease;
      } else {
        thing.goal = Math.round(thing.goal);
        thing.smoothS = SMOOTH_S.boardRelease;
      }
    },
    goTo(target, value) {
      const thing = things[target];
      if (thing.held || !Number.isFinite(value)) return;
      thing.goal = allowed(target, value);
      thing.smoothS = target === 'prism' ? SMOOTH_S.prismLed : SMOOTH_S.boardLed;
    },
    wanted: (target) => allowed(target, stored(target) === things[target].written ? things[target].goal : stored(target)),
    put(target, value) {
      const thing = things[target];
      thing.held = false;
      thing.goal = allowed(target, value);
      resetSpring(thing.spring, thing.goal);
      write(target);
      resetGlide();
    },
    step(realDeltaS) {
      const deltaS = Math.min(Math.max(0, realDeltaS), 0.1);
      const calm = isCalm();
      const isBoardOn = store.getState().board;
      if (isBoardOn && !wasBoardOn) {
        const targetNm = allowed('board', store.getState().boardNm);
        things.board.goal = targetNm;
        resetSpring(things.board.spring, targetNm);
        things.board.written = targetNm;
      }
      wasBoardOn = isBoardOn;
      stepThing('prism', deltaS, calm);
      stepThing('board', deltaS, calm);
      view.prismTurnDeg = things.prism.spring.value;
      view.boardNm = things.board.spring.value;

      for (const target of TARGETS) {
        const wantedGlow = things[target].held
          ? GLOW.held
          : focus.keyboard === target
            ? GLOW.keyboard
            : focus.hover === target
              ? GLOW.hover
              : 0;
        if (calm) resetSpring(glow[target], wantedGlow);
        else glide(glow[target], wantedGlow, SMOOTH_S.glow, SETTLED.glow, deltaS);
        view.glow[target] = glow[target].value;
      }

      if (calm) resetGlide();
      else stepGlide(deltaS);
    },
  };

  return { hands, view, focus };
}

let calmQuery: MediaQueryList | undefined;
/** Returns true when the visitor prefers reduced motion. */
export function prefersCalm(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  calmQuery ??= window.matchMedia('(prefers-reduced-motion: reduce)');
  return calmQuery.matches;
}

/** Shared hands instance for the Newton page. */
export const { hands, view, focus: handFocus } = createHands(newtonStore, prefersCalm);
