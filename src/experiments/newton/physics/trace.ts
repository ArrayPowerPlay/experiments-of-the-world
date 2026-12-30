/**
 * Full optical ray tracer for the Newton prism lesson.
 *
 * Computes exact Snell refraction directions on both faces of each prism, then widens the fan
 * around the middle colour (LIGHT_NM.middle) by FAN behind every prism so the spectrum is easy to see.
 * Nothing is widened in front of or inside a prism.
 */
import { APEX_DEG, BOARD, FAN, HOLE, LIGHT_NM, PRISM, ROOM, SECOND_X, SUNBEAM_DEG, WALL_X } from '../layout';
import type { ColourPath, LightPoint, LightTrace, NewtonState } from '../types';
import { prismFaces, type PrismPose } from './geometry';
import { WAVELENGTHS_NM, refractiveIndex } from './glasses';
import { intersectRayPrism, normalize, rayToX, refractRay, traceThroughPrism } from './optics';

const DEG = Math.PI / 180;

/** Half-width in nanometres of the wavelength band that passes through the board hole. */
export const BOARD_BAND_NM = 6;

const SUN_DIR: LightPoint = { x: Math.cos(SUNBEAM_DEG * DEG), y: Math.sin(SUNBEAM_DEG * DEG) };

/** Converts a direction vector to its angle in degrees. */
function angleDegOf(dir: LightPoint): number {
  return Math.atan2(dir.y, dir.x) / DEG;
}

/** Returns the incidence angle (degrees) for minimum deviation of `wavelengthNm` through an equilateral prism. */
function minDevIncidenceDeg(glass: NewtonState['glass'], wavelengthNm: number): number {
  const n = refractiveIndex(glass, wavelengthNm);
  return Math.asin(n * Math.sin((APEX_DEG * DEG) / 2)) / DEG;
}

/** Returns the drawn direction behind a prism given the true direction of a wavelength and the middle colour. */
function fanDirection(trueDir: LightPoint, trueDirMid: LightPoint): LightPoint {
  return normalize({
    x: trueDirMid.x + FAN * (trueDir.x - trueDirMid.x),
    y: trueDirMid.y + FAN * (trueDir.y - trueDirMid.y),
  });
}

/** Classifies whether a point on WALL_X lies inside the room's vertical bounds. */
function wallEnd(pt: LightPoint | null): 'wall' | 'elsewhere' {
  if (!pt) return 'elsewhere';
  return pt.y >= ROOM.yFloor && pt.y <= ROOM.yTop ? 'wall' : 'elsewhere';
}

/**
 * Height at which a prism with its centre at `x` must stand, so that the ray through `point` along `dir` meets the middle of the face
 * it enters by. Light that is bent this strongly would otherwise meet the glass close to an edge and slip off when the prism is turned.
 */
function centreY(x: number, angleDeg: number, point: LightPoint, dir: LightPoint): number {
  const faces = prismFaces({ x: 0, y: 0, angleDeg });
  const facing = faces.reduce((best, face) =>
    face.normal.x * dir.x + face.normal.y * dir.y < best.normal.x * dir.x + best.normal.y * dir.y ? face : best);
  // Of the two faces turned to the light, the entrance is the one at the left.
  const entrance = faces
    .filter((face) => face.normal.x * dir.x + face.normal.y * dir.y < -0.05)
    .reduce((left, face) => (face.a.x + face.b.x < left.a.x + left.b.x ? face : left), facing);
  const middle = { x: (entrance.a.x + entrance.b.x) / 2, y: (entrance.a.y + entrance.b.y) / 2 };
  return point.y + (dir.y / dir.x) * (x + middle.x - point.x) - middle.y;
}

/**
 * Pose of the first prism in the light plane. It is turned about its centre, which stays where it is.
 * It stands inverted (apex down, base up) so it bends the descending sunbeam upwards.
 * `prismTurnDeg = 0` places it at minimum deviation for LIGHT_NM.middle.
 */
export function prismPose(state: Pick<NewtonState, 'glass' | 'prismTurnDeg'>): PrismPose {
  const iMinDeg = minDevIncidenceDeg(state.glass, LIGHT_NM.middle);
  const leastDeg = 180 + iMinDeg + SUNBEAM_DEG - APEX_DEG / 2;
  return {
    x: PRISM.x,
    y: centreY(PRISM.x, leastDeg, HOLE, SUN_DIR),
    angleDeg: leastDeg + state.prismTurnDeg,
  };
}

