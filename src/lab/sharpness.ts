/**
 * Decides when a device is too slow for the present sharpness of the picture. The number of pixels is what costs most on phones,
 * and a slightly softer picture that moves smoothly is better than a sharp one that stutters. Pure rule, no drawing.
 */

/** Time that is not judged after the start: the scene is still being built, seconds. */
const SETTLE_S = 4;
/** Frames are judged in groups of this length, seconds. */
const WINDOW_S = 1.5;
/** Slower than this on average counts as stuttering, seconds per frame (about 36 frames a second). */
const SLOW_FRAME_S = 0.028;
/** So many slow groups in a row are needed, so that a single hitch changes nothing. */
const SLOW_WINDOWS = 2;
/** Each step keeps this share of the sharpness. */
const STEP = 0.8;
/** Never fewer pixels than the page itself has. */
const LOWEST = 1;
/** Longer pauses come from a hidden tab or a dialog, not from drawing, seconds. */
const PAUSE_S = 2;

/** Watches the frames of one canvas. */
export interface Sharpness {
  /** Call once per frame. Returns the new device pixel ratio when it has to change, otherwise null. */
  frame: (deltaS: number) => number | null;
}

/**
 * Starts watching at sharpness `start`. It only ever goes down: going up again would make a device at the edge flicker
 * between two pictures.
 */
export function createSharpness(start: number): Sharpness {
  let current = start;
  let settledS = 0;
  let windowS = 0;
  let frames = 0;
  let slowWindows = 0;
  return {
    frame: (deltaS) => {
      if (current <= LOWEST || deltaS > PAUSE_S) return null;
      if (settledS < SETTLE_S) {
        settledS += deltaS;
        return null;
      }
      windowS += deltaS;
      frames += 1;
      if (windowS < WINDOW_S) return null;
      slowWindows = windowS / frames > SLOW_FRAME_S ? slowWindows + 1 : 0;
      windowS = 0;
      frames = 0;
      if (slowWindows < SLOW_WINDOWS) return null;
      slowWindows = 0;
      current = Math.max(LOWEST, current * STEP);
      return current;
    },
  };
}
