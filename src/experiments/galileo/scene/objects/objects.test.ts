/** Checks the promises other parts of the scene rely on: size, sharing, triangle budget and ghost settings. */
import { FrontSide, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { OBJECTS } from '../../physics';
import type { ObjectId } from '../../types';
import { seamDistance } from './basketball';
import { attachPoint, ghostMaterial, objectParts, releaseSharedMaterials, tieParts } from './library';
import { scatter } from './noise';
import { triangleCount, verticalRange } from './shapes';

const IDS = Object.keys(OBJECTS) as ObjectId[];

describe.each(IDS)('%s', (id) => {
  const r = OBJECTS[id].displayRadius;
  const solid = () => objectParts(id).solid.map((p) => p.geometry);
  const ghost = () => objectParts(id).ghost.map((p) => p.geometry);

  it('has its lowest point exactly displayRadius below its middle, ghost included', () => {
    expect(verticalRange(solid()).min).toBeCloseTo(-r, 5);
    expect(verticalRange(ghost()).min).toBeCloseTo(-r, 5);
  });

  it('reaches displayRadius upwards, except the flat feather', () => {
    const { max } = verticalRange(solid());
    if (id === 'feather') expect(max).toBeLessThan(r);
    else expect(max).toBeCloseTo(r, 5);
  });

  it('shares its resources between copies and reuses ghost materials of nearly equal opacity', () => {
    expect(objectParts(id)).toBe(objectParts(id));
    expect(tieParts(id)).toBe(tieParts(id));
    expect(ghostMaterial(id, 0, 0.5)).toBe(ghostMaterial(id, 0, 0.505));
    expect(ghostMaterial(id, 0, 0.5)).not.toBe(ghostMaterial(id, 0, 0.2));
  });

  it('stays inside the triangle budget and has only finite numbers', () => {
    const count = (list: ReturnType<typeof solid>) => list.reduce((sum, g) => sum + triangleCount(g), 0);
    const tie = tieParts(id).map((p) => p.geometry);
    expect(count(solid())).toBeLessThanOrEqual(15_000);
    expect(count(ghost())).toBeLessThanOrEqual(2_000);
    for (const g of [...solid(), ...ghost(), ...tie]) {
      for (const name of ['position', 'normal']) expect(g.getAttribute(name).array.every(Number.isFinite)).toBe(true);
    }
  });

  it('has a round skin whose normals point outwards', () => {
    if (id === 'feather') return;
    const g = solid()[0]!;
    const p = new Vector3(), n = new Vector3();
    let outwards = 0;
    const total = g.getAttribute('position').count;
    for (let i = 0; i < total; i += 1) {
      p.fromBufferAttribute(g.getAttribute('position'), i);
      n.fromBufferAttribute(g.getAttribute('normal'), i);
      if (p.dot(n) > 0) outwards += 1;
    }
    expect(outwards / total).toBeGreaterThan(0.9);
  });

  it('draws ghosts without hiding what is behind them', () => {
    const material = ghostMaterial(id, 0, 0.4);
    expect(material.depthWrite).toBe(false);
    expect(material.transparent).toBe(true);
    if (id !== 'feather') expect(material.side).toBe(FrontSide);
  });

  it('uses one shader for ghosts of every opacity, so that fading compiles nothing new', () => {
    expect(ghostMaterial(id, 0, 0.4).customProgramCacheKey()).toBe(ghostMaterial(id, 0, 0.1).customProgramCacheKey());
  });

  it('is tied at the middle of its top', () => {
    expect(attachPoint(id).toArray()).toEqual([0, r, 0]);
  });
});

describe('basketball seams', () => {
  const degrees = (a: number) => (a * Math.PI) / 180;
  it('has an equator, a meridian and curves at 14 and 46 degrees', () => {
    expect(seamDistance(0.6, 0, 0.8)).toBeCloseTo(0);
    expect(seamDistance(0.6, 0.8, 0)).toBeCloseTo(0);
    expect(seamDistance(Math.cos(degrees(14)), Math.sin(degrees(14)), 0)).toBeCloseTo(0);
    expect(seamDistance(0, -Math.sin(degrees(46)), Math.cos(degrees(46)))).toBeCloseTo(0);
  });
  it('measures real distance next to a curve', () => {
    expect(seamDistance(0, Math.sin(degrees(48)), Math.cos(degrees(48)))).toBeCloseTo(degrees(2), 2);
  });
});

describe('scatter', () => {
  it('returns the nearest point first', () => {
    const hit = scatter(3.2, 7.7, 1.1, { distance: 0, second: 0, id: 0 });
    expect(hit.distance).toBeLessThanOrEqual(hit.second);
  });
});

describe('releaseSharedMaterials', () => {
  it('disposes every cached object, tie and ghost material once while keeping them cached', () => {
    const solid = objectParts('cannonball').solid[0]!.material;
    const otherSolid = objectParts('musketBall').solid[0]!.material;
    const rope = tieParts('cannonball')[0]!.material;
    const sameRope = tieParts('musketBall')[0]!.material;
    const ghost = ghostMaterial('cannonball', 0, 0.4);
    expect(sameRope).toBe(rope);

    const seen = new Map<unknown, number>();
    const watch = (material: { addEventListener: (type: 'dispose', listener: () => void) => void; removeEventListener: (type: 'dispose', listener: () => void) => void }) => {
      const listener = () => { seen.set(material, (seen.get(material) ?? 0) + 1); };
      material.addEventListener('dispose', listener);
      return () => material.removeEventListener('dispose', listener);
    };
    const cleanup = [watch(solid), watch(otherSolid), watch(rope), watch(ghost)];
    try {
      releaseSharedMaterials();
      expect(seen.get(solid)).toBe(1);
      expect(seen.get(otherSolid)).toBe(1);
      expect(seen.get(rope)).toBe(1);
      expect(seen.get(ghost)).toBe(1);
      expect(objectParts('cannonball').solid[0]!.material).toBe(solid);
      expect(tieParts('cannonball')[0]!.material).toBe(rope);
    } finally {
      for (const unwatch of cleanup) unwatch();
    }
  });
});
