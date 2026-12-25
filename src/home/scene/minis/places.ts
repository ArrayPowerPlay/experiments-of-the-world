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
