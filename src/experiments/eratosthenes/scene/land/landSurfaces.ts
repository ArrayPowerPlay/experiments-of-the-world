/** Procedural surfaces of the Egyptian ground: painted sand with road and river banks, wind ripples, the cut rock, mud brick. */
import { PALETTE } from '../../../../scene/look';
import type { SurfaceSpec } from '../../../../scene/textures/bakeSurface';
import { SLAB } from '../../layout';
import { RIVER, ROAD, STRATA_SIZE } from './earthShape';

/** Prints a number as GLSL float. */
const f = (value: number): string => value.toFixed(4);
const WIDTH = SLAB.xMax - SLAB.xMin;
const DEPTH = SLAB.zMax - SLAB.zMin;

/** The slab seen from above: uv.x from left to right, uv.y from the back to the front. */
export const SAND_PAINT: SurfaceSpec = {
  name: 'era-sand',
  width: 2048,
  height: 1024,
  size: [WIDTH, DEPTH],
  colors: {
    cSand: PALETTE.sand, cLight: PALETTE.sandLight, cDark: PALETTE.sandDark, cMud: PALETTE.soil, cWet: PALETTE.soilDark,
    cGreen: PALETTE.papyrus, cDeep: PALETTE.palmDark, cDust: PALETTE.dust,
  },
  glsl: /* glsl */ `
    /** Same bends as riverZ in earthShape.ts. */
    float riverZ(float x) { return ${f(RIVER.z)} + 0.075 * sin(x * 0.55 + 0.8) + 0.03 * sin(x * 1.31); }

    Surface surface(vec2 uv) {
      vec2 p = vec2(${f(SLAB.xMin)} + uv.x * ${f(WIDTH)}, ${f(SLAB.zMin)} + uv.y * ${f(DEPTH)});
      ivec2 free = ivec2(8192); // the ground does not tile
      vec2 q = p + 60.0;
      float broad = fbm(q * 0.6, free, 4);
      float fine = fbm(q * 5.0, free, 4);
      float speck = noise(q * 38.0, free);

      vec3 color = mix(cSand, cLight, smoothstep(-0.35, 0.5, broad + 0.35 * fine));
      color = mix(color, cDark, 0.45 * smoothstep(0.1, 0.75, fine - 0.6 * broad));
      color *= 0.95 + 0.13 * speck;
      // Low dunes: every ridge has a long pale side and a short shaded one, and dies away again.
      float dune = fract(p.x * 0.85 + p.y * 0.42 + 0.55 * broad + 0.10 * fine);
      float open = smoothstep(-0.25, 0.2, noise(q * vec2(0.55, 0.9), free)) * smoothstep(${f(RIVER.z + 0.7)}, ${f(RIVER.z + 1.2)}, p.y);
      color = mix(color, cLight * 1.04, 0.55 * open * smoothstep(0.35, 0.85, dune) * (1.0 - smoothstep(0.85, 0.88, dune)));
      color = mix(color, cDark, 0.42 * open * (smoothstep(0.86, 0.9, dune) + (1.0 - smoothstep(0.0, 0.16, dune)) * step(dune, 0.5)));
      // Small stones.
      vec2 stones = pebbles(q * 8.0, free);
      float stone = (1.0 - smoothstep(0.10, 0.17, stones.x)) * step(0.86, stones.y);
      color = mix(color, cDark * (0.75 + 0.5 * fract(stones.y * 9.0)), 0.7 * stone);

      // The road between the cities: trodden pale dust with two worn tracks and darker borders.
      float road = abs(p.y - ${f(ROAD.z)} - 0.03 * sin(p.x * 0.9) - 0.05 * fine);
      float onRoad = 1.0 - smoothstep(${f(ROAD.halfWidth * 0.8)}, ${f(ROAD.halfWidth * 1.25)}, road);
      color = mix(color, mix(cLight, cDust, 0.35) * (0.98 + 0.1 * speck), 0.75 * onRoad);
      color = mix(color, cDark, 0.35 * onRoad * smoothstep(0.035, 0.0, abs(road - 0.065)));
      color = mix(color, cDark, 0.3 * smoothstep(0.05, 0.0, abs(road - ${f(ROAD.halfWidth * 1.15)})));

      // Black earth and small green fields on both banks; the desert begins abruptly.
      float bank = abs(p.y - riverZ(p.x)) - ${f(RIVER.halfWidth)};
      float plot = 0.5 + 0.5 * sin(floor(p.x * 1.9) * 12.9);
      float green = 1.0 - smoothstep(0.22, 0.3, bank + 0.10 * broad + 0.07 * fine);
      vec3 field = mix(cGreen, cDeep, 0.25 + 0.4 * plot + 0.4 * fine);
      field *= 0.9 + 0.16 * sin(p.y * 70.0 + 0.6 * fine);
      float ditch = smoothstep(0.05, 0.0, abs(fract(p.x * 1.9) - 0.5) - 0.46);
      color = mix(color, mix(cMud, field, 0.82 * ditch), green);
      color = mix(color, cWet, 0.8 * (1.0 - smoothstep(-0.02, 0.1, bank + 0.04 * fine)));

      Surface s;
      s.color = color;
      s.height = 0.0;
      s.roughness = 0.95;
      return s;
    }`,
};

