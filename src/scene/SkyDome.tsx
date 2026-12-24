/**
 * The painted surroundings: late-afternoon sky over hazy Tuscan hills and an out-of-focus garden, or over the desert of Egypt.
 * Everything is slightly soft, as behind a model photographed from close by. Drawn first, always behind all else, and
 * centred on the camera, so it has no size and no edge. Computed per pixel: no texture, no visible steps.
 */
import { useMemo, useEffect } from 'react';
import { BackSide, Color, ShaderMaterial, Vector3 } from 'three';
import { DESERT_LAND, LIGHT, SKY, type LandColors } from './look';

const VERTEX = /* glsl */ `
varying vec3 vDirection;
void main() {
  vDirection = position;
  // Rotation only: the dome moves with the camera. z = w puts it at the far limit.
  gl_Position = (projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0)).xyww;
}
`;

/** Uniforms shared by every kind of land. */
const HEAD = /* glsl */ `
varying vec3 vDirection;
uniform vec3 uHorizon, uLow, uMiddle, uTop, uSunGlow, uSun, uBounce;
uniform vec3 uHills[4];
uniform vec3 uFieldLight, uField, uFieldShade, uTree;
uniform float uBrightness, uReflectionOnly;

`;

/** Start of the picture: direction and sky. */
const SKY_PART = /* glsl */ `void main() {
  vec3 direction = normalize(vDirection);
  float up = direction.y;
  float angle = atan(direction.z, direction.x);

  vec3 sky = mix(uHorizon, uLow, smoothstep(0.0, 0.13, up));
  sky = mix(sky, uMiddle, smoothstep(0.02, 0.21, up));
  sky = mix(sky, uTop, smoothstep(0.18, 0.75, up));
  float towardsSun = max(0.0, dot(direction, uSun));
  sky += uSunGlow * (0.28 * pow(towardsSun, 6.0) + 0.6 * pow(towardsSun, 60.0));
  vec3 color = sky;

`;

/** End of the picture: reflections, tone and output. */
const OUTPUT_PART = /* glsl */ `  // For reflections the lower half is the warm table, not the garden.
  color = mix(color, uBounce, uReflectionOnly * smoothstep(0.02, -0.12, up));

  gl_FragColor = vec4(color * uBrightness, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  // One step of noise hides the bands of an 8-bit gradient.
  gl_FragColor.rgb += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0;
}
`;

/** One kind of far landscape: its helper functions, its drawing (it paints over `color`), its colours. */
interface Land {
  readonly helpers: string;
  readonly paint: string;
  readonly colors: LandColors;
}

