/**
 * Tests for pure geometry extraction helpers that turn a LightTrace into renderable beam data.
 */
import { describe, expect, it } from 'vitest';
import { BOARD, HOLE, LIGHT_NM, PRISM, WALL_X } from '../../layout';
import type { ColourPath, LightTrace } from '../../types';
import {
  extractBoardHits,
  extractSunbeamSegments,
  extractWallSpot,
  fanSegmentCount,
  isJoinedWhiteTrace,
  sampleLightAtPoint,
} from './beamMath';

/** Builds a clean 25-ray fixture trace for testing beam math without depending on physics/. */
function makeBandTrace(options?: {
  board?: boolean;
  boardNm?: number;
  secondWhite?: boolean;
  totalReflection?: boolean;
}): LightTrace {
  const count = 25;
  const paths: ColourPath[] = [];
  const boardNm = options?.boardNm ?? 540;

  for (let i = 0; i < count; i++) {
    const t = i / (count - 1); // 0 = red, 1 = violet
    const nm = LIGHT_NM.red + t * (LIGHT_NM.violet - LIGHT_NM.red);
    const entry = { x: PRISM.x - 0.3, y: PRISM.y + 0.1 };
    const exit = { x: PRISM.x + 0.3, y: PRISM.y + 0.1 + t * 0.15 };

    if (options?.totalReflection) {
      paths.push({
        wavelengthNm: nm,
        points: [
          { x: HOLE.x, y: HOLE.y },
          entry,
          { x: PRISM.x + 0.1, y: PRISM.y - 0.2 },
        ],
        splitsAt: 2,
        endsOn: 'prism',
      });
      continue;
    }

    if (options?.board) {
      const passes = Math.abs(nm - boardNm) <= 6;
      const boardY = PRISM.y + 0.3 + t * 1.4;
      if (!passes) {
        paths.push({
          wavelengthNm: nm,
          points: [{ x: HOLE.x, y: HOLE.y }, entry, exit, { x: BOARD.x, y: boardY }],
          splitsAt: 2,
          endsOn: 'board',
        });
      } else {
        paths.push({
          wavelengthNm: nm,
          points: [
            { x: HOLE.x, y: HOLE.y },
            entry,
            exit,
            { x: BOARD.x, y: boardY },
            { x: WALL_X, y: boardY + 0.6 },
          ],
          splitsAt: 2,
          endsOn: 'wall',
        });
      }
      continue;
    }

    if (options?.secondWhite) {
      const hit2Entry = { x: 0.7 - 0.2, y: PRISM.y + 0.2 + t * 0.45 };
      const hit2Exit = { x: 0.7 + 0.2, y: PRISM.y + 0.22 + t * 0.45 };
      paths.push({
        wavelengthNm: nm,
        points: [
          { x: HOLE.x, y: HOLE.y },
          entry,
          exit,
          hit2Entry,
          hit2Exit,
          { x: WALL_X, y: 2.8 + t * 0.12 },
        ],
        splitsAt: 2,
        endsOn: 'wall',
      });
      continue;
    }

    // Standard full spectrum band
    const wallY = 2.6 + t * 2.2;
    paths.push({
      wavelengthNm: nm,
      points: [{ x: HOLE.x, y: HOLE.y }, entry, exit, { x: WALL_X, y: wallY }],
      splitsAt: 2,
      endsOn: 'wall',
    });
  }

  return {
    paths,
    deviationDeg: options?.totalReflection ? null : 42,
    spreadDeg: options?.totalReflection ? null : 3.2,
    wall: options?.totalReflection
      ? 'dark'
      : options?.board
        ? 'single'
        : options?.secondWhite
          ? 'white'
          : 'band',
  };
}

describe('beamMath', () => {
  it('extracts the shared incoming sunbeam and internal prism segment', () => {
    const trace = makeBandTrace();
    const segs = extractSunbeamSegments(trace);
    expect(segs.incoming).not.toBeNull();
    expect(segs.incoming!.start.x).toBeCloseTo(HOLE.x, 4);
    expect(segs.incoming!.start.y).toBeCloseTo(HOLE.y, 4);
    expect(segs.incoming!.end.x).toBeCloseTo(PRISM.x - 0.3, 4);
    expect(segs.internal).not.toBeNull();
    expect(segs.internal!.start.x).toBeCloseTo(PRISM.x - 0.3, 4);
  });

  it('computes the full upright spectral band on the white wall', () => {
    const trace = makeBandTrace();
    const spot = extractWallSpot(trace);
    expect(spot.wall).toBe('band');
    expect(spot.yMin).toBeCloseTo(2.6, 3);
    expect(spot.yMax).toBeCloseTo(4.8, 3);
    expect(spot.redY).toBeLessThan(spot.violetY);
  });

  it('reports dark wall when rays totally reflect inside the prism', () => {
    const trace = makeBandTrace({ totalReflection: true });
    const spot = extractWallSpot(trace);
    expect(spot.wall).toBe('dark');
    expect(spot.hitCount).toBe(0);
  });

  it('extracts blocked board hits and single-colour wall spot when board is active', () => {
    const trace = makeBandTrace({ board: true, boardNm: 540 });
    const hits = extractBoardHits(trace);
    expect(hits.active).toBe(true);
    expect(hits.yMin).toBeLessThan(hits.yMax);
    expect(hits.holeY).toBeGreaterThan(hits.yMin);
    expect(hits.holeY).toBeLessThan(hits.yMax);

    const spot = extractWallSpot(trace);
    expect(spot.wall).toBe('single');
    expect(spot.dominantNm).toBeCloseTo(540, 0);
  });

  it('detects joined white output behind the second prism', () => {
    const trace = makeBandTrace({ secondWhite: true });
    expect(isJoinedWhiteTrace(trace)).toBe(true);
    const spot = extractWallSpot(trace);
    expect(spot.wall).toBe('white');
    expect(fanSegmentCount(trace)).toBeGreaterThanOrEqual(1);
  });

  it('samples light strictly inside lit beam regions and returns zero outside', () => {
    const trace = makeBandTrace();
    const out: [number, number, number] = [0, 0, 0];

    // Right inside the incoming sunbeam
    const midInX = (HOLE.x + PRISM.x - 0.3) * 0.5;
    const midInY = (HOLE.y + PRISM.y + 0.1) * 0.5;
    const inStrength = sampleLightAtPoint(trace, midInX, midInY, 0, out);
    expect(inStrength).toBeGreaterThan(0.5);
    expect(out[0]).toBeGreaterThan(0.7); // warm white

    // Far away from any beam
    const farStrength = sampleLightAtPoint(trace, 2.0, 7.2, 0, out);
    expect(farStrength).toBe(0);
  });
});
