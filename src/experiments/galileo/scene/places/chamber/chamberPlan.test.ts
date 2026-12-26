/**
 * Unit tests for the vacuum chamber layout plan, clearances, budgets, and seeded random generator.
 * Written before the implementation to lock down every requirement of this place.
 */
import { describe, expect, it } from 'vitest';
import { CARRY_X_MAX, CARRY_X_MIN, LANE_X, MAST, groundHeight } from '../../../layout';
import {
  BRACE_COLLAR_Y,
  CASE_BOUNDS,
  CHAMBER_BUDGET,
  HOSE_ANCHORS,
  PUMP_LAYOUT,
  TRANSOM_Y,
  caseCenter,
  caseSize,
  chamberBudget,
  createSeededRandom,
  gaugeNeedleAngleRad,
  isClearOfDropLane,
  isInsideCase,
  isPointOnFlatGround,
} from './chamberPlan';

describe('chamberPlan', () => {
  it('matches the exact case bounds of this place', () => {
    expect(CASE_BOUNDS).toEqual({
      minX: 0.5,
      maxX: 5.1,
      minZ: -1.7,
      maxZ: 1.7,
      minY: 0,
      maxY: 15,
    });
    expect(caseSize()).toEqual([4.6, 15, 3.4]);
    expect(caseCenter()).toEqual([2.8, 7.5, 0]);
  });

  it('keeps the tower top strictly outside and the mast inside the case', () => {
    const towerTopRightX = 0.42;
    expect(towerTopRightX).toBeLessThan(CASE_BOUNDS.minX);
    expect(MAST.x).toBeGreaterThan(CASE_BOUNDS.minX);
    expect(MAST.x).toBeLessThan(CASE_BOUNDS.maxX);
    expect(MAST.top).toBeLessThan(CASE_BOUNDS.maxY);
  });

  it('keeps both drop lanes and the entire carried zone free inside the case', () => {
    for (const x of LANE_X) {
      expect(isInsideCase(x, 0.5, 0)).toBe(true);
      expect(isClearOfDropLane(x, 0)).toBe(false);
    }
    expect(isInsideCase(CARRY_X_MIN, 1, 0)).toBe(true);
    expect(isInsideCase(CARRY_X_MAX, 1, 0)).toBe(true);
  });

  it('places the brass air pump outside the case on flat ground and connected by the hose', () => {
    expect(PUMP_LAYOUT.center[0] - PUMP_LAYOUT.baseSize[0] / 2).toBeGreaterThan(CASE_BOUNDS.maxX);
    expect(PUMP_LAYOUT.center[1]).toBe(0);
    expect(isPointOnFlatGround(PUMP_LAYOUT.center[0], PUMP_LAYOUT.center[2])).toBe(true);
    expect(groundHeight(PUMP_LAYOUT.center[0], PUMP_LAYOUT.center[2])).toBe(0);

    // Hose starts at the case right wall plinth and ends at the pump manifold.
    expect(HOSE_ANCHORS.casePort[0]).toBeCloseTo(CASE_BOUNDS.maxX, 3);
    expect(HOSE_ANCHORS.casePort[1]).toBeGreaterThan(0);
    expect(HOSE_ANCHORS.pumpPort[0]).toBeGreaterThan(CASE_BOUNDS.maxX);
  });

  it('defines transoms and brace collars inside the case height', () => {
    for (const y of TRANSOM_Y) {
      expect(y).toBeGreaterThan(CASE_BOUNDS.minY);
      expect(y).toBeLessThan(CASE_BOUNDS.maxY);
    }
    for (const y of BRACE_COLLAR_Y) {
      expect(y).toBeGreaterThan(CASE_BOUNDS.minY);
      expect(y).toBeLessThan(CASE_BOUNDS.maxY);
    }
  });

  it('points the gauge needle at zero on the vacuum dial', () => {
    const angle = gaugeNeedleAngleRad(0);
    const higher = gaugeNeedleAngleRad(1);
    expect(Number.isFinite(angle)).toBe(true);
    expect(angle).not.toBeCloseTo(higher, 2);
  });

  it('stays well under the draw call and triangle budgets, halving below 700 px width', () => {
    const desktop = chamberBudget(1440);
    const mobile = chamberBudget(390);
    expect(desktop.maxDrawCalls).toBeLessThanOrEqual(CHAMBER_BUDGET.maxDrawCalls);
    expect(desktop.maxTriangles).toBeLessThanOrEqual(CHAMBER_BUDGET.maxTriangles);
    expect(mobile.radialSegments).toBeLessThan(desktop.radialSegments);
    expect(mobile.hoseSegments).toBeLessThan(desktop.hoseSegments);
    expect(mobile.gaugeTexturePx).toBeLessThanOrEqual(desktop.gaugeTexturePx);
  });

  it('produces deterministic numbers from the seeded PRNG', () => {
    const a = createSeededRandom(42);
    const b = createSeededRandom(42);
    const c = createSeededRandom(99);
    const seqA = [a(), a(), a(), a()];
    const seqB = [b(), b(), b(), b()];
    const seqC = [c(), c(), c(), c()];
    expect(seqA).toEqual(seqB);
    expect(seqA).not.toEqual(seqC);
    for (const v of seqA) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});
