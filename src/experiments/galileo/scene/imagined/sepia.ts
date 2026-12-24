/** Everything drawn in see-through sepia, the sign of the imagined world: copies of the objects, their threads, marks and the link. */
import { BoxGeometry, CylinderGeometry, DoubleSide, FrontSide, Group, InstancedMesh, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D } from 'three';
import type { ObjectId } from '../../types';
import { objectParts } from '../objects/library';
import type { GhostLook } from '../objects/materials';

/** Darkest and lightest brown of a copy, the ink of threads and link, and the red chalk of the time marks. */
const DARK = '#341503';
const LIGHT = '#b0733a';
/** Flat things have no dark outline, so they are drawn darker to stand out from the parchment. */
const LIGHT_FLAT = '#6b3c17';
/** Hue of all light on a copy. */
const WARM = '#e08c48';
const SEPIA_INK = '#5a3216';
export const RED_CHALK = '#8c3520';
/** Opacity of a finished copy. */
const COPY_OPACITY = 0.68;

/** Nothing here ever catches the pointer. */
function ignorePointer(): void { /* never hit */ }

/** GLSL text of a hex colour in linear light. */
function glslColour(hex: string): string {
  const [r, g, b] = new MeshBasicMaterial({ color: hex }).color.toArray();
  return `vec3(${r!.toFixed(4)}, ${g!.toFixed(4)}, ${b!.toFixed(4)})`;
}

/**
 * The object as an old brown drawing: its own light and dark become shades of sepia. A dark, dense outline, a shaded side and
 * a soft spot of light keep it round although one can see through it.
 */
function sepiaMaterial(look: GhostLook): MeshStandardMaterial {
  const material = new MeshStandardMaterial({
    color: look.tone ?? '#ffffff', map: look.map ?? null, vertexColors: look.vertexColors ?? false,
    side: look.twoSided ? DoubleSide : FrontSide, roughness: 0.85, transparent: true, opacity: 0, depthWrite: false,
  });
  material.forceSinglePass = true;
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
      float grey = sqrt(dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)));
      diffuseColor.rgb = mix(${glslColour(DARK)}, ${glslColour(look.twoSided ? LIGHT_FLAT : LIGHT)}, smoothstep(0.05, 0.95, grey));`)
      .replace('#include <opaque_fragment>', `
      float rim = 1.0 - abs(dot(normal, normalize(vViewPosition)));
      rim = ${look.twoSided ? '0.0' : 'rim * rim * rim'};
      float shadeSide = 0.5;
      #if NUM_DIR_LIGHTS > 0
        shadeSide = smoothstep(0.7, -0.5, dot(normal, directionalLights[0].direction));
        outgoingLight += vec3(1.0, 0.82, 0.55) * 0.28 * pow(max(dot(normal, normalize(directionalLights[0].direction + normalize(vViewPosition))), 0.0), 20.0);
      #endif
      // Only the brightness of the light is kept: a drawing in one ink has no blue sky in it.
      outgoingLight = dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722)) * ${glslColour(WARM)} * 2.1;
      outgoingLight = mix(outgoingLight, ${glslColour(DARK)}, 0.7 * rim + 0.3 * shadeSide);
      diffuseColor.a = min(1.0, diffuseColor.a * (0.86 + 0.35 * rim + 0.22 * shadeSide));
      #include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => `sepia-${look.twoSided ?? false}`;
  return material;
}

/** One see-through copy that can turn into any of the objects. */
export class SepiaCopy {
  readonly group = new Group();
  private id: ObjectId | null = null;

  /** Shows the shape of `id`; does nothing when it already has it. */
  become(id: ObjectId): void {
    if (id === this.id) return;
    this.clear();
    this.id = id;
    for (const { geometry, look } of objectParts(id).ghost) {
      const mesh = new Mesh(geometry, sepiaMaterial(look));
      mesh.raycast = ignorePointer;
      this.group.add(mesh);
    }
  }

  /** `presence` 0..1: how far the copy has appeared. */
  fade(presence: number): void {
    this.group.visible = presence > 0.004;
    for (const mesh of this.group.children as Mesh<BoxGeometry, MeshStandardMaterial>[]) mesh.material.opacity = COPY_OPACITY * presence;
  }

  /** Frees the materials; the shapes belong to the library. */
  clear(): void {
    for (const mesh of this.group.children as Mesh<BoxGeometry, MeshStandardMaterial>[]) mesh.material.dispose();
    this.group.clear();
    this.id = null;
  }
}

const helper = new Object3D();

/** Many short straight ink strokes in one draw call: threads, time marks, dashes. */
export class SepiaStrokes {
  readonly mesh: InstancedMesh<CylinderGeometry, MeshBasicMaterial>;

  constructor(capacity: number, colour = SEPIA_INK) {
    const material = new MeshBasicMaterial({ color: colour, transparent: true, depthWrite: false });
    this.mesh = new InstancedMesh(new CylinderGeometry(1, 1, 1, 6), material, capacity);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    this.mesh.raycast = ignorePointer;
  }

  /** Lays stroke number `index` between two points of the plane z = `z0`..`z1`. */
  lay(index: number, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, radius: number): void {
    const { mesh } = this;
    if (index >= mesh.instanceMatrix.count) return;
    helper.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    // The stroke is built along y; `lookAt` turns z towards the end, so the shape is turned to z once more.
    helper.up.set(0, 0, 1);
    helper.lookAt(x1, y1, z1);
    helper.rotateX(Math.PI / 2);
    helper.scale.set(radius, Math.max(1e-4, Math.hypot(x1 - x0, y1 - y0, z1 - z0)), radius);
    helper.updateMatrix();
    mesh.setMatrixAt(index, helper.matrix);
    mesh.instanceMatrix.needsUpdate = true;
  }

  /** Shows the first `count` strokes. */
  show(count: number, opacity: number): void {
    this.mesh.count = Math.min(count, this.mesh.instanceMatrix.count);
    this.mesh.visible = count > 0 && opacity > 0.004;
    this.mesh.material.opacity = opacity;
  }

  /** Frees the memory on the graphics card. */
  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.mesh.dispose();
  }
}
