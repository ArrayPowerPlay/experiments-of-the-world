/**
 * The painted surroundings: late-afternoon sky, hazy Tuscan hills and an out-of-focus garden below the horizon.
 * Everything is slightly soft, as behind a model photographed from close by. Drawn first, always behind all else, and
 * centred on the camera, so it has no size and no edge. Computed per pixel: no texture, no visible steps.
 */
import { useMemo, useEffect } from 'react';
import { BackSide, Color, ShaderMaterial, Vector3 } from 'three';
import { LIGHT, SKY } from './look';

const VERTEX = /* glsl */ `
varying vec3 vDirection;
void main() {
  vDirection = position;
  // Rotation only: the dome moves with the camera. z = w puts it at the far limit.
  gl_Position = (projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0)).xyww;
}
`;

const FRAGMENT = /* glsl */ `
varying vec3 vDirection;
uniform vec3 uHorizon, uLow, uMiddle, uTop, uSunGlow, uSun, uBounce;
uniform vec3 uHills[4];
uniform vec3 uFieldLight, uField, uFieldShade, uTree;
uniform float uBrightness, uReflectionOnly;

/** Outline of a hill layer: whole-number waves, so it closes after a full turn. */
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

void main() {
  vec3 direction = normalize(vDirection);
  float up = direction.y;
  float angle = atan(direction.z, direction.x);

  vec3 sky = mix(uHorizon, uLow, smoothstep(0.0, 0.13, up));
  sky = mix(sky, uMiddle, smoothstep(0.02, 0.21, up));
  sky = mix(sky, uTop, smoothstep(0.18, 0.75, up));
  float towardsSun = max(0.0, dot(direction, uSun));
  sky += uSunGlow * (0.28 * pow(towardsSun, 6.0) + 0.6 * pow(towardsSun, 60.0));
  vec3 color = sky;

  // Hills from far to near, each less hazy and softer than the one behind.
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

  // For reflections the lower half is the warm table, not the garden.
  color = mix(color, uBounce, uReflectionOnly * smoothstep(0.02, -0.12, up));

  gl_FragColor = vec4(color * uBrightness, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  // One step of noise hides the bands of an 8-bit gradient.
  gl_FragColor.rgb += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0;
}
`;

/** Properties of the sky dome. */
interface SkyDomeProps {
  /** Position of the sun; only its direction counts. */
  sun: readonly [number, number, number];
  /** True when the dome is only used as light and reflection: the table replaces the garden. */
  reflectionOnly?: boolean;
}

/** The surroundings as one big sphere seen from inside. */
export function SkyDome({ sun, reflectionOnly = false }: SkyDomeProps) {
  const [x, y, z] = sun;
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        side: BackSide,
        depthWrite: false,
        depthTest: false,
        uniforms: {
          uHorizon: { value: new Color(SKY.horizon) },
          uLow: { value: new Color(SKY.low) },
          uMiddle: { value: new Color(SKY.middle) },
          uTop: { value: new Color(SKY.top) },
          uSunGlow: { value: new Color(SKY.sunGlow) },
          uHills: { value: SKY.hills.map((hill) => new Color(hill)) },
          uFieldLight: { value: new Color(SKY.fieldLight) },
          uField: { value: new Color(SKY.field) },
          uFieldShade: { value: new Color(SKY.fieldShade) },
          uTree: { value: new Color(SKY.trees) },
          uBounce: { value: new Color(LIGHT.bounceColor) },
          uSun: { value: new Vector3(x, y, z).normalize() },
          uBrightness: { value: SKY.brightness },
          uReflectionOnly: { value: reflectionOnly ? 1 : 0 },
        },
      }),
    [x, y, z, reflectionOnly],
  );
  useEffect(() => () => material.dispose(), [material]);
  return (
    <mesh renderOrder={-1000} frustumCulled={false} material={material}>
      <sphereGeometry args={[1, 32, 24]} />
    </mesh>
  );
}
