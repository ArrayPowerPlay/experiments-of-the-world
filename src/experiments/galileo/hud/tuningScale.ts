/**
 * Logarithmic slider mapping for mass (0.1x..10x) and size (0.5x..2x) tuning.
 * Slider position runs from -1 to +1 with 0 representing the real object (1x).
 */

/** Minimum and maximum mass multipliers allowed on a rope tag. */
export const MASS_MIN = 0.1;
export const MASS_MAX = 10;

/** Minimum and maximum size multipliers allowed on a rope tag. */
export const SIZE_MIN = 0.5;
export const SIZE_MAX = 2;

/** Half-width of the soft snap zone around the middle (0 -> 1x). */
const SNAP_EPSILON = 0.045;

/** Clamps a number to the closed range [min, max]. */
function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Converts a real multiplier in [min, max] to a logarithmic slider position in [-1, 1]. */
export function factorToSlider(factor: number, min: number, max: number): number {
  const safe = clamp(factor, min, max);
  return clamp(Math.log(safe) / Math.log(max), -1, 1);
}

/** Converts a slider position in [-1, 1] back to a multiplier, snapping softly to 1x near the middle. */
export function sliderToFactor(pos: number, min: number, max: number): number {
  const clamped = clamp(pos, -1, 1);
  if (Math.abs(clamped) < SNAP_EPSILON) return 1;
  return clamp(Math.pow(max, clamped), min, max);
}
