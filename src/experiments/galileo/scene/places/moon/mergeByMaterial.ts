/**
 * Merges static child meshes of a Three.js Group by material into one Mesh per material.
 * Preserves exact transforms, UVs, normals, shadows, and appearance while slashing draw calls.
 */
import { Group, Mesh, type BufferGeometry, type Material } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Normalizes a geometry into a non-indexed copy with position, normal, and uv attributes. */
function normalizeGeometry(source: BufferGeometry): BufferGeometry {
  const flat = source.index ? source.toNonIndexed() : source.clone();
  if (!flat.getAttribute('normal')) flat.computeVertexNormals();
  // Keep only the standard attributes shared across primitives so mergeGeometries never fails.
  for (const name of Object.keys(flat.attributes)) {
    if (name !== 'position' && name !== 'normal' && name !== 'uv') {
      flat.deleteAttribute(name);
    }
  }
  return flat;
}

/**
 * Replaces all child meshes inside `root` with one merged mesh per unique material.
 * Returns the newly created merged geometries so the caller can dispose them cleanly.
 */
export function mergeGroupByMaterial(root: Group): BufferGeometry[] {
  root.updateMatrixWorld(true);
  const rootInverse = root.matrixWorld.clone().invert();

  const buckets = new Map<
    Material,
    { parts: BufferGeometry[]; castShadow: boolean; receiveShadow: boolean; name: string }
  >();
  const sourceGeometries = new Set<BufferGeometry>();

  root.traverse((obj) => {
    if (!(obj instanceof Mesh)) return;
    const rawMat = obj.material as Material | Material[];
    const mat = Array.isArray(rawMat) ? rawMat[0] : rawMat;
    if (!mat) return;
    const geo = obj.geometry as BufferGeometry;
    sourceGeometries.add(geo);
    const localMatrix = rootInverse.clone().multiply(obj.matrixWorld);
    const part = normalizeGeometry(geo);
    part.applyMatrix4(localMatrix);

    const bucket = buckets.get(mat);
    if (bucket) {
      bucket.parts.push(part);
      bucket.castShadow = bucket.castShadow || obj.castShadow;
      bucket.receiveShadow = bucket.receiveShadow || obj.receiveShadow;
    } else {
      buckets.set(mat, {
        parts: [part],
        castShadow: obj.castShadow,
        receiveShadow: obj.receiveShadow,
        name: obj.name || `${root.name}-part`,
      });
    }
  });

  // Remove old hierarchy children and free source geometries that are no longer referenced.
  root.clear();
  for (const g of sourceGeometries) g.dispose();

  const created: BufferGeometry[] = [];
  for (const [mat, bucket] of buckets) {
    const merged = mergeGeometries(bucket.parts, false);
    for (const part of bucket.parts) part.dispose();
    if (!merged) continue;
    const mesh = new Mesh(merged, mat);
    mesh.name = bucket.name;
    mesh.castShadow = bucket.castShadow;
    mesh.receiveShadow = bucket.receiveShadow;
    root.add(mesh);
    created.push(merged);
  }
  return created;
}
