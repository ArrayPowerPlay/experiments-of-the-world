/**
 * Direct-manipulation controller and frame stepper for the Young double-slit scene:
 * steps `stepShownSetup` once per frame (via `afterTick`), holds the mutable `setupRef`
 * read inside `useFrame`, tracks hover/keyboard highlight state without per-frame React
 * re-renders, and handles smooth horizontal dragging of the brass micrometer knob.
 */
import type { RefObject } from 'react';
import { SEPARATION_RANGE_UM } from '../../layout';
import { resetShownSetup, shownSetup, stepShownSetup } from '../../physics';
import { youngStore, type YoungStore } from '../../state/youngStore';
import type { ShownYoungSetup } from '../../types';
import type { SlitHoverTarget } from '../slits';

/** Maximum frame step clamped for stability after tab switches. */
const MAX_FRAME_S = 0.1;

/** Drag sensitivity in micrometres per CSS pixel when turning the micrometer knob. */
const KNOB_UM_PER_PX = 1.6;

/** Public API of the Young hands controller. */
export interface YoungHands {
  /** Shared mutable ref pointing at `shownSetup`; read directly inside `useFrame`. */
  readonly setupRef: RefObject<ShownYoungSetup>;
  /** Advances the spring-smoothed bench values by one frame. */
  step: (realDeltaS: number) => void;
  /** Returns the currently hovered or focused interactive target. */
  getHovered: () => SlitHoverTarget;
  /** Updates the pointer hover target and notifies subscribers only on change. */
  setHover: (target: SlitHoverTarget) => void;
  /** Updates the keyboard focus target and notifies subscribers only on change. */
  setFocus: (target: SlitHoverTarget) => void;
  /** Subscribes to changes in the combined hover/focus target. */
  subscribeHover: (listener: () => void) => () => void;
  /** Begins a drag on the micrometer knob starting from the current separation. */
  grabKnob: () => void;
  /** Moves the micrometer knob horizontally by `deltaPx` CSS pixels. */
  moveKnobBy: (deltaPx: number) => void;
  /** Releases the micrometer knob drag. */
  letGoKnob: () => void;
  /** Returns true while the visitor is actively dragging the micrometer knob. */
  isDraggingKnob: () => boolean;
}

/** Clamps `value` to `[min, max]`. */
function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Creates a hands controller wired to the given Young store. */
export function createYoungHands(store: YoungStore, isCalm: () => boolean): YoungHands {
  resetShownSetup(store.getState());
  const setupRef: RefObject<ShownYoungSetup> = { current: shownSetup };
  const listeners = new Set<() => void>();

  let pointerHover: SlitHoverTarget = null;
  let keyboardFocus: SlitHoverTarget = null;
  let draggingKnob = false;
  let dragStartUm = store.getState().slitSeparationUm;

  const currentHovered = (): SlitHoverTarget => {
    if (draggingKnob) return 'knob';
    return keyboardFocus ?? pointerHover;
  };

  let lastNotified: SlitHoverTarget = currentHovered();

  const notify = (): void => {
    const next = currentHovered();
    if (next === lastNotified) return;
    lastNotified = next;
    listeners.forEach((listener) => listener());
  };

  return {
    setupRef,
    step(realDeltaS: number) {
      const deltaS = Math.min(Math.max(0, realDeltaS), MAX_FRAME_S);
      stepShownSetup(store.getState(), deltaS, isCalm());
    },
    getHovered: currentHovered,
    setHover(target) {
      pointerHover = target;
      notify();
    },
    setFocus(target) {
      keyboardFocus = target;
      notify();
    },
    subscribeHover(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    grabKnob() {
      draggingKnob = true;
      dragStartUm = store.getState().slitSeparationUm;
      notify();
    },
    moveKnobBy(deltaPx: number) {
      if (!draggingKnob || !Number.isFinite(deltaPx)) return;
      const next = clamp(
        dragStartUm + deltaPx * KNOB_UM_PER_PX,
        SEPARATION_RANGE_UM.min,
        SEPARATION_RANGE_UM.max,
      );
      store.setSlitSeparation(Math.round(next));
    },
    letGoKnob() {
      if (!draggingKnob) return;
      draggingKnob = false;
      notify();
    },
    isDraggingKnob: () => draggingKnob,
  };
}

let calmQuery: MediaQueryList | undefined;

/** Returns true when the visitor prefers reduced motion. */
export function prefersCalm(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  calmQuery ??= window.matchMedia('(prefers-reduced-motion: reduce)');
  return calmQuery.matches;
}

/** Shared hands controller and mutable `setupRef` for the Young double-slit scene. */
export const hands = createYoungHands(youngStore, prefersCalm);

/** Shared mutable ref pointing at the spring-smoothed `shownSetup`. */
export const setupRef = hands.setupRef;