/** Ripples the wind has left in the sand, grains and small stones: bumps only. Covers 4 x 4 units and repeats. */
export const SAND_BUMPS: SurfaceSpec = {
  name: 'era-sand-bumps',
  width: 1024,
  height: 1024,
  size: [4, 4],
  glsl: /* glsl */ `
    Surface surface(vec2 uv) {
      float bend = fbm(uv * 4.0, ivec2(4), 3);
      float where = smoothstep(-0.1, 0.4, fbm(uv * 3.0 + 0.4, ivec2(3), 2));
      float ripple = pow(0.5 + 0.5 * sin(6.2831853 * (uv.x * 26.0 + bend * 2.6 + uv.y * 3.0)), 1.6);
      vec2 stones = pebbles(uv * 40.0, ivec2(40));
      float round = (1.0 - smoothstep(0.0, 0.16, stones.x)) * step(0.8, stones.y);
      Surface s;
      s.color = vec3(1.0);
      s.height = 0.010 * ripple * where + 0.02 * fbm(uv * 14.0, ivec2(14), 5) + 0.010 * round;
      s.roughness = 1.0;
      return s;
    }`,
};

/**
 * The rock below the sand, as the clean cut shows it. uv.x runs along the ground and repeats; uv.y is 1 at the surface.
 * From above: loose sand, pale limestone in blocks, red sandstone with slanting beds, a dark band of clay, buff gravel, granite.
 */
