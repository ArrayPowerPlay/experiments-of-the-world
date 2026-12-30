/**
 * Joins still objects that share a surface into one mesh each. A room full of furniture then costs the graphics card a handful of
 * draw calls and not hundreds, in the picture and again in the shadow map, and it looks the same.
 */
import { BufferAttribute, Material, Matrix4, Mesh, MeshStandardMaterial, type BufferGeometry, type Object3D } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Textures and numbers that must be equal for two materials to count as the same surface. Colour is not among them. */
const TEXTURES = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'bumpMap', 'aoMap', 'emissiveMap', 'envMap'] as const;
const NUMBERS = ['metalness', 'side', 'envMapIntensity', 'emissiveIntensity', 'bumpScale', 'polygonOffsetFactor', 'polygonOffsetUnits'] as const;

/** The joined meshes, and the way back. */
export interface MergedStatic {
  readonly meshes: readonly Mesh[];
  /** Shows the originals again and frees the joined meshes. */
  undo: () => void;
}

/** Whether an object can be joined: opaque, an ordinary material, not mirrored, nothing hanging from it. */
function isPlain(object: Object3D): object is Mesh<BufferGeometry, MeshStandardMaterial> {
  if (!(object instanceof Mesh) || object.type !== 'Mesh' || !object.visible || object.children.length > 0) return false;
  const material: unknown = object.material;
  return material instanceof MeshStandardMaterial && material.type === 'MeshStandardMaterial'
    && !material.transparent && material.opacity === 1 && material.alphaTest === 0 && !material.alphaMap && !material.displacementMap
    && material.colorWrite && material.depthWrite && material.depthTest && !material.vertexColors && !material.wireframe
    && material.onBeforeCompile === Material.prototype.onBeforeCompile && object.matrixWorld.determinant() > 0;
}

/** Roughness without a texture is rounded to tenths: nobody sees the difference, and many more objects can be joined. */
const roughnessOf = (material: MeshStandardMaterial) => (material.roughnessMap ? material.roughness : Math.round(material.roughness * 10) / 10);

/** Text that is equal for objects that can become one mesh. */
function surfaceKey({ material, castShadow, receiveShadow, renderOrder }: Mesh<BufferGeometry, MeshStandardMaterial>): string {
  return [
    castShadow, receiveShadow, renderOrder, material.flatShading, material.polygonOffset, material.emissive.getHex(), roughnessOf(material),
    ...material.normalScale.toArray(),
    ...TEXTURES.map((name) => material[name]?.uuid ?? ''),
    ...NUMBERS.map((name) => material[name]),
  ].join('|');
}

/** A copy of an object's shape, moved to its place, with its colour written into every corner. */
function placedShape(mesh: Mesh<BufferGeometry, MeshStandardMaterial>, toRoot: Matrix4): BufferGeometry {
  const shape = mesh.geometry.clone().applyMatrix4(new Matrix4().multiplyMatrices(toRoot, mesh.matrixWorld));
  const { count } = shape.getAttribute('position');
  if (!shape.getAttribute('normal')) shape.computeVertexNormals();
  if (!shape.getAttribute('uv')) shape.setAttribute('uv', new BufferAttribute(new Float32Array(count * 2), 2));
  if (!shape.index) shape.setIndex(Array.from({ length: count }, (_, i) => i));
  for (const name of Object.keys(shape.attributes)) if (!['position', 'normal', 'uv'].includes(name)) shape.deleteAttribute(name);
  shape.clearGroups();
  const { r, g, b } = mesh.material.color;
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) colors.set([r, g, b], i * 3);
  return shape.setAttribute('color', new BufferAttribute(colors, 3));
}

/**
 * Joins everything below `root` that never moves. The originals stay in the tree but are hidden; add the returned meshes next to them,
 * in the coordinates of `root`. See-through objects and special materials are left alone.
 */
export function mergeStatic(root: Object3D): MergedStatic {
  root.updateWorldMatrix(true, true);
  const toRoot = root.matrixWorld.clone().invert();
  const surfaces = new Map<string, Mesh<BufferGeometry, MeshStandardMaterial>[]>();
  root.traverseVisible((object) => {
    if (!isPlain(object)) return;
    const key = surfaceKey(object);
    surfaces.set(key, [...(surfaces.get(key) ?? []), object]);
  });

  const meshes = [...surfaces.values()].map((originals) => {
    const first = originals[0]!;
    const shapes = originals.map((mesh) => placedShape(mesh, toRoot));
    const material = first.material.clone();
    material.color.set('#ffffff');
    material.vertexColors = true;
    material.roughness = roughnessOf(first.material);
    const mesh = new Mesh(mergeGeometries(shapes), material);
    mesh.name = `merged-${first.name || 'surface'}`;
    ({ castShadow: mesh.castShadow, receiveShadow: mesh.receiveShadow, renderOrder: mesh.renderOrder } = first);
    shapes.forEach((shape) => shape.dispose());
    return mesh;
  });
  const hidden = [...surfaces.values()].flat();
  hidden.forEach((mesh) => { mesh.visible = false; });

  return {
    meshes,
    undo: () => {
      hidden.forEach((mesh) => { mesh.visible = true; });
      meshes.forEach((mesh) => { mesh.geometry.dispose(); (mesh.material as Material).dispose(); });
    },
  };
}
