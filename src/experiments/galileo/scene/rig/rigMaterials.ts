/** Materials of the timber rig: oiled, weathered wood, forged iron, lead and laid rope, with textures baked once per renderer. */
import { useThree } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import { Color, MeshStandardMaterial, Vector2, type WebGLRenderer } from 'three';
import { MATERIALS, PALETTE } from '../../../../scene/look';
import { bakeSurface, type SurfaceSpec } from '../../../../scene/textures/bakeSurface';
import { ROPE_RADIUS } from './ropeMotion';

/** Length of rope in which a strand winds once around, scene units. */
export const ROPE_PITCH = 0.27;
/** Area covered by one tile of the wood texture, scene units: along and across the grain. */
export const WOOD_TILE = { along: 2.4, across: 0.8 };

/** The timber has stood outside: greyer than the fresh wood of the palette. The moving part is a little newer. */
const WOOD_TINT = '#c2c3c1';
const MOVING_WOOD_TINT = '#d6d2cb';

/** Long fibres, darker year rings, a few knots and drying cracks. uv.x runs along the grain. */
const WOOD_GLSL = /* glsl */ `
Surface surface(vec2 uv) {
  float bend = 0.35 * fbm(uv * vec2(3.0, 2.0), ivec2(3, 2), 3);
  float fibre = fbm(vec2(uv.x * 5.0, uv.y * 70.0), ivec2(5, 70), 3);
  float fine = noise(vec2(uv.x * 24.0, uv.y * 220.0), ivec2(24, 220));
  float rings = 0.5 + 0.5 * sin(6.2831853 * (uv.y * 7.0 + bend * 2.4));
  rings = pow(rings, 2.2);
  vec2 knot = pebbles(uv * vec2(3.0, 2.0), ivec2(3, 2));
  float isKnot = step(0.62, knot.y);
  float eye = isKnot * smoothstep(0.17, 0.03, knot.x);
  float cracks = smoothstep(0.42, 0.62, noise(vec2(uv.x * 4.0, uv.y * 34.0), ivec2(4, 34)));
  float wear = 0.5 + 0.5 * fbm(uv * vec2(4.0, 3.0), ivec2(4, 3), 4);
  vec3 color = mix(uMid, uLight, clamp(wear * 0.75 + fibre * 0.4, 0.0, 1.0));
  color = mix(color, uDark, clamp(rings * 0.42 + fibre * 0.22, 0.0, 0.75));
  color = mix(color, uDark * 0.6, eye * 0.8);
  color *= 1.0 - 0.5 * cracks;
  color *= 1.0 + 0.1 * fine;
  float height = fibre * 0.0035 + rings * 0.002 - cracks * 0.009 + eye * 0.004;
  return Surface(color, height, clamp(0.72 + 0.12 * fibre + 0.15 * cracks - 0.1 * wear, 0.3, 1.0));
}`;

/** Three strands laid around each other, each made of thin yarns twisted the other way. */
const ROPE_GLSL = /* glsl */ `
Surface surface(vec2 uv) {
  float strand = fract(3.0 * (uv.x + uv.y));
  float round_ = sqrt(max(0.0, 1.0 - pow(2.0 * strand - 1.0, 2.0)));
  float yarn = 0.5 + 0.5 * sin(6.2831853 * (9.0 * uv.y - 6.0 * uv.x + 0.25 * noise(uv * 8.0, ivec2(8))));
  float hair = fbm(uv * vec2(20.0, 26.0), ivec2(20, 26), 3);
  vec3 color = mix(uDark * 0.55, uMid, smoothstep(0.1, 0.85, round_));
  color = mix(color, uLight, smoothstep(0.75, 1.0, round_) * 0.45);
  color *= 0.86 + 0.18 * yarn + 0.16 * hair;
  return Surface(color, round_ * 0.012 + yarn * 0.0018 + hair * 0.001, 0.95);
}`;

