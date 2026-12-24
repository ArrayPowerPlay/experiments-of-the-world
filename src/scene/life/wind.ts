/**
 * The one wind that moves everything in the diorama.
 * `windStrength` is a pure function of place and time (0 = still, 1 = strongest gust), built from a few travelling sine waves
 * whose periods never line up, so there is no loop to notice. The same numbers are printed into `windGlsl`, so grass, trees and
 * flowers in the shaders feel exactly the wind that TypeScript computes.
 * Time reaches the shader as phases already wrapped to 0..2π: sines do not notice the wrap, and precision never fades.
 */
import { Vector2, Vector4 } from 'three';

const TAU = Math.PI * 2;

/** Unit vector (x, z) the wind blows towards: left to right and a little to the front. */
export const WIND_DIRECTION: readonly [number, number] = [0.9397, 0.342];

/** One travelling wave of the gust pattern. */
interface GustWave {
  /** Wave vector (x, z) in radians per scene unit. */
  readonly k: readonly [number, number];
  /** Radians per second. */
  readonly omega: number;
  /** Share of the total; all shares add up to 1. */
  readonly weight: number;
}

/** Builds a wave from its length (units), speed (units per second) and angle away from the wind direction (radians). */
function wave(length: number, speed: number, angle: number, weight: number): GustWave {
  const size = TAU / length;
  const [dx, dz] = WIND_DIRECTION;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return { k: [size * (dx * c - dz * s), size * (dx * s + dz * c)], omega: size * speed, weight };
}

/** Three waves at different angles, so gusts arrive as patches and not as straight stripes. */
export const GUST_WAVES: readonly GustWave[] = [
  wave(13.7, 2.3, 0.12, 0.5),
  wave(7.9, 2.0, 0.62, 0.3),
  wave(5.3, 1.7, -0.71, 0.2),
];

/** Slow breathing of the whole wind, radians per second. */
const LULL_OMEGA = 0.173;
const LULL_DEPTH = 0.3;
/** Quick trembling of leaves and blades, radians per second. */
const FLUTTER_OMEGAS: readonly [number, number] = [5.3, 8.17];

/** Wrapped phases of every wave at one moment. */
export interface WindPhases {
  /** Three gust waves, then the slow lull. */
  gust: [number, number, number, number];
  flutter: [number, number];
}

/** Creates an empty phase record to be reused every frame. */
export function createWindPhases(): WindPhases {
  return { gust: [0, 0, 0, 0], flutter: [0, 0] };
}

/** Wraps an angle to 0..2π. */
function wrap(angle: number): number {
  return ((angle % TAU) + TAU) % TAU;
}

/** Fills `out` with the phases at `t` seconds and returns it. Allocates nothing. */
export function windPhasesAt(t: number, out: WindPhases): WindPhases {
  for (let i = 0; i < 3; i++) out.gust[i] = wrap((GUST_WAVES[i]?.omega ?? 0) * t);
  out.gust[3] = wrap(LULL_OMEGA * t);
  out.flutter[0] = wrap(FLUTTER_OMEGAS[0] * t);
  out.flutter[1] = wrap(FLUTTER_OMEGAS[1] * t);
  return out;
}

/** Wind strength 0..1 at a place on the ground. */
export function windStrength(x: number, z: number, phases: WindPhases): number {
  let sum = 0;
  for (let i = 0; i < 3; i++) {
    const w = GUST_WAVES[i];
    if (w) sum += w.weight * Math.sin(w.k[0] * x + w.k[1] * z - (phases.gust[i] ?? 0));
  }
  const lull = 1 - LULL_DEPTH * (0.5 + 0.5 * Math.sin(phases.gust[3]));
  return (0.5 + 0.5 * sum) * lull;
}

/** Uniforms shared by every material that moves in the wind. */
export interface WindUniforms {
  uWindGust: { value: Vector4 };
  uWindFlutter: { value: Vector2 };
  /** 1 = normal sway; smaller for visitors who prefer reduced motion. */
  uWindSway: { value: number };
}

/** Creates the shared uniform objects. */
export function createWindUniforms(): WindUniforms {
  return { uWindGust: { value: new Vector4() }, uWindFlutter: { value: new Vector2() }, uWindSway: { value: 1 } };
}

/** Copies the phases into the shared uniforms. */
export function applyWind(uniforms: WindUniforms, phases: WindPhases): void {
  uniforms.uWindGust.value.set(...phases.gust);
  uniforms.uWindFlutter.value.set(...phases.flutter);
}

/** Prints a number as a GLSL float. */
const f = (n: number): string => n.toFixed(5);

/** Shader twin of `windStrength`: declares the uniforms, WIND_DIR and `windStrength(vec2 p)`. */
export const windGlsl = /* glsl */ `
uniform vec4 uWindGust;
uniform vec2 uWindFlutter;
uniform float uWindSway;
const vec2 WIND_DIR = vec2(${f(WIND_DIRECTION[0])}, ${f(WIND_DIRECTION[1])});
float windStrength(vec2 p) {
  float sum = 0.0;
${GUST_WAVES.map(
  (w, i) => `  sum += ${f(w.weight)} * sin(dot(vec2(${f(w.k[0])}, ${f(w.k[1])}), p) - uWindGust[${i}]);`,
).join('\n')}
  float lull = 1.0 - ${f(LULL_DEPTH)} * (0.5 + 0.5 * sin(uWindGust.w));
  return (0.5 + 0.5 * sum) * lull;
}
`;
