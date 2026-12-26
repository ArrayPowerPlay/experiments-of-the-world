/**
 * Mars colour palette and GLSL procedural surface specifications for baking on the GPU.
 * Muted dusty rust, ochre, and grey-brown basalt tuned to feel like a sibling to the
 * approved Earth diorama (never glaring orange). Includes a dedicated sedimentary rock
 * texture with irregular bedding and normal map for mesas, outcrops, and stones.
 */
import { BASE_RADIUS, LANE_X } from '../../../layout';
import type { SurfaceSpec } from '../../../../../scene/textures/bakeSurface';

/** Mars colours: dusty, slightly muted, matching the hand-made miniature aesthetic beside Earth. */
export const MARS_PALETTE = {
  /** Sunlit dusty ochre-buff regolith highlights. */
  dustLight: '#c49f80',
  /** Main muted dusty rust-brown Martian soil (subtle terracotta warmth, never glaring orange). */
  dust: '#9f6e50',
  /** Deeper warm umber shadow and wind-trough tone. */
  dustDark: '#6f4c3a',
  /** Exposed warm grey-brown basaltic rock and wind-scoured flats. */
  basalt: '#59473e',
  /** Soft sandy ochre ripple crests and drifted silt. */
  ochre: '#ceb08f',
  /** Muted sedimentary reddish-brown rock tone. */
  shale: '#875a42',
  /** Rock palette for mesas, outcrops, and boulders (soft, slightly deeper than the dust so shapes read crisply). */
  rockLight: '#b99374',
  rockMid: '#8a5f46',
  rockDark: '#5b4032',
  /** Sky gradient: dusty butterscotch-beige horizon to muted warm slate zenith. */
  skyHorizon: '#d8be9f',
  skyLow: '#ccae8f',
  skyMiddle: '#b4967d',
  skyTop: '#8c7a72',
  skySun: '#fff2dc',
  /** Distant haze-softened mesa silhouettes. */
  mesaFar: '#c8a88a',
  mesaMid: '#ae896d',
  mesaNear: '#946f56',
  /** Out-of-focus far Martian plain below the mesas, reaching the table edge. */
  plainLight: '#bf9b7b',
  plainMid: '#967054',
  plainShade: '#4a362a',
  /** Rover colours. */
  roverBody: '#ebe0ce',
  roverTrim: '#5e5854',
  roverFoil: '#c99b4f',
  roverWheel: '#3d3735',
  roverLens: '#23323e',
  roverLamp: '#ffae42',
} as const;

