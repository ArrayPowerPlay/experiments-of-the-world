/**
 * Soft drifting cloud shadows for the Galileo ground and lawn.
 * Uses a few broad, overlapping smooth patches travelling along the same gentle wind direction
 * as the clouds so the lawn breathes with sunlight and shade without extra draw calls or shadow maps.
 */

/** Shared shader uniforms updated every frame inside `useFrame` with zero React re-renders. */
export interface CloudShadowUniforms {
  /** Real animation time in seconds, synced with the living diorama. */
  uCloudTime: { value: number };
  /** 0..1 overall shadow strength (multiplied by `airOpacity` during place switches). */
  uCloudStrength: { value: number };
}

/** Maximum sunlight darkening beneath the thickest part of a passing cloud (0..1). */
export const CLOUD_SHADOW_MAX_DEPTH = 0.22;

/** Horizontal travel speed of cloud shadow patches in scene units per second. */
const SHADOW_DRIFT_X = 0.22;
const SHADOW_DRIFT_Z = 0.05;
const WRAP_HALF_X = 16;

interface ShadowPatch {
  readonly offsetX: number;
  readonly z: number;
  readonly radiusX: number;
  readonly radiusZ: number;
  readonly weight: number;
}

const PATCHES: readonly ShadowPatch[] = [
  { offsetX: -11, z: -2.0, radiusX: 5.2, radiusZ: 3.1, weight: 0.9 },
  { offsetX: -1, z: 3.2, radiusX: 4.6, radiusZ: 2.8, weight: 0.85 },
  { offsetX: 9, z: -0.6, radiusX: 5.6, radiusZ: 3.4, weight: 1.0 },
  { offsetX: 16, z: 5.4, radiusX: 4.2, radiusZ: 2.5, weight: 0.72 },
];

/** Creates a fresh uniform pair for one Galileo scene instance. */
export function createCloudShadowUniforms(): CloudShadowUniforms {
  return {
    uCloudTime: { value: 20 },
    uCloudStrength: { value: 1 },
  };
}

/** Updates cloud shadow uniforms for the current frame. */
export function updateCloudShadowUniforms(
  uniforms: CloudShadowUniforms,
  timeS: number,
  airOpacity = 1,
): void {
  uniforms.uCloudTime.value = timeS;
  uniforms.uCloudStrength.value = Math.min(1, Math.max(0, airOpacity));
}

/** GLSL snippet shared by the Galileo ground and lawn materials. */
export const CLOUD_SHADOW_GLSL = /* glsl */ `
uniform float uCloudTime;
uniform float uCloudStrength;

float galileoCloudPatch(vec2 xz, vec2 center, vec2 radii) {
  vec2 d = (xz - center) / radii;
  float r2 = dot(d, d);
  return 1.0 - smoothstep(0.18, 1.0, r2);
}

float galileoCloudShadowFactor(vec2 xz) {
  if (uCloudStrength <= 0.001) return 1.0;
  float wrapSpan = ${(WRAP_HALF_X * 2).toFixed(1)};
  float cover = 0.0;
  cover += 0.90 * galileoCloudPatch(xz, vec2(mod(-11.0 + uCloudTime * ${SHADOW_DRIFT_X.toFixed(3)} + ${WRAP_HALF_X.toFixed(1)}, wrapSpan) - ${WRAP_HALF_X.toFixed(1)}, -2.0 + sin(uCloudTime * 0.09) * 0.6), vec2(5.2, 3.1));
  cover += 0.85 * galileoCloudPatch(xz, vec2(mod(-1.0 + uCloudTime * ${SHADOW_DRIFT_X.toFixed(3)} + ${WRAP_HALF_X.toFixed(1)}, wrapSpan) - ${WRAP_HALF_X.toFixed(1)}, 3.2 + sin(uCloudTime * 0.08 + 1.7) * 0.6), vec2(4.6, 2.8));
  cover += 1.00 * galileoCloudPatch(xz, vec2(mod(9.0 + uCloudTime * ${SHADOW_DRIFT_X.toFixed(3)} + ${WRAP_HALF_X.toFixed(1)}, wrapSpan) - ${WRAP_HALF_X.toFixed(1)}, -0.6 + sin(uCloudTime * 0.07 + 3.1) * 0.7), vec2(5.6, 3.4));
  cover += 0.72 * galileoCloudPatch(xz, vec2(mod(16.0 + uCloudTime * ${SHADOW_DRIFT_X.toFixed(3)} + ${WRAP_HALF_X.toFixed(1)}, wrapSpan) - ${WRAP_HALF_X.toFixed(1)}, 5.4 + cos(uCloudTime * 0.06 + 0.9) * 0.5), vec2(4.2, 2.5));
  float shade = clamp(cover, 0.0, 1.0) * ${CLOUD_SHADOW_MAX_DEPTH.toFixed(3)} * uCloudStrength;
  return 1.0 - shade;
}
`;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Pure TypeScript mirror of `galileoCloudShadowFactor` for unit testing continuity and fading.
 * Returns a light multiplier in `[1 - CLOUD_SHADOW_MAX_DEPTH, 1]`.
 */
export function cloudShadowFactorAt(x: number, z: number, timeS: number, strength = 1): number {
  const s = Math.min(1, Math.max(0, strength));
  if (s <= 0.001) return 1;
  const wrapSpan = WRAP_HALF_X * 2;
  let cover = 0;
  PATCHES.forEach((patch, idx) => {
    const raw = (patch.offsetX + timeS * SHADOW_DRIFT_X + WRAP_HALF_X) % wrapSpan;
    const cx = (raw < 0 ? raw + wrapSpan : raw) - WRAP_HALF_X;
    const cz = patch.z + (idx === 3 ? Math.cos(timeS * 0.06 + 0.9) * 0.5 : Math.sin(timeS * (0.09 - idx * 0.01) + idx * 1.6) * (0.6 + idx * SHADOW_DRIFT_Z));
    const dx = (x - cx) / patch.radiusX;
    const dz = (z - cz) / patch.radiusZ;
    cover += patch.weight * (1 - smoothstep(0.18, 1, dx * dx + dz * dz));
  });
  return 1 - Math.min(1, Math.max(0, cover)) * CLOUD_SHADOW_MAX_DEPTH * s;
}
