/** Procedural surfaces that any scene can use: polished wood and natural stone. Baked by `bakeSurface`. */
import { PALETTE } from '../look';
import type { SurfaceSpec } from './bakeSurface';

/**
 * Polished walnut, grain along u. Covers 22 x 8 scene units and repeats without a seam, so give each plank its own offset.
 */
export const WALNUT: SurfaceSpec = {
  name: 'walnut',
  width: 2048,
  height: 1024,
  size: [22, 8],
  colors: { cLight: PALETTE.walnutLight, cBase: PALETTE.walnut, cDark: PALETTE.walnutDark },
  glsl: /* glsl */ `
    Surface surface(vec2 uv) {
      // Growth rings: straight lines bent by slow noise, which makes the long arches of flat-sawn boards.
      float bend = fbm(uv * vec2(2.0, 5.0), ivec2(2, 5), 3);
      float wobble = noise(uv * vec2(24.0, 40.0), ivec2(24, 40));
      float rings = uv.y * 34.0 + bend * 7.0 + wobble * 0.16;
      float phase = fract(rings);
      // Early wood darkens slowly into late wood, then starts again sharply.
      float late = smoothstep(0.1, 0.86, phase) * (1.0 - smoothstep(0.9, 1.0, phase));
      float strength = 0.55 + 0.45 * noise(uv * vec2(5.0, 18.0), ivec2(5, 18));
      float fibre = fbm(uv * vec2(60.0, 420.0), ivec2(60, 420), 2);
      // Pores: short dark dashes along the grain, mostly in the late wood.
      float pore = smoothstep(0.42, 0.75, noise(uv * vec2(150.0, 512.0), ivec2(150, 512))) * (0.35 + 0.65 * late);
      float tint = noise(uv * vec2(3.0, 6.0), ivec2(3, 6));

      Surface s;
      vec3 color = mix(cBase, cLight, 0.42 + 0.4 * tint + 0.4 * fibre);
      color = mix(color, cDark, clamp(late * strength * 0.42 + pore * 0.38, 0.0, 0.85));
      s.color = color;
      s.height = -0.004 * pore - 0.0015 * late + 0.0012 * fibre;
      s.roughness = 0.44 + 0.10 * late + 0.22 * pore + 0.07 * bend + 0.05 * fibre;
      return s;
    }`,
};

/**
 * Weathered limestone or marble in near-white tones: multiply it with the stone's own colour. Covers 4 x 4 scene units and repeats.
 */
export const LIMESTONE: SurfaceSpec = {
  name: 'limestone',
  width: 1024,
  height: 1024,
  size: [4, 4],
  glsl: /* glsl */ `
    Surface surface(vec2 uv) {
      float cloud = fbm(uv * 5.0, ivec2(5), 5);
      float grain = fbm(uv * 110.0, ivec2(110), 2);
      float vein = 1.0 - smoothstep(0.0, 0.035, abs(fbm(uv * 4.0 + 0.5, ivec2(4), 4) + 0.06));
      // Small worn holes, irregular and in clusters.
      vec2 bent = uv * 70.0 + 0.5 * vec2(noise(uv * 160.0, ivec2(160)), noise(uv * 160.0 + 0.37, ivec2(160)));
      vec2 pit = pebbles(bent, ivec2(70));
      float cluster = smoothstep(0.05, 0.45, fbm(uv * 9.0 + 0.2, ivec2(9), 2));
      float pits = (1.0 - smoothstep(0.03, 0.22 * fract(pit.y * 9.0) + 0.05, pit.x)) * step(0.5, pit.y) * cluster;
      float dent = smoothstep(0.15, 0.6, fbm(uv * 22.0, ivec2(22), 3));
      Surface s;
      float value = 0.88 + 0.16 * cloud + 0.12 * grain - 0.07 * vein - 0.25 * pits - 0.05 * dent;
      s.color = clamp(value * mix(vec3(1.0, 0.97, 0.92), vec3(0.97, 0.99, 1.0), 0.5 + cloud), 0.0, 1.0);
      s.height = 0.008 * cloud + 0.0024 * grain - 0.004 * pits - 0.006 * dent - 0.001 * vein;
      s.roughness = 0.84 + 0.12 * cloud + 0.08 * grain;
      return s;
    }`,
};
