/**
 * Smooth wavelength-to-RGB mapping tuned for Newton's prism lesson.
 * Uses smooth Gaussian lobes in linear RGB so colours read as a natural, continuous solar spectrum
 * (deep red, orange, warm yellow, rich green, cyan, blue, clear violet) under ACES tone mapping.
 */

/** A linear RGB colour triple with components in [0, 1]. */
export type Rgb = [number, number, number];

/** Warm sunlight white used for the incoming beam and the recombined white spot. */
export const WARM_SUN_RGB: readonly [number, number, number] = [1.0, 0.9, 0.7];

/** Clamps a number to [min, max]. */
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
 * Converts a wavelength in nanometres (approx. 380–720 nm) into a linear RGB triple in [0, 1].
 * Writes into `out` when provided so hot paths can avoid allocations.
 */
export function wavelengthToRgb(nm: number, out?: Rgb): Rgb {
  const w = clamp(nm, 380, 720);

  // Red channel: vivid red-orange lobe holding cleanly down to the red edge, plus a pure violet tail.
  const rRaw = 1.08 * lobe(w, 616, 46, 94) + 0.42 * lobe(w, 408, 24, 24);
  // Green channel: smooth peak around 538 nm with tighter shoulders so red stays red and blue/violet stay pure.
  const gRaw = 0.98 * lobe(w, 538, 38, 42);
  // Blue channel: pure royal blue/violet peak that holds strongly without turning brownish over warm wood.
  const bRaw = 1.08 * lobe(w, 444, 48, 34);

  // Gentle edge taper beyond the core visible band (404–668 nm).
  const lowFade = clamp((w - 380) / 24, 0, 1);
  const highFade = clamp((720 - w) / 44, 0, 1);
  const fade = Math.min(lowFade, highFade);

  // Clean linear bounds with zero hard clipping.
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

/** Linearly interpolates between two RGB triples and writes the result into `out`. */
export function blendRgb(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
  t: number,
  out: Rgb,
): Rgb {
  const k = clamp(t, 0, 1);
  out[0] = a[0] + (b[0] - a[0]) * k;
  out[1] = a[1] + (b[1] - a[1]) * k;
  out[2] = a[2] + (b[2] - a[2]) * k;
  return out;
}

/** Converts a linear RGB triple into a CSS hex string (for light colours or canvas textures). */
export function rgbToHex(rgb: readonly [number, number, number]): string {
  const toByte = (v: number) => Math.round(clamp(v, 0, 1) ** (1 / 2.2) * 255).toString(16).padStart(2, '0');
  return `#${toByte(rgb[0])}${toByte(rgb[1])}${toByte(rgb[2])}`;
}
