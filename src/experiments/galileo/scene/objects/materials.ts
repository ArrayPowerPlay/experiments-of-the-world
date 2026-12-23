/** Material helpers shared by the drop objects: light shining through thin things, ghosts, and the "you can grab this" glow. */
import {
  AdditiveBlending, Color, DoubleSide, FrontSide, MeshStandardMaterial, ShaderMaterial, type BufferGeometry, type Material,
  type Side, type Texture,
} from 'three';
import { PALETTE } from '../../../../scene/look';

/** How a thin material treats light. */
export interface ThinLook {
  /** Share of sunlight that comes through from behind, 0..1. */
  through: number;
  /** How much the outline darkens, 0..1 (a thin shell looks denser where it is seen edge-on). */
  edge: number;
}

/**
 * Makes a lit material look thin: sun falling on the far side shines softly through, and the outline can be darker.
 * Much cheaper than real transmission. Only the first directional light (the sun) is used. Returns the same material.
 */
export function makeThin<T extends MeshStandardMaterial>(material: T, look: ThinLook): T {
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_fragment_end>',
      `#include <lights_fragment_end>
      #if NUM_DIR_LIGHTS > 0
        float behind = max(0.0, 0.25 - 0.75 * dot(normal, directionalLights[0].direction));
        reflectedLight.directDiffuse += directionalLights[0].color * diffuseColor.rgb * RECIPROCAL_PI * behind * ${look.through.toFixed(3)};
      #endif
      float edgeOn = 1.0 - abs(dot(normal, normalize(vViewPosition)));
      float edgeShade = 1.0 - ${look.edge.toFixed(3)} * edgeOn * edgeOn;
      reflectedLight.directDiffuse *= edgeShade;
      reflectedLight.indirectDiffuse *= edgeShade;`,
    );
  };
  material.customProgramCacheKey = () => `thin-${look.through}-${look.edge}`;
  return material;
}

/** Ghost opacity is rounded to this many steps, so that a few shared materials serve every ghost. */
export const GHOST_STEPS = 24;

/** Rounds a ghost opacity to its step number, 0..GHOST_STEPS. */
export function ghostStep(opacity: number): number {
  return Math.round(Math.min(1, Math.max(0, opacity)) * GHOST_STEPS);
}

/** What a ghost needs to know about the object it copies. */
export interface GhostLook {
  map?: Texture;
  /** Multiplies the texture; metals need it darker, because the ghost material is not metallic. */
  tone?: string;
  vertexColors?: boolean;
  twoSided?: boolean;
}

/**
 * Lets a see-through ball read as round at a glance, inside its one ordinary draw: the side away from the sun is darker, the
 * sunny side carries a broad soft spot, and the outline is a paler, slightly denser rim, like thin blown glass.
 * Only the first directional light (the sun) is used.
 */
function giveVolume(material: MeshStandardMaterial): void {
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `vec3 ghostEye = normalize(vViewPosition);
      float ghostRim = pow(1.0 - clamp(dot(normal, ghostEye), 0.0, 1.0), 3.0);
      float ghostSun = 0.5, ghostSpot = 0.0;
      #if NUM_DIR_LIGHTS > 0
        vec3 ghostSunDir = directionalLights[0].direction;
        ghostSun = smoothstep(-0.35, 0.95, dot(normal, ghostSunDir));
        ghostSpot = pow(max(dot(normal, normalize(ghostSunDir + ghostEye)), 0.0), 24.0);
      #endif
      vec3 ghostLight = vec3(1.0, 0.9, 0.74);
      outgoingLight *= mix(0.28, 1.2, ghostSun);
      outgoingLight += ghostLight * 0.42 * ghostSpot;
      outgoingLight = mix(outgoingLight, ghostLight, ghostRim * mix(0.3, 0.65, ghostSun));
      diffuseColor.a = min(1.0, diffuseColor.a * (1.0 + 0.45 * ghostRim + 0.35 * ghostSpot + 0.2 * (1.0 - ghostSun)));
      #include <opaque_fragment>`,
    );
  };
  material.customProgramCacheKey = () => 'ghost-volume';
}

/**
 * See-through copy material: lit like the object but plain and cheap. Back faces are not drawn (so no inner walls show),
 * and depth is not written (so ghosts never cut holes in each other).
 */
export function createGhostMaterial(look: GhostLook, step: number): MeshStandardMaterial {
  const side: Side = look.twoSided ? DoubleSide : FrontSide;
  const material = new MeshStandardMaterial({
    color: look.tone ?? '#ffffff', map: look.map ?? null, vertexColors: look.vertexColors ?? false, side,
    roughness: 0.8, transparent: true, opacity: step / GHOST_STEPS, depthWrite: false,
  });
  material.forceSinglePass = true;
  if (!look.twoSided) giveVolume(material);
  return material;
}

/**
 * Warm rim of light laid over an object while it can be grabbed. Set `uniforms.strength` to 0..1.
 * `flat` things (the feather) have no round outline, so they get an even, weaker light instead.
 */
export function createGlowMaterial(flat: boolean): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { strength: { value: 0 }, tone: { value: new Color(PALETTE.highlight) }, base: { value: flat ? 0.05 : 0.008 } },
    vertexShader: `
      varying vec3 vNormalView; varying vec3 vToEye;
      void main() {
        vec4 seen = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalMatrix * normal; vToEye = -seen.xyz;
        gl_Position = projectionMatrix * seen;
      }`,
    fragmentShader: `
      uniform float strength; uniform vec3 tone; uniform float base;
      varying vec3 vNormalView; varying vec3 vToEye;
      void main() {
        float rim = pow(1.0 - abs(dot(normalize(vNormalView), normalize(vToEye))), 2.4);
        gl_FragColor = vec4(tone * (base + rim * 0.32) * strength, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    side: flat ? DoubleSide : FrontSide,
    transparent: true, blending: AdditiveBlending, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
  });
}

/** One visible piece of an object. */
export interface ModelPart { geometry: BufferGeometry; material: Material }

/** Everything needed to draw one object. Built once per object and shared by all its copies. */
export interface ObjectParts {
  solid: readonly ModelPart[];
  /** Lighter pieces for after-images. */
  ghost: readonly { geometry: BufferGeometry; look: GhostLook }[];
  /** True for things without a round outline; changes how the glow is drawn. */
  flat?: boolean;
}
