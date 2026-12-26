/**
 * Procedural GLSL textures for the Moon diorama: painted regolith top, fine cratered micro-bumps,
 * layered basalt cut edge, crinkled gold Kapton foil, and a softly painted blue marble Earth.
 */
import { Vector4 } from 'three';
import type { SurfaceSpec } from '../../../../../scene/textures/bakeSurface';
import { BASE_RADIUS } from '../../../layout';
import { MOON_CRATERS } from './moonPlan';

/** Shared muted lunar colour values (warm-neutral greys, never pure black or white). */
export const MOON_COLORS = {
  regolith: '#96948f',
  regolithLight: '#bab6ae',
  regolithDark: '#696865',
  basalt: '#46474a',
  breccia: '#737270',
  foilGold: '#eab642',
  foilDeep: '#b87d1a',
  foilBright: '#ffe18c',
  skyZenith: '#05070c',
  skyMid: '#0b0f18',
  skyHorizon: '#182030',
  sunColor: '#f4f6fb',
  earthOcean: '#1e466e',
  earthShallow: '#2f6587',
  earthLand: '#4d6a49',
  earthDesert: '#9a8764',
  earthCloud: '#dce3ea',
  earthRim: '#6da5dc',
  beaconAmber: '#ffbe55',
} as const;

const MAX_SHADER_CRATERS = 8;
const craterVecs = MOON_CRATERS.slice(0, MAX_SHADER_CRATERS).map(
  (c) => new Vector4(c.x, c.z, c.radius, 0),
);

/** Painted top regolith map covering the full base square (-BASE_RADIUS..+BASE_RADIUS). */
export const REGOLITH_PAINT: SurfaceSpec = {
  name: 'moon-regolith-paint',
  width: 1024,
  height: 1024,
  size: [BASE_RADIUS * 2, BASE_RADIUS * 2],
  colors: {
    cMid: MOON_COLORS.regolith,
    cLight: MOON_COLORS.regolithLight,
    cDark: MOON_COLORS.regolithDark,
    cBasalt: MOON_COLORS.basalt,
  },
  uniforms: {
    uCraters: { value: craterVecs },
  },
  glsl: /* glsl */ `
    uniform vec4 uCraters[${MAX_SHADER_CRATERS}];

    Surface surface(vec2 uv) {
      vec2 p = (uv - 0.5) * ${(BASE_RADIUS * 2).toFixed(1)};
      ivec2 free = ivec2(8192);
      vec2 q = p + 31.0;
      float broad = fbm(q * 0.42, free, 4);
      float med = fbm(q * 2.1, free, 4);
      float grain = noise(q * 18.0, free);
      float dust = noise(q * 48.0, free);

      // Soft warm-grey lunar soil with darker mare patches and pale highland dust.
      vec3 col = mix(cDark, cMid, smoothstep(-0.35, 0.55, broad + 0.45 * med));
      col = mix(col, cLight, 0.34 * smoothstep(0.15, 0.78, med + 0.4 * broad));
      col *= 0.91 + 0.14 * grain + 0.06 * dust;

      // Subtle brighter ejecta rims and slightly darker bowls matching moonPlan craters.
      for (int i = 0; i < ${MAX_SHADER_CRATERS}; i++) {
        vec4 c = uCraters[i];
        float r = length(p - c.xy) / c.z;
        float bowl = 1.0 - smoothstep(0.1, 0.85, r);
        float rimGlow = exp(-pow((r - 1.04) / 0.28, 2.0));
        col = mix(col, cDark * 0.92, bowl * 0.42);
        col = mix(col, cLight * 1.06, rimGlow * 0.32);
      }

      // Tiny dark pebble flecks.
      vec2 peb = pebbles(q * 6.5, free);
      float isPeb = (1.0 - smoothstep(0.11, 0.2, peb.x)) * step(0.76, peb.y);
      col = mix(col, cBasalt * (0.9 + 0.5 * fract(peb.y * 9.0)), isPeb * 0.55);

      Surface s;
      s.color = col;
      s.height = 0.0;
      s.roughness = 0.96 - 0.08 * isPeb;
      return s;
    }`,
};

/** Fine sandy micro-craters and pebbles, normal-only, repeats across the base. */
export const REGOLITH_BUMPS: SurfaceSpec = {
  name: 'moon-regolith-bumps',
  width: 512,
  height: 512,
  size: [3.2, 3.2],
  glsl: /* glsl */ `
    Surface surface(vec2 uv) {
      float sandy = fbm(uv * 11.0, ivec2(11), 4);
      vec2 pits = pebbles(uv * 9.0, ivec2(9));
      float pitMask = step(0.55, pits.y);
      float r = pits.x;
      float microBowl = -0.014 * (1.0 - smoothstep(0.0, 0.26, r)) * pitMask;
      float microRim = 0.008 * exp(-pow((r - 0.26) / 0.08, 2.0)) * pitMask;
      float grit = 0.005 * noise(uv * 44.0, ivec2(44));
      Surface s;
      s.color = vec3(1.0);
      s.height = 0.024 * sandy + microBowl + microRim + grit;
      s.roughness = 1.0;
      return s;
    }`,
};

