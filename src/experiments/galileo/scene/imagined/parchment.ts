/**
 * The hanging parchment: a strip that the graphics card rolls and unrolls (`unrollGlsl`) and that breathes a little in the wind.
 * Picture and shadow use the same vertex code. The ink is a texture; the skin itself (stains, fibres, darker edges) is painted here.
 */
import { BufferGeometry, CanvasTexture, DoubleSide, Float32BufferAttribute, Mesh, MeshDepthMaterial, MeshStandardMaterial, RGBADepthPacking, SRGBColorSpace, type Material } from 'three';
import { MATERIALS } from '../../../../scene/look';
import { createRandom } from '../../../../scene/random';
import { SHEET } from './places';
import { SHEET_LENGTH, unrollGlsl } from './unroll';

/** Pieces along and across the strip: fine enough for the tight turns on the core. */
const PIECES = { along: 480, across: 8 };
/** How far the cut edges wander, scene units. */
const DECKLE = 0.009;
/** Strongest travel of the belly in the wind, scene units. */
const BREATH = 0.05;
/** Calf skin, warmer and darker than the paper of the labels. */
const SKIN = '#e6cd9d';

/** Uniforms shared by the picture and its shadow. */
export interface ParchmentUniforms {
  /** Flat length, see `openLength`. */
  uOpen: { value: number };
  /** Two wind phases in radians, and the strength of the sway 0..1. */
  uBreath: { value: [number, number, number] };
}

/** Strip in its own coordinates: x across from the middle, y = distance along the sheet. The front looks towards +z. */
function buildStrip(): BufferGeometry {
  const { along, across } = PIECES;
  const random = createRandom(42);
  const places: number[] = [];
  const uvs: number[] = [];
  const index: number[] = [];
  let [left, right] = [0, 0];
  for (let row = 0; row <= along; row += 1) {
    const s = (row / along) * SHEET_LENGTH;
    left = left * 0.96 + (random() - 0.5) * DECKLE;
    right = right * 0.96 + (random() - 0.5) * DECKLE;
    for (let column = 0; column <= across; column += 1) {
      const t = column / across;
      const x = -SHEET.halfWidth + left + t * (2 * SHEET.halfWidth + right - left);
      places.push(x, s, 0);
      uvs.push((x + SHEET.halfWidth) / (2 * SHEET.halfWidth), 1 - s / SHEET_LENGTH);
      if (row === 0 || column === 0) continue;
      const d = row * (across + 1) + column;
      const [a, b, c] = [d - across - 2, d - across - 1, d - 1];
      index.push(a, c, b, b, c, d);
    }
  }
  const strip = new BufferGeometry();
  strip.setAttribute('position', new Float32BufferAttribute(places, 3));
  strip.setAttribute('normal', new Float32BufferAttribute(places.map((_, i) => (i % 3 === 2 ? 1 : 0)), 3));
  strip.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  strip.setIndex(index);
  return strip;
}

/** `sheetPlace(p, normal)`: the point of the strip in the scene, rolled and moved by the wind. */
const PLACE_GLSL = /* glsl */ `
${unrollGlsl}
uniform vec3 uBreath;
vec3 sheetPlace(vec2 p, out vec3 bentNormal) {
  vec4 at = sheetPoint(p.y);
  float u = clamp((p.y - 0.19) / max(uOpen, 0.01), 0.0, 1.0);
  // Still at the rod and at the roll, free between them, so the wooden core never leaves the parchment.
  float belly = 4.0 * u * (1.0 - u) * smoothstep(1.0, 8.0, uOpen) * uBreath.z * ${BREATH.toFixed(3)};
  float a = p.y * 1.05 - uBreath.x + p.x * 0.5;
  float b = p.y * 2.3 - uBreath.y - p.x * 0.9;
  float push = belly * (sin(a) + 0.45 * sin(b));
  float slope = belly * (1.05 * cos(a) + 1.03 * cos(b));
  float across = belly * (0.5 * cos(a) - 0.4 * cos(b));
  // The long edges curl forward a little, as dry skin does.
  float edge = p.x / ${SHEET.halfWidth.toFixed(3)};
  float curl = 0.05 * edge * edge * edge * edge * smoothstep(0.0, 0.05, u) * (1.0 - smoothstep(0.95, 1.0, u));
  float curlSlope = 4.0 * 0.05 * edge * edge * edge / ${SHEET.halfWidth.toFixed(3)} * smoothstep(0.0, 0.05, u) * (1.0 - smoothstep(0.95, 1.0, u));
  bentNormal = normalize(vec3(-across - curlSlope, at.z + slope * at.w, at.w));
  return vec3(${SHEET.x.toFixed(4)} + p.x, at.x, ${SHEET.z.toFixed(4)} + at.y + push + curl);
}
`;

