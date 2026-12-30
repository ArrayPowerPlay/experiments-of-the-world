/**
 * Spring-smoothed representation of the Young optical bench state (`shownSetup`).
 * Uses critically damped springs from `src/scene/motion/spring.ts` so sliders, shutters,
 * and the real/imagined toggle glide smoothly without overshoot or per-frame allocations.
 */
import { createSpring, resetSpring, stepSpring } from '../../../scene/motion/spring';
import { SEPARATION_RANGE_UM, WAVELENGTH_RANGE_NM } from '../layout';
import type { ShownYoungSetup, YoungState } from '../types';

/** Spring smoothing time constants in seconds. */
const WAVELENGTH_SMOOTH_S = 0.09;
const SEPARATION_SMOOTH_S = 0.11;
const SHUTTER_SMOOTH_S = 0.12;
const IMAGINED_SMOOTH_S = 0.16;

/** Clamps `value` to `[min, max]`. */
function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

/** Clamps `value` to `[0, 1]`. */
function clamp01(value: number): number {
  return clamp(value, 0, 1);
}

const wavelengthSpring = createSpring(WAVELENGTH_RANGE_NM.start);
const separationSpring = createSpring(SEPARATION_RANGE_UM.start);
const leftSpring = createSpring(1);
const rightSpring = createSpring(1);
const imaginedSpring = createSpring(0);

/** Live mutable smoothed bench values read by 3D scene components inside `useFrame`. */
export const shownSetup: ShownYoungSetup = {
  wavelengthNm: WAVELENGTH_RANGE_NM.start,
  slitSeparationUm: SEPARATION_RANGE_UM.start,
  leftOpenness: 1,
  rightOpenness: 1,
  imaginedBlend: 0,
};

/** Snaps all springs and `shownSetup` immediately to `state` with zero velocity. */
export function resetShownSetup(state: YoungState): void {
  const leftTarget = state.leftOpen ? 1 : 0;
  const rightTarget = state.rightOpen ? 1 : 0;
  const imaginedTarget = state.imagined ? 1 : 0;

  resetSpring(wavelengthSpring, state.wavelengthNm);
  resetSpring(separationSpring, state.slitSeparationUm);
  resetSpring(leftSpring, leftTarget);
  resetSpring(rightSpring, rightTarget);
  resetSpring(imaginedSpring, imaginedTarget);

  shownSetup.wavelengthNm = state.wavelengthNm;
  shownSetup.slitSeparationUm = state.slitSeparationUm;
  shownSetup.leftOpenness = leftTarget;
  shownSetup.rightOpenness = rightTarget;
  shownSetup.imaginedBlend = imaginedTarget;
}

/**
 * Advances `shownSetup` toward `state` by `realDeltaS` seconds.
 * When `reducedMotion` is `true`, snaps immediately to `state`.
 */
export function stepShownSetup(state: YoungState, realDeltaS: number, reducedMotion: boolean): void {
  if (reducedMotion) {
    resetShownSetup(state);
    return;
  }

  if (realDeltaS <= 0 || !Number.isFinite(realDeltaS)) return;

  const dt = Math.min(realDeltaS, 0.1);
  const leftTarget = state.leftOpen ? 1 : 0;
  const rightTarget = state.rightOpen ? 1 : 0;
  const imaginedTarget = state.imagined ? 1 : 0;

  shownSetup.wavelengthNm = clamp(
    stepSpring(wavelengthSpring, state.wavelengthNm, WAVELENGTH_SMOOTH_S, dt),
    WAVELENGTH_RANGE_NM.min,
    WAVELENGTH_RANGE_NM.max,
  );
  shownSetup.slitSeparationUm = clamp(
    stepSpring(separationSpring, state.slitSeparationUm, SEPARATION_SMOOTH_S, dt),
    SEPARATION_RANGE_UM.min,
    SEPARATION_RANGE_UM.max,
  );
  shownSetup.leftOpenness = clamp01(stepSpring(leftSpring, leftTarget, SHUTTER_SMOOTH_S, dt));
  shownSetup.rightOpenness = clamp01(stepSpring(rightSpring, rightTarget, SHUTTER_SMOOTH_S, dt));
  shownSetup.imaginedBlend = clamp01(stepSpring(imaginedSpring, imaginedTarget, IMAGINED_SMOOTH_S, dt));
}
