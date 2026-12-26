/**
 * Shared runtime state between PlaceStage, Rig, RigPointer, and the `window.__lab` test handle.
 * Keeps per-frame transition values out of React state so nothing re-renders during animations.
 */
import type { PlaceId } from '../../types';

/** Optional frozen transition override controlled only by the test handle. */
export interface FrozenTransition {
  readonly from: PlaceId;
  readonly to: PlaceId;
  readonly progress: number;
  readonly reduced: boolean;
}

let transitioning = false;
let braceScale = 1;
let braceVisible = true;
let frozen: FrozenTransition | null = null;

/** Updates whether a place transition is currently active. */
export function setPlaceTransitioning(active: boolean): void {
  transitioning = active;
}

/** True while the stage is folding/rising between places or lowering/lifting the vacuum chamber. */
export function isPlaceTransitioning(): boolean {
  return transitioning;
}

/** Updates the fold scale and visibility of the Earth/Chamber mast braces. */
export function setBracePose(scale: number, visible: boolean): void {
  braceScale = scale;
  braceVisible = visible;
}

/** Current fold scale and visibility of the Earth/Chamber mast braces. */
export function getBracePose(): { scale: number; visible: boolean } {
  return { scale: braceScale, visible: braceVisible };
}

/** Freezes the place transition at an exact progress (0..1) for deterministic screenshots. */
export function setFrozenTransition(next: FrozenTransition | null): void {
  frozen = next;
}

/** Returns the active frozen transition override, if any. */
export function getFrozenTransition(): FrozenTransition | null {
  return frozen;
}
