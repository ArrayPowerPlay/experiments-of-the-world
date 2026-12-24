/**
 * Pure TypeScript twin of the direct-sunlight test used inside Syene's well shader.
 * A point inside the well receives direct sunlight when the ray toward the sun
 * leaves through the circular mouth at y = 0.
 */
import { WELL, sunDirection } from '../../layout';

/**
 * Returns `true` when direct sunlight at `sunAngleDeg` reaches `point`.
 * `point` is expressed relative to the centre of the well's mouth `(0, 0, 0)`,
 * with `y` decreasing downward to `-WELL.depth`.
 */
export function isLit(point: readonly [number, number, number], sunAngleDeg: number): boolean {
  const [x, y, z] = point;
  if (y > 0 || y < -WELL.depth) return false;
  const [sx, sy, sz] = sunDirection(sunAngleDeg);
  if (sy <= 0) return false;
  const t = -y / sy;
  const mouthX = x + sx * t;
  const mouthZ = z + sz * t;
  const radius = WELL.width / 2;
  return mouthX * mouthX + mouthZ * mouthZ <= radius * radius;
}

/** Half the softness of the edge of light in the well: at the mouth, and how much it grows per unit of depth. */
const EDGE = { mouth: 0.004, perUnit: 0.004 } as const;

/**
 * How much sun reaches a point, 0..1, with the soft edge that is drawn. More than a half exactly where `isLit` says yes.
 * Twin of `wellLight` in WELL_LIGHT_GLSL.
 */
export function litAmount([x, y, z]: readonly [number, number, number], sunAngleDeg: number): number {
  if (y > 0 || y < -WELL.depth) return 0;
  const [sx, sy] = sunDirection(sunAngleDeg);
  if (sy <= 0) return 0;
  const soft = EDGE.mouth - EDGE.perUnit * y;
  const t = Math.min(1, Math.max(0, (soft - (Math.hypot(x - (sx * y) / sy, z) - WELL.width / 2)) / (2 * soft)));
  return t * t * (3 - 2 * t);
}

/** Prints a number as GLSL float. */
const f = (value: number): string => value.toFixed(5);

/** Shader twin of `litAmount`. `p` as there, `sun` = x and y of the direction to the sun. */
export const WELL_LIGHT_GLSL = /* glsl */ `
float wellLight(vec3 p, vec2 sun) {
  if (p.y > 0.0 || p.y < -${f(WELL.depth)} - 0.0005 || sun.y <= 0.0) return 0.0;
  float soft = ${f(EDGE.mouth)} - ${f(EDGE.perUnit)} * p.y;
  vec2 mouth = vec2(p.x - sun.x * p.y / sun.y, p.z);
  return 1.0 - smoothstep(-soft, soft, length(mouth) - ${f(WELL.width / 2)});
}
`;

/** Seconds that the flash of the water takes after the sun has reached the bottom for the first time. */
export const FLASH_S = 0.9;

/** The flash `sinceS` seconds after success: its strength, and how far (0..1) the ripple of light has climbed the wall. 0 outside its life. */
export function flashAt(sinceS: number): { strength: number; climb: number } {
  if (!(sinceS > 0) || sinceS >= FLASH_S) return { strength: 0, climb: sinceS > 0 ? 1 : 0 };
  const t = sinceS / FLASH_S;
  // Fast attack, slow end.
  return { strength: Math.sin(Math.PI * Math.sqrt(t)), climb: 1 - (1 - t) ** 2 };
}
