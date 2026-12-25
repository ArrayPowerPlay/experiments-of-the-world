/**
 * Shared layout numbers for the home page's long walnut table, covered dioramas and front-edge brass year plates.
 * Scene units, y is up, camera looks from +z. The table top sits exactly at TABLE_TOP_Y (0).
 */
import { TABLE } from '../../../scene/table/tableGeometry';
import { STOPS } from '../../catalogue';
import { TABLE_TOP_Y, stopX } from '../../layout';

/** Extra walnut table length beyond the first and last stop middles. */
const TABLE_END_MARGIN = 24;

const FIRST_STOP_X = stopX(0);
const LAST_STOP_X = stopX(STOPS.length - 1);
const MIN_X = FIRST_STOP_X - TABLE_END_MARGIN;
const MAX_X = LAST_STOP_X + TABLE_END_MARGIN;

/** Dimensions of the single long table carrying the whole timeline row. */
export const LONG_TABLE = {
  minX: MIN_X,
  maxX: MAX_X,
  length: MAX_X - MIN_X,
  centerX: (MIN_X + MAX_X) / 2,
  /** Slightly narrower than a lone diorama table so the front edge and year plates stay close to the row. */
  width: 28,
  frontZ: 14,
  backZ: -14,
  thickness: TABLE.thickness,
  /** Recessed structural apron directly beneath the table top. */
  apronHeight: 1.5,
  apronInset: 0.9,
  topY: TABLE_TOP_Y,
  boards: 7,
  endBoard: TABLE.endBoard,
} as const;

/** Maximum allowed size for any covered diorama (contract in PLAN-4-HOME.md). */
export const MAX_COVERED_WIDTH = 14;
export const MAX_COVERED_HEIGHT = 12;

/** The covered pieces are modelled small; in the row they are shown this much larger, to stand up to their finished neighbours. */
export const COVERED_SCALE = 1.4;

/** Height of the wooden plinth beneath every covered diorama (table top is y = 0). */
export const COVERED_BASE_HEIGHT = 0.56;

/** Size and angle of each brass year plate on the front edge of the long table. */
export const YEAR_PLATE = {
  width: 4.4,
  height: 0.86,
  thickness: 0.08,
  /** Slight upward tilt so the engraved year reads cleanly from the home camera pitch. */
  tiltRad: -0.22,
} as const;

/** World-space position of the brass year plate for stop `index`. */
export function yearPlatePosition(index: number): readonly [number, number, number] {
  return [stopX(index), TABLE_TOP_Y - LONG_TABLE.thickness * 0.42, LONG_TABLE.frontZ + 0.14];
}
