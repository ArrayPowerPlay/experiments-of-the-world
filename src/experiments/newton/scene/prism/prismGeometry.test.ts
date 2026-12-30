/**
 * Unit tests for the prism geometry, stand layout helpers, and presence easing.
 * Ensures equilateral dimensions, triangle budgets, safe clearance, and smooth floor emergence.
 */
import { describe, expect, it } from 'vitest';
import { APEX_DEG, BOARD, LIGHT_NM, PRISM, ROOM, TURN_RANGE } from '../../layout';
import { boardHoleY, prismPose, prismVertices, secondPrismPose } from '../../physics';
import type { GlassId, LightPoint } from '../../types';
import {
  buildPrismTriangle,
  createBeveledPrismGeometry,
  createBoardGeometry,
  createBrassCollarGeometry,
  createPrismEndCapGeometry,
  createTurnedColumnGeometry,
  createWoodBaseGeometry,
  prismTriangleBudget,
} from './prismGeometry';
import {
  BOARD_STYLE,
  boardElevation,
  DEFAULT_FIRST_POSE,
  DEFAULT_HOLE_Y,
  DEFAULT_SECOND_POSE,
  knobPosition,
  presenceEase,
  STAND,
  standRodMetrics,
} from './prismStandLayout';

/** Minimum Euclidean distance between a point and a 2D line segment. */
function pointToSegmentDist(p: LightPoint, a: LightPoint, b: LightPoint): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  const t = lenSq > 0 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq)) : 0;
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

/** Returns true when point p lies strictly inside triangle (a,b,c). */
function pointInTriangle(p: LightPoint, [a, b, c]: [LightPoint, LightPoint, LightPoint]): boolean {
  const sign = (p1: LightPoint, p2: LightPoint, p3: LightPoint) =>
    (p1.x - p3.x) * (p2.y - p3.y) - (p2.x - p3.x) * (p1.y - p3.y);
  const d1 = sign(p, a, b);
  const d2 = sign(p, b, c);
  const d3 = sign(p, c, a);
  const hasNeg = d1 < 0 || d2 < 0 || d3 < 0;
  const hasPos = d1 > 0 || d2 > 0 || d3 > 0;
  return !(hasNeg && hasPos);
}

/** Exact minimum distance between two convex triangles (0 if overlapping). */
function triangleDistance(t1: [LightPoint, LightPoint, LightPoint], t2: [LightPoint, LightPoint, LightPoint]): number {
  for (const p of t1) {
    if (pointInTriangle(p, t2)) return 0;
  }
  for (const p of t2) {
    if (pointInTriangle(p, t1)) return 0;
  }
  let best = Infinity;
  for (let i = 0; i < 3; i++) {
    const a1 = t1[i]!;
    const b1 = t1[(i + 1) % 3]!;
    const a2 = t2[i]!;
    const b2 = t2[(i + 1) % 3]!;
    for (const p of t2) best = Math.min(best, pointToSegmentDist(p, a1, b1));
    for (const p of t1) best = Math.min(best, pointToSegmentDist(p, a2, b2));
  }
  return best;
}

describe('prismStandLayout', () => {
  it('computes equilateral triangle vertices matching APEX_DEG and PRISM.side', () => {
    const [apex, left, right] = buildPrismTriangle(PRISM.side);
    const height = (PRISM.side * Math.sqrt(3)) / 2;

    expect(apex.x).toBeCloseTo(0, 5);
    expect(apex.y).toBeCloseTo((2 * height) / 3, 5);
    expect(left.x).toBeCloseTo(-PRISM.side / 2, 5);
    expect(left.y).toBeCloseTo(-height / 3, 5);
    expect(right.x).toBeCloseTo(PRISM.side / 2, 5);
    expect(right.y).toBeCloseTo(-height / 3, 5);
    expect(APEX_DEG).toBe(60);
  });

  it('keeps the stand crossbar clear of the prism at any rotation', () => {
    const metrics = standRodMetrics(DEFAULT_FIRST_POSE.y, PRISM.side);
    const circumradius = PRISM.side / Math.sqrt(3);

    expect(metrics.baseTopY).toBeGreaterThan(ROOM.yFloor);
    expect(metrics.collarY).toBeGreaterThan(metrics.baseTopY);
    expect(metrics.crossbarY).toBeLessThan(DEFAULT_FIRST_POSE.y - circumradius);
    expect(metrics.rodBottomY).toBeLessThanOrEqual(metrics.collarY);
    expect(metrics.rodTopY).toBeCloseTo(metrics.crossbarY, 5);
  });

  it('handles low second-prism poses without breaking rod continuity', () => {
    const lowPoseY = 1.6;
    const metrics = standRodMetrics(lowPoseY, PRISM.side);
    expect(metrics.rodTopY).toBeGreaterThan(ROOM.yFloor);
    expect(metrics.rodBottomY).toBeGreaterThanOrEqual(ROOM.yFloor);
  });

  it('eases presence smoothly from 0 to 1 and clamps outside range', () => {
    expect(presenceEase(-0.5)).toBe(0);
    expect(presenceEase(0)).toBe(0);
    expect(presenceEase(0.5)).toBeGreaterThan(0.4);
    expect(presenceEase(0.5)).toBeLessThan(0.6);
    expect(presenceEase(1)).toBe(1);
    expect(presenceEase(2)).toBe(1);
  });

  it('computes board elevation relative to the floor', () => {
    const elev = boardElevation(DEFAULT_HOLE_Y, BOARD.height);
    expect(elev.boardCenterY).toBeCloseTo(DEFAULT_HOLE_Y, 5);
    expect(elev.boardBottomY).toBeCloseTo(DEFAULT_HOLE_Y - BOARD.height / 2, 5);
    expect(elev.boardBottomY).toBeGreaterThan(ROOM.yFloor);
  });

  it('provides sensible default poses derived from layout.ts', () => {
    expect(DEFAULT_FIRST_POSE.x).toBe(PRISM.x);
    expect(DEFAULT_FIRST_POSE.y).toBeCloseTo(PRISM.y, 4);
    expect(DEFAULT_SECOND_POSE.angleDeg).toBeCloseTo(180, 1);
  });
});

