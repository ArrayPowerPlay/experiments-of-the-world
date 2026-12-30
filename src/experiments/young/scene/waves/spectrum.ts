/**
 * Smooth wavelength-to-RGB spectral mapping for Young's double-slit lesson.
 * Reuses the smooth Gaussian-lobe aesthetic from Newton's prism beam so visible light across
 * 400..700 nm reads cleanly under ACES tone mapping (clear violet, blue, cyan, green, yellow,
 * orange, and rich red) with zero hard jumps or clipping.
 */
import {
  SEPARATION_RANGE_UM,
  WAVELENGTH_RANGE_NM,
} from '../../layout';
import type { ShownYoungSetup } from '../../types';

/** Linear RGB triple with each component in [0, 1]. */
export type Rgb = [number, number, number];

/** Warm white lantern tint used for collimated highlights and scale accents. */
export const WARM_WHITE_RGB: readonly [number, number, number] = [1.0, 0.92, 0.78];

/** Default animated bench state used when no external `setupRef` is supplied. */
export const DEFAULT_YOUNG_SETUP: ShownYoungSetup = {
  wavelengthNm: WAVELENGTH_RANGE_NM.start,
  slitSeparationUm: SEPARATION_RANGE_UM.start,
  leftOpenness: 1,
  rightOpenness: 1,
  imaginedBlend: 0,
};

/** Clamps a number to the closed interval [min, max]. */
function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

/** Asymmetric Gaussian lobe used to build smooth spectral sensitivity curves. */
function lobe(nm: number, center: number, sigmaLeft: number, sigmaRight: number): number {
  const sigma = nm < center ? sigmaLeft : sigmaRight;
  const d = (nm - center) / sigma;
  return Math.exp(-0.5 * d * d);
}

/**
 * Converts a wavelength in nanometres (clamped to 380–720 nm) into a linear RGB triple in [0, 1].
 * Writes directly into `out` when provided so `useFrame` loops avoid allocating.
 */
export function wavelengthToRgb(nm: number, out?: Rgb): Rgb {
  const w = clamp(nm, 380, 720);

  // Red channel: warm red-orange lobe plus a subtle violet tail below 430 nm.
  const rRaw = 1.08 * lobe(w, 616, 46, 94) + 0.44 * lobe(w, 406, 24, 24);
  // Green channel: crisp peak centred around 538 nm so green (550 nm) is vivid without clipping.
  const gRaw = 0.98 * lobe(w, 538, 38, 44);
  // Blue channel: clear royal blue/violet lobe holding cleanly across 400–480 nm.
  const bRaw = 1.08 * lobe(w, 444, 48, 34);

  // Gentle edge roll-off near the ends of human vision.
  const lowFade = clamp((w - 380) / 20, 0, 1);
  const highFade = clamp((720 - w) / 40, 0, 1);
  const fade = Math.min(lowFade, highFade);

  const r = clamp(rRaw * fade, 0, 1);
  const g = clamp(gRaw * fade, 0, 1);
  const b = clamp(bRaw * fade, 0, 1);

  if (out) {
    out[0] = r;
    out[1] = g;
    out[2] = b;
    return out;
  }
  return [r, g, b];
}

/**
 * Converts a linear RGB triple in [0, 1] into an sRGB CSS hex string (for light colours or canvas UI).
 */
export function rgbToHex(rgb: readonly [number, number, number]): string {
  const toByte = (v: number) =>
    Math.round(clamp(v, 0, 1) ** (1 / 2.2) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${toByte(rgb[0])}${toByte(rgb[1])}${toByte(rgb[2])}`;
}
