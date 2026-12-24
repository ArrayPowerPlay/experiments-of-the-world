/**
 * Where the imagined world stands: a tall parchment scroll in a wooden frame, right of the drop rig.
 * All values are scene units (1 unit = 4 m) unless a name ends in `_M`. Everything else in this folder reads its sizes here.
 */
import { UNITS_PER_METRE } from '../../layout';

/** The parchment: middle, half width, and the plane its front hangs in. */
export const SHEET = { x: 5, z: -1.05, halfWidth: 1.12, thickness: 0.016 } as const;

/** The rod from which the parchment hangs, and the core of the roll at its lower end. */
export const ROLLER = { y: 13, radius: 0.1 } as const;
/** Height of the lower end of the flat parchment once it is fully unrolled. */
export const SHEET_FOOT_Y = 0.36;

/** The frame: two posts behind the parchment, and the rail that carries everything. */
export const FRAME = { postX: [3.72, 6.28], z: -1.32, railY: 13.28, postRadius: 0.085, footDepth: 1.1 } as const;

/** The sepia copies hang in front of the parchment, in lanes of their own. */
export const COPY_X: readonly [number, number] = [4.66, 5.6];
export const COPY_Z = -0.5;
/** Height at which their threads are tied to two pegs of the rail. Above every height a visitor can reach. */
export const PEG_Y = 13.24;

/** The painted board on top of the rail. It is nailed to the heads of the posts, higher than the threads and their arms. */
export const SIGN = { x: 5, y: 13.62, z: -1.17, width: 2.84, height: 0.58, thickness: 0.07 } as const;

/** Part of the parchment, in scene units of the world. */
export interface Area { x: readonly [number, number]; y: readonly [number, number] }
/** Where the words and the small drawing stand: low, so that the link to a copy at the start height of 40 m passes above them. */
export const WORDS_AREA: Area = { x: [4.78, 5.94], y: [4.6, 6.4] };
export const DRAWING_AREA: Area = { x: [4.85, 5.95], y: [1.4, 4.25] };
/** Distance from words or drawing over which the link fades out. */
const LINK_MARGIN = { none: 0.12, full: 0.45 };

/** Visibility of the dashed link at a point, 0 to 1: it is gone wherever something must be read behind it. */
export function linkFade(x: number, y: number): number {
  const distance = Math.min(...[WORDS_AREA, DRAWING_AREA].map((area) => Math.hypot(
    Math.max(area.x[0] - x, 0, x - area.x[1]),
    Math.max(area.y[0] - y, 0, y - area.y[1]),
  )));
  return Math.min(1, Math.max(0, (distance - LINK_MARGIN.none) / (LINK_MARGIN.full - LINK_MARGIN.none)));
}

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
