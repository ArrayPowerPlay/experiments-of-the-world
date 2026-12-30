/**
 * What the camera of the home page shows: one view per stop, the way between them, and the start view of an experiment, moved
 * to its place in the row. The experiment's part calls the same functions as its own CameraRig, so the picture at the end of
 * the flight is the first picture of its page. Angles and lens as in src/scene/camera/framing.ts.
 */
import type { PerspectiveCamera } from 'three';
import * as era from '../../../experiments/eratosthenes/scene/camera/framing';
import { eraStore } from '../../../experiments/eratosthenes/state/labStore';
import { storyState } from '../../../experiments/eratosthenes/state/storyState';
import { lessonStore } from '../../../experiments/galileo/lesson/lessonStore';
import * as galileo from '../../../experiments/galileo/scene/camera/framing';
import * as newton from '../../../experiments/newton/scene/camera/framing';
import { storyState as newtonStoryState } from '../../../experiments/newton/story/storyState';
import * as young from '../../../experiments/young/scene/camera/framing';
import { storyState as youngStoryState } from '../../../experiments/young/story/storyState';
import * as mendel from '../../../experiments/mendel/scene/camera/framing';
import { storyState as mendelStoryState } from '../../../experiments/mendel/story/storyState';
import * as rutherford from '../../../experiments/rutherford/scene/camera/framing';
import { storyState as rutherfordStoryState } from '../../../experiments/rutherford/story/storyState';
import type { ExperimentId } from '../../../router/routes';
import { FOV_DEG, fitView, insetsFor, viewShift, type Point, type ScreenSize } from '../../../scene/camera/framing';
import { STOPS, type StopId } from '../../catalogue';
import { HOME_INSETS } from '../../hud/insets';
import { STOP_SPACING, stopX } from '../../layout';
import { MINIATURES } from '../minis/places';
import { COVERED_SCALE } from '../shelf/shelfLayout';

/** A complete view: point looked at, direction, distance, and the shift of the picture in pixels. */
export interface View {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  distance: number;
  shiftX: number;
  shiftY: number;
}

/** Direction of the view along the row: the same at every stop, so the horizon stays calm while walking. */
const ROW = { yaw: 0.07, pitch: 0.17 } as const;
/** Added on a fast walk: share of the distance, and height of the camera (radians). */
const LIFT = { distance: 0.13, pitch: 0.045 } as const;
/** How much closer the camera leans while a pointer rests on the diorama, share of the distance. */
const LEAN_IN = 0.022;

/** What must be visible of a stop, seen from its own middle: from `left` to `right`, `height` above the table, and the front of its base. */
interface Shape {
  left: number;
  right: number;
  height: number;
  front: number;
}
const SHAPES: Partial<Record<StopId, Shape>> = {
  eratosthenes: { left: -8.6, right: 7.6, height: 11.8, front: 3.4 },
  galileo: { left: -7.2, right: 7.2, height: 15.8, front: 9.5 },
  newton: { left: -6.7, right: 6.7, height: 9.6, front: 2.8 },
  young: { left: -6.2, right: 5.8, height: 4.5, front: 3.2 },
  mendel: { left: -5.8, right: 5.8, height: 4.2, front: 3.6 },
  rutherford: { left: -5.4, right: 5.4, height: 3.8, front: 5.0 },
};
/** Covered dioramas at the size they have in the row. */
const COVERED: Shape = { left: -8.8, right: 8.8, height: 11, front: 8.6 };
/** Lower edge of the year plate on the front edge of the table. */
const PLATE_FOOT: Point = [0, -1, 14.3];
/** Half the width of the bases, and how much of a neighbour's is visible at the least on windows wide enough for it. */
const HALF_BASE: Partial<Record<StopId, number>> = { eratosthenes: 7.4, galileo: 11, newton: 6.7, young: 6.2 };
const HALF_COVERED_BASE = 6 * COVERED_SCALE;
const PEEK_IN = 2.5;
/** Width divided by height of the free area from which on the neighbours get their room. */
const PEEK_FROM = 1.7;

/** How far to each side the row must be visible at a stop, so that its neighbours peek in at both edges. */
function peekAt(index: number): number {
  return Math.max(...[STOPS[index - 1], STOPS[index + 1]].map((stop) => (
    stop ? STOP_SPACING - (HALF_BASE[stop.id] ?? HALF_COVERED_BASE) + PEEK_IN : 0
  )));
}

/** The points to keep in the free area at a stop. */
function pointsOf(index: number, size: ScreenSize): readonly Point[] {
  const { left, right, height, front } = SHAPES[STOPS[index]!.id] ?? COVERED;
  const points: Point[] = [[left, height, 0], [right, height, 0], [left, 0, front], [right, 0, front], PLATE_FOOT];
  const insets = HOME_INSETS(size);
  const isWide = size.width - insets.left - insets.right > PEEK_FROM * (size.height - insets.top - insets.bottom);
  const peek = peekAt(index);
  return isWide ? [...points, [-peek, 3, 0], [peek, 3, 0]] : points;
}

/** The view while standing at a stop. */
export function rowView(index: number, size: ScreenSize): View {
  const insets = HOME_INSETS(size);
  const { target, distance } = fitView(pointsOf(index, size), ROW.yaw, ROW.pitch, size, insets);
  const shift = viewShift(insets);
  return { x: stopX(index) + target.x, y: target.y, z: target.z, ...ROW, distance, shiftX: shift.x, shiftY: shift.y };
}

/** Moves from `a` to `b` in a straight line. */
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;

