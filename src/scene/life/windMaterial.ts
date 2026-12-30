/**
 * Makes ordinary three.js materials bend in the shared wind, for both the picture and its shadow.
 * Geometry must carry `aSway` (vec2): x = how much the vertex trembles (0 = wood, 1 = leaf tip), y = a random phase in radians.
 * Works on InstancedMesh with uniformly scaled instances whose parents are not moved or turned.
 */
import { DoubleSide, MeshDepthMaterial, MeshStandardMaterial, RGBADepthPacking, type Material } from 'three';
import { windGlsl, type WindUniforms } from './wind';

/** How a kind of plant answers the wind. All lengths are in scene units. */
export interface PlantMotion {
  /** Height at which the bend is fully counted, in the plant's own units. */
  height: number;
  /** Sideways travel of the top in the strongest gust, in the plant's own units. */
  bend: number;
  /** How quickly the bend grows with height: 1 = shear, 2 = stiff foot and supple tip. */
  curve: number;
  /** Size of the leaf trembling, scene units. */
  flutter: number;
  /** How far the top lags behind the foot when a gust arrives, scene units downwind. */
  lag: number;
  /** How much paler a plant looks while a gust presses it down (0 = not at all). On a lawn this shows the gusts running by. */
  sheen: number;
}

/** Vertex code that moves `transformed`; the same text is used for the picture and for the shadow. */
function bendGlsl(m: PlantMotion): string {
  const f = (n: number): string => n.toFixed(5);
  return /* glsl */ `
#include <begin_vertex>
{
  mat3 plantTurn = mat3(instanceMatrix);
  float plantScale2 = dot(plantTurn[0], plantTurn[0]);
  vec2 root = instanceMatrix[3].xz;
  float own = fract(sin(dot(root, vec2(12.9898, 78.233))) * 43758.5453) * 6.2831853;
  float up = clamp(position.y / ${f(m.height)}, 0.0, 1.3);
  float supple = pow(up, ${f(m.curve)});
  // Sampling a little downwind means the top feels each gust slightly later than the foot.
  float gust = windStrength(root + WIND_DIR * up * ${f(m.lag)});
  vGust = gust;
  vFleck = vec4(position, aSway.y < -0.5 ? 1.0 : 0.0);
  // The plant leans with the gust and rocks gently at its own pace around that lean.
  float lean = ${f(m.bend)} * supple * (gust + 0.2 * gust * sin(uWindFlutter.x + own - up * 1.3)) * uWindSway;
  float side = ${f(m.bend * 0.16)} * supple * gust * sin(uWindFlutter.x + own * 2.0 - up) * uWindSway;
  float tremble = ${f(m.flutter)} * aSway.x * (0.25 + gust) * uWindSway;
  vec3 push = vec3(WIND_DIR.x, 0.0, WIND_DIR.y) * lean + vec3(-WIND_DIR.y, 0.0, WIND_DIR.x) * side;
  // World direction to the plant's own axes (inverse of a turn with uniform scale).
  transformed += (push * plantTurn) / sqrt(plantScale2);
  // A bent stem keeps its length, so the top comes down a little.
  transformed.y -= 0.5 * lean * lean / max(position.y, 0.05);
  transformed += tremble * vec3(sin(uWindFlutter.y + aSway.y), 0.7 * sin(uWindFlutter.x + aSway.y * 1.7), cos(uWindFlutter.y + aSway.y * 2.3));
}
`;
}

/** Paints the core of a leaf clump as if dense leaves lay there: small bright and dark flecks that blur out with distance. */
const FLECK_GLSL = /* glsl */ `
float fleckHash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float leafFlecks() {
  if (vFleck.w < 0.5) return 1.0;
  vec3 p = vFleck.xyz * vec3(26.0, 15.0, 26.0);
  float blur = clamp(length(fwidth(p)) * 0.9, 0.0, 1.0);
  // The nearest of a few scattered points, as in a heap of small leaves; each leaf gets its own tone.
  vec3 cell = floor(p);
  float nearest = 4.0;
  float tone = 0.5;
  for (int x = 0; x <= 1; x++) for (int y = 0; y <= 1; y++) for (int z = 0; z <= 1; z++) {
    vec3 c = cell + vec3(x, y, z);
    vec3 away = c + (vec3(fleckHash(c), fleckHash(c + 17.0), fleckHash(c + 41.0)) - 0.5) * 0.8 - p;
    float d = dot(away, away);
    if (d < nearest) { nearest = d; tone = fleckHash(c + 73.0); }
  }
  float leaf = (0.55 + 1.5 * tone * tone) * (1.0 - 0.75 * smoothstep(0.05, 0.75, nearest));
  return mix(leaf * 1.25, 0.9, blur);
}`;

