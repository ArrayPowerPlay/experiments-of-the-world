/**
 * After-image styling: keeps the approved look for the four darker objects unchanged, and gives the pale feather and
 * ping-pong ball richer warm-umber shading and slightly higher opacity so they read cleanly against sunlit stone
 * without flattening into discs.
 */
import { DoubleSide, FrontSide, MeshStandardMaterial, type Side } from 'three';
import type { ObjectId } from '../../types';
import type { GhostLook } from '../objects/materials';

/** Approved opacity for the four unchanged objects. */
export const COPY_OPACITY = 0.46;
/** Approved push-behind depth (in displayRadius units) for the four unchanged objects. */
export const COPY_DEPTH = 1.6;

/** Opacity for the two pale objects whose copies otherwise fade into light stone and sky. */
const ENHANCED_OPACITY: Record<EnhancedObjectId, number> = {
  pingPongBall: 0.58,
  feather: 0.62,
};

/** Push-behind depth (in displayRadius units) for the two pale objects so copies never cut through the live one. */
const ENHANCED_DEPTH: Record<EnhancedObjectId, number> = {
  pingPongBall: 2.2,
  feather: 1.8,
};

/** Base tint multipliers: darken cream/white surfaces while preserving the ball's stamp and feather's bars. */
const ENHANCED_TINT: Record<EnhancedObjectId, string> = {
  pingPongBall: '#bdb19c',
  feather: '#a38968',
};

/** Objects that receive the stronger volumetric after-image treatment. */
export type EnhancedObjectId = 'feather' | 'pingPongBall';

/** Returns true when `id` uses the stronger translucent copy styling. */
export function hasEnhancedCopy(id: ObjectId): id is EnhancedObjectId {
  return id === 'feather' || id === 'pingPongBall';
}

/** Returns the target opacity for an after-image of `id` at the given lane `visibility` (0..1). */
export function copyOpacity(id: ObjectId, visibility: number): number {
  const base = hasEnhancedCopy(id) ? ENHANCED_OPACITY[id] : COPY_OPACITY;
  return base * visibility;
}

/** Returns how many `displayRadius` units behind the live object a copy of `id` is drawn. */
export function copyDepth(id: ObjectId): number {
  return hasEnhancedCopy(id) ? ENHANCED_DEPTH[id] : COPY_DEPTH;
}

/**
 * Adds volumetric shading to the translucent ping-pong ball copy: darker shadow side, soft warm highlight spot on the
 * sunny shoulder, and a muted umber rim so the sphere separates cleanly from bright limestone and sky.
 */
function shadeBallCopy(material: MeshStandardMaterial): void {
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `vec3 ghostEye = normalize(vViewPosition);
      float ghostRim = pow(1.0 - clamp(dot(normal, ghostEye), 0.0, 1.0), 2.5);
      float ghostSun = 0.5, ghostSpot = 0.0;
      #if NUM_DIR_LIGHTS > 0
        vec3 ghostSunDir = directionalLights[0].direction;
        ghostSun = smoothstep(-0.35, 0.92, dot(normal, ghostSunDir));
        ghostSpot = pow(max(dot(normal, normalize(ghostSunDir + ghostEye)), 0.0), 22.0);
      #endif
      vec3 ghostRimTone = vec3(0.34, 0.27, 0.2);
      vec3 ghostSpotTone = vec3(1.0, 0.94, 0.82);
      outgoingLight *= mix(0.28, 1.04, ghostSun);
      outgoingLight += ghostSpotTone * 0.36 * ghostSpot;
      outgoingLight = mix(outgoingLight, ghostRimTone, ghostRim * 0.46);
      diffuseColor.a = min(1.0, diffuseColor.a * (1.0 + 0.5 * ghostRim + 0.22 * (1.0 - ghostSun) + 0.2 * ghostSpot));
      #include <opaque_fragment>`,
    );
  };
  material.customProgramCacheKey = () => 'ghost-enhanced-ball';
}

/**
 * Adds gentle directional shading across the arched feather vane and a subtle warm-umber edge so the two-sided sheet
 * reads with curvature against light stone instead of disappearing or looking flat.
 */
function shadeFeatherCopy(material: MeshStandardMaterial): void {
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `vec3 featherEye = normalize(vViewPosition);
      vec3 featherNormal = normalize(gl_FrontFacing ? normal : -normal);
      float featherEdge = pow(1.0 - abs(dot(featherNormal, featherEye)), 2.2);
      float featherSun = 0.55;
      #if NUM_DIR_LIGHTS > 0
        featherSun = smoothstep(-0.4, 0.9, dot(featherNormal, directionalLights[0].direction));
      #endif
      vec3 featherEdgeTone = vec3(0.32, 0.22, 0.13);
      outgoingLight *= mix(0.5, 1.1, featherSun);
      outgoingLight = mix(outgoingLight, featherEdgeTone, featherEdge * 0.34);
      diffuseColor.a = min(1.0, diffuseColor.a * (1.0 + 0.38 * featherEdge + 0.16 * (1.0 - featherSun)));
      #include <opaque_fragment>`,
    );
  };
  material.customProgramCacheKey = () => 'ghost-enhanced-feather';
}

/**
 * Builds a translucent, non-depth-writing material for the feather or ping-pong ball after-image.
 * Reuses the geometry's existing texture map or vertex colours without altering shared object materials.
 */
export function createEnhancedCopyMaterial(id: EnhancedObjectId, look: GhostLook, opacity: number): MeshStandardMaterial {
  const side: Side = look.twoSided ? DoubleSide : FrontSide;
  const material = new MeshStandardMaterial({
    color: ENHANCED_TINT[id],
    map: look.map ?? null,
    vertexColors: look.vertexColors ?? false,
    side,
    roughness: 0.72,
    transparent: true,
    opacity,
    depthWrite: false,
  });
  material.forceSinglePass = true;
  if (id === 'pingPongBall') shadeBallCopy(material);
  else shadeFeatherCopy(material);
  return material;
}