/** The views of all stops for one window size; worked out once, because the walk asks in every frame. */
let known: { width: number; height: number; views: readonly View[] } | null = null;
function rowViews(size: ScreenSize): readonly View[] {
  if (known?.width !== size.width || known.height !== size.height) {
    known = { width: size.width, height: size.height, views: STOPS.map((_, index) => rowView(index, size)) };
  }
  return known.views;
}

/**
 * The view at any place of the row. Sideways it follows `position` exactly; height and distance pass from one stop to the next
 * without a kink. `lift` (0..1) comes from the speed, `lean` (0..1) from a pointer resting on the diorama.
 */
export function walkView(position: number, size: ScreenSize, lift: number, lean = 0): View {
  const views = rowViews(size);
  const from = Math.min(views.length - 2, Math.max(0, Math.floor(position)));
  const share = Math.min(1, Math.max(0, position - from));
  const t = share * share * (3 - 2 * share);
  const [a, b] = [views[from]!, views[from + 1]!];
  return {
    x: stopX(position) + mix(a.x - stopX(from), b.x - stopX(from + 1), t),
    y: mix(a.y, b.y, t),
    z: mix(a.z, b.z, t),
    yaw: ROW.yaw,
    pitch: ROW.pitch + LIFT.pitch * lift,
    distance: mix(a.distance, b.distance, t) * (1 + LIFT.distance * lift) * (1 - LEAN_IN * lean),
    shiftX: a.shiftX,
    shiftY: a.shiftY,
  };
}

/** Limits a number to a range. */
const clamp = (value: number, low: number, high: number): number => Math.min(high, Math.max(low, value));

/** The first view of an experiment's page for this window, as the visitor left the experiment (or as at a first visit). */
export function experimentView(id: ExperimentId, size: ScreenSize): View {
  let own: {
    TOOLS_PX: typeof galileo.TOOLS_PX;
    AIM_BOX: {
      readonly min: { readonly x: number; readonly y: number; readonly z: number };
      readonly max: { readonly x: number; readonly y: number; readonly z: number };
    };
    HOME: { readonly yaw: number; readonly pitch: number };
  };
  let open: boolean;
  let home: { x: number; y: number; z: number; distance: number };
  let direction: { readonly yaw: number; readonly pitch: number };

  if (id === 'galileo') {
    const state = lessonStore.getState();
    open = state.open;
    own = galileo;
    const insets = insetsFor(size, open, own.TOOLS_PX);
    home = galileo.homeView(size, insets, state.imagined ? 1 : 0);
    direction = galileo.HOME;
  } else if (id === 'newton') {
    open = newtonStoryState.getState().open;
    own = newton;
    const insets = insetsFor(size, open, own.TOOLS_PX);
    home = newton.homeView(size, insets);
    direction = newton.HOME;
  } else if (id === 'young') {
    open = youngStoryState.getState().open;
    own = young;
    const insets = insetsFor(size, open, own.TOOLS_PX);
    home = young.homeView(size, insets);
    direction = young.HOME;
  } else if (id === 'mendel') {
    open = mendelStoryState.getState().open;
    own = mendel;
    const insets = insetsFor(size, open, own.TOOLS_PX);
    home = mendel.homeView(size, insets);
    direction = mendel.HOME;
  } else if (id === 'rutherford') {
    open = rutherfordStoryState.getState().open;
    own = rutherford;
    const insets = insetsFor(size, open, own.TOOLS_PX);
    home = rutherford.homeView(size, insets);
    direction = rutherford.HOME;
  } else {
    const { third, distanceStadia } = eraStore.getState();
    open = storyState.getState().open;
    own = era;
    const insets = insetsFor(size, open, own.TOOLS_PX);
    home = era.homeView(size, insets, third ? 1 : 0, distanceStadia);
    direction = third ? era.THIRD_HOME : era.HOME;
  }

  const insets = insetsFor(size, open, own.TOOLS_PX);
  const { min, max } = own.AIM_BOX;
  const shift = viewShift(insets);
  return {
    // The orbit controls keep the point looked at inside this box, also in the first frame.
    x: stopX(STOPS.findIndex((stop) => stop.opens === id)) + clamp(home.x, min.x, max.x),
    y: MINIATURES[id].liftY + clamp(home.y, min.y, max.y),
    z: clamp(home.z, min.z, max.z),
    yaw: direction.yaw,
    pitch: direction.pitch,
    distance: home.distance,
    shiftX: shift.x,
    shiftY: shift.y,
  };
}

/** The way from the row (`share` 0) into a diorama (1). Distances shrink by equal shares, so the approach feels even. */
export function flyView(row: View, goal: View, share: number): View {
  if (share <= 0) return row;
  if (share >= 1) return goal;
  return {
    x: mix(row.x, goal.x, share),
    y: mix(row.y, goal.y, share),
    z: mix(row.z, goal.z, share),
    yaw: mix(row.yaw, goal.yaw, share),
    pitch: mix(row.pitch, goal.pitch, share),
    distance: row.distance * (goal.distance / row.distance) ** share,
    shiftX: mix(row.shiftX, goal.shiftX, share),
    shiftY: mix(row.shiftY, goal.shiftY, share),
  };
}

/** Puts the camera into a view, in the same way as the experiments do. */
export function applyView(camera: PerspectiveCamera, view: View, size: ScreenSize): void {
  camera.position.setFromSphericalCoords(view.distance, Math.PI / 2 - view.pitch, view.yaw);
  camera.position.set(camera.position.x + view.x, camera.position.y + view.y, camera.position.z + view.z);
  camera.lookAt(view.x, view.y, view.z);
  camera.fov = FOV_DEG;
  camera.aspect = size.width / size.height;
  camera.setViewOffset(size.width, size.height, view.shiftX, view.shiftY, size.width, size.height);
}