export const STRATA: SurfaceSpec = {
  name: 'era-strata',
  width: 2048,
  height: 1024,
  size: STRATA_SIZE,
  colors: {
    cSand: PALETTE.sand, cLight: PALETTE.sandLight, cDark: PALETTE.sandDark, cLime: PALETTE.paving, cLimeDark: PALETTE.pavingDark,
    cRust: PALETTE.sandstone, cRed: PALETTE.sandstoneRed, cClay: PALETTE.soil, cGranite: PALETTE.granite, cGraniteDark: PALETTE.graniteDark,
  },
  glsl: /* glsl */ `
    Surface surface(vec2 uv) {
      vec2 size = uSize;
      float depth = (1.0 - uv.y) * size.y;
      ivec2 wide = ivec2(12, 4096);
      vec2 p = vec2(uv.x * 12.0, uv.y * size.y + 20.0);
      // Beds swell and sink a little, each in its own way.
      float swell = 0.10 * fbm(vec2(p.x, 0.3 + floor(depth * 1.6) * 7.0), wide, 3);
      float crumb = fbm(p * 9.0, ivec2(108, 36864), 4);
      float d = depth + swell + 0.012 * crumb;
      float grain = noise(p * 60.0, ivec2(720, 245760));
      // Thin lines parallel to the surface, stronger and weaker.
      float lines = noise(vec2(uv.x * 9.0, d * 34.0 + 30.0), ivec2(9, 4096));

      vec3 color;
      float height = 0.0;
      if (d < 0.30) {
        color = mix(cSand, cLight, 0.5 + 0.6 * lines);
        color = mix(color, cDark, 0.55 * smoothstep(0.17, 0.30, d));
        height = -0.03 + 0.008 * lines;
      } else if (d < 1.02) {
        // Limestone: natural beds of uneven thickness, with a crack here and there that crosses only one bed.
        float s0 = (d - 0.30) / 0.72;
        float bent = s0 * 4.0 + 0.45 * sin(s0 * 7.0);
        float bed = floor(bent);
        float inBed = fract(bent);
        float cell = uv.x * 14.0 + hash2(ivec2(int(bed), 5)).x + 0.16 * noise(vec2(uv.x * 50.0, d * 5.0), ivec2(50, 4096)) + 0.10 * (inBed - 0.5);
        vec2 luck = hash2(ivec2(int(mod(floor(cell + 0.5), 14.0)), int(bed) + 40));
        float seam = min(inBed, 1.0 - inBed) * 0.17;
        float side = abs(fract(cell + 0.5) - 0.5) * 0.86 + 9.0 * step(0.45, luck.x);
        float open = smoothstep(0.0, 0.016, min(seam * (0.9 + 0.5 * crumb), side));
        float tone = hash2(ivec2(int(bed), 77)).y;
        color = mix(cLime, cLight, 0.1 + 0.6 * tone + 0.25 * lines) * (0.96 + 0.10 * lines);
        color = mix(cLimeDark * 0.8, color, 0.25 + 0.75 * open);
        height = 0.018 * smoothstep(0.0, 0.035, min(seam, side)) + 0.012 * tone;
      } else if (d < 1.86) {
        // Red sandstone: old dunes, their slanting beds cut off by the next ones.
        float set = floor((d - 1.02) / 0.28);
        float slant = sin(6.2831853 * (uv.x * 30.0 * (mod(set, 2.0) < 0.5 ? 1.0 : -1.0) + fract((d - 1.02) / 0.28) * 1.4 + set * 0.37 + 0.6 * noise(vec2(uv.x * 14.0, set), ivec2(14, 4096))));
        color = mix(cRed, cRust, 0.62 + 0.16 * slant + 0.3 * lines);
        color = mix(color, cSand, 0.22 + 0.3 * smoothstep(0.1, 0.7, lines));
        float ledge = fract((d - 1.02) / 0.28);
        color *= 1.0 - 0.2 * smoothstep(0.88, 1.0, ledge) - 0.1 * smoothstep(0.1, 0.0, ledge);
        height = 0.012 + 0.0025 * slant + 0.016 * (1.0 - smoothstep(0.75, 1.0, ledge));
      } else if (d < 2.02) {
        color = mix(cClay, cRed, 0.18 + 0.3 * lines);
        height = -0.02 + 0.006 * lines;
      } else if (d < 2.72) {
        // Gravel of an older river.
        color = mix(cDark, cSand, 0.55 + 0.45 * lines + 0.25 * crumb);
        vec2 stones = pebbles(vec2(uv.x * 72.0, d * 8.5), ivec2(72, 4096));
        float r = 0.22 + 0.24 * fract(stones.y * 11.0);
        float inside = (1.0 - smoothstep(r - 0.07, r, stones.x)) * step(0.35, stones.y);
        vec3 stone = mix(mix(cGraniteDark, cLime, fract(stones.y * 5.0)), cRust, 0.35 * fract(stones.y * 23.0));
        color = mix(color * (1.0 - 0.3 * smoothstep(r + 0.12, r, stones.x) * step(0.35, stones.y)), stone * (0.95 + 0.14 * crumb), inside);
        height = 0.035 * inside * sqrt(max(0.0, 1.0 - pow(stones.x / r, 2.0)));
      } else {
        // Granite, the stone that comes to the surface at Syene.
        vec2 crystal = pebbles(vec2(uv.x * 300.0, depth * 25.0), ivec2(300, 4096));
        color = mix(cGranite, cGraniteDark, 0.12 + 0.25 * crumb + 0.3 * step(0.75, crystal.y));
        color = mix(color, cLight, 0.35 * step(crystal.y, 0.16));
        float joint = abs(fbm(vec2(uv.x * 10.0, depth * 0.9 + 9.0), ivec2(10, 4096), 3));
        color *= 0.74 + 0.26 * smoothstep(0.0, 0.03, joint);
        height = 0.012 * smoothstep(0.0, 0.05, joint) + 0.004 * crumb;
      }
      color *= 0.95 + 0.14 * crumb + 0.07 * grain;
      Surface s;
      s.color = color;
      s.height = height + 0.009 * crumb;
      s.roughness = 0.94;
      return s;
    }`,
};

/** Sun-dried brick under a worn coat of mud, in near-white tones: multiply it with the wall's own colour. Covers 2 x 2 units and repeats. */
export const MUD_BRICK: SurfaceSpec = {
  name: 'era-mud-brick',
  width: 1024,
  height: 1024,
  size: [2, 2],
  glsl: /* glsl */ `
    Surface surface(vec2 uv) {
      float row = uv.y * 30.0;
      float cell = uv.x * 14.0 + 0.5 * mod(floor(row), 2.0);
      vec2 in_ = vec2(fract(cell), fract(row));
      float tone = hash2(ivec2(int(mod(floor(cell), 14.0)), int(floor(row)))).x;
      float joint = min(min(in_.x, 1.0 - in_.x) * 0.143, min(in_.y, 1.0 - in_.y) * 0.067);
      float open = 1.0 - smoothstep(0.003, 0.010, joint);
      float cloud = fbm(uv * 6.0, ivec2(6), 5);
      float grain = fbm(uv * 90.0, ivec2(90), 2);
      // Where the coat has fallen off the bricks show.
      float bare = smoothstep(0.0, 0.3, cloud);
      float straw = smoothstep(0.45, 0.8, noise(uv * vec2(190.0, 60.0), ivec2(190, 60)));
      Surface s;
      float value = 0.9 + 0.12 * cloud + 0.1 * grain + 0.10 * straw + bare * (0.12 * (tone - 0.6) - 0.26 * open);
      s.color = clamp(value * vec3(1.0, 0.985, 0.96), 0.0, 1.0);
      s.height = 0.008 * cloud + 0.003 * grain - bare * 0.008 * open;
      s.roughness = 0.95;
      return s;
    }`,
};
