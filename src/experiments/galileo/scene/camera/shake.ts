/**
 * The short camera shake of an impact, as a pure function of the lab time since landing.
 * Values are fractions of the screen height: the picture is shifted, the camera itself does not move.
 */

/** Lab seconds after which the shake is completely over. */
export const SHAKE_LIFE_S = 0.55;
/** Largest possible shift: about 7 pixels on a 900 pixel high screen. */
export const SHAKE_LIMIT = 0.008;

/** Adds nothing outside 0..SHAKE_LIFE_S. `strength` is the impact strength 0..1. Writes into and returns `out`. */
export function shakeAt(t: number, strength: number, out: { x: number; y: number }): { x: number; y: number } {
  out.x = 0;
  out.y = 0;
  if (t <= 0 || t >= SHAKE_LIFE_S) return out;
  const size = SHAKE_LIMIT * strength ** 1.2 * Math.exp(-t / 0.13) * (1 - t / SHAKE_LIFE_S);
  out.y = size * 0.9 * Math.sin(t * 62);
  out.x = size * 0.4 * Math.sin(t * 47);
  return out;
}
