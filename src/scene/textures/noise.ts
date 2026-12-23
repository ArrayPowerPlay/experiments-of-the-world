/**
 * GLSL noise shared by all baked textures. Every function repeats after `period` cells, so textures tile without a seam.
 * Uses whole-number hashing, which gives the same result on every graphics card.
 */
export const NOISE_GLSL = /* glsl */ `
/** Two random numbers 0..1 for a grid cell. */
vec2 hash2(ivec2 cell) {
  uvec2 q = uvec2(cell + 32768) * uvec2(1597334673u, 3812015801u);
  uint n = (q.x ^ q.y) * 1597334673u;
  n = (n ^ (n >> 15)) * 2246822519u;
  n ^= n >> 13;
  uint m = (n * 3266489917u) ^ (n >> 16);
  return vec2(float(n & 0xffffffu), float(m & 0xffffffu)) / 16777215.0;
}

/** Wraps a cell number into 0..period-1. */
ivec2 wrapCell(ivec2 cell, ivec2 period) {
  return ivec2(mod(vec2(cell), vec2(period)) + 0.5);
}

/** Smooth gradient noise, about -1..1. */
float noise(vec2 p, ivec2 period) {
  ivec2 i = ivec2(floor(p));
  vec2 f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float corner[4];
  for (int k = 0; k < 4; k++) {
    ivec2 o = ivec2(k & 1, k >> 1);
    float a = hash2(wrapCell(i + o, period)).x * 6.2831853;
    corner[k] = dot(vec2(cos(a), sin(a)), f - vec2(o));
  }
  return 1.5 * mix(mix(corner[0], corner[1], u.x), mix(corner[2], corner[3], u.x), u.y);
}

/** Several layers of noise, each twice as fine and half as strong; about -1..1. */
float fbm(vec2 p, ivec2 period, int layers) {
  float sum = 0.0;
  float amount = 0.55;
  for (int k = 0; k < layers; k++) {
    sum += amount * noise(p, period);
    p *= 2.0;
    period *= 2;
    amount *= 0.5;
  }
  return sum;
}

/** Cell noise: x = distance to the nearest random point, y = random number of that cell. */
vec2 pebbles(vec2 p, ivec2 period) {
  ivec2 i = ivec2(floor(p));
  vec2 f = fract(p);
  vec2 best = vec2(9.0, 0.0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    ivec2 o = ivec2(x, y);
    vec2 h = hash2(wrapCell(i + o, period));
    float d = length(vec2(o) + 0.15 + 0.7 * h - f);
    if (d < best.x) best = vec2(d, fract(h.x * 57.0 + h.y * 13.0));
  }
  return best;
}
`;