describe('prismGeometry', () => {
  it('builds a beveled triangular prism centred at the origin within budget', () => {
    const geo = createBeveledPrismGeometry(PRISM.side, PRISM.length, 0.025);
    geo.computeBoundingBox();
    const box = geo.boundingBox!;

    expect(box.max.z - box.min.z).toBeCloseTo(PRISM.length, 1);
    expect((box.max.z + box.min.z) / 2).toBeCloseTo(0, 3);
    expect(prismTriangleBudget(geo)).toBeLessThan(2000);
    geo.dispose();
  });

  it('builds turned wooden stand parts and brass collar within triangle budgets', () => {
    const base = createWoodBaseGeometry();
    const col = createTurnedColumnGeometry(0.8);
    const collar = createBrassCollarGeometry();

    expect(prismTriangleBudget(base)).toBeLessThan(4000);
    expect(prismTriangleBudget(col)).toBeLessThan(3000);
    expect(prismTriangleBudget(collar)).toBeLessThan(2500);

    base.dispose();
    col.dispose();
    collar.dispose();
  });

  it('builds the upright hole board with a real aperture hole and valid bounds', () => {
    const board = createBoardGeometry(1.1, BOARD.height, 0.08, BOARD.holeRadius);
    board.computeBoundingBox();
    const box = board.boundingBox!;

    expect(box.max.y - box.min.y).toBeCloseTo(BOARD.height, 1);
    expect(box.max.z - box.min.z).toBeCloseTo(1.1, 1);
    expect(prismTriangleBudget(board)).toBeLessThan(3000);
    board.dispose();
  });
});