/** Whole Mars diorama surface seen from above: calm dusty flats, readable wind ripples, fine pebbles. */
export const MARS_GROUND_PAINT: SurfaceSpec = {
  name: 'galileo-mars-ground',
  width: 1024,
  height: 1024,
  size: [BASE_RADIUS * 2, BASE_RADIUS * 2],
  colors: {
    cLight: MARS_PALETTE.dustLight,
    cDust: MARS_PALETTE.dust,
    cDark: MARS_PALETTE.dustDark,
    cBasalt: MARS_PALETTE.basalt,
    cOchre: MARS_PALETTE.ochre,
  },
  glsl: /* glsl */ `
    Surface surface(vec2 uv) {
      vec2 p = (uv - 0.5) * ${(BASE_RADIUS * 2).toFixed(1)};
      ivec2 free = ivec2(8192);
      vec2 q = p + 31.0;

      // Calm broad sweeps (avoid busy blotches).
      float broad = fbm(q * 0.16, free, 3);
      float drift = fbm(q * 0.42 + vec2(4.0, -2.0), free, 3);
      float mid = fbm(q * 1.15, free, 3);
      float speck = noise(q * 28.0, free);

      // Readable asymmetric wind-blown sand ripples aligned gently across the plain.
      float warp = 1.35 * drift + 0.35 * mid;
      float ripplePhase = p.x * 3.8 - p.y * 1.55 + warp;
      float rSin = 0.5 + 0.5 * sin(ripplePhase * 2.0);
      float rippleCrest = pow(rSin, 1.7);
      float rippleTrough = pow(1.0 - rSin, 1.5);
      // Soften ripples only right inside the landing lane.
      float laneMid = ${( (LANE_X[0] + LANE_X[1]) * 0.5 ).toFixed(2)};
      float rippleFade = smoothstep(0.65, 2.5, length(p - vec2(laneMid, 0.0)));
      // Stronger ripple patches in breezy areas, calmer on flat dust drifts.
      float rippleMask = rippleFade * (0.42 + 0.58 * smoothstep(-0.35, 0.45, drift));

      // Base dusty rust-ochre plain with calm large transitions.
      vec3 color = mix(cDust, cLight, 0.36 * smoothstep(-0.25, 0.65, broad));
      color = mix(color, cDark, 0.20 * smoothstep(0.05, 0.72, -broad * 0.7 + 0.35 * drift));

      // Subtle warm ochre crests and shaded umber troughs of wind ripples.
      color = mix(color, cOchre, 0.19 * rippleCrest * rippleMask);
      color = mix(color, cDark, 0.14 * rippleTrough * rippleMask);

      // Soft, muted basaltic dust-free drifts (never sharp dark blotches).
      float basaltDrift = smoothstep(0.26, 0.78, -broad * 0.65 + 0.4 * drift);
      color = mix(color, cBasalt, 0.26 * basaltDrift * (0.45 + 0.55 * smoothstep(0.2, 0.8, mid + 0.5)));

      // Shallow crater floor darkening at (6.6, -3.2) and soft ochre dust on the rim.
      float cd = length(p - vec2(6.6, -3.2));
      float craterBowl = 1.0 - smoothstep(0.65, 1.45, cd);
      float craterRim = exp(-pow((cd - 1.55) / 0.45, 2.0));
      color = mix(color, cDark, 0.24 * craterBowl);
      color = mix(color, cOchre, 0.22 * craterRim);

      // Crisp scattered small pebbles in varied muted basalt and dusty buff tones.
      vec2 stonesA = pebbles(q * 7.5, free);
      float pebA = (1.0 - smoothstep(0.11, 0.21, stonesA.x)) * step(0.66, stonesA.y);
      vec3 pebColA = mix(cBasalt, cLight, fract(stonesA.y * 7.3));
      color = mix(color, pebColA * 0.88, pebA * 0.72);

      vec2 stonesB = pebbles(q * 15.0 + 9.2, free);
      float pebB = (1.0 - smoothstep(0.12, 0.22, stonesB.x)) * step(0.74, stonesB.y);
      vec3 pebColB = mix(cDark, cOchre, fract(stonesB.y * 5.1));
      color = mix(color, pebColB * 0.9, pebB * 0.55);

      // Very gentle compacted dust pads marking the two drop spots (x = 1.4 and 2.6, z = 0).
      float d0 = length(p - vec2(${LANE_X[0].toFixed(2)}, 0.0));
      float d1 = length(p - vec2(${LANE_X[1].toFixed(2)}, 0.0));
      float pad = max(1.0 - smoothstep(0.28, 0.52, d0), 1.0 - smoothstep(0.28, 0.52, d1));
      float ring = max(
        exp(-pow((d0 - 0.45) / 0.07, 2.0)),
        exp(-pow((d1 - 0.45) / 0.07, 2.0))
      );
      color = mix(color, cOchre, 0.16 * pad);
      color = mix(color, cDark, 0.14 * ring);

      // Subtle mineral grain so large areas feel dusty up close.
      color *= 0.96 + 0.08 * speck;

      Surface s;
      s.color = color;
      s.height = 0.0;
      s.roughness = 0.95;
      return s;
    }`,
};

/** Repeating wind-ripple, fine dust grit, and small pebble bump map. */
export const MARS_BUMPS: SurfaceSpec = {
  name: 'galileo-mars-bumps',
  width: 512,
  height: 512,
  size: [3.6, 3.6],
  glsl: /* glsl */ `
    Surface surface(vec2 uv) {
      float warp = 1.2 * fbm(uv * 3.0, ivec2(3), 3);
      float rSin = 0.5 + 0.5 * sin((uv.x * 18.8495 - uv.y * 6.28318) + warp);
      float ripple = pow(rSin, 1.5);
      vec2 stones = pebbles(uv * 24.0, ivec2(24));
      float size = 0.10 + 0.16 * fract(stones.y * 7.0);
      float peb = (1.0 - smoothstep(0.0, size, stones.x)) * step(0.60, stones.y);
      float grit = fbm(uv * 16.0, ivec2(16), 4);
      Surface s;
      s.color = vec3(1.0);
      s.height = 0.014 * grit + 0.022 * ripple + 0.016 * peb;
      s.roughness = 1.0;
      return s;
    }`,
};

/**
 * Tileable fine sedimentary rock texture with normal and roughness maps for mesas, outcrops, and stones.
 * Horizontal bedding mixes a few thick solid bands with many thin hairline laminations and mineral grit.
 */
