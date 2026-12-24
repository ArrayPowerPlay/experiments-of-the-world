/**
 * Direct-sunlight geometry inside a vertical cylindrical well (Syene's famous well).
 * Angles are in degrees from vertical; only the magnitude matters because the well is symmetric.
 */

const DEG_TO_RAD = Math.PI / 180;

/**
 * Depth along the sunlit wall that direct sunlight reaches from the top rim.
 * Returns `wellDepth` when any part of the bottom is lit, and `0` when the well
 * has non-positive dimensions or the sun is at or below the horizon (`|shadowAngle| >= 90°`).
 */
export function wellLitDepth(wellDepth: number, wellWidth: number, shadowAngle: number): number {
  if (wellDepth <= 0 || wellWidth <= 0) return 0;
  const absAngle = Math.abs(shadowAngle);
  if (absAngle >= 90) return 0;
  if (absAngle === 0) return wellDepth;
  const reach = wellWidth / Math.tan(absAngle * DEG_TO_RAD);
  return Math.min(wellDepth, reach);
}

/**
 * Fraction (0 to 1) of a round well's bottom receiving direct sunlight, modeled as
 * the overlap area of two equal circles of diameter `wellWidth` shifted horizontally
 * by `wellDepth * tan(|shadowAngle|)`.
 */
export function wellBottomLitShare(wellDepth: number, wellWidth: number, shadowAngle: number): number {
  if (wellWidth <= 0) return 0;
  const absAngle = Math.abs(shadowAngle);
  if (absAngle >= 90) return 0;
  if (wellDepth <= 0 || absAngle === 0) return 1;
  const offset = wellDepth * Math.tan(absAngle * DEG_TO_RAD);
  const ratio = offset / wellWidth;
  if (ratio >= 1) return 0;
  const share = (2 / Math.PI) * (Math.acos(ratio) - ratio * Math.sqrt(1 - ratio * ratio));
  return Math.min(1, Math.max(0, share));
}
