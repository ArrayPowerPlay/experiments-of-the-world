/**
 * The two materials of the well. Light in it is not taken from the shadow map, whose dots are too coarse for so narrow a shaft: every
 * point works out for itself whether its line to the sun leaves through the round mouth (`wellLight`, tested against the physics).
 * Places are measured from the middle of the mouth: x to the south, y up, z to the visitor; the cut is z = 0.
 */
import { Color, DoubleSide, ShaderMaterial, Vector2, type IUniform } from 'three';
import { LIGHT, PALETTE } from '../../../../scene/look';
import { WELL } from '../../layout';
import { WELL_LIGHT_GLSL } from './wellLight';

/** Height of one row of stones; the cut stones beside the shaft use the same rows. */
export const COURSE = WELL.depth / 15;

/** What changes while the scene runs. Shared by both materials. */
export interface WellUniforms extends Record<string, IUniform> {
  /** x and y of the direction to the sun. */
  uSun: IUniform<Vector2>;
  /** Share of the bottom in the sun. */
  uBottom: IUniform<number>;
  /** Seconds of real time, for the glimmer. */
  uTime: IUniform<number>;
  /** Strength of the flash and how far it has climbed. */
  uFlash: IUniform<Vector2>;
}

/** Creates the uniforms, with the sun outside the well. */
export function createWellUniforms(): WellUniforms {
  return { uSun: { value: new Vector2(0, 1) }, uBottom: { value: 0 }, uTime: { value: 0 }, uFlash: { value: new Vector2() } };
}

