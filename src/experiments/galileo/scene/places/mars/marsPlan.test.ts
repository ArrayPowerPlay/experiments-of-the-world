/**
 * Tests for the Mars diorama layout, clearance, animation determinism, and triangle budgets.
 * Written before implementation to lock the scene contract of this place.
 */
import { describe, expect, it } from 'vitest';
import { LANE_X, MAST } from '../../../layout';
import { SOIL_RADIUS } from '../../ground/groundPlan';
import { buildMarsEdge, buildMarsRocks, buildMarsSurface } from './marsGeometry';
import {
  DUST_DEVIL_PATH,
  ROVER_PLACEMENT,
  dustDevilPosition,
  isDropLaneClear,
  marsHeight,
  rockPlacements,
  roverMastPose,
} from './marsPlan';

describe('marsHeight', () => {
  it('keeps the landing spots strictly flat at y = 0', () => {
    expect(marsHeight(LANE_X[0], 0)).toBe(0);
    expect(marsHeight(LANE_X[1], 0)).toBe(0);
    expect(marsHeight(MAST.x, MAST.z)).toBe(0);
  });

  it('keeps the entire drop and carry corridor flat at y = 0', () => {
    for (let x = 0.4; x <= 4.8; x += 0.4) {
      for (let z = -1.6; z <= 1.6; z += 0.4) {
        expect(marsHeight(x, z)).toBe(0);
      }
    }
  });

  it('creates gentle relief outside the flat area without overflowing the miniature', () => {
    let maxHeight = 0;
    for (let r = 6.5; r < SOIL_RADIUS - 0.1; r += 0.5) {
      for (let a = 0; a < Math.PI * 2; a += 0.5) {
        const h = marsHeight(Math.cos(a) * r, Math.sin(a) * r);
        expect(h).toBeGreaterThanOrEqual(-0.25);
        expect(h).toBeLessThanOrEqual(1.6);
        maxHeight = Math.max(maxHeight, h);
      }
    }
    expect(maxHeight).toBeGreaterThan(0.15);
  });
});

describe('placements', () => {
  it('keeps every rock and mesa outside the landing and carry lane and inside the rim', () => {
    const rocks = rockPlacements(true);
    expect(rocks.length).toBeGreaterThan(15);
    for (const rock of rocks) {
      expect(isDropLaneClear(rock.x, rock.z, rock.radius + 0.25)).toBe(true);
      expect(Math.hypot(rock.x, rock.z) + rock.radius * 0.6).toBeLessThan(SOIL_RADIUS);
    }
  });

  it('gives small stones plain unlayered shapes and ensures no two mesas or outcrops share a seed or height', () => {
    const rocks = rockPlacements(true);
    const small = rocks.filter((r) => r.kind === 'boulder' || r.kind === 'pebble');
    expect(small.length).toBeGreaterThan(15);
    for (const stone of small) {
      expect(stone.layers).toBe(1);
    }
    const large = rocks.filter((r) => r.kind === 'mesa' || r.kind === 'outcrop');
    expect(large.length).toBeGreaterThanOrEqual(8);
    expect(new Set(large.map((r) => r.seed)).size).toBe(large.length);
    expect(new Set(large.map((r) => r.height.toFixed(3))).size).toBe(large.length);
  });

  it('emits UV coordinates for the baked rock texture and stays well under triangle budgets', () => {
    const fullTris = (g: ReturnType<typeof buildMarsSurface>) => {
      const idx = g.getIndex();
      return idx ? idx.count / 3 : g.getAttribute('position').count / 3;
    };
    const surfFull = buildMarsSurface(true);
    const surfLite = buildMarsSurface(false);
    const edgeFull = buildMarsEdge(true);
    const rocksFull = buildMarsRocks(true);
    const rocksLite = buildMarsRocks(false);

    expect(rocksFull.getAttribute('uv')).toBeDefined();
    expect(rocksFull.getAttribute('uv').count).toBe(rocksFull.getAttribute('position').count);
    expect(rocksFull.getAttribute('color')).toBeDefined();

    const totalFull = fullTris(surfFull) + fullTris(edgeFull) + fullTris(rocksFull);
    expect(totalFull).toBeLessThan(120_000);
    expect(fullTris(surfLite)).toBeLessThan(fullTris(surfFull));
    expect(fullTris(rocksLite)).toBeLessThan(fullTris(rocksFull));

    surfFull.dispose();
    surfLite.dispose();
    edgeFull.dispose();
    rocksFull.dispose();
    rocksLite.dispose();
  });

  it('places the rover on the left side outside the drop lane', () => {
    expect(ROVER_PLACEMENT.x).toBeLessThan(0);
    expect(isDropLaneClear(ROVER_PLACEMENT.x, ROVER_PLACEMENT.z, 1.3)).toBe(true);
    expect(Math.hypot(ROVER_PLACEMENT.x, ROVER_PLACEMENT.z)).toBeLessThan(SOIL_RADIUS - 1.5);
  });

  it('moves the dust devil smoothly along a far-away arc', () => {
    const p0 = dustDevilPosition(0);
    const p1 = dustDevilPosition(0.01);
    expect(Math.hypot(p0.x, p0.z)).toBeGreaterThan(DUST_DEVIL_PATH.radius - 1.5);
    expect(isDropLaneClear(p0.x, p0.z, 2.5)).toBe(true);
    expect(Math.hypot(p1.x - p0.x, p1.z - p0.z)).toBeLessThan(0.05);
  });

  it('computes deterministic, smooth rover mast motion', () => {
    const a = roverMastPose(1.5);
    const b = roverMastPose(1.5);
    const c = roverMastPose(1.51);
    expect(a).toEqual(b);
    expect(Math.abs(c.yaw - a.yaw)).toBeLessThan(0.02);
    expect(Math.abs(c.pitch - a.pitch)).toBeLessThan(0.02);
  });
});

describe('geometry budgets', () => {
  it('stays well under 250k triangles and reduces detail for narrow viewports', () => {
    const fullTris = (g: ReturnType<typeof buildMarsSurface>) => {
      const idx = g.getIndex();
      return idx ? idx.count / 3 : g.getAttribute('position').count / 3;
    };
    const surfFull = buildMarsSurface(true);
    const surfLite = buildMarsSurface(false);
    const edgeFull = buildMarsEdge(true);
    const rocksFull = buildMarsRocks(true);
    const rocksLite = buildMarsRocks(false);

    const totalFull = fullTris(surfFull) + fullTris(edgeFull) + fullTris(rocksFull);
    expect(totalFull).toBeLessThan(120_000);
    expect(fullTris(surfLite)).toBeLessThan(fullTris(surfFull));
    expect(fullTris(rocksLite)).toBeLessThan(fullTris(rocksFull));

    surfFull.dispose();
    surfLite.dispose();
    edgeFull.dispose();
    rocksFull.dispose();
    rocksLite.dispose();
  });
});