/** Cut side wall of the lunar base: dark basalt bedrock, grey breccia, pale regolith top crust. */
export const ROCK_LAYERS: SurfaceSpec = {
  name: 'moon-rock-layers',
  width: 1024,
  height: 192,
  size: [22.2, 0.7],
  colors: {
    cBasalt: MOON_COLORS.basalt,
    cBreccia: MOON_COLORS.breccia,
    cRegolith: MOON_COLORS.regolith,
    cLight: MOON_COLORS.regolithLight,
  },
  glsl: /* glsl */ `
    Surface surface(vec2 uv) {
      float wave = 0.07 * fbm(vec2(uv.x * 12.0, 0.5), ivec2(12, 32), 3);
      float crumb = fbm(uv * vec2(120.0, 6.0), ivec2(120, 6), 4);
      float t = uv.y + wave + 0.04 * crumb;

      vec3 col = mix(cBasalt * 0.85, cBreccia * 0.9, smoothstep(0.22, 0.34, t));
      col = mix(col, cRegolith, smoothstep(0.62, 0.76, t));
      col = mix(col, cLight * 0.95, smoothstep(0.86, 0.95, t));
      col *= 0.88 + 0.28 * crumb;

      // Angular rock inclusions in the lower basalt/breccia band.
      vec2 clast = pebbles(uv * vec2(84.0, 3.0), ivec2(84, 32));
      float hasClast = step(0.58, clast.y) * (1.0 - smoothstep(0.62, 0.78, uv.y));
      float shape = (1.0 - smoothstep(0.18, 0.27, clast.x)) * hasClast;
      col = mix(col, mix(cLight, cBasalt, fract(clast.y * 13.0)) * 0.82, shape * 0.65);

      Surface s;
      s.color = col;
      s.height = 0.02 * crumb + 0.024 * shape;
      s.roughness = 0.94 - 0.1 * shape;
      return s;
    }`,
};

/** Crinkled gold Kapton foil for the lunar lander descent stage and rover thermal pack. */
export const FOIL_SURFACE: SurfaceSpec = {
  name: 'moon-kapton-foil',
  width: 512,
  height: 512,
  size: [1.5, 1.5],
  colors: {
    cGold: MOON_COLORS.foilGold,
    cDeep: MOON_COLORS.foilDeep,
    cBright: MOON_COLORS.foilBright,
  },
  glsl: /* glsl */ `
    Surface surface(vec2 uv) {
      // Bold, multi-directional hand-wrapped foil facets (no horizontal banding).
      vec2 wuv = uv + vec2(0.08 * sin(uv.y * 18.85), 0.08 * cos(uv.x * 18.85));
      vec2 cell1 = pebbles(wuv * 7.0, ivec2(7));
      vec2 cell2 = pebbles(wuv * 15.0 + vec2(0.37, 0.61), ivec2(15));
      vec2 cell3 = pebbles(wuv * 29.0 + vec2(0.73, 0.19), ivec2(29));
      float facet = fract(cell1.y * 13.7 + cell2.y * 7.3 + cell3.y * 3.1);
      float ridge = (1.0 - smoothstep(0.0, 0.16, abs(cell1.x - 0.24))) * 0.55
                  + (1.0 - smoothstep(0.0, 0.14, abs(cell2.x - 0.20))) * 0.30
                  + (1.0 - smoothstep(0.0, 0.12, abs(cell3.x - 0.18))) * 0.15;
      vec3 col = mix(cDeep, cGold, 0.38 + 0.56 * facet);
      col = mix(col, cBright, smoothstep(0.45, 0.92, ridge + 0.22 * facet) * 0.58);
      Surface s;
      s.color = col;
      s.height = 0.065 * (cell1.x * 0.55 + cell2.x * 0.30 + cell3.x * 0.15) + 0.025 * ridge;
      s.roughness = 0.22 + 0.2 * (1.0 - facet) + 0.1 * ridge;
      return s;
    }`,
};

/** Softly painted Earth globe texture: deep blue oceans, muted continents, ice caps and swirling clouds. */
export const EARTH_SURFACE: SurfaceSpec = {
  name: 'moon-earth-globe',
  width: 512,
  height: 256,
  size: [2, 1],
  colors: {
    cOcean: MOON_COLORS.earthOcean,
    cShallow: MOON_COLORS.earthShallow,
    cLand: MOON_COLORS.earthLand,
    cDesert: MOON_COLORS.earthDesert,
    cCloud: MOON_COLORS.earthCloud,
  },
  glsl: /* glsl */ `
    Surface surface(vec2 uv) {
      float lat = abs(uv.y - 0.5) * 2.0;
      float wrapX = sin(uv.x * 6.2831853) * 1.4;
      float wrapZ = cos(uv.x * 6.2831853) * 1.4;
      vec2 p = vec2(wrapX + 3.2, uv.y * 3.8 + wrapZ * 0.35);

      float cont = fbm(p * 1.15, ivec2(64), 4);
      float coast = smoothstep(0.03, 0.11, cont);
      float desert = smoothstep(0.18, 0.55, noise(p * 2.4 + 9.0, ivec2(64))) * (1.0 - smoothstep(0.18, 0.58, lat));

      vec3 ocean = mix(cOcean, cShallow, smoothstep(-0.08, 0.05, cont) * 0.65);
      vec3 land = mix(cLand, cDesert, desert * 0.72);
      vec3 col = mix(ocean, land, coast);

      // Polar ice caps (subtle, blended).
      float ice = smoothstep(0.81, 0.93, lat + 0.06 * cont);
      col = mix(col, cCloud * 0.92, ice * 0.72);

      // Softer, thinner wispy clouds so the blue oceans and landforms stay clear.
      vec2 cp = vec2(wrapX * 1.15 + 7.5 + sin(uv.y * 8.0) * 0.35, uv.y * 4.0 + wrapZ * 0.4);
      float clouds = smoothstep(0.24, 0.62, fbm(cp * 1.5, ivec2(64), 4));
      col = mix(col, cCloud, clouds * 0.34);

      Surface s;
      s.color = col;
      s.height = 0.0;
      s.roughness = mix(0.45, 0.85, max(coast, clouds));
      return s;
    }`,
};