const VERTEX = /* glsl */ `
varying vec3 vPlace;
varying vec3 vFacing;
void main() {
  vPlace = position;
  vFacing = normal;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const f = (value: number): string => value.toFixed(4);

const COMMON = /* glsl */ `
varying vec3 vPlace;
varying vec3 vFacing;
uniform vec2 uSun, uFlash;
uniform float uBottom, uTime;
uniform vec3 uSunColor, uSkyColor;
const float DEPTH = ${f(WELL.depth)};
const float RADIUS = ${f(WELL.width / 2)};
const float WATER = ${f(-WELL.depth + WELL.waterDepth)};
${WELL_LIGHT_GLSL}
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
/** Net of bright lines that moving water throws. */
float caustic(vec2 p, float t) {
  float a = sin(p.x * 1.0 + 0.9 * sin(p.y * 0.8 + t * 0.71) + t * 0.53);
  float b = sin(p.y * 1.2 + 0.9 * sin(p.x * 1.1 - t * 0.47) - t * 0.61);
  return pow(1.0 - 0.5 * abs(a + b), 4.0);
}
`;

const OUTPUT = /* glsl */ `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>`;

/** Colours and light of both materials. */
function fixedUniforms(): Record<string, IUniform> {
  return {
    // Sun as it falls on a rough surface that faces it: irradiance / pi.
    uSunColor: { value: new Color(LIGHT.sunColor).multiplyScalar(LIGHT.sunIntensity / Math.PI) },
    uSkyColor: { value: new Color(LIGHT.skyColor).lerp(new Color(LIGHT.bounceColor), 0.35).multiplyScalar(0.62) },
    uStone: { value: new Color(PALETTE.paving) },
    uStoneDark: { value: new Color(PALETTE.pavingDark) },
    uMortar: { value: new Color(PALETTE.mortar) },
    uSand: { value: new Color(PALETTE.sandLight) },
    uWater: { value: new Color(PALETTE.nile) },
    uWaterDark: { value: new Color(PALETTE.nileDark) },
  };
}

/** Round wall of dressed stone, and the sandy bottom. */
export function createShaftMaterial(uniforms: WellUniforms): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { ...fixedUniforms(), ...uniforms },
    side: DoubleSide,
    vertexShader: VERTEX,
    fragmentShader: /* glsl */ `
      ${COMMON}
      uniform vec3 uStone, uStoneDark, uMortar, uSand, uWater;
      void main() {
        float depth = -vPlace.y;
        bool bottom = vFacing.y > 0.5;
        // Stones in rows, every row shifted.
        float row = floor(depth / ${f(COURSE)});
        float around = atan(vPlace.z, vPlace.x) / 3.14159265 * 5.0 + 0.5 * mod(row, 2.0) + 20.0;
        vec2 inStone = vec2(fract(around), fract(depth / ${f(COURSE)}));
        vec2 size = vec2(0.22, ${f(COURSE)});
        vec2 toEdge = min(inStone, 1.0 - inStone) * size;
        float joint = 1.0 - smoothstep(0.004, 0.012, min(toEdge.x, toEdge.y));
        float tone = hash(vec2(floor(around), row));
        float grain = noise(vec2(around * 9.0, vPlace.y * 42.0)) * 0.6 + noise(vec2(around * 31.0, vPlace.y * 140.0)) * 0.4;
        vec3 albedo = mix(uStoneDark, uStone, 0.35 + 0.65 * tone) * (0.86 + 0.24 * grain);
        albedo = mix(albedo, uMortar * 0.45, joint);
        // Rounded edges: the upper edge of a stone catches light, the lower one is dark.
        float relief = smoothstep(0.16, 0.0, inStone.y) * 0.22 - smoothstep(0.84, 1.0, inStone.y) * 0.25;
        // Damp above the water.
        albedo *= 1.0 - 0.4 * smoothstep(WATER + 0.45, WATER, vPlace.y);
        vec3 inward = normalize(vec3(-vPlace.x, 0.0, -vPlace.z) + 1e-5);
        if (bottom) {
          albedo = uSand * (0.8 + 0.3 * noise(vPlace.xz * 40.0));
          relief = 0.0;
          inward = vec3(0.0, 1.0, 0.0);
        }

        float lit = wellLight(vPlace * vec3(0.9995, 1.0, 0.9995), uSun);
        // Direct sun; a little more than the true cosine on the wall, so that the bright part can be told apart on a small screen.
        float facing = max(dot(inward.xy, uSun), 0.0);
        float direct = lit * (bottom ? facing : 1.5 * facing + 0.12) * (1.0 + relief * 1.6);
        // Light of the sky from above fades quickly with depth.
        float sky = 0.10 + 0.90 * exp(-1.05 * depth);
        // The lit bottom shines back up the wall.
        float above = vPlace.y - WATER;
        float bounce = uBottom * exp(-1.1 * max(above, 0.0)) * (bottom ? 0.25 : 0.42);
        vec3 light = uSkyColor * sky * (1.0 + relief) + uSunColor * (direct + bounce * (1.0 + relief));

        // Glimmer thrown up by the water while the sun is on it, and the first flash that climbs the wall.
        vec2 net = bottom ? vPlace.xz * 26.0 : vec2(around * 4.2, vPlace.y * 15.0);
        float wave = caustic(net, uTime * 1.6);
        float glimmer = uBottom * exp(-1.5 * max(above, 0.0)) * 0.75;
        float height = mix(WATER, -0.1, uFlash.y);
        float flash = uFlash.x * exp(-pow((vPlace.y - height) / 0.42, 2.0)) * 2.4 + uFlash.x * 0.5 * step(vPlace.y, height);
        light += uSunColor * wave * (glimmer + flash);

        // Under water everything is greener.
        vec3 color = albedo * light;
        if (vPlace.y < WATER) color *= mix(vec3(1.0), uWater * 2.4, 0.5);
        gl_FragColor = vec4(color, 1.0);
        ${OUTPUT}
      }`,
  });
}

/**
 * What fills the shaft at the cut: air with dust that glows where the sun passes, so that the beam itself can be seen, and the water
 * below it. Colours are already multiplied with their cover, so light can be added and water can hide with one material.
 */
export function createBeamMaterial(uniforms: WellUniforms): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { ...fixedUniforms(), ...uniforms },
    transparent: true,
    premultipliedAlpha: true,
    depthWrite: false,
    vertexShader: VERTEX,
    fragmentShader: /* glsl */ `
      ${COMMON}
      uniform vec3 uWater, uWaterDark;
      void main() {
        float lit = wellLight(vPlace, uSun);
        float drift = noise(vec2(vPlace.x * 9.0 + 0.10 * uTime, vPlace.y * 5.0 - 0.16 * uTime)) * 0.6
          + noise(vec2(vPlace.x * 23.0 - 0.13 * uTime, vPlace.y * 13.0 + 0.09 * uTime)) * 0.4;
        vec3 color = uSunColor * lit * (0.10 + 0.10 * drift);
        float alpha = 0.0;
        // The surface moves by a hair.
        float surface = WATER + 0.006 * sin(vPlace.x * 17.0 + uTime * 1.3) + 0.004 * sin(vPlace.x * 31.0 - uTime * 1.9);
        if (vPlace.y < surface) {
          float under = (surface - vPlace.y) / ${f(WELL.waterDepth)};
          float shine = lit * (0.55 + 0.7 * caustic(vPlace.xy * vec2(22.0, 9.0), uTime * 1.6)) + 0.8 * uFlash.x;
          vec3 water = mix(uWater, uWaterDark, under) * (0.22 + 0.9 * shine) + uSunColor * 0.16 * shine;
          alpha = 0.55 - 0.2 * lit;
          color = water * alpha + color * 0.6;
          // Bright line of the surface at the cut.
          float line = smoothstep(0.022, 0.0, surface - vPlace.y);
          color += (uSkyColor * 0.25 + uSunColor * (0.75 * lit + uFlash.x)) * line;
        }
        gl_FragColor = vec4(color, alpha);
        ${OUTPUT}
      }`,
  });
}
