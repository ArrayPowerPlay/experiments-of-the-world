/** Where rays end, and where drawn things must be measured again. Pure geometry on top of layout.ts. */
import { WELL, sunDirection } from '../../layout';

/** Depth of the water's surface below the mouth of the well. */
const WATER_AT = WELL.depth - WELL.waterDepth;

/** End of the ray that goes through the middle of the well's mouth: on the wall, or on the water when the sun is high enough. */
export function wellRayEnd(sunAngleDeg: number): readonly [number, number] {
  const [x, y] = sunDirection(sunAngleDeg);
  const slope = -x / y;
  const depth = slope === 0 ? WATER_AT : Math.min(WATER_AT, WELL.width / 2 / Math.abs(slope));
  return [WELL.x + slope * depth, -depth];
}