/** Hazy hills, fields and cypresses of Tuscany. */
const TUSCANY: Land = {
  colors: SKY,
  helpers: /* glsl */ `/** Outline of a hill layer: whole-number waves, so it closes after a full turn. */
float ridge(float angle, float seed) {
  return 0.5 * sin(angle * 3.0 + seed * 2.1) + 0.3 * sin(angle * 7.0 + seed * 4.7) + 0.2 * sin(angle * 13.0 + seed * 9.1);
}

/** Random number 0..1 from a whole number. */
float random(float n) { return fract(sin(n * 91.345) * 47453.5453); }

/**
 * Soft cypresses along the horizon, in loose groups. Returns x = how much tree covers this point, y = how sunlit it is.
 * count is the number of places around the full circle.
 */
vec2 cypresses(float angle, float height, float count, float seed, float scale, float blur) {
  float x = angle / 6.2831853 * count;
  vec2 result = vec2(0.0);
  for (float o = -1.0; o <= 1.0; o++) {
    float cell = floor(x) + o;
    float id = mod(cell, count) + seed;
    float group = 0.5 + 0.5 * sin(6.2831853 * mod(cell, count) / count * 7.0 + seed);
    if (random(id) > 0.15 + 0.75 * group) continue;
    float width = scale * mix(0.16, 0.24, random(id + 7.0));
    float top = scale * mix(0.6, 1.25, random(id + 31.0));
    float dx = (x - cell - 0.3 - 0.4 * random(id + 13.0)) * 6.2831853 / count;
    float h = clamp(height / top, 0.0, 1.0);
    // Slim flame shape: widest at a third of its height.
    float narrow = width * sqrt(h + 0.12) * (1.0 - h) * 2.1;
    float cover = (1.0 - smoothstep(narrow - blur, narrow + blur, abs(dx))) * (1.0 - smoothstep(top - 2.0 * blur, top + blur, height));
    if (cover > result.x) result = vec2(cover, 0.5 + 0.5 * clamp(dx / width, -1.0, 1.0) * sin(atan(uSun.z, uSun.x) - angle));
  }
  return result;
}

/** Uneven top of a far row of round trees and hedges. */
float hedge(float angle, float seed) {
  float bumps = abs(sin(angle * 23.0 + seed)) * 0.5 + abs(sin(angle * 41.0 + seed * 3.0)) * 0.3 + abs(sin(angle * 67.0 + seed * 7.0)) * 0.2;
  float gaps = smoothstep(-0.5, 0.7, sin(angle * 5.0 + seed) + 0.6 * sin(angle * 9.0 + seed * 2.0));
  return bumps * gaps + 0.9 * (gaps - 1.0);
}

`,
  paint: /* glsl */ `  // Hills from far to near, each less hazy and softer than the one behind.
  for (int i = 3; i >= 0; i--) {
    float n = float(i);
    float top = 0.012 + 0.024 * n + (0.012 + 0.008 * n) * ridge(angle, n + 1.0);
    float cover = 1.0 - smoothstep(top - 0.006, top + 0.006, up);
    // Haze gathers at the foot of each hill.
    vec3 hill = mix(uHills[i], uHorizon, 0.35 * smoothstep(0.03, -0.03, up - top + 0.03));
    color = mix(color, hill, cover);
  }

  // Fields below the horizon, as a flat plain seen from the table: soft patches of straw and olive green.
  float below = max(-up, 0.0);
  vec2 plain = direction.xz / max(below, 0.02);
  float patches = sin(plain.x * 0.62 + 1.3 * sin(plain.y * 0.31)) * sin(plain.y * 0.55 + 1.1 * sin(plain.x * 0.23 + 1.0));
  patches = 0.5 + 0.5 * patches * smoothstep(0.02, 0.12, below);
  vec3 field = mix(uField, uFieldLight, smoothstep(0.2, 0.8, patches));
  field = mix(mix(uHills[1], uFieldLight, 0.5), field, smoothstep(0.0, 0.16, below));
  field = mix(field, uFieldShade, 0.9 * smoothstep(0.05, 0.42, below));
  color = mix(color, field, smoothstep(-0.004, 0.012, below));

  // Two rows of trees, the far one lost in haze.
  float far = 0.004 + 0.022 * hedge(angle, 1.0);
  color = mix(color, mix(uTree, uHills[1], 0.6), 0.8 * (1.0 - smoothstep(far - 0.006, far + 0.006, up)) * smoothstep(-0.022, -0.008, up));
  vec2 farTrees = cypresses(angle, up + 0.012, 150.0, 3.0, 0.036, 0.0035);
  color = mix(color, mix(uTree, uHills[1], 0.5 + 0.2 * farTrees.y), farTrees.x * smoothstep(-0.02, -0.008, up));
  float near = -0.022 + 0.036 * hedge(angle + 1.7, 5.0);
  vec3 nearTree = mix(uTree, uHills[0], 0.18);
  color = mix(color, nearTree, 0.9 * (1.0 - smoothstep(near - 0.009, near + 0.009, up)) * smoothstep(-0.062, -0.034, up));
  vec2 nearTrees = cypresses(angle, up + 0.045, 64.0, 11.0, 0.085, 0.007);
  color = mix(color, mix(nearTree, uFieldLight, 0.13 * nearTrees.y), 0.94 * nearTrees.x * smoothstep(-0.065, -0.036, up));

`,
};