/** Traces the reference ray of a single wavelength through the first prism and returns its drawn exit ray. */
function firstPrismDrawnRay(
  state: Pick<NewtonState, 'glass' | 'prismTurnDeg'>,
  wavelengthNm: number,
): { exit: LightPoint; drawnDir: LightPoint } | null {
  const pose = prismPose(state);
  const mid = traceThroughPrism(HOLE, SUN_DIR, pose, refractiveIndex(state.glass, LIGHT_NM.middle));
  if (mid.kind !== 'ok') return null;

  const ray =
    wavelengthNm === LIGHT_NM.middle
      ? mid
      : traceThroughPrism(HOLE, SUN_DIR, pose, refractiveIndex(state.glass, wavelengthNm));
  if (ray.kind !== 'ok') return null;

  return {
    exit: ray.exit,
    drawnDir: fanDirection(ray.outDir, mid.outDir),
  };
}

/**
 * Height where the drawn ray of `boardNm` meets the board at `BOARD.x`.
 * Falls back to the middle ray or the first prism's height if the ray does not reach the board.
 */
export function boardHoleY(state: Pick<NewtonState, 'glass' | 'prismTurnDeg' | 'boardNm'>): number {
  const ref = firstPrismDrawnRay(state, state.boardNm) ?? firstPrismDrawnRay(state, LIGHT_NM.middle);
  if (!ref) return PRISM.y;
  const hit = rayToX(ref.exit, ref.drawnDir, BOARD.x);
  return hit ? hit.y : PRISM.y;
}

/** How much higher than the middle colour (at height `middleY`) the middle of the whole fan is at `x`: violet spreads further than red. */
function fanMiddleShift(state: Pick<NewtonState, 'glass' | 'prismTurnDeg'>, x: number, middleY: number): number {
  const heights = [LIGHT_NM.red, LIGHT_NM.violet].map((nm) => {
    const ray = firstPrismDrawnRay(state, nm);
    return (ray && rayToX(ray.exit, ray.drawnDir, x)?.y) ?? middleY;
  });
  return (heights[0]! + heights[1]!) / 2 - middleY;
}

/**
 * Pose of the second (upside-down relative to the first, i.e. apex up) prism.
 * Without the board it stands at `SECOND_X.alone` with its faces parallel to those of the first prism, whatever the turn of that one:
 * then every colour leaves in the direction in which the sunbeam came, and together they are white again. With the board it stands at
 * `SECOND_X.behindBoard` in the way of the `boardNm` ray, turned for least deviation.
 */
export function secondPrismPose(
  state: Pick<NewtonState, 'glass' | 'prismTurnDeg' | 'board' | 'boardNm'>,
): PrismPose {
  const targetX = state.board ? SECOND_X.behindBoard : SECOND_X.alone;
  const targetNm = state.board ? state.boardNm : LIGHT_NM.middle;
  const ref = firstPrismDrawnRay(state, targetNm) ?? firstPrismDrawnRay(state, LIGHT_NM.middle);
  const iMinDeg = minDevIncidenceDeg(state.glass, LIGHT_NM.middle);

  if (!ref) {
    return { x: targetX, y: PRISM.y, angleDeg: 0 };
  }

  const hit = rayToX(ref.exit, ref.drawnDir, targetX);
  const angleDeg = state.board ? angleDegOf(ref.drawnDir) + APEX_DEG / 2 - iMinDeg : prismPose(state).angleDeg - 180;
  return {
    x: targetX,
    y: hit ? centreY(targetX, angleDeg, ref.exit, ref.drawnDir) + (state.board ? 0 : fanMiddleShift(state, targetX, hit.y)) : PRISM.y,
    angleDeg,
  };
}

/** Traces a ray into `pose` from its drawn origin/direction, then refracts inside using `trueInDir`. */
function enterSecondAndExit(
  drawnOrigin: LightPoint,
  drawnDir: LightPoint,
  trueInDir: LightPoint,
  pose: PrismPose,
  n: number,
): { kind: 'ok'; entry: LightPoint; exit: LightPoint; trueOutDir: LightPoint } | { kind: 'tir'; entry: LightPoint; end: LightPoint } | { kind: 'miss' } {
  const entryHit = intersectRayPrism(drawnOrigin, drawnDir, pose, PRISM.side, true);
  if (!entryHit) return { kind: 'miss' };

  const insideDir = refractRay(trueInDir, entryHit.normal, 1, n);
  if (!insideDir) return { kind: 'tir', entry: entryHit.point, end: entryHit.point };

  const exitHit = intersectRayPrism(entryHit.point, insideDir, pose, PRISM.side, false);
  if (!exitHit) return { kind: 'tir', entry: entryHit.point, end: entryHit.point };

  const inwardNormal = { x: -exitHit.normal.x, y: -exitHit.normal.y };
  const trueOutDir = refractRay(insideDir, inwardNormal, n, 1);
  if (!trueOutDir) return { kind: 'tir', entry: entryHit.point, end: exitHit.point };

  return { kind: 'ok', entry: entryHit.point, exit: exitHit.point, trueOutDir };
}

