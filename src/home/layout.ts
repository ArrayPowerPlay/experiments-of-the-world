/**
 * Where things stand on the home page. Scene units, y is up, the camera looks from +z; the row runs along +x.
 * Every diorama keeps its own size, so that flying into it ends exactly at the start view of its experiment.
 */

/** Distance between the middles of two neighbours. */
export const STOP_SPACING = 30;
/** Top of the long table. */
export const TABLE_TOP_Y = 0;

/** x of the middle of a stop; whole numbers are the stops themselves, everything between is on the way. */
export function stopX(position: number): number {
  return position * STOP_SPACING;
}
