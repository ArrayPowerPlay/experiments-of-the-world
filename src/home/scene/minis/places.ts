/**
 * Placement metadata and start-state geometry helpers for every experiment miniature on the home page.
 * Each miniature stands so that its own table top lies at y = 0 (shifted up by `liftY = -TABLE_Y`).
 * Pure data and math only: no Three.js imports.
 */
import { DISTANCE_RANGE, SLAB, SUN_RANGE, TABLE_Y as ERA_TABLE_Y, sunDirection } from '../../../experiments/eratosthenes/layout';
import {
  HOME as ERA_HOME,
  KEEP_IN_VIEW as ERA_KEEP,
  TOOLS_PX as ERA_TOOLS_PX,
  homeView as eraHomeView,
} from '../../../experiments/eratosthenes/scene/camera/framing';
import {
  BASE_RADIUS,
  HEIGHT_START_M,
  LANE_X,
  ROPE_LENGTH,
  SHADOW_SCENE as GAL_SHADOW,
  SUN_POSITION as GAL_SUN,
  TABLE_Y as GAL_TABLE_Y,
  metresToUnits,
} from '../../../experiments/galileo/layout';
import {
  HOME as GAL_HOME,
  KEEP_IN_VIEW as GAL_KEEP,
  TOOLS_PX as GAL_TOOLS_PX,
  homeView as galHomeView,
} from '../../../experiments/galileo/scene/camera/framing';
import { OBJECTS } from '../../../experiments/galileo/physics';
import type { Lane, ObjectId } from '../../../experiments/galileo/types';
import {
  ROOM as NEWTON_ROOM,
  TABLE_Y as NEWTON_TABLE_Y,
  TURN_RANGE as NEWTON_TURN_RANGE,
} from '../../../experiments/newton/layout';
import { prismPose, traceLight } from '../../../experiments/newton/physics';
import type { PrismPose } from '../../../experiments/newton/physics';
import {
  HOME as NEWTON_HOME,
  KEEP_IN_VIEW as NEWTON_KEEP,
  TOOLS_PX as NEWTON_TOOLS_PX,
  homeView as newtonHomeView,
} from '../../../experiments/newton/scene/camera/framing';
import { ROOM_SHELL as NEWTON_SHELL } from '../../../experiments/newton/scene/room/roomConstants';
import type { LightTrace, NewtonState } from '../../../experiments/newton/types';
import { BENCH as YOUNG_BENCH, SCREEN as YOUNG_SCREEN, TABLE_Y as YOUNG_TABLE_Y } from '../../../experiments/young/layout';
import {
  HOME as YOUNG_HOME,
  KEEP_IN_VIEW as YOUNG_KEEP,
  TOOLS_PX as YOUNG_TOOLS_PX,
  homeView as youngHomeView,
} from '../../../experiments/young/scene/camera/framing';
import { BED as MENDEL_BED, TABLE_Y as MENDEL_TABLE_Y } from '../../../experiments/mendel/layout';
import {
  HOME as MENDEL_HOME,
  KEEP_IN_VIEW as MENDEL_KEEP,
  TOOLS_PX as MENDEL_TOOLS_PX,
  homeView as mendelHomeView,
} from '../../../experiments/mendel/scene/camera/framing';
import { PLATE as RUTH_PLATE, SCREEN_HEIGHT as RUTH_SCREEN_H, TABLE_Y as RUTH_TABLE_Y } from '../../../experiments/rutherford/layout';
import {
  HOME as RUTH_HOME,
  KEEP_IN_VIEW as RUTH_KEEP,
  TOOLS_PX as RUTH_TOOLS_PX,
  homeView as rutherfordHomeView,
} from '../../../experiments/rutherford/scene/camera/framing';
import type { ExperimentId } from '../../../router/routes';
import type { Insets, Point, ScreenSize, ToolSizes } from '../../../scene/camera/framing';

/** Shadow cylinder around a miniature, in miniature coordinates (table top y = 0). */
export interface ShadowBounds {
  radius: number;
  bottom: number;
  top: number;
}

