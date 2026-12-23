/** Procedural textures of the diorama itself: the painted ground, fine earth, the cut soil edge and the brass plate. */
import { Vector2, Vector4 } from 'three';
import { PALETTE } from '../../../../scene/look';
import type { SurfaceSpec } from '../../../../scene/textures/bakeSurface';
import { BASE_RADIUS } from '../../layout';
import { PATH_HALF_WIDTH, PATH_POINTS, PLAZA } from './groundPlan';

/** The whole ground seen from above: uv 0..1 covers x and z from -BASE_RADIUS to +BASE_RADIUS. Same plan as groundPlan.ts. */
export const GROUND_PAINT: SurfaceSpec = {
  name: 'galileo-ground',
  width: 2048,
  height: 2048,
  size: [BASE_RADIUS * 2, BASE_RADIUS * 2],
  colors: {
    cGrass: PALETTE.grass, cGrassLight: PALETTE.grassLight, cGrassDark: PALETTE.grassDark,
    cSoil: PALETTE.soil, cSoilLight: PALETTE.soilLight, cSoilDark: PALETTE.soilDark, cDust: PALETTE.dust,
  },
  uniforms: {
    uTower: { value: new Vector4(PLAZA.tower.x, PLAZA.tower.z, PLAZA.tower.radius, 0) },
    uDrop: { value: new Vector4(PLAZA.drop.x, PLAZA.drop.z, PLAZA.drop.radius, 0) },
    uPath: { value: PATH_POINTS.map(([x, z]) => new Vector2(x, z)) },
  },
  glsl: /* glsl */ `
    uniform vec4 uTower, uDrop;
    uniform vec2 uPath[${PATH_POINTS.length}];

    /** Distance to a segment and how far along it. */
    vec2 toSegment(vec2 p, vec2 a, vec2 b) {
      float t = clamp(dot(p - a, b - a) / dot(b - a, b - a), 0.0, 1.0);
      return vec2(length(p - mix(a, b, t)), t);
    }

    Surface surface(vec2 uv) {
      vec2 p = (uv - 0.5) * ${(BASE_RADIUS * 2).toFixed(1)};
      ivec2 free = ivec2(8192); // the ground does not tile
      vec2 q = p + 40.0;
      float broad = fbm(q * 0.55, free, 4);
      float fine = fbm(q * 5.0, free, 4);
      float speck = noise(q * 26.0, free);

      vec2 hull = toSegment(p, uTower.xy, uDrop.xy);
      float plaza = hull.x - mix(uTower.z, uDrop.z, hull.y);
      float path = 99.0;
      for (int i = 1; i < ${PATH_POINTS.length}; i++) path = min(path, toSegment(p, uPath[i - 1], uPath[i]).x);
      path -= ${PATH_HALF_WIDTH.toFixed(3)};

      // Lawn: patches of green, straw and bare earth.
      vec3 lawn = mix(cGrassDark, cGrass, smoothstep(-0.5, 0.45, broad + 0.7 * fine));
      lawn = mix(lawn, cGrassLight, 0.4 * smoothstep(0.1, 0.8, 0.7 * broad + 0.9 * fine));
      lawn = mix(lawn, cSoil, 0.4 * smoothstep(0.35, 0.8, fine - 0.5 * broad));
      lawn *= 0.94 + 0.16 * speck;

      // Trodden earth: pale dust with small stones, darker and damper at the edges.
      vec2 stones = pebbles(q * 9.0, free);
      float pebble = (1.0 - smoothstep(0.16, 0.24, stones.x)) * step(0.72, stones.y);
      vec3 earth = mix(cSoilLight, cDust, 0.62 + 0.7 * broad + 0.35 * fine);
      earth = mix(earth, cSoil, 0.35 * smoothstep(-0.25, 0.1, path));
      earth *= 0.95 + 0.14 * speck;
      earth = mix(earth, cDust * (0.75 + 0.4 * fract(stones.y * 7.0)), pebble * 0.8);

      // Joints between the paving stones: dark sandy earth, with moss here and there.
      vec3 bed = mix(cSoilDark, cSoil, 0.6 + 0.8 * fine);
      bed = mix(bed, cGrassDark, 0.7 * smoothstep(0.1, 0.4, broad + 0.3 * fine));

      float ragged = 0.16 * fine + 0.05 * speck;
      float edge = min(path, plaza - 0.12);
      vec3 color = mix(earth, lawn, smoothstep(-0.02, 0.2, edge + ragged));
      color = mix(color, cSoilDark, 0.3 * (1.0 - smoothstep(0.0, 0.16, abs(edge + ragged - 0.1))));
      color = mix(bed, color, smoothstep(-0.12, 0.08, plaza + 0.5 * ragged));

      Surface s;
      s.color = color;
      s.height = 0.0;
      s.roughness = 0.95;
      return s;
    }`,
};

/** Fine earth: crumbs and small stones, bumps only. Covers 3 x 3 scene units and repeats. */
export const EARTH_BUMPS: SurfaceSpec = {
  name: 'galileo-earth',
  width: 1024,
  height: 1024,
  size: [3, 3],
  glsl: /* glsl */ `
    Surface surface(vec2 uv) {
      vec2 stones = pebbles(uv * 34.0, ivec2(34));
      float size = 0.14 + 0.2 * fract(stones.y * 7.0);
      float round = (1.0 - smoothstep(0.0, size, stones.x)) * step(0.6, stones.y);
      Surface s;
      s.color = vec3(1.0);
      s.height = 0.03 * fbm(uv * 9.0, ivec2(9), 6) + 0.012 * round;
      s.roughness = 1.0;
      return s;
    }`,
};