/** True when all colours land close enough to each other to mix to one patch: none has passed beside the second prism. */
function landsTogether(paths: readonly ColourPath[]): boolean {
  const heights = paths.map((path) => path.points[path.points.length - 1]!.y);
  return Math.max(...heights) - Math.min(...heights) < 1;
}

/** Traces all 25 visible wavelengths through the current set-up and summarizes what reaches the white wall. */
export function traceLight(state: NewtonState): LightTrace {
  const first = prismPose(state);
  const midFirst = traceThroughPrism(HOLE, SUN_DIR, first, refractiveIndex(state.glass, LIGHT_NM.middle));
  const deviationDeg = midFirst.kind === 'ok' ? angleDegOf(midFirst.outDir) - SUNBEAM_DEG : null;

  const firstResults = WAVELENGTHS_NM.map((wavelengthNm) => ({
    wavelengthNm,
    first: traceThroughPrism(HOLE, SUN_DIR, first, refractiveIndex(state.glass, wavelengthNm)),
  }));

  const redFirst = firstResults[0]?.first;
  const violetFirst = firstResults[firstResults.length - 1]?.first;
  const spreadDeg =
    redFirst?.kind === 'ok' && violetFirst?.kind === 'ok'
      ? angleDegOf(violetFirst.outDir) - angleDegOf(redFirst.outDir)
      : null;

  // If the middle ray does not exit the first prism, fall back to individual paths.
  if (midFirst.kind !== 'ok') {
    const paths: ColourPath[] = firstResults.map(({ wavelengthNm, first: r }) => {
      if (r.kind === 'tir') {
        return { wavelengthNm, points: [HOLE, r.entry, r.end], splitsAt: 1, endsOn: 'prism' };
      }
      if (r.kind === 'miss') {
        const missEnd = rayToX(HOLE, SUN_DIR, WALL_X) ?? { x: WALL_X, y: HOLE.y };
        return { wavelengthNm, points: [HOLE, missEnd], splitsAt: 1, endsOn: wallEnd(missEnd) };
      }
      const wallPt = rayToX(r.exit, r.outDir, WALL_X);
      return {
        wavelengthNm,
        points: wallPt ? [HOLE, r.entry, r.exit, wallPt] : [HOLE, r.entry, r.exit],
        splitsAt: 2,
        endsOn: wallEnd(wallPt),
      };
    });
    return {
      paths,
      deviationDeg,
      spreadDeg,
      wall: paths.some((p) => p.endsOn === 'wall') ? 'band' : 'dark',
    };
  }

  const second = state.second ? secondPrismPose(state) : null;
  const boardY = state.board ? boardHoleY(state) : PRISM.y;

  // Precompute reference second-prism outgoing direction for the middle colour (used for fanning behind prism 2).
  let midSecondOutDir: LightPoint | null = null;
  const midFirstAngle = angleDegOf(midFirst.outDir);
  if (second) {
    const refOrigin = state.board ? { x: BOARD.x, y: boardY } : midFirst.exit;
    const refDrawn = state.board
      ? (firstPrismDrawnRay(state, state.boardNm)?.drawnDir ?? midFirst.outDir)
      : midFirst.outDir;
    const refTrueIn = state.board ? refDrawn : midFirst.outDir;
    const midSecond = enterSecondAndExit(
      refOrigin,
      refDrawn,
      refTrueIn,
      second,
      refractiveIndex(state.glass, LIGHT_NM.middle),
    );
    if (midSecond.kind === 'ok') {
      midSecondOutDir = midSecond.trueOutDir;
    }
  }

  // Imagined world: board + second prism stains the single colour into a full 25-colour fan again.
  if (state.imagined && state.board && second && midSecondOutDir) {
    const holePt = { x: BOARD.x, y: boardY };
    const boardRef = firstPrismDrawnRay(state, state.boardNm) ?? firstPrismDrawnRay(state, LIGHT_NM.middle);
    const entry1 = boardRef ? traceThroughPrism(HOLE, SUN_DIR, first, refractiveIndex(state.glass, state.boardNm)) : midFirst;
    const e1 = entry1.kind === 'ok' ? entry1.entry : midFirst.entry;
    const x1 = entry1.kind === 'ok' ? entry1.exit : midFirst.exit;
    const inDir2 = boardRef ? boardRef.drawnDir : midFirst.outDir;
    const secondHit = enterSecondAndExit(
      holePt,
      inDir2,
      inDir2,
      second,
      refractiveIndex(state.glass, state.boardNm),
    );

    if (secondHit.kind === 'ok') {
      const paths: ColourPath[] = firstResults.map(({ wavelengthNm, first: r }) => {
        const relAngle =
          r.kind === 'ok' ? (angleDegOf(r.outDir) - midFirstAngle) * FAN : 0;
        const outAngleRad = (angleDegOf(secondHit.trueOutDir) + relAngle) * DEG;
        const stainedDir = { x: Math.cos(outAngleRad), y: Math.sin(outAngleRad) };
        const wallPt = rayToX(secondHit.exit, stainedDir, WALL_X);
        return {
          wavelengthNm,
          points: wallPt
            ? [HOLE, e1, x1, holePt, secondHit.entry, secondHit.exit, wallPt]
            : [HOLE, e1, x1, holePt, secondHit.entry, secondHit.exit],
          splitsAt: 5,
          endsOn: wallEnd(wallPt),
        };
      });
      return {
        paths,
        deviationDeg,
        spreadDeg,
        wall: paths.some((p) => p.endsOn === 'wall') ? 'band' : 'dark',
      };
    }
  }

  const paths: ColourPath[] = firstResults.map(({ wavelengthNm, first: r }) => {
    if (r.kind === 'tir') {
      return { wavelengthNm, points: [HOLE, r.entry, r.end], splitsAt: 1, endsOn: 'prism' };
    }
    if (r.kind === 'miss') {
      const missEnd = rayToX(HOLE, SUN_DIR, WALL_X) ?? { x: WALL_X, y: HOLE.y };
      return { wavelengthNm, points: [HOLE, missEnd], splitsAt: 1, endsOn: wallEnd(missEnd) };
    }

    const drawnDir = fanDirection(r.outDir, midFirst.outDir);

    // Optional board stops every colour outside +-BOARD_BAND_NM of boardNm.
    let afterBoardOrigin = r.exit;
    const basePoints: LightPoint[] = [HOLE, r.entry, r.exit];
    if (state.board) {
      const boardPt = rayToX(r.exit, drawnDir, BOARD.x);
      if (!boardPt) {
        return { wavelengthNm, points: basePoints, splitsAt: 2, endsOn: 'elsewhere' };
      }
      basePoints.push(boardPt);
      if (Math.abs(wavelengthNm - state.boardNm) > BOARD_BAND_NM) {
        return { wavelengthNm, points: basePoints, splitsAt: 2, endsOn: 'board' };
      }
      afterBoardOrigin = boardPt;
    }

    // No second prism: ray continues straight to the white wall.
    if (!second) {
      const wallPt = rayToX(afterBoardOrigin, drawnDir, WALL_X);
      if (wallPt) basePoints.push(wallPt);
      return {
        wavelengthNm,
        points: basePoints,
        splitsAt: 2,
        endsOn: wallEnd(wallPt),
      };
    }

    // With second prism: compute true Snell exit direction (using true incoming direction so parallel rays stay parallel).
    const trueInDir2 = state.board ? drawnDir : r.outDir;
    const s = enterSecondAndExit(
      afterBoardOrigin,
      drawnDir,
      trueInDir2,
      second,
      refractiveIndex(state.glass, wavelengthNm),
    );
    if (s.kind === 'tir') {
      basePoints.push(s.entry, s.end);
      return { wavelengthNm, points: basePoints, splitsAt: 2, endsOn: 'prism' };
    }
    if (s.kind === 'miss') {
      const wallPt = rayToX(afterBoardOrigin, drawnDir, WALL_X);
      if (wallPt) basePoints.push(wallPt);
      return { wavelengthNm, points: basePoints, splitsAt: 2, endsOn: wallEnd(wallPt) };
    }

    basePoints.push(s.entry, s.exit);

    // Imagined world without board: the second prism keeps staining the beam into a band instead of recombining it.
    let drawnDir2: LightPoint;
    if (state.imagined && midSecondOutDir) {
      const relAngle = (angleDegOf(r.outDir) - midFirstAngle) * FAN;
      const outAngleRad = (angleDegOf(midSecondOutDir) + relAngle) * DEG;
      drawnDir2 = { x: Math.cos(outAngleRad), y: Math.sin(outAngleRad) };
    } else if (midSecondOutDir) {
      drawnDir2 = fanDirection(s.trueOutDir, midSecondOutDir);
    } else {
      drawnDir2 = s.trueOutDir;
    }

    const wallPt = rayToX(s.exit, drawnDir2, WALL_X);
    if (wallPt) basePoints.push(wallPt);
    return {
      wavelengthNm,
      points: basePoints,
      splitsAt: 2,
      endsOn: wallEnd(wallPt),
    };
  });

  const wallHits = paths.filter((p) => p.endsOn === 'wall');
  let wall: LightTrace['wall'] = 'dark';
  if (wallHits.length > 0) {
    if (state.imagined && state.second) {
      wall = 'band';
    } else if (state.board) {
      wall = 'single';
    } else if (state.second && wallHits.length === paths.length && landsTogether(wallHits)) {
      wall = 'white';
    } else {
      wall = 'band';
    }
  }

  return { paths, deviationDeg, spreadDeg, wall };
}