/** Dunes, the pyramids of Giza and the green banks of the Nile. */
const DESERT: Land = {
  colors: DESERT_LAND,
  helpers: /* glsl */ `/** Skyline of a row of dunes: long backs with a sharper crest, whole-number waves, so it closes after a full turn. */
float dunes(float angle, float seed) {
  float a = angle * 5.0 + seed * 2.3 + 0.6 * sin(angle * 3.0 + seed);
  float b = angle * 11.0 + seed * 5.1 + 0.8 * sin(angle * 7.0 + seed * 1.7);
  return 0.65 * (1.0 - abs(sin(a))) + 0.35 * (1.0 - abs(sin(b)));
}

/** A far pyramid standing at angle at. Returns x = how much it covers this point, y = 1 on the side towards the sun. */
vec2 pyramid(float angle, float height, float at, float size) {
  float dx = (angle - at) / size;
  float edge = 0.62 * (1.0 - abs(dx)) - height / size;
  float cover = smoothstep(-0.05, 0.05, edge) * smoothstep(-0.012, -0.004, height);
  // The corner towards the visitor runs from the tip a little to one side.
  return vec2(cover, smoothstep(-0.05, 0.05, dx + 0.22 * (0.62 - height / size)));
}

/** Tops of the palm groves along the river: many small crowns with gaps. */
float groves(float angle, float seed) {
  // Round heads side by side, each row with its own spacing, of uneven height.
  float a = 0.5 + 0.5 * sin(angle * 37.0 + seed);
  float heads = max(sqrt(abs(sin(angle * 83.0 + seed))) * (0.7 + 0.3 * a), sqrt(abs(sin(angle * 59.0 + seed * 3.0))) * (1.0 - 0.35 * a));
  float gaps = smoothstep(-0.12, 0.1, sin(angle * 6.0 + seed) + 0.6 * sin(angle * 13.0 + seed * 2.0));
  return heads * gaps - (1.0 - gaps);
}

`,
  paint: /* glsl */ `  // Dust in the air: the sky fades into a warm haze above the horizon.
  color = mix(color, uHorizon, 0.25 * smoothstep(0.14, 0.0, up));

  // Dunes from far to near, each less hazy than the one behind.
  for (int i = 3; i >= 0; i--) {
    float n = float(i);
    float top = -0.012 + 0.017 * n + (0.014 + 0.006 * n) * dunes(angle, n + 1.0);
    float cover = 1.0 - smoothstep(top - 0.005, top + 0.005, up);
    // A lit crest above a slope that sinks into haze.
    vec3 dune = mix(uHills[i], uFieldLight, 0.35 * smoothstep(0.02, 0.0, top - up));
    dune = mix(dune, uHorizon, 0.4 * smoothstep(0.0, 0.05, top - up));
    color = mix(color, dune, cover);
    // The three pyramids of Giza stand between the rows, far away and half lost in the haze.
    if (i == 2) {
      vec3 lit = mix(uHills[1], uHorizon, 0.12);
      vec3 shade = mix(uHills[0] * 0.92, uHorizon, 0.12);
      vec2 p = pyramid(angle, up - 0.014, -1.875, 0.05);
      color = mix(color, mix(shade, lit, p.y), 0.9 * p.x);
      p = pyramid(angle, up - 0.014, -1.955, 0.045);
      color = mix(color, mix(shade, lit, p.y), 0.9 * p.x);
      p = pyramid(angle, up - 0.014, -2.015, 0.024);
      color = mix(color, mix(shade, lit, p.y), 0.9 * p.x);
    }
  }

  // The plain below the horizon: long soft waves of sand, darker close to the table.
  float below = max(-up, 0.0);
  vec2 plain = direction.xz / max(below, 0.02);
  float waves = sin(plain.y * 0.9 + 1.6 * sin(plain.x * 0.21 + 0.6)) * sin(plain.x * 0.33 + 1.2 * sin(plain.y * 0.27));
  waves = 0.5 + 0.5 * waves * smoothstep(0.02, 0.14, below);
  vec3 field = mix(uField * 0.95, uFieldLight, smoothstep(0.05, 0.95, waves));
  field = mix(mix(uHills[1], uHorizon, 0.2), field, smoothstep(0.0, 0.16, below));
  field = mix(field, uFieldShade, 0.9 * smoothstep(0.06, 0.42, below));
  color = mix(color, field, smoothstep(0.012, 0.03, below));

  // The Nile far away: a pale line of water with palm groves on both banks.
  float bank = -0.03 + 0.004 * sin(angle * 4.0 + 1.0);
  color = mix(color, mix(uMiddle, uHorizon, 0.45), 0.75 * smoothstep(0.0045, 0.001, abs(up - bank)));
  float far = bank + 0.002 + 0.0075 * groves(angle, 1.0);
  color = mix(color, mix(uTree, uHills[2], 0.5), 0.8 * (1.0 - smoothstep(far - 0.003, far + 0.003, up)) * smoothstep(bank + 0.001, bank + 0.005, up));
  float near = bank - 0.009 + 0.013 * groves(angle + 1.3, 4.0);
  color = mix(color, mix(uTree, uHills[1], 0.28), 0.85 * (1.0 - smoothstep(near - 0.004, near + 0.004, up)) * smoothstep(bank - 0.018, bank - 0.011, up));

`,
};