export const MARS_ROCK_SURFACE: SurfaceSpec = {
  name: 'galileo-mars-rock',
  width: 512,
  height: 512,
  size: [2.4, 2.4],
  colors: {
    cLight: MARS_PALETTE.rockLight,
    cMid: MARS_PALETTE.rockMid,
    cDark: MARS_PALETTE.rockDark,
    cDust: MARS_PALETTE.dustLight,
  },
  glsl: /* glsl */ `
    Surface surface(vec2 uv) {
      float grit = fbm(uv * vec2(32.0, 24.0), ivec2(32, 24), 4);
      float micro = noise(uv * vec2(96.0, 64.0), ivec2(96, 64));
      // Slight wavy dip along sedimentary layers.
      float warp = 0.035 * fbm(vec2(uv.x * 4.0, uv.y * 2.0), ivec2(4, 2), 3);
      float y = uv.y + warp;

      // Irregular bedding: combine slow thick beds with fine thin laminations.
      float thickBed = 0.5 + 0.5 * sin(y * 12.56637 + 0.8 * noise(vec2(0.5, y * 5.0), ivec2(4, 5)));
      float medBed = 0.5 + 0.5 * sin(y * 37.69911 + 1.2 * grit * 0.25);
      float thinBed = 0.5 + 0.5 * sin(y * 100.53096 + 0.4 * micro);
      float seam = pow(1.0 - medBed, 5.0) * 0.55 + pow(1.0 - thinBed, 6.0) * 0.45;

      // Subtle soft mineral seams instead of harsh ink-like lines.
      float crackNoise = abs(fbm(uv * vec2(14.0, 4.0), ivec2(14, 4), 3));
      float crack = 1.0 - smoothstep(0.0, 0.055, crackNoise);

      // Soft muted sedimentary tone around neutral-warm grey so vertex colours carry the big strata.
      vec3 color = mix(vec3(0.88, 0.84, 0.81), vec3(1.03, 0.99, 0.95), 0.35 * thickBed + 0.25 * medBed + 0.4 * (0.5 + 0.5 * grit));
      color = mix(color, vec3(0.70, 0.62, 0.58), 0.30 * seam);
      color = mix(color, vec3(0.64, 0.58, 0.54), 0.14 * crack);
      // Fine dusty sandstone grain.
      color *= 0.95 + 0.10 * micro;

      float h = 0.020 * thickBed + 0.011 * medBed + 0.018 * grit - 0.019 * seam - 0.008 * crack;

      Surface s;
      s.color = color;
      s.height = h;
      s.roughness = clamp(0.88 + 0.08 * seam + 0.06 * micro, 0.78, 0.98);
      return s;
    }`,
};

/** Cut geological edge around the round base: muted layered Martian basalt, shale, silt, and dusty topsoil. */
export const MARS_EDGE_LAYERS: SurfaceSpec = {
  name: 'galileo-mars-edge',
  width: 1024,
  height: 256,
  size: [22.2, 0.7],
  colors: {
    cBasalt: MARS_PALETTE.basalt,
    cDark: MARS_PALETTE.dustDark,
    cShale: MARS_PALETTE.shale,
    cDust: MARS_PALETTE.dust,
    cOchre: MARS_PALETTE.ochre,
  },
  glsl: /* glsl */ `
    Surface surface(vec2 uv) {
      float wave = 0.065 * fbm(vec2(uv.x * 10.0, 0.5), ivec2(10, 64), 3);
      float v = uv.y + wave;
      float grain = fbm(uv * vec2(180.0, 14.0), ivec2(180, 14), 4);
      float strata = sin(v * 44.0 + 0.7 * grain) * 0.5 + 0.5;
      float t = v + 0.035 * grain;

      vec3 color = mix(cBasalt, cDark, smoothstep(0.14, 0.28, t));
      color = mix(color, cShale, smoothstep(0.32, 0.46, t));
      color = mix(color, mix(cOchre, cDust, 0.38), smoothstep(0.50, 0.55, t) * (1.0 - smoothstep(0.60, 0.66, t)));
      color = mix(color, cDust, smoothstep(0.66, 0.78, t));
      color = mix(color, cDark, smoothstep(0.84, 0.95, t));
      color *= 0.90 + 0.18 * strata * (0.6 + 0.4 * grain);

      Surface s;
      s.color = color;
      s.height = 0.024 * grain + 0.012 * strata;
      s.roughness = 0.93;
      return s;
    }`,
};