/** Rough horizontal and vertical footprint of a miniature on the table (table top y = 0). */
export interface MiniatureSpan {
  xMin: number;
  xMax: number;
  zMin: number;
  zMax: number;
  height: number;
}

/** Camera target and distance in miniature coordinates (table top y = 0). */
export interface MiniatureView {
  x: number;
  y: number;
  z: number;
  distance: number;
}

/** Everything the home scene needs to frame, light, and place one experiment miniature. */
export interface MiniaturePlace {
  /** Amount added to y so the experiment's table top rests on y = 0. */
  liftY: number;
  /** Direction and distance of the start sun light, in miniature coordinates. */
  sun: readonly [number, number, number];
  /** Upright shadow cylinder around the miniature, in miniature coordinates. */
  shadowScene: ShadowBounds;
  /** Direction of the experiment's start view. */
  home: { readonly yaw: number; readonly pitch: number };
  /** Tool bar heights used by the experiment's own framing. */
  toolsPx: ToolSizes;
  /** Experiment points that must stay in view, in experiment local coordinates. */
  keepInView: readonly Point[];
  /** Bounding footprint of the miniature on the table, in miniature coordinates. */
  span: MiniatureSpan;
  /** Experiment start view for the given window and insets, shifted into miniature coordinates. */
  homeView: (size: ScreenSize, insets: Insets) => MiniatureView;
}

/** Start sun distance matching Eratosthenes' MovingSun light rig. */
const ERA_SUN_DISTANCE = 26;
const [eraSunX, eraSunY, eraSunZ] = sunDirection(SUN_RANGE.start);
const ERA_LIFT = -ERA_TABLE_Y;
const GAL_LIFT = -GAL_TABLE_Y;
const NEWTON_LIFT = -NEWTON_TABLE_Y;
const YOUNG_LIFT = -YOUNG_TABLE_Y;
const MENDEL_LIFT = -MENDEL_TABLE_Y;
const RUTH_LIFT = -RUTH_TABLE_Y;
/** Start sun position matching Newton's RoomLights rig. */
const NEWTON_SUN: readonly [number, number, number] = [-22, 13.0, -0.3];
/** Start key light direction matching Young's BenchLights rig. */
const YOUNG_SUN: readonly [number, number, number] = [-9.5, 11.5, 9.0];
/** Start key light direction matching Mendel's GardenLights rig. */
const MENDEL_SUN: readonly [number, number, number] = [-11, 12.5, 9.5];
/** Start key light direction matching Rutherford's LabLights rig. */
const RUTH_SUN: readonly [number, number, number] = [-9.5, 11.0, 9.0];
const NEWTON_PAD = NEWTON_ROOM.wall + NEWTON_SHELL.plinthPad;
const DEG = Math.PI / 180;

