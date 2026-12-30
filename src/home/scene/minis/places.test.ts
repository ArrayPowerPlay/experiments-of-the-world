/**
 * Unit tests for the home miniature placement metadata and start-state rig math.
 */
import { describe, expect, it } from 'vitest';
import { TABLE_Y as ERA_TABLE_Y, DISTANCE_RANGE, SUN_RANGE, sunDirection } from '../../../experiments/eratosthenes/layout';
import { homeView as eraHomeView, KEEP_IN_VIEW as ERA_KEEP } from '../../../experiments/eratosthenes/scene/camera/framing';
import {
  HEIGHT_START_M,
  LANE_X,
  MAST,
  ROPE_LENGTH,
  SHADOW_SCENE as GAL_SHADOW,
  SUN_POSITION as GAL_SUN,
  TABLE_Y as GAL_TABLE_Y,
  metresToUnits,
} from '../../../experiments/galileo/layout';
import { homeView as galHomeView, KEEP_IN_VIEW as GAL_KEEP } from '../../../experiments/galileo/scene/camera/framing';
import { OBJECTS } from '../../../experiments/galileo/physics';
import { ROOM as NEWTON_ROOM, TABLE_Y as NEWTON_TABLE_Y, TURN_RANGE as NEWTON_TURN_RANGE } from '../../../experiments/newton/layout';
import { homeView as newtonHomeView, KEEP_IN_VIEW as NEWTON_KEEP } from '../../../experiments/newton/scene/camera/framing';
import { MINIATURES, galileoStartRig, liftedPoints, newtonStartState } from './places';

const SCREEN = { width: 1440, height: 900 };
const INSETS = { left: 24, right: 24, top: 80, bottom: 160 };

describe('MINIATURES placement metadata', () => {
  it('lifts each experiment so its table top lands at y = 0', () => {
    expect(MINIATURES.galileo.liftY).toBeCloseTo(-GAL_TABLE_Y);
    expect(MINIATURES.eratosthenes.liftY).toBeCloseTo(-ERA_TABLE_Y);
    expect(MINIATURES.newton.liftY).toBeCloseTo(-NEWTON_TABLE_Y);
    expect(MINIATURES.galileo.shadowScene.bottom).toBeCloseTo(0);
    expect(MINIATURES.eratosthenes.shadowScene.bottom).toBeCloseTo(0);
    expect(MINIATURES.newton.shadowScene.bottom).toBeCloseTo(0);
  });

  it('lifts keepInView points by liftY without altering x or z', () => {
    const galLifted = liftedPoints('galileo');
    expect(galLifted).toHaveLength(GAL_KEEP.length);
    for (let i = 0; i < GAL_KEEP.length; i++) {
      expect(galLifted[i]![0]).toBe(GAL_KEEP[i]![0]);
      expect(galLifted[i]![1]).toBeCloseTo(GAL_KEEP[i]![1] + MINIATURES.galileo.liftY);
      expect(galLifted[i]![2]).toBe(GAL_KEEP[i]![2]);
    }

    const eraLifted = liftedPoints('eratosthenes');
    expect(eraLifted).toHaveLength(ERA_KEEP.length);
    for (let i = 0; i < ERA_KEEP.length; i++) {
      expect(eraLifted[i]![0]).toBe(ERA_KEEP[i]![0]);
      expect(eraLifted[i]![1]).toBeCloseTo(ERA_KEEP[i]![1] + MINIATURES.eratosthenes.liftY);
      expect(eraLifted[i]![2]).toBe(ERA_KEEP[i]![2]);
    }

    const newtonLifted = liftedPoints('newton');
    expect(newtonLifted).toHaveLength(NEWTON_KEEP.length);
    for (let i = 0; i < NEWTON_KEEP.length; i++) {
      expect(newtonLifted[i]![0]).toBe(NEWTON_KEEP[i]![0]);
      expect(newtonLifted[i]![1]).toBeCloseTo(NEWTON_KEEP[i]![1] + MINIATURES.newton.liftY);
      expect(newtonLifted[i]![2]).toBe(NEWTON_KEEP[i]![2]);
    }
  });

  it('computes homeView matching each experiment start view lifted by liftY', () => {
    const gal = MINIATURES.galileo.homeView(SCREEN, INSETS);
    const galRef = galHomeView(SCREEN, INSETS, 0);
    expect(gal.x).toBeCloseTo(galRef.x);
    expect(gal.y).toBeCloseTo(galRef.y + MINIATURES.galileo.liftY);
    expect(gal.z).toBeCloseTo(galRef.z);
    expect(gal.distance).toBeCloseTo(galRef.distance);

    const era = MINIATURES.eratosthenes.homeView(SCREEN, INSETS);
    const eraRef = eraHomeView(SCREEN, INSETS, 0, DISTANCE_RANGE.start);
    expect(era.x).toBeCloseTo(eraRef.x);
    expect(era.y).toBeCloseTo(eraRef.y + MINIATURES.eratosthenes.liftY);
    expect(era.z).toBeCloseTo(eraRef.z);
    expect(era.distance).toBeCloseTo(eraRef.distance);

    const newton = MINIATURES.newton.homeView(SCREEN, INSETS);
    const newtonRef = newtonHomeView(SCREEN, INSETS);
    expect(newton.x).toBeCloseTo(newtonRef.x);
    expect(newton.y).toBeCloseTo(newtonRef.y + MINIATURES.newton.liftY);
    expect(newton.z).toBeCloseTo(newtonRef.z);
    expect(newton.distance).toBeCloseTo(newtonRef.distance);
  });

  it('exposes start sun positions in miniature coordinates', () => {
    expect(MINIATURES.galileo.sun).toEqual([GAL_SUN[0], GAL_SUN[1] + MINIATURES.galileo.liftY, GAL_SUN[2]]);
    const [dx, dy, dz] = sunDirection(SUN_RANGE.start);
    const sunLen = Math.hypot(MINIATURES.eratosthenes.sun[0], MINIATURES.eratosthenes.sun[1], MINIATURES.eratosthenes.sun[2]);
    expect(sunLen).toBeGreaterThan(10);
    expect(MINIATURES.eratosthenes.sun[0] / sunLen).toBeCloseTo(dx, 2);
    expect(MINIATURES.eratosthenes.sun[1] / sunLen).toBeGreaterThan(0.5);
    expect(MINIATURES.eratosthenes.sun[2]).toBeCloseTo(dz);
    expect(dy).toBeGreaterThan(0);
    expect(MINIATURES.galileo.shadowScene.top).toBeCloseTo(GAL_SHADOW.top + MINIATURES.galileo.liftY);
    expect(MINIATURES.newton.sun[0]).toBeLessThan(0);
    expect(MINIATURES.newton.sun[1]).toBeGreaterThan(0);
    expect(MINIATURES.newton.shadowScene.top).toBeGreaterThan(NEWTON_ROOM.yTop);
    expect(MINIATURES.newton.span.xMin).toBeLessThan(NEWTON_ROOM.xMin);
    expect(MINIATURES.newton.span.xMax).toBeGreaterThan(NEWTON_ROOM.xMax);
  });
});

