/**
 * Spring-smoothed representation of the Rutherford apparatus state (`shownSetup`)
 * plus pure lab-time helpers for alpha particle flight and zinc-sulfide detector flashes.
 */
import { createSpring, resetSpring, stepSpring } from '../../../scene/motion/spring';
import { ENERGY_RANGE_MEV, IMPACT_RANGE } from '../layout';
import type { RutherfordState, ShownRutherfordSetup } from '../types';

/** Spring smoothing time constants in seconds. */
const IMPACT_SMOOTH_S = 0.08;
const ENERGY_SMOOTH_S = 0.1;
const ZOOM_SMOOTH_S = 0.2;
const MODEL_SMOOTH_S = 0.16;

/** Duration of one alpha particle flying across the apparatus or atomic lens, seconds. */
export const FLIGHT_DURATION_S = 0.85;

/** Total visible duration of one ZnS scintillation flash before it reaches zero, seconds. */
export const FLASH_DURATION_S = 2.2;

/** Clamps `value` to `[min, max]`. */
function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

/** Clamps `value` to `[0, 1]`. */
function clamp01(value: number): number {
  return clamp(value, 0, 1);
}

const impactSpring = createSpring(IMPACT_RANGE.start);
const energySpring = createSpring(ENERGY_RANGE_MEV.start);
const zoomSpring = createSpring(0);
const plumSpring = createSpring(0);

/** Live mutable smoothed apparatus values read by 3D scene components inside `useFrame`. */
export const shownSetup: ShownRutherfordSetup = {
  impactParam: IMPACT_RANGE.start,
  energyMev: ENERGY_RANGE_MEV.start,
  zoomBlend: 0,
  plumBlend: 0,
};

/** Snaps all springs and `shownSetup` immediately to `state` with zero velocity. */
export function resetShownSetup(state: RutherfordState): void {
  const zoomTarget = state.zoomAtomic ? 1 : 0;
  const plumTarget = state.model === 'plum' ? 1 : 0;

  resetSpring(impactSpring, state.impactParam);
  resetSpring(energySpring, state.energyMev);
  resetSpring(zoomSpring, zoomTarget);
  resetSpring(plumSpring, plumTarget);

  shownSetup.impactParam = state.impactParam;
  shownSetup.energyMev = state.energyMev;
  shownSetup.zoomBlend = zoomTarget;
  shownSetup.plumBlend = plumTarget;
}

/**
 * Advances `shownSetup` toward `state` by `realDeltaS` seconds.
 * When `reducedMotion` is `true`, snaps immediately to `state`.
 */
export function stepShownSetup(state: RutherfordState, realDeltaS: number, reducedMotion: boolean): void {
  if (reducedMotion) {
    resetShownSetup(state);
    return;
  }

  if (realDeltaS <= 0 || !Number.isFinite(realDeltaS)) return;

  const dt = Math.min(realDeltaS, 0.1);
  const zoomTarget = state.zoomAtomic ? 1 : 0;
  const plumTarget = state.model === 'plum' ? 1 : 0;

  shownSetup.impactParam = clamp(
    stepSpring(impactSpring, state.impactParam, IMPACT_SMOOTH_S, dt),
    IMPACT_RANGE.min,
    IMPACT_RANGE.max,
  );
  shownSetup.energyMev = clamp(
    stepSpring(energySpring, state.energyMev, ENERGY_SMOOTH_S, dt),
    ENERGY_RANGE_MEV.min,
    ENERGY_RANGE_MEV.max,
  );
  shownSetup.zoomBlend = clamp01(stepSpring(zoomSpring, zoomTarget, ZOOM_SMOOTH_S, dt));
  shownSetup.plumBlend = clamp01(stepSpring(plumSpring, plumTarget, MODEL_SMOOTH_S, dt));
}

/**
 * Normalised flight progress in `[0, 1]` for a particle launched `elapsedS` seconds ago.
 * Reaches `1` after `FLIGHT_DURATION_S` (~0.85 s).
 */
export function particleProgress(elapsedS: number): number {
  if (!Number.isFinite(elapsedS) || elapsedS <= 0) return 0;
  if (elapsedS >= FLIGHT_DURATION_S) return 1;
  return elapsedS / FLIGHT_DURATION_S;
}

/**
 * Brightness in `[0, 1]` of a ZnS scintillation flash that occurred `ageS` seconds ago.
 * Peaks immediately at `ageS = 0` and decays smoothly to `0` at `FLASH_DURATION_S` (~2.2 s).
 */
export function flashBrightness(ageS: number): number {
  if (!Number.isFinite(ageS) || ageS < 0 || ageS >= FLASH_DURATION_S) return 0;
  const u = ageS / FLASH_DURATION_S;
  return Math.exp(-3.4 * u) * (1 - u);
}