/** Placement metadata for every live experiment miniature on the home row. */
export const MINIATURES: Record<ExperimentId, MiniaturePlace> = {
  eratosthenes: {
    liftY: ERA_LIFT,
    sun: [eraSunX * ERA_SUN_DISTANCE, eraSunY * ERA_SUN_DISTANCE, eraSunZ * ERA_SUN_DISTANCE],
    shadowScene: {
      radius: 10.5,
      bottom: 0,
      top: 7.5 + ERA_LIFT,
    },
    home: ERA_HOME,
    toolsPx: ERA_TOOLS_PX,
    keepInView: ERA_KEEP,
    span: {
      xMin: SLAB.xMin,
      xMax: SLAB.xMax,
      zMin: -4.8,
      zMax: SLAB.zMax,
      height: 7.0 + ERA_LIFT,
    },
    homeView: (size, insets) => {
      const view = eraHomeView(size, insets, 0, DISTANCE_RANGE.start);
      return { x: view.x, y: view.y + ERA_LIFT, z: view.z, distance: view.distance };
    },
  },
  galileo: {
    liftY: GAL_LIFT,
    sun: [GAL_SUN[0], GAL_SUN[1] + GAL_LIFT, GAL_SUN[2]],
    shadowScene: {
      radius: GAL_SHADOW.radius,
      bottom: GAL_SHADOW.bottom + GAL_LIFT,
      top: GAL_SHADOW.top + GAL_LIFT,
    },
    home: GAL_HOME,
    toolsPx: GAL_TOOLS_PX,
    keepInView: GAL_KEEP,
    span: {
      xMin: -BASE_RADIUS,
      xMax: BASE_RADIUS,
      zMin: -BASE_RADIUS,
      zMax: BASE_RADIUS,
      height: GAL_SHADOW.top + GAL_LIFT,
    },
    homeView: (size, insets) => {
      const view = galHomeView(size, insets, 0);
      return { x: view.x, y: view.y + GAL_LIFT, z: view.z, distance: view.distance };
    },
  },
  newton: {
    liftY: NEWTON_LIFT,
    sun: [NEWTON_SUN[0], NEWTON_SUN[1] + NEWTON_LIFT, NEWTON_SUN[2]],
    shadowScene: {
      radius: 8.8,
      bottom: 0,
      top: NEWTON_ROOM.yTop + 0.5 + NEWTON_LIFT,
    },
    home: NEWTON_HOME,
    toolsPx: NEWTON_TOOLS_PX,
    keepInView: NEWTON_KEEP,
    span: {
      xMin: NEWTON_ROOM.xMin - NEWTON_PAD,
      xMax: NEWTON_ROOM.xMax + NEWTON_PAD,
      zMin: NEWTON_ROOM.zBack - NEWTON_PAD,
      zMax: NEWTON_ROOM.zFront + NEWTON_SHELL.plinthPad,
      height: NEWTON_ROOM.yTop + NEWTON_LIFT,
    },
    homeView: (size, insets) => {
      const view = newtonHomeView(size, insets);
      return { x: view.x, y: view.y + NEWTON_LIFT, z: view.z, distance: view.distance };
    },
  },
  young: {
    liftY: YOUNG_LIFT,
    sun: [YOUNG_SUN[0], YOUNG_SUN[1] + YOUNG_LIFT, YOUNG_SUN[2]],
    shadowScene: {
      radius: 7.4,
      bottom: 0,
      top: YOUNG_SCREEN.topY + 0.8 + YOUNG_LIFT,
    },
    home: YOUNG_HOME,
    toolsPx: YOUNG_TOOLS_PX,
    keepInView: YOUNG_KEEP,
    span: {
      xMin: YOUNG_BENCH.xMin,
      xMax: YOUNG_BENCH.xMax,
      zMin: YOUNG_BENCH.zMin,
      zMax: YOUNG_BENCH.zMax,
      height: YOUNG_SCREEN.topY + 0.4 + YOUNG_LIFT,
    },
    homeView: (size, insets) => {
      const view = youngHomeView(size, insets);
      return { x: view.x, y: view.y + YOUNG_LIFT, z: view.z, distance: view.distance };
    },
  },
  mendel: {
    liftY: MENDEL_LIFT,
    sun: [MENDEL_SUN[0], MENDEL_SUN[1] + MENDEL_LIFT, MENDEL_SUN[2]],
    shadowScene: {
      radius: 7.4,
      bottom: 0,
      top: 3.4 + MENDEL_LIFT,
    },
    home: MENDEL_HOME,
    toolsPx: MENDEL_TOOLS_PX,
    keepInView: MENDEL_KEEP,
    span: {
      xMin: MENDEL_BED.xMin,
      xMax: MENDEL_BED.xMax,
      zMin: MENDEL_BED.zMin,
      zMax: MENDEL_BED.zMax,
      height: 3.1 + MENDEL_LIFT,
    },
    homeView: (size, insets) => {
      const view = mendelHomeView(size, insets);
      return { x: view.x, y: view.y + MENDEL_LIFT, z: view.z, distance: view.distance };
    },
  },
  rutherford: {
    liftY: RUTH_LIFT,
    sun: [RUTH_SUN[0], RUTH_SUN[1] + RUTH_LIFT, RUTH_SUN[2]],
    shadowScene: {
      radius: 6.8,
      bottom: 0,
      top: RUTH_SCREEN_H + 1.8 + RUTH_LIFT,
    },
    home: RUTH_HOME,
    toolsPx: RUTH_TOOLS_PX,
    keepInView: RUTH_KEEP,
    span: {
      xMin: -RUTH_PLATE.radius,
      xMax: RUTH_PLATE.radius,
      zMin: -RUTH_PLATE.radius,
      zMax: RUTH_PLATE.radius,
      height: RUTH_SCREEN_H + 1.4 + RUTH_LIFT,
    },
    homeView: (size, insets) => {
      const view = rutherfordHomeView(size, insets);
      return { x: view.x, y: view.y + RUTH_LIFT, z: view.z, distance: view.distance };
    },
  },
};