/** The cut edge: u runs around (one repeat is a third of the way), v goes from the bottom (0) to the grass (1). */
export const SOIL_LAYERS: SurfaceSpec = {
  name: 'galileo-soil-layers',
  width: 2048,
  height: 256,
  size: [22.2, 0.7],
  colors: {
    cSoil: PALETTE.soil, cSoilLight: PALETTE.soilLight, cSoilDark: PALETTE.soilDark, cDust: PALETTE.dust,
    cClay: PALETTE.terracotta, cStone: PALETTE.pavingDark, cRoot: PALETTE.ropeDark,
  },
  glsl: /* glsl */ `
    Surface surface(vec2 uv) {
      vec2 grid = vec2(222.0, 7.0);
      // Layers are not level: they swell and sink a little.
      float wave = 0.09 * fbm(vec2(uv.x * 14.0, 0.5), ivec2(14, 64), 3);
      float v = uv.y + wave;
      float crumb = fbm(uv * vec2(222.0, 7.0), ivec2(222, 7), 4);
      float t = v + 0.05 * crumb;
      vec3 color = mix(cStone * 0.75, cSoilLight, smoothstep(0.10, 0.18, t));
      color = mix(color, mix(cClay, cSoilLight, 0.78), smoothstep(0.30, 0.36, t));
      color = mix(color, cDust * 0.85, smoothstep(0.47, 0.50, t) * (1.0 - smoothstep(0.53, 0.57, t)));
      color = mix(color, cSoil, smoothstep(0.55, 0.62, t));
      color = mix(color, cSoilDark, smoothstep(0.74, 0.86, t));
      color *= 0.92 + 0.35 * crumb;

      // Stones stuck in the lower layers.
      vec2 stones = pebbles(uv * vec2(111.0, 3.5) , ivec2(111, 64));
      float size = 0.2 + 0.16 * fract(stones.y * 11.0);
      float inLayer = step(0.55, stones.y) * (1.0 - smoothstep(0.58, 0.7, v));
      float stone = (1.0 - smoothstep(size - 0.05, size, stones.x)) * inLayer;
      color = mix(color, mix(cStone, cDust, fract(stones.y * 5.0)) * (0.8 + 0.2 * crumb), stone);

      // Thin roots hanging from the grass.
      float root = 1.0 - smoothstep(0.0, 0.10, abs(noise(vec2(uv.x * 260.0 + 0.8 * noise(vec2(uv.x * 90.0, uv.y * 4.0), ivec2(90, 64)), uv.y * 1.5), ivec2(260, 64))));
      root *= smoothstep(0.55 + 0.25 * noise(vec2(uv.x * 70.0, 0.5), ivec2(70, 4)), 0.95, uv.y);
      color = mix(color, cRoot, 0.4 * root);

      Surface s;
      s.color = color;
      s.height = 0.022 * crumb + 0.03 * stone * sqrt(max(0.0, 1.0 - pow(stones.x / size, 2.0))) + 0.004 * root;
      s.roughness = 1.0 - 0.15 * stone;
      return s;
    }`,
};

/** Width and height of the brass plate in scene units. */
export const PLATE_SIZE: readonly [number, number] = [2.3, 0.21];

/**
 * Engraved brass plate without words: a ball that falls, drawn after equal moments. The gaps grow as 1, 3, 5, 7, 9,
 * the rule Galileo found.
 */
export const BRASS_PLATE: SurfaceSpec = {
  name: 'galileo-plate',
  width: 2048,
  height: 192,
  size: PLATE_SIZE,
  colors: { cBrass: PALETTE.brass, cDark: PALETTE.brassDark, cInk: PALETTE.soilDark },
  glsl: /* glsl */ `
    /** Engraved line: 1 in the groove, soft at its edge. */
    float groove(float d, float width) { return 1.0 - smoothstep(width * 0.5, width, abs(d)); }

    Surface surface(vec2 uv) {
      vec2 p = (uv - 0.5) * uSize;
      vec2 halfSize = uSize * 0.5;
      float cut = 0.0;
      // Border line.
      vec2 b = abs(p) - (halfSize - 0.028);
      cut = max(cut, groove(max(b.x, b.y), 0.006));
      // Balls at 0, 1, 4, 9, 16, 25 parts of the way, and a tick under each.
      float start = -0.80;
      float span = 1.60;
      for (int i = 0; i <= 5; i++) {
        float x = start + span * float(i * i) / 25.0;
        float d = length(p - vec2(x, 0.018));
        cut = max(cut, i == 5 ? 1.0 - smoothstep(0.026, 0.029, d) : groove(d - 0.026, 0.006));
        cut = max(cut, groove(p.x - x, 0.005) * step(abs(p.y + 0.049), 0.012));
      }
      cut = max(cut, groove(p.y + 0.049, 0.004) * step(abs(p.x), span * 0.5));
      // Pins at both ends.
      float pin = length(vec2(abs(p.x) - (halfSize.x - 0.085), p.y));
      float dome = sqrt(max(0.0, 1.0 - pow(pin / 0.03, 2.0)));
      float brushed = noise(uv * vec2(30.0, 180.0), ivec2(30, 180));
      float stain = fbm(uv * vec2(22.0, 2.0), ivec2(22, 2), 4);

      Surface s;
      s.color = mix(mix(cBrass, cDark, 0.3 * smoothstep(0.0, 0.7, stain)), cInk, clamp(0.85 * cut + 0.6 * groove(pin - 0.032, 0.006), 0.0, 1.0));
      s.height = -0.004 * cut + 0.018 * dome + 0.0002 * brushed;
      s.roughness = 0.30 + 0.10 * stain + 0.06 * brushed + 0.35 * cut;
      return s;
    }`,
};