describe('full TURN_RANGE clearance and rod lengths', () => {
  const glasses: GlassId[] = ['crown', 'flint'];

  it('keeps both prisms, stands, frames, arms, and board strictly separated over TURN_RANGE', () => {
    let minPrismGap = Infinity;
    let maxPrismY = -Infinity;
    let minPrismY = Infinity;
    let worstConfig = '';

    for (const glass of glasses) {
      for (let turn = TURN_RANGE.min; turn <= TURN_RANGE.max; turn += 1) {
        const p1 = prismPose({ glass, prismTurnDeg: turn });
        const v1 = prismVertices(p1, PRISM.side);
        const m1 = standRodMetrics(p1.y, PRISM.side);
        const minY1 = Math.min(...v1.map((v) => v.y));
        const maxY1 = Math.max(...v1.map((v) => v.y));

        expect(m1.rodTopY).toBeCloseTo(m1.crossbarY, 5);
        expect(m1.rodBottomY).toBeLessThan(m1.collarY);
        expect(m1.crossbarY).toBeLessThan(minY1 - 0.05);
        expect(maxY1).toBeLessThan(ROOM.yTop);
        expect(minY1).toBeGreaterThan(ROOM.yFloor);

        // Alone mode: second prism sits close at SECOND_X.alone = 0.1
        const p2Alone = secondPrismPose({ glass, prismTurnDeg: turn, board: false, boardNm: LIGHT_NM.middle });
        const v2Alone = prismVertices(p2Alone, PRISM.side);
        const m2Alone = standRodMetrics(p2Alone.y, PRISM.side);
        const minY2 = Math.min(...v2Alone.map((v) => v.y));
        const maxY2 = Math.max(...v2Alone.map((v) => v.y));
        const gap = triangleDistance(v1, v2Alone);
        if (gap < minPrismGap) {
          minPrismGap = gap;
          worstConfig = `${glass} turn=${turn} gap=${gap.toFixed(3)} p1=(${p1.x.toFixed(2)},${p1.y.toFixed(2)},${p1.angleDeg.toFixed(1)}) p2=(${p2Alone.x.toFixed(2)},${p2Alone.y.toFixed(2)},${p2Alone.angleDeg.toFixed(1)})`;
        }
        maxPrismY = Math.max(maxPrismY, maxY1, maxY2);
        minPrismY = Math.min(minPrismY, minY1, minY2);

        expect(Math.abs(p2Alone.x - p1.x)).toBeGreaterThan(STAND.baseRadius * 2 + 0.08);
        expect(m2Alone.rodTopY).toBeCloseTo(m2Alone.crossbarY, 5);
        expect(m2Alone.rodBottomY).toBeLessThan(m2Alone.collarY);
        expect(m2Alone.crossbarY).toBeLessThan(minY2 - 0.05);
        expect(maxY2).toBeLessThan(ROOM.yTop);

        // Board mode: check both prisms clear the board face and rods stay valid
        for (const boardNm of [LIGHT_NM.violet, LIGHT_NM.middle, LIGHT_NM.red]) {
          const holeY = boardHoleY({ glass, prismTurnDeg: turn, boardNm });
          const elev = boardElevation(holeY, BOARD.height);
          const p2Board = secondPrismPose({ glass, prismTurnDeg: turn, board: true, boardNm });
          const v2Board = prismVertices(p2Board, PRISM.side);
          const m2Board = standRodMetrics(p2Board.y, PRISM.side);

          expect(elev.boardBottomY).toBeGreaterThan(ROOM.yFloor);
          expect(elev.boardCenterY + BOARD.height / 2).toBeLessThan(ROOM.yTop);
          expect(Math.max(...v1.map((v) => v.x))).toBeLessThan(BOARD.x - BOARD_STYLE.thickness / 2 - 0.1);
          expect(Math.min(...v2Board.map((v) => v.x))).toBeGreaterThan(BOARD.x + BOARD_STYLE.thickness / 2 + 0.1);
          expect(m2Board.rodBottomY).toBeLessThan(m2Board.collarY);
          expect(m2Board.rodTopY).toBeCloseTo(m2Board.crossbarY, 5);
          expect(m2Board.crossbarY).toBeLessThan(Math.min(...v2Board.map((v) => v.y)) - 0.05);
        }
      }
    }

    // Report actual tightest gap if this fails.
    expect(minPrismGap, `tightest gap: ${worstConfig} y=[${minPrismY.toFixed(2)}, ${maxPrismY.toFixed(2)}]`).toBeGreaterThan(0.08);
  });

  it('places the turning knob on the apex corner claw outside the light and clear of the arm', () => {
    const apexY = PRISM.side / Math.sqrt(3);
    expect(STAND.knobRadius).toBeGreaterThan(apexY);

    const p0 = { x: -1.4, y: 4.0, angleDeg: 0 };
    const k0 = knobPosition(p0);
    expect(k0.x).toBeCloseTo(p0.x, 5);
    expect(k0.y).toBeCloseTo(p0.y + STAND.knobRadius, 5);
    expect(k0.z).toBeGreaterThan(PRISM.length / 2);

    // Inverted first prism puts the knob at the bottom apex corner claw, away from the light beam.
    const pInv = { x: -1.4, y: 4.0, angleDeg: 180 };
    const kInv = knobPosition(pInv);
    expect(kInv.x).toBeCloseTo(pInv.x, 5);
    expect(kInv.y).toBeCloseTo(pInv.y - STAND.knobRadius, 5);

    // Turning swings the knob along a circular arc around the rear pivot.
    const pTurn = { x: -1.4, y: 4.0, angleDeg: 195 };
    const kTurn = knobPosition(pTurn);
    expect(Math.hypot(kTurn.x - pTurn.x, kTurn.y - pTurn.y)).toBeCloseTo(STAND.knobRadius, 5);
    expect(kTurn.x).toBeGreaterThan(kInv.x);
  });

  it('builds the hollow triangular brass bezel frame within triangle budget', () => {
    const frame = createPrismEndCapGeometry(PRISM.side, STAND.capThickness);
    frame.computeBoundingBox();
    const box = frame.boundingBox!;
    expect(box.max.x - box.min.x).toBeGreaterThan(PRISM.side);
    expect(prismTriangleBudget(frame)).toBeLessThan(1500);
    frame.dispose();
  });
});
