/**
 * Where the imagined world stands: a tall parchment scroll in a wooden frame, right of the drop rig.
 * All values are scene units (1 unit = 4 m) unless a name ends in `_M`. Everything else in this folder reads its sizes here.
 */
import { UNITS_PER_METRE } from '../../layout';

/** The parchment: middle, half width, and the plane its front hangs in. */
export const SHEET = { x: 5, z: -1.05, halfWidth: 1.12, thickness: 0.016 } as const;

/** The rod from which the parchment hangs, and the core of the roll at its lower end. */
export const ROLLER = { y: 12.46, radius: 0.1 } as const;
/** Height of the lower end of the flat parchment once it is fully unrolled. */
export const SHEET_FOOT_Y = 0.36;

/** The frame: two posts behind the parchment, and the rail that carries everything. */
export const FRAME = { postX: [3.72, 6.28], z: -1.32, railY: 12.74, postRadius: 0.085, footDepth: 1.1 } as const;

/** The sepia copies hang in front of the parchment, in lanes of their own. */
export const COPY_X: readonly [number, number] = [4.76, 5.665];
export const COPY_Z = -0.5;
/** Height at which their threads are tied to two pegs of the rail. Above every height a visitor can reach. */
export const PEG_Y = 12.7;

/**
 * The painted board on top of the rail, nailed to the heads of the posts. It carries ALL the words: copies and threads can be
 * anywhere on the parchment, from 2 m to 45 m, so only a place above the threads is never crossed.
 */
export const SIGN = { x: 5, y: 13.36, z: -1.17, width: 2.84, height: 1.1, thickness: 0.07 } as const;

/**
 * The height scale at the left edge of the parchment: its upright line, the heights it covers, and the room for its numbers,
 * which ends before the left lane so that no copy hides the height it hangs at.
 */
export const SCALE = { lineX: 3.98, numbersX: 4.11, numbersEndX: 4.32, fromY: 0.62, toY: 11.5 } as const;

/** Everything of this part fits in here once it stands: useful for framing the camera. */
export const IMAGINED_BOX = { min: [3.58, 0, -1.9], max: [6.42, 13.92, 0] } as const;

/** One line of the height scale on the parchment. */
export interface ScaleMark {
  metres: number;
  y: number;
  /** 'long' every 10 m with a number, 'middle' every 5 m, 'short' every metre. */
  size: 'long' | 'middle' | 'short';
}

/** The lines of the height scale from `fromY` up to `toY`, at the true height of every whole metre. */
export function scaleMarks(fromY: number, toY: number): ScaleMark[] {
  const first = Math.ceil(fromY / UNITS_PER_METRE - 1e-9);
  const last = Math.floor(toY / UNITS_PER_METRE + 1e-9);
  return Array.from({ length: Math.max(0, last - first + 1) }, (_, i) => {
    const metres = first + i;
    return { metres, y: metres * UNITS_PER_METRE, size: metres % 10 === 0 ? 'long' : metres % 5 === 0 ? 'middle' : 'short' };
  });
}
