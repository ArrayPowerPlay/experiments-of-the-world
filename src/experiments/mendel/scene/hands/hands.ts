/**
 * Direct-manipulation controller and frame stepper for the Mendel monastery garden diorama:
 * steps `stepShownSetup` once per frame (via `afterTick`), holds the mutable `shownSetupRef`
 * read inside `useFrame`, and tracks hover/keyboard focus targets (`'flowerA' | 'flowerB' | 'pod' | null`)
 * without per-frame React re-renders.
 */
import type { RefObject } from 'react';
import { resetShownSetup, shownSetup, stepShownSetup } from '../../physics/glide';
import { mendelStore, type MendelStore } from '../../state/mendelStore';
import type { ShownMendelSetup } from '../../types';

/** Interactive targets the visitor can hover, tap, drag, or focus on the garden bench. */
export type MendelHoverTarget = 'flowerA' | 'flowerB' | 'pod' | null;

/** Maximum frame step clamped for stability after tab switches. */
const MAX_FRAME_S = 0.1;

/** Public API of the Mendel hands controller. */
export interface MendelHands {
  /** Shared mutable ref pointing at `shownSetup`; read directly inside `useFrame`. */
  readonly shownSetupRef: RefObject<ShownMendelSetup>;
  /** Advances the spring-smoothed bench values by one frame. */
  step: (realDeltaS: number) => void;
  /** Returns the currently hovered or focused interactive target. */
  getHovered: () => MendelHoverTarget;
  /** Updates the pointer hover target and notifies subscribers only on change. */
  setHover: (target: MendelHoverTarget) => void;
  /** Updates the keyboard focus target and notifies subscribers only on change. */
  setFocus: (target: MendelHoverTarget) => void;
  /** Subscribes to changes in the combined hover/focus target. */
  subscribeHover: (listener: () => void) => () => void;
}

/** Creates a hands controller wired to the given Mendel store. */
export function createMendelHands(store: MendelStore, isCalm: () => boolean): MendelHands {
  resetShownSetup(store.getState());
  const shownSetupRef: RefObject<ShownMendelSetup> = { current: shownSetup };
  const listeners = new Set<() => void>();

  let pointerHover: MendelHoverTarget = null;
  let keyboardFocus: MendelHoverTarget = null;

  const currentHovered = (): MendelHoverTarget => keyboardFocus ?? pointerHover;
  let lastNotified: MendelHoverTarget = currentHovered();

  const notify = (): void => {
    const next = currentHovered();
    if (next === lastNotified) return;
    lastNotified = next;
    listeners.forEach((listener) => listener());
  };

  return {
    shownSetupRef,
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
  };
}

let calmQuery: MediaQueryList | undefined;

/** Returns true when the visitor prefers reduced motion. */
export function prefersCalm(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  calmQuery ??= window.matchMedia('(prefers-reduced-motion: reduce)');
  return calmQuery.matches;
}

/** Shared hands controller and mutable `shownSetupRef` for the Mendel garden scene. */
export const hands = createMendelHands(mendelStore, prefersCalm);

/** Shared mutable ref pointing at the spring-smoothed `shownSetup`. */
export const shownSetupRef = hands.shownSetupRef;
