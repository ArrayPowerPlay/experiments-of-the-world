/**
 * Shared state type for the Eratosthenes lesson.
 * Kept separate from the store so pure calculation modules depend only on types.
 */

/** Complete state of the Eratosthenes interactive lesson. */
export interface EraState {
  /** Midday sun angle relative to straight above Syene, in degrees (positive = north). */
  sunAngleDeg: number;
  /** Meridian distance from Syene to Alexandria, in stadia. */
  distanceStadia: number;
  /** Whether the back stage shows the imagined flat-Earth explanation instead of the round disc. */
  flat: boolean;
  /** Whether the third city block (25,000 stadia north) is brought into view. */
  third: boolean;
  /** Lab time of success or of the last new distance after it, or `null` before success. */
  countFromS: number | null;
}