const LANDS = { tuscany: TUSCANY, desert: DESERT } as const;
/** Name of a far landscape. */
export type LandName = keyof typeof LANDS;

/** The complete fragment shader of one land. */
export function skyFragment(land: LandName): string {
  const { helpers, paint } = LANDS[land];
  return `${HEAD}${helpers}${SKY_PART}${paint}${OUTPUT_PART}`;
}

/** Properties of the sky dome. */
interface SkyDomeProps {
  /** Position of the sun; only its direction counts. */
  sun: readonly [number, number, number];
  /** True when the dome is only used as light and reflection: the table replaces the garden. */
  reflectionOnly?: boolean;
  /** The far landscape around the table; Tuscany unless told otherwise. */
  land?: LandName;
}

/** The surroundings as one big sphere seen from inside. */
export function SkyDome({ sun, reflectionOnly = false, land = 'tuscany' }: SkyDomeProps) {
  const [x, y, z] = sun;
  const material = useMemo(
    () => {
      const { colors } = LANDS[land];
      return new ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: skyFragment(land),
        side: BackSide,
        depthWrite: false,
        depthTest: false,
        uniforms: {
          uHorizon: { value: new Color(SKY.horizon) },
          uLow: { value: new Color(SKY.low) },
          uMiddle: { value: new Color(SKY.middle) },
          uTop: { value: new Color(SKY.top) },
          uSunGlow: { value: new Color(SKY.sunGlow) },
          uHills: { value: colors.hills.map((hill) => new Color(hill)) },
          uFieldLight: { value: new Color(colors.fieldLight) },
          uField: { value: new Color(colors.field) },
          uFieldShade: { value: new Color(colors.fieldShade) },
          uTree: { value: new Color(colors.trees) },
          uBounce: { value: new Color(LIGHT.bounceColor) },
          uSun: { value: new Vector3(x, y, z).normalize() },
          uBrightness: { value: SKY.brightness },
          uReflectionOnly: { value: reflectionOnly ? 1 : 0 },
        },
      });
    },
    [x, y, z, reflectionOnly, land],
  );
  useEffect(() => () => material.dispose(), [material]);
  return (
    <mesh renderOrder={-1000} frustumCulled={false} material={material}>
      <sphereGeometry args={[1, 32, 24]} />
    </mesh>
  );
}
