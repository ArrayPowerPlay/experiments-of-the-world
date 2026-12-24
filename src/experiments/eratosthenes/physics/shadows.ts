/**
 * Pure shadow-angle and Earth-size geometry for the Eratosthenes lesson.
 * Cities lie on one meridian with distance measured north from Syene.
 * Angles are in degrees at the interface and signed: positive means the shadow points north.
 */
import { MIN_ANGLE_DIFF_DEG } from './constants';

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

/** Converts degrees to radians. */
function toRadians(degrees: number): number {
  return degrees * DEG_TO_RAD;
}

/** Converts radians to degrees. */
function toDegrees(radians: number): number {
  return radians * RAD_TO_DEG;
}

/**
 * Shadow angle (degrees, positive north) cast by a vertical stick on a round Earth
 * illuminated by parallel sunlight.
 * `sunAngle` is the angle in degrees between the sun and straight above Syene,
 * positive when the sun stands north of Syene.
 */
export function shadowAngleRound(distance: number, circumference: number, sunAngle: number): number {
  if (circumference === 0) {
    if (distance === 0) return sunAngle === 0 ? 0 : -sunAngle;
    return distance > 0 ? Infinity : -Infinity;
  }
  const result = (360 * distance) / circumference - sunAngle;
  return result === 0 ? 0 : result;
}

/**
 * Signed length of the shadow cast by a vertical stick of height `stickHeight`
 * for a given `shadowAngle` in degrees.
 * Returns signed `Infinity` when the sun is at or below the horizon (`|shadowAngle| >= 90°`),
 * or `0` for a zero-height stick.
 */
export function shadowLength(stickHeight: number, shadowAngle: number): number {
  if (stickHeight === 0 || shadowAngle === 0) return 0;
  if (Math.abs(shadowAngle) >= 90) {
    const sign = Math.sign(stickHeight) * Math.sign(shadowAngle);
    return sign >= 0 ? Infinity : -Infinity;
  }
  const result = stickHeight * Math.tan(toRadians(shadowAngle));
  return result === 0 ? 0 : result;
}

/**
 * Estimates Earth's circumference from the meridian distance between two cities and
 * the difference between their noon shadow angles (degrees): `|distance| * 360 / |angleDifference|`.
 * Returns `null` when `|angleDifference| < MIN_ANGLE_DIFF_DEG` (too close to 0 to infer a size).
 */
export function circumferenceFrom(distance: number, angleDifference: number): number | null {
  const absAngle = Math.abs(angleDifference);
  if (absAngle < MIN_ANGLE_DIFF_DEG) return null;
  const result = (Math.abs(distance) * 360) / absAngle;
  return result === 0 ? 0 : result;
}

/**
 * Height of a nearby sun directly above Syene over a flat Earth that reproduces the
 * observed shadow angle difference across `distance`: `|distance| / tan(|angleDifference|)`.
 * Returns `null` when `|angleDifference| < MIN_ANGLE_DIFF_DEG` (sun infinitely high)
 * or `|angleDifference| >= 90°` (impossible on a flat plane from a sun above ground).
 */
export function flatSunHeight(distance: number, angleDifference: number): number | null {
  const absAngle = Math.abs(angleDifference);
  if (absAngle < MIN_ANGLE_DIFF_DEG || absAngle >= 90) return null;
  const result = Math.abs(distance) / Math.tan(toRadians(absAngle));
  return result === 0 ? 0 : result;
}

/**
 * Shadow angle (degrees, positive north) on a flat Earth illuminated by a nearby sun
 * at height `sunHeight` and horizontal position `sunHeight * tan(sunAngle)` north of Syene.
 * At the horizon (`|sunAngle| >= 90°`) the sun is infinitely far along the ground plane,
 * so the shadow points straight opposite (`-90°` or `+90°`).
 */
export function shadowAngleFlat(distance: number, sunHeight: number, sunAngle: number): number {
  if (Math.abs(sunAngle) >= 90) return sunAngle > 0 ? -90 : 90;
  if (sunHeight <= 0) {
    if (distance === 0) return 0;
    return distance > 0 ? 90 : -90;
  }
  const sunX = sunHeight * Math.tan(toRadians(sunAngle));
  const result = toDegrees(Math.atan2(distance - sunX, sunHeight));
  return result === 0 ? 0 : result;
}