/** Returns an experiment's `keepInView` points shifted up by `liftY` into miniature coordinates. */
export function liftedPoints(id: ExperimentId): readonly Point[] {
  const { keepInView, liftY } = MINIATURES[id];
  return keepInView.map(([x, y, z]): Point => [x, y + liftY, z]);
}

/** One hanging object in Galileo's start state. */
export interface StartBody {
  lane: Lane;
  objectId: ObjectId;
  x: number;
  y: number;
  radius: number;
  ropeTopY: number;
}

/** Exact start pose of Galileo's drop rig (cannonball and musket ball at 40 m), matching `rigCore`. */
export function galileoStartRig(): { beamY: number; bodies: readonly [StartBody, StartBody] } {
  const pair: readonly [ObjectId, ObjectId] = ['cannonball', 'musketBall'];
  const maxRadius = Math.max(OBJECTS[pair[0]].displayRadius, OBJECTS[pair[1]].displayRadius);
  const heightUnits = metresToUnits(HEIGHT_START_M);
  const beamY = heightUnits + 2 * maxRadius + ROPE_LENGTH;
  const body = (lane: Lane): StartBody => {
    const objectId = pair[lane];
    const radius = OBJECTS[objectId].displayRadius;
    return {
      lane,
      objectId,
      x: LANE_X[lane],
      y: heightUnits + radius,
      radius,
      ropeTopY: beamY,
    };
  };
  return { beamY, bodies: [body(0), body(1)] };
}

/** Local endpoints of the green light ray inside Newton's first prism. */
export interface NewtonInnerChord {
  entryX: number;
  entryY: number;
  exitX: number;
  exitY: number;
}

/** Exact start state, traced light, prism pose, and internal chord for Newton's miniature. */
export interface NewtonStartSetup {
  state: NewtonState;
  pose: PrismPose;
  trace: LightTrace;
  innerChord: NewtonInnerChord;
}

/** Pure start setup of Newton's miniature: one flint prism at start turn, full colour band on the wall. */
export function newtonStartState(): NewtonStartSetup {
  const state: NewtonState = {
    glass: 'flint',
    prismTurnDeg: NEWTON_TURN_RANGE.start,
    board: false,
    boardNm: 540,
    second: false,
    imagined: false,
  };
  const pose = prismPose({ glass: state.glass, prismTurnDeg: state.prismTurnDeg });
  const trace = traceLight(state);
  const midPath = trace.paths[Math.floor(trace.paths.length / 2)];
  const pEntry = midPath?.points[1];
  const pExit = midPath?.points[2];
  let innerChord: NewtonInnerChord = { entryX: -0.3, entryY: 0, exitX: 0.3, exitY: 0 };
  if (pEntry && pExit) {
    const rad = -pose.angleDeg * DEG;
    const c = Math.cos(rad);
    const s = Math.sin(rad);
    const dx1 = pEntry.x - pose.x;
    const dy1 = pEntry.y - pose.y;
    const dx2 = pExit.x - pose.x;
    const dy2 = pExit.y - pose.y;
    innerChord = {
      entryX: dx1 * c - dy1 * s,
      entryY: dx1 * s + dy1 * c,
      exitX: dx2 * c - dy2 * s,
      exitY: dx2 * s + dy2 * c,
    };
  }
  return { state, pose, trace, innerChord };
}
