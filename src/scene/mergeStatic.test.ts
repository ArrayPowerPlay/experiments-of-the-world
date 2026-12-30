/** Tests of merging still objects: fewer draw calls, same places, colours and shadows. */
import { BoxGeometry, BufferAttribute, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, Texture } from 'three';
import { describe, expect, it } from 'vitest';
import { mergeStatic } from './mergeStatic';

/** One box with its own material, as JSX creates them. */
function box(params: ConstructorParameters<typeof MeshStandardMaterial>[0], x = 0) {
  const mesh = new Mesh(new BoxGeometry(1, 1, 1), new MeshStandardMaterial(params));
  mesh.position.x = x;
  return mesh;
}

/** Puts meshes into one group. */
const group = (...meshes: Mesh[]) => { const root = new Group(); root.add(...meshes); return root; };

describe('mergeStatic', () => {
  it('makes one mesh of objects that differ only in colour and place, and hides the originals', () => {
    const [red, blue] = [box({ color: '#ff0000' }, -3), box({ color: '#0000ff' }, 3)];
    const { meshes } = mergeStatic(group(red, blue));
    expect(meshes).toHaveLength(1);
    expect(red.visible || blue.visible).toBe(false);
    const { geometry } = meshes[0]!;
    geometry.computeBoundingBox();
    expect(geometry.boundingBox!.min.x).toBeCloseTo(-3.5);
    expect(geometry.boundingBox!.max.x).toBeCloseTo(3.5);
    const colors = geometry.getAttribute('color') as BufferAttribute;
    expect([colors.getX(0), colors.getZ(0)]).toEqual([1, 0]);
    expect([colors.getX(colors.count - 1), colors.getZ(colors.count - 1)]).toEqual([0, 1]);
  });

  it('counts places from the given group, also when that group stands elsewhere', () => {
    const root = group(box({}, 2));
    root.position.x = 50;
    const { meshes } = mergeStatic(root);
    meshes[0]!.geometry.computeBoundingBox();
    expect(meshes[0]!.geometry.boundingBox!.min.x).toBeCloseTo(1.5);
  });

  it('keeps different surfaces and different shadows apart', () => {
    const caster = box({});
    caster.castShadow = true;
    const { meshes } = mergeStatic(group(box({}), caster, box({ map: new Texture() }), box({ roughness: 0.2 }), box({ side: DoubleSide })));
    expect(meshes).toHaveLength(5);
    expect(meshes.filter((mesh) => mesh.castShadow)).toHaveLength(1);
  });

  it('leaves see-through and special materials as they are', () => {
    const glass = box({ transparent: true });
    const blocker = new Mesh(new BoxGeometry(1, 1, 1), new MeshBasicMaterial({ colorWrite: false }));
    expect(mergeStatic(group(glass, blocker)).meshes).toHaveLength(0);
    expect(glass.visible && blocker.visible).toBe(true);
  });

  it('shows the originals again when it is undone', () => {
    const one = box({});
    mergeStatic(group(one)).undo();
    expect(one.visible).toBe(true);
  });
});