/** Skin: clouds, long stains, fine fibres, brown edges; the back has no ink and is darker. */
const SKIN_GLSL = /* glsl */ `
varying vec2 vSheet;
float skinHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float skinNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(skinHash(i), skinHash(i + vec2(1.0, 0.0)), f.x), mix(skinHash(i + vec2(0.0, 1.0)), skinHash(i + 1.0), f.x), f.y);
}
vec3 skinTone(vec2 p) {
  float cloud = 0.6 * skinNoise(p * 1.3) + 0.3 * skinNoise(p * 3.1 + 7.0) + 0.1 * skinNoise(p * 9.0);
  float fibre = skinNoise(p * vec2(26.0, 90.0));
  float ring = abs(skinNoise(p * 0.8 + 31.0) - 0.62);
  float stain = smoothstep(0.03, 0.0, ring) * 0.09;
  float edge = smoothstep(0.3, 0.0, ${SHEET.halfWidth.toFixed(3)} - abs(p.x) + 0.12 * (cloud - 0.5));
  float tone = 0.86 + 0.24 * cloud + 0.05 * (fibre - 0.5) - stain;
  return tone * mix(vec3(1.0), vec3(0.74, 0.58, 0.4), edge * 0.62);
}`;

/** Lets a material draw the strip where the scroll is. */
function rollUp(material: Material, uniforms: ParchmentUniforms, isPicture: boolean): void {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${PLACE_GLSL}${isPicture ? '\nvarying vec2 vSheet;' : ''}`)
      .replace('#include <begin_vertex>', `vec3 unusedNormal;\nvec3 transformed = sheetPlace(position.xy, unusedNormal);${isPicture ? '\nvSheet = position.xy;' : ''}`);
    if (!isPicture) return;
    shader.vertexShader = shader.vertexShader
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal;\nsheetPlace(position.xy, objectNormal);');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${SKIN_GLSL}`)
      .replace('#include <map_fragment>', `
        if (gl_FrontFacing) {
          #include <map_fragment>
          diffuseColor.rgb *= skinTone(vSheet);
        } else diffuseColor.rgb *= 0.8 * skinTone(vSheet + 40.0 * vec2(0.0, 1.0));`);
  };
  material.customProgramCacheKey = () => `parchment-${isPicture}`;
}

/** The parchment with everything that belongs to it. */
export interface Parchment {
  readonly mesh: Mesh<BufferGeometry, MeshStandardMaterial>;
  readonly uniforms: ParchmentUniforms;
  dispose: () => void;
}

/** Builds the parchment around the canvas that carries its ink. */
export function createParchment(ink: HTMLCanvasElement): Parchment {
  const uniforms: ParchmentUniforms = { uOpen: { value: 0 }, uBreath: { value: [0, 0, 1] } };
  const map = new CanvasTexture(ink);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  const material = new MeshStandardMaterial({ ...MATERIALS.paper, color: SKIN, map, side: DoubleSide });
  rollUp(material, uniforms, true);
  const shadow = new MeshDepthMaterial({ depthPacking: RGBADepthPacking, side: DoubleSide });
  rollUp(shadow, uniforms, false);
  const mesh = new Mesh(buildStrip(), material);
  mesh.customDepthMaterial = shadow;
  mesh.castShadow = mesh.receiveShadow = true;
  // The shape is made on the graphics card, so three.js cannot know where it is.
  mesh.frustumCulled = false;
  return {
    mesh,
    uniforms,
    dispose: () => {
      mesh.geometry.dispose();
      map.dispose();
      material.dispose();
      shadow.dispose();
    },
  };
}
