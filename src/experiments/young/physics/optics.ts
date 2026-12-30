/**
 * Pure optical calculations for the Young double-slit experiment (no Three.js imports).
 * Covers real wave interference and diffraction using exact screen angle geometry,
 * the imagined corpuscle/particle shadow model, and mappings between physical units and bench scene units.
 */
import {
  SCREEN,
  SCREEN_DISTANCE_M,
  SCREEN_REAL_HALF_WIDTH_MM,
  SEPARATION_RANGE_UM,
  SLIT_DRAWN_SPAN,
  SLIT_WIDTH_UM,
  WAVE_DRAWN,
  WAVELENGTH_RANGE_NM,
} from '../layout';
import type { PatternSummary, ScreenSample, YoungState } from '../types';

/**
 * Standard deviation (mm) of each Gaussian stripe in the imagined corpuscle/particle model.
 * Chosen so both stripes remain clearly distinct even at the smallest slit separation (100 µm).
 */
const IMAGINED_SIGMA_MM = 0.72;

/** Clamps `value` to `[min, max]`. */
function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Computes `sin(θ) = y / sqrt(y² + L²)` for a screen offset in millimetres. */
function screenSinTheta(yMm: number): number {
  const yM = yMm * 1e-3;
  return yM / Math.hypot(yM, SCREEN_DISTANCE_M);
}

/**
 * Single-slit Fraunhofer diffraction envelope `(sin β / β)²`, where `β = (π · a · sin θ) / λ`.
 * Uses `SLIT_WIDTH_UM` for `a` and `SCREEN_DISTANCE_M` for `L`.
 * Smoothly approaches `1` near `β = 0` to avoid `0 / 0` NaN values.
 */
export function singleSlitEnvelope(yMm: number, wavelengthNm: number): number {
  const sinTheta = screenSinTheta(yMm);
  const aM = SLIT_WIDTH_UM * 1e-6;
  const lambdaM = wavelengthNm * 1e-9;
  const beta = (Math.PI * aM * sinTheta) / lambdaM;

  if (Math.abs(beta) < 1e-6) {
    const sinc = 1 - (beta * beta) / 6;
    return sinc * sinc;
  }

  const sinc = Math.sin(beta) / beta;
  return sinc * sinc;
}

/**
 * Two-slit interference factor `cos²(δ / 2)`, where `δ = (2π · d · sin θ) / λ`.
 * Equals `1` at the central maximum (`y = 0`) and `0` where the path difference is a half-wavelength.
 */
export function doubleSlitFactor(yMm: number, wavelengthNm: number, slitSeparationUm: number): number {
  const sinTheta = screenSinTheta(yMm);
  const dM = slitSeparationUm * 1e-6;
  const lambdaM = wavelengthNm * 1e-9;
  const halfDelta = (Math.PI * dM * sinTheta) / lambdaM;
  const cosVal = Math.cos(halfDelta);
  return cosVal * cosVal;
}

/**
 * Returns the drawn left and right slit z coordinates on the 3D optical bench.
 * `leftZ` is negative (farther from the front viewer) and `rightZ` is positive (closer).
 * Linearly maps `slitSeparationUm` from `SEPARATION_RANGE_UM` to `SLIT_DRAWN_SPAN`.
 */
export function slitPositionsZ(slitSeparationUm: number): { leftZ: number; rightZ: number } {
  const t =
    (clamp(slitSeparationUm, SEPARATION_RANGE_UM.min, SEPARATION_RANGE_UM.max) - SEPARATION_RANGE_UM.min) /
    (SEPARATION_RANGE_UM.max - SEPARATION_RANGE_UM.min);
  const halfZ = SLIT_DRAWN_SPAN.minHalfZ + t * (SLIT_DRAWN_SPAN.maxHalfZ - SLIT_DRAWN_SPAN.minHalfZ);
  return { leftZ: -halfZ, rightZ: halfZ };
}

/**
 * Linearly maps real wavelength (`WAVELENGTH_RANGE_NM`) to the larger drawn ripple wavelength
 * (`WAVE_DRAWN.minLambda .. WAVE_DRAWN.maxLambda`) in scene units so wavefronts are visible.
 */
export function drawnWaveLambda(wavelengthNm: number): number {
  const t =
    (clamp(wavelengthNm, WAVELENGTH_RANGE_NM.min, WAVELENGTH_RANGE_NM.max) - WAVELENGTH_RANGE_NM.min) /
    (WAVELENGTH_RANGE_NM.max - WAVELENGTH_RANGE_NM.min);
  return WAVE_DRAWN.minLambda + t * (WAVE_DRAWN.maxLambda - WAVE_DRAWN.minLambda);
}

/** Maps a real horizontal screen position in millimetres (`±SCREEN_REAL_HALF_WIDTH_MM`) to scene z (`±SCREEN.halfWidth`). */
export function screenMmToZ(yMm: number): number {
  return (yMm / SCREEN_REAL_HALF_WIDTH_MM) * SCREEN.halfWidth;
}