describe('newtonStartState', () => {
  it('uses one flint prism at start turn with a full colour band on the wall', () => {
    const start = newtonStartState();
    expect(start.state).toEqual({
      glass: 'flint',
      prismTurnDeg: NEWTON_TURN_RANGE.start,
      board: false,
      boardNm: 540,
      second: false,
      imagined: false,
    });
    expect(start.trace.wall).toBe('band');
    expect(start.trace.paths.length).toBeGreaterThan(1);
    expect(start.innerChord).toBeDefined();
  });
});

describe('galileoStartRig', () => {
  it('places the beam and hanging start pair using the same formulas as rigCore', () => {
    const start = galileoStartRig();
    const cannonR = OBJECTS.cannonball.displayRadius;
    const musketR = OBJECTS.musketBall.displayRadius;
    const expectedBeamY = metresToUnits(HEIGHT_START_M) + 2 * Math.max(cannonR, musketR) + ROPE_LENGTH;

    expect(start.beamY).toBeCloseTo(expectedBeamY);
    expect(start.bodies).toHaveLength(2);
    expect(start.bodies[0].objectId).toBe('cannonball');
    expect(start.bodies[0].x).toBe(LANE_X[0]);
    expect(start.bodies[0].y).toBeCloseTo(metresToUnits(HEIGHT_START_M) + cannonR);
    expect(start.bodies[0].ropeTopY).toBeCloseTo(expectedBeamY);

    expect(start.bodies[1].objectId).toBe('musketBall');
    expect(start.bodies[1].x).toBe(LANE_X[1]);
    expect(start.bodies[1].y).toBeCloseTo(metresToUnits(HEIGHT_START_M) + musketR);
    expect(start.bodies[1].ropeTopY).toBeCloseTo(expectedBeamY);

    expect(start.beamY).toBeLessThan(MAST.top);
  });
});
