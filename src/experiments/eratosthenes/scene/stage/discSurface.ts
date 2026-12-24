/**
 * The cut through the whole Earth as a picture: the same layers as on the cut of the slab in front, bent into rings, so that the
 * disc is recognised as the same Earth. Below them granite. Thickness of the layers is not to scale (they would be invisible).
 * Around the outside land, sea and ice follow each other roughly as on the real circle through Egypt and both poles.
 */
import { PALETTE } from '../../../../scene/look';
import type { SurfaceSpec } from '../../../../scene/textures/bakeSurface';
import { BACK_STAGE } from '../../layout';

const R = BACK_STAGE.discRadius;
/** All layers together, scene units. */
export const CRUST = 0.62;

/** What lies on the ground, from this many degrees north of Syene on. Alexandria (up to 10.1) and the third city (36) are on land. */
const GROUND_FROM: readonly (readonly [number, 'land' | 'sea' | 'ice'])[] = [
  [0, 'land'], [10.8, 'sea'], [15, 'land'], [17.5, 'sea'], [22, 'land'], [45, 'sea'], [54, 'ice'], [77, 'sea'], [85, 'land'], [95, 'sea'],
  [231, 'ice'], [269, 'sea'], [306, 'land'],
];

/** Ground at a turn of so many degrees north of Syene. */
export function groundAt(deg: number): 'land' | 'sea' | 'ice' {
  const turn = ((deg % 360) + 360) % 360;
  return GROUND_FROM.reduce<'land' | 'sea' | 'ice'>((found, [from, kind]) => (turn >= from ? kind : found), 'land');
}

/** The same table as GLSL, mixed into the vec2 `name`: x = sea, y = ice; `half` is half the width of a shore in degrees. */
const groundGlsl = (name: string, half: number): string => GROUND_FROM.map(([from, kind]) => `${name} = mix(${name}, vec2(${kind === 'sea' ? '1.0, 0.0' : kind === 'ice' ? '0.0, 1.0' : '0.0, 0.0'}), smoothstep(${(from - half).toFixed(2)}, ${(from + half).toFixed(2)}, deg));`).join('\n        ');

/** Square picture around the disc. */
export const EARTH_CUT: SurfaceSpec = {
  name: 'era-earth-cut',
  width: 1024,
  height: 1024,
  size: [2 * R, 2 * R],
  colors: {
    cSand: PALETTE.sand, cLight: PALETTE.sandLight, cDark: PALETTE.sandDark, cLime: PALETTE.paving, cLimeDark: PALETTE.pavingDark,
    cRust: PALETTE.sandstone, cRed: PALETTE.sandstoneRed, cClay: PALETTE.soil, cGranite: PALETTE.granite, cGraniteDark: PALETTE.graniteDark,
    cSea: '#3f8fa0', cSeaDark: PALETTE.nileDark, cIce: '#eef0ea',
  },
  glsl: /* glsl */ `
    Surface surface(vec2 uv) {
      vec2 p = (uv - 0.5) * ${(2 * R).toFixed(3)};
      ivec2 free = ivec2(8192);
      vec2 q = p + 40.0;
      float turn = atan(p.x, p.y) / 6.2831853 + 0.5;
      float crumb = fbm(q * 9.0, free, 4);
      float deg = fract(atan(-p.x, p.y) / 6.2831853 + 1.0) * 360.0;
      vec2 g = vec2(0.0);
        ${groundGlsl('g', 0.17)}
      // The bed of a sea sinks slowly from the shore.
      vec2 bed = vec2(0.0);
        ${groundGlsl('bed', 1.6)}
      float deep = 0.012 + 0.083 * bed.x;
      float d = ${R.toFixed(3)} - length(p) + 0.012 * noise(q * 2.2, free) + 0.006 * crumb;
      float lines = noise(vec2(turn * 24.0, d * 90.0 + 30.0), ivec2(24, 4096));
      vec3 color; float height = 0.0;
      if (d < 0.095) {
        color = mix(cSand, cLight, 0.5 + 0.6 * lines);
        color = mix(color, mix(cSea, cSeaDark, smoothstep(0.02, 0.095, d)), g.x * (1.0 - smoothstep(deep - 0.012, deep, d)));
        color = mix(color, cIce, g.y * (1.0 - smoothstep(0.055, 0.07, d)));
      } else if (d < 0.26) {
        float bed = floor((d - 0.095) / 0.055);
        float cell = turn * 74.0 + hash2(ivec2(int(bed), 5)).x;
        float side = abs(fract(cell) - 0.5) * 2.0;
        float edge = abs(fract((d - 0.095) / 0.055) - 0.5) * 2.0;
        float joint = max(smoothstep(0.80, 0.96, edge), smoothstep(0.93, 0.985, side));
        float tone = hash2(ivec2(int(mod(floor(cell), 74.0)), int(bed) + 9)).x;
        color = mix(mix(cLime, cLight, 0.1 + 0.6 * tone), cLimeDark * 0.8, 0.75 * joint);
        height = -0.008 * joint;
      } else if (d < 0.42) {
        color = mix(cRed, cRust, 0.6 + 0.5 * lines);
        color = mix(color, cSand, 0.25 * smoothstep(0.1, 0.7, lines));
        height = 0.004;
      } else if (d < 0.465) {
        color = mix(cClay, cRed, 0.18 + 0.3 * lines);
      } else if (d < 0.62) {
        color = mix(cDark, cSand, 0.55 + 0.25 * crumb);
        vec2 stones = pebbles(q * 17.0, free);
        float inside = (1.0 - smoothstep(0.26, 0.34, stones.x)) * step(0.35, stones.y);
        color = mix(color, mix(cGraniteDark, cLime, fract(stones.y * 5.0)), inside);
        height = 0.008 * inside;
      } else {
        vec2 crystal = pebbles(q * 26.0, free);
        color = mix(cGranite, cGraniteDark, 0.15 + 0.3 * crumb + 0.3 * step(0.75, crystal.y));
        color = mix(color, cLight, 0.3 * step(crystal.y, 0.14));
        // Darker towards the middle: depth.
        color *= mix(0.62, 1.0, smoothstep(0.3, 2.1, length(p)));
        float joint = abs(fbm(q * 1.1, free, 3));
        color *= 0.8 + 0.2 * smoothstep(0.0, 0.03, joint);
      }
      // The slab in front stands in the sun; this cut only sees the sky, so its colours are painted fuller.
      color = pow(color, vec3(1.0, 1.06, 1.16)) * (1.22 + 0.12 * crumb);
      Surface s;
      s.color = color; s.height = height + 0.004 * crumb; s.roughness = 0.94;
      return s;
    }`,
};
