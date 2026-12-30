/**
 * Direct-manipulation controller and frame stepper for the Rutherford gold-foil scene:
 * steps `stepShownSetup` once per frame (via `afterTick`), holds the mutable `setupRef`
 * read inside `useFrame`, tracks hover/keyboard focus highlight state without per-frame
 * React re-renders, and manages dragging the lateral aim control.
 */
import type { RefObject } from 'react';
import { IMPACT_RANGE } from '../../layout';
import { resetShownSetup, shownSetup, stepShownSetup } from '../../physics';
import { rutherfordStore, type RutherfordStore } from '../../state/rutherfordStore';
import type { ShownRutherfordSetup } from '../../types';

/** Interactive targets on the Rutherford 3D bench. */
export type RutherfordHoverTarget = 'source' | 'aim' | 'foil' | null;

const MAX_FRAME_S = 0.1;
const AIM_PER_PX = 0.032;

/** Public API of the Rutherford hands controller. */
export interface RutherfordHands {
  /** Shared mutable ref pointing at `shownSetup`; read directly inside `useFrame`. */
  readonly setupRef: RefObject<ShownRutherfordSetup>;
  /** Advances the spring-smoothed apparatus values by one frame. */
  step: (realDeltaS: number) => void;
  /** Returns the currently hovered or keyboard-focused interactive target. */
  getHovered: () => RutherfordHoverTarget;
  /** Updates the pointer hover target and notifies subscribers only on change. */
  setHover: (target: RutherfordHoverTarget) => void;
  /** Updates the keyboard focus target and notifies subscribers only on change. */
  setFocus: (target: RutherfordHoverTarget) => void;
  /** Subscribes to changes in the combined hover/focus target. */
  subscribeHover: (listener: () => void) => () => void;
  /** Begins a drag on the aim control starting from the current `impactParam`. */
  grabAim: () => void;
  /** Adjusts the aim offset by `deltaPx` CSS pixels. */
  moveAimBy: (deltaPx: number) => void;
  /** Releases the aim control drag. */
  letGoAim: () => void;
  /** Returns true while the visitor is actively dragging the aim control. */
  isDraggingAim: () => boolean;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Creates a hands controller wired to the given Rutherford store. */
export function createRutherfordHands(store: RutherfordStore, isCalm: () => boolean): RutherfordHands {
  resetShownSetup(store.getState());
  const setupRef: RefObject<ShownRutherfordSetup> = { current: shownSetup };
  const listeners = new Set<() => void>();

  let pointerHover: RutherfordHoverTarget = null;
  let keyboardFocus: RutherfordHoverTarget = null;
  let draggingAim = false;
  let dragStartB = store.getState().impactParam;

  const currentHovered = (): RutherfordHoverTarget => {
    if (draggingAim) return 'aim';
    return keyboardFocus ?? pointerHover;
  };

  let lastNotified: RutherfordHoverTarget = currentHovered();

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
    grabAim() {
      draggingAim = true;
      dragStartB = store.getState().impactParam;
      notify();
    },
    moveAimBy(deltaPx: number) {
      if (!draggingAim || !Number.isFinite(deltaPx)) return;
      const next = clamp(dragStartB + deltaPx * AIM_PER_PX, IMPACT_RANGE.min, IMPACT_RANGE.max);
      store.setImpactParam(Math.round(next * 20) / 20);
    },
    letGoAim() {
      if (!draggingAim) return;
      draggingAim = false;
      notify();
    },
    isDraggingAim: () => draggingAim,
  };
}

let calmQuery: MediaQueryList | undefined;

/** Returns true when the visitor prefers reduced motion. */
export function prefersCalm(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  calmQuery ??= window.matchMedia('(prefers-reduced-motion: reduce)');
  return calmQuery.matches;
}

/** Shared hands controller and mutable `setupRef` for the Rutherford gold-foil scene. */
export const hands = createRutherfordHands(rutherfordStore, prefersCalm);

/** Shared mutable ref pointing at the spring-smoothed `shownSetup`. */
export const setupRef = hands.setupRef;