/** Forged iron: hammer marks, dark scale and a little rust. Tiles in both directions. */
const IRON_GLSL = /* glsl */ `
Surface surface(vec2 uv) {
  float dents = pebbles(uv * 7.0, ivec2(7)).x;
  float cloud = 0.5 + 0.5 * fbm(uv * 4.0, ivec2(4), 5);
  float grit = noise(uv * 60.0, ivec2(60));
  float rust = smoothstep(0.56, 0.8, cloud + 0.1 * grit);
  vec3 color = mix(uMid * (0.85 + 0.3 * dents), uRust, rust * 0.7);
  return Surface(color, dents * 0.02 + grit * 0.001, 0.42 + 0.35 * rust + 0.1 * grit);
}`;

/** All materials of the rig. */
export interface RigMaterials {
  readonly wood: MeshStandardMaterial;
  /** The moving timber: separate, because it glows when it can be dragged. */
  readonly movingWood: MeshStandardMaterial;
  readonly iron: MeshStandardMaterial;
  readonly lead: MeshStandardMaterial;
  /** One rope material per lane (they flash separately), and one for the hoist. */
  readonly ropes: readonly [MeshStandardMaterial, MeshStandardMaterial];
  readonly hoistRope: MeshStandardMaterial;
}

/** Bakes colour, bumps and roughness of one surface. */
function bakeAll(gl: WebGLRenderer, spec: SurfaceSpec) {
  return {
    map: bakeSurface(gl, spec, 'map'), normalMap: bakeSurface(gl, spec, 'normalMap'), roughnessMap: bakeSurface(gl, spec, 'roughnessMap'),
  };
}

/** Builds the materials for one renderer. */
function createRigMaterials(gl: WebGLRenderer): RigMaterials {
  const wood = bakeAll(gl, {
    name: 'rig.wood', width: 1024, height: 512, glsl: WOOD_GLSL, size: [WOOD_TILE.along, WOOD_TILE.across],
    colors: { uLight: PALETTE.woodLight, uMid: PALETTE.wood, uDark: PALETTE.woodDark },
  });
  const rope = bakeAll(gl, {
    name: 'rig.rope', width: 256, height: 256, glsl: ROPE_GLSL, size: [2 * Math.PI * ROPE_RADIUS, ROPE_PITCH],
    colors: { uLight: PALETTE.woodLight, uMid: PALETTE.rope, uDark: PALETTE.ropeDark },
  });
  const iron = bakeAll(gl, {
    name: 'rig.iron', width: 256, height: 256, glsl: IRON_GLSL, size: [0.6, 0.6],
    colors: { uMid: PALETTE.iron, uRust: PALETTE.ironRust },
  });
  const highlight = { emissive: new Color(PALETTE.highlight), emissiveIntensity: 0 };
  /** Laid rope that can glow. */
  const ropeMaterial = () => new MeshStandardMaterial({ ...MATERIALS.rope, ...rope, ...highlight, color: '#ffffff' });
  return {
    wood: new MeshStandardMaterial({ ...MATERIALS.wood, ...wood, color: WOOD_TINT, roughness: 1 }),
    movingWood: new MeshStandardMaterial({ ...MATERIALS.wood, ...wood, ...highlight, color: MOVING_WOOD_TINT, roughness: 1 }),
    iron: new MeshStandardMaterial({ ...MATERIALS.iron, ...iron, color: '#ffffff', roughness: 1, normalScale: new Vector2(0.7, 0.7) }),
    lead: new MeshStandardMaterial({ ...MATERIALS.lead, normalMap: iron.normalMap, normalScale: new Vector2(0.5, 0.5) }),
    ropes: [ropeMaterial(), ropeMaterial()],
    hoistRope: ropeMaterial(),
  };
}

/** The rig's materials; freed when the component leaves the page (the baked textures stay with the renderer). */
export function useRigMaterials(): RigMaterials {
  const gl = useThree((state) => state.gl);
  const materials = useMemo(() => createRigMaterials(gl), [gl]);
  useEffect(() => () => {
    for (const material of Object.values(materials).flat() as MeshStandardMaterial[]) material.dispose();
  }, [materials]);
  return materials;
}