/** Maps a scene z position along the screen (`±SCREEN.halfWidth`) back to real millimetres (`±SCREEN_REAL_HALF_WIDTH_MM`). */
export function zToScreenMm(z: number): number {
  return (z / SCREEN.halfWidth) * SCREEN_REAL_HALF_WIDTH_MM;
}

/**
 * Computes normalised light intensity in `[0, 1]` at screen position `yMm`.
 *
 * - Both slits closed: `0`.
 * - Imagined particle/corpuscle model (`state.imagined === true`): light flies in straight streams,
 *   producing two smooth Gaussian shadow stripes centred at the scaled drawn slit positions mapped
 *   onto the screen (so the visitor sees 2 stripes when both slits are open, 1 when one is open, 0 when closed).
 * - Real wave model, both slits open: `singleSlitEnvelope * doubleSlitFactor` (peak `1` at `y = 0`).
 * - Real wave model, one slit open: `0.25 * singleSlitEnvelope` (amplitude halves when one slit closes).
 */
export function intensityAt(yMm: number, state: YoungState): number {
  if (!state.leftOpen && !state.rightOpen) return 0;

  if (state.imagined) {
    // Corpuscle model: align shadow stripes with the bench's drawn slit centres mapped to screen mm.
    const { leftZ, rightZ } = slitPositionsZ(state.slitSeparationUm);
    const invTwoSigmaSq = 1 / (2 * IMAGINED_SIGMA_MM * IMAGINED_SIGMA_MM);
    let total = 0;

    if (state.leftOpen) {
      const diff = yMm - zToScreenMm(leftZ);
      total += Math.exp(-diff * diff * invTwoSigmaSq);
    }
    if (state.rightOpen) {
      const diff = yMm - zToScreenMm(rightZ);
      total += Math.exp(-diff * diff * invTwoSigmaSq);
    }
    return clamp(total, 0, 1);
  }

  const envelope = singleSlitEnvelope(yMm, state.wavelengthNm);
  if (state.leftOpen && state.rightOpen) {
    return envelope * doubleSlitFactor(yMm, state.wavelengthNm, state.slitSeparationUm);
  }
  return 0.25 * envelope;
}

/**
 * Small-angle distance between neighbouring bright interference fringes: `Δy = λ · L / d` in millimetres.
 * Doubling the slit separation `d` halves `Δy`; longer (redder) wavelengths produce wider fringes.
 */
export function fringeSpacingMm(wavelengthNm: number, slitSeparationUm: number): number {
  // (nm * 1e-9 * m) / (um * 1e-6) * 1e3 mm/m simplifies exactly to (nm * m) / um.
  return (wavelengthNm * SCREEN_DISTANCE_M) / slitSeparationUm;
}

/**
 * Small-angle distance from the screen centre to the first single-slit diffraction minimum:
 * `y₁ = λ · L / a` in millimetres.
 */
export function firstMinMm(wavelengthNm: number): number {
  return (wavelengthNm * SCREEN_DISTANCE_M) / SLIT_WIDTH_UM;
}

/** Summarises what the visitor sees on the viewing screen for the given bench state. */
export function summarizePattern(state: YoungState): PatternSummary {
  const openSlits: 0 | 1 | 2 = state.leftOpen && state.rightOpen ? 2 : state.leftOpen || state.rightOpen ? 1 : 0;

  if (openSlits === 0) {
    return {
      openSlits: 0,
      fringeSpacingMm: null,
      firstMinMm: null,
      peakIntensity: 0,
      kind: 'dark',
    };
  }

  if (state.imagined) {
    return {
      openSlits,
      fringeSpacingMm: null,
      firstMinMm: null,
      peakIntensity: 1,
      kind: 'stripes',
    };
  }

  if (openSlits === 1) {
    return {
      openSlits: 1,
      fringeSpacingMm: null,
      firstMinMm: firstMinMm(state.wavelengthNm),
      peakIntensity: 0.25,
      kind: 'single',
    };
  }

  return {
    openSlits: 2,
    fringeSpacingMm: fringeSpacingMm(state.wavelengthNm, state.slitSeparationUm),
    firstMinMm: firstMinMm(state.wavelengthNm),
    peakIntensity: 1,
    kind: 'fringes',
  };
}

/**
 * Samples the viewing screen intensity at `count` evenly spaced positions
 * from `-SCREEN_REAL_HALF_WIDTH_MM` to `+SCREEN_REAL_HALF_WIDTH_MM`.
 */
export function sampleScreen(state: YoungState, count: number): ScreenSample[] {
  if (count <= 0) return [];
  if (count === 1) {
    return [{ yMm: 0, intensity: intensityAt(0, state) }];
  }

  const samples: ScreenSample[] = new Array<ScreenSample>(count);
  const span = 2 * SCREEN_REAL_HALF_WIDTH_MM;
  const step = span / (count - 1);

  for (let i = 0; i < count; i += 1) {
    const yMm = -SCREEN_REAL_HALF_WIDTH_MM + i * step;
    samples[i] = { yMm, intensity: intensityAt(yMm, state) };
  }

  return samples;
}
