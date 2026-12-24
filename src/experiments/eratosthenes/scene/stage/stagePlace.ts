/**
 * Where the two explanations on the back stage stand and how they change places. Pure functions, no Three.js.
 * Both rise out of one walnut box behind the slab. Their places come from BACK_STAGE and FLAT_STAGE; what is added here only moves
 * a whole explanation sideways, so that Alexandria's stick never stands in front of the disc. No angle changes by it.
 */
import { BACK_STAGE, TABLE_Y } from '../../layout';

/** The box the stage comes out of; wide enough for every place of disc and board. */
export const BOX = { xMin: -8.2, xMax: 3.6, topY: TABLE_Y + 0.5, depth: 0.96 } as const;

/** Closer than this many stadia Alexandria's stick would stand in front of the disc: the disc then goes to the other side of it. */
export const SWAP_SIDE_STADIA = 3750;
/** How far to the left the disc then goes, and how far both explanations go while the third city is there. */
const OTHER_SIDE_X = -4;
const THIRD_X = -4;

/** From the resting place down to where nothing looks out of the box any more. */
export const DISC_DROP = BACK_STAGE.discCenter.y + BACK_STAGE.discRadius + 0.65 - BOX.topY;
export const FLAT_DROP = 5.9;

/** Smooth step from 0 at `from` to 1 at `to`. */
export function smooth(from: number, to: number, value: number): number {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

/** How far below its place the disc is. It starts quickly, because the first half of its way is hidden behind the slab, and lands softly. */
export function discSunk(rise: number): number {
  return DISC_DROP * (1 - rise) ** 1.6;
}

/** The same for the board of the flat world. */
export function boardSunk(board: number): number {
  return FLAT_DROP * (1 - board) ** 1.6;
}

/** On which side of Alexandria's stick the disc stands: 0 = between the cities, 1 = to the left of it. */
export function discSide(distanceStadia: number): 0 | 1 {
  return distanceStadia < SWAP_SIDE_STADIA ? 1 : 0;
}

/** Sideways shift of the disc; `side` 0..1 may be on its way. */
export function discShift(side: number, third: number): number {
  const own = OTHER_SIDE_X * side;
  return own + (THIRD_X - own) * third;
}

/** Sideways shift of the flat world. */
export function flatShift(third: number): number {
  return THIRD_X * third;
}

/** The change between the two worlds: the disc sinks, and as soon as it is behind the slab the board rises, then its sun goes up and the rest appears. */
export interface StageChange { disc: number; board: number; sun: number; ink: number }

/** Writes the state of the change into `out`; `flat` 0..1 is the switch on its way. */
export function stageChange(flat: number, out: StageChange): void {
  out.disc = 1 - smooth(0, 0.55, flat);
  out.board = smooth(0.2, 0.7, flat);
  out.sun = smooth(0.55, 0.98, flat);
  out.ink = smooth(0.85, 1, flat);
}