/** Optional fragment shading hook for effects such as drifting cloud shadows on a lawn. */
export interface PlantShadeHook {
  readonly cacheKey: string;
  readonly uniforms: Record<string, { value: unknown }>;
  /** Extra GLSL declarations inserted into the fragment shader `#include <common>`. */
  readonly glsl: string;
  /** Expression run inside `#include <color_fragment>` that may multiply `diffuseColor.rgb` using `vWorldXZ`. */
  readonly apply: string;
}

/** Adds the wind to a material's vertex shader. */
function addWind(
  material: Material,
  wind: WindUniforms,
  motion: PlantMotion,
  foliageLight: boolean,
  shadeHook?: PlantShadeHook,
): void {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, wind);
    if (shadeHook) Object.assign(shader.uniforms, shadeHook.uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nattribute vec2 aSway;\nvarying float vGust;\nvarying vec4 vFleck;${shadeHook ? '\nvarying vec2 vWorldXZ;' : ''}\n${windGlsl}`)
      .replace('#include <begin_vertex>', bendGlsl(motion));
    if (shadeHook) {
      shader.vertexShader = shader.vertexShader.replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>\nvec4 windWorldPos = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n  windWorldPos = instanceMatrix * windWorldPos;\n#endif\nwindWorldPos = modelMatrix * windWorldPos;\nvWorldXZ = windWorldPos.xz;`,
      );
    }
    if (!foliageLight) return;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying float vGust;\nvarying vec4 vFleck;${shadeHook ? `\nvarying vec2 vWorldXZ;\n${shadeHook.glsl}` : ''}\n${FLECK_GLSL}`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>\ndiffuseColor.rgb *= 1.0 + ${motion.sheen.toFixed(3)} * (smoothstep(0.25, 0.85, vGust) - 0.35);\ndiffuseColor.rgb *= leafFlecks();${shadeHook ? `\n${shadeHook.apply}` : ''}`,
      )
      // Leaves are lit by the volume they belong to, so the back of a leaf must not flip the normal.
      .replace(
        '#include <normal_fragment_begin>',
        'vec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;\nfloat faceDirection = 1.0;',
      )
      // Sunlight that shines through thin leaves: strongest when looking towards the sun.
      .replace(
        '#include <lights_fragment_end>',
        /* glsl */ `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
{
  vec3 sunDir = directionalLights[0].direction;
  float through = pow(clamp(dot(-geometryViewDir, sunDir) * 0.5 + 0.5, 0.0, 1.0), 3.0);
  float wrapLight = clamp(dot(normal, sunDir) * 0.5 + 0.5, 0.0, 1.0);
  reflectedLight.directDiffuse += directionalLights[0].color * diffuseColor.rgb * vec3(1.05, 1.0, 0.45)
    * (0.05 * wrapLight + 0.16 * through * wrapLight);
}
#endif`,
      );
  };
  material.customProgramCacheKey = () => `wind:${foliageLight}:${shadeHook?.cacheKey ?? 'plain'}:${JSON.stringify(motion)}`;
}

/** A leafy, vertex-coloured material that sways, with soft light through the leaves. */
export function createPlantMaterial(
  wind: WindUniforms,
  motion: PlantMotion,
  shadeHook?: PlantShadeHook,
): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, side: DoubleSide });
  addWind(material, wind, motion, true, shadeHook);
  return material;
}

/** The matching shadow material, so that a shadow always follows the moved shape. */
export function createPlantShadowMaterial(wind: WindUniforms, motion: PlantMotion): MeshDepthMaterial {
  const material = new MeshDepthMaterial({ depthPacking: RGBADepthPacking, side: DoubleSide });
  addWind(material, wind, motion, false);
  return material;
}
