/**
 * Mouse, pen and touch on the rig. One rule decides who owns a press: on an object it is picked up, on the beam it is
 * dragged, inside the band around the ropes it is a blade, everywhere else the camera gets it untouched.
 * Listens before everybody else (capture phase) and keeps what it owns, so the camera never starts moving.
 */
import { useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import { UNITS_PER_METRE } from '../../layout';
import { halfHeight } from './pose';
import { labStore } from '../../state/labStore';
import type { Lane } from '../../types';
import { cameraControl } from '../../../../scene/camera/cameraControl';
import { isPlaceTransitioning } from '../places/placeRuntime';
import { bladeTrail } from './trailPoints';
import { hoverTarget, pick, ropeOnScreen, toDropPlane, type Viewport } from './picking';
import { hands, LANES, rigFocus, rigView, ropeTracker, swipe, type RigTarget } from './rigCore';
import { crossRope, type ScreenPoint } from './swipe';

/** A press must travel this far before it can cut, so that a tap never does. */
const BLADE_MIN_TRAVEL_PX = 10;

/** A blade that passes this close above or below a rope still cuts it: on a phone a rope is only about 40 px long. */
const ROPE_REACH_PX = 12;

/** One finger (or the mouse) that is handling something. */
type Gesture =
  | { kind: 'object'; lane: Lane; target: RigTarget; offsetX: number; offsetY: number }
  | { kind: 'beam'; target: RigTarget; startY: number; startHeightM: number; moved: boolean }
  | { kind: 'blade'; start: ScreenPoint; last: ScreenPoint; travel: number; hasCut: boolean; pressed: PointerEvent };

/** Attaches all pointer listeners to `canvas`; returns the function that removes them. */
function connectPointer(canvas: HTMLCanvasElement, getViewport: () => Viewport): () => void {
  const container = canvas.parentElement ?? canvas;
  const gestures = new Map<number, Gesture>();
  /** Set while we hand a press over to the camera ourselves. */
  let handingOver = false;

  /** Pointer place in canvas pixels. */
  const placeOf = (event: PointerEvent): ScreenPoint => {
    const box = canvas.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };
  const reason = (pointerId: number): string => `rig-${pointerId}`;

  /** Moves the blade by one straight piece and marks every rope it crosses. */
  const slice = (blade: Extract<Gesture, { kind: 'blade' }>, to: ScreenPoint, atMs: number): void => {
    const step = Math.hypot(to.x - blade.last.x, to.y - blade.last.y);
    if (step === 0) return;
    const before = blade.travel;
    blade.travel += step;
    bladeTrail.add(to, atMs, false);
    if (blade.travel >= BLADE_MIN_TRAVEL_PX && !isPlaceTransitioning()) {
      // The first test also covers the travel made before the press counted as a swipe.
      const from = before < BLADE_MIN_TRAVEL_PX ? blade.start : blade.last;
      const view = getViewport();
      const ropes = LANES.map((lane) => ({ lane, rope: swipe.isPending(lane) ? null : ropeOnScreen(view, lane) }));
      let uncut = LANES.filter((lane) => labStore.getState().bodies[lane].mode === 'hanging').length;
      for (const { lane, rope } of ropes) {
        if (!rope) continue;
        const where = crossRope(from, to, rope.top, rope.bottom, ROPE_REACH_PX) ?? (from === blade.start ? crossRope(from, from, rope.top, rope.bottom, ROPE_REACH_PX) : null);
        if (where === null) continue;
        blade.hasCut = true;
        ropeTracker.aim(lane, where, to.x - from.x);
        swipe.cross(lane, atMs, uncut);
        uncut = LANES.filter((other) => labStore.getState().bodies[other].mode === 'hanging').length;
      }
    }
    blade.last = to;
  };

  /** Starts what the press is for, or leaves it to the camera. */
  const onDown = (event: PointerEvent): void => {
    if (handingOver || event.target !== canvas || (event.pointerType === 'mouse' && event.button !== 0)) return;
    const view = getViewport();
    const at = placeOf(event);
    const found = pick(view, at);
    const blade = [...gestures.entries()].find(([, gesture]) => gesture.kind === 'blade');
    if (found?.kind !== 'object' && blade?.[1].kind === 'blade' && !blade[1].hasCut) {
      // A second finger beside an idle blade means pinch: give the first finger to the camera, the second follows by itself.
      finish(blade[0]);
      handingOver = true;
      canvas.dispatchEvent(new PointerEvent('pointerdown', blade[1].pressed));
      handingOver = false;
      return;
    }
    if (!found) {
      if (gestures.size > 0) event.stopPropagation();
      return;
    }
    let gesture: Gesture;
    if (found.kind === 'object') {
      const plane = toDropPlane(view, at);
      if (!plane) return;
      const { lane } = found;
      const drawn = rigView.bodies[lane];
      hands.grab(lane, drawn.x);
      gesture = { kind: 'object', lane, target: lane === 0 ? 'object0' : 'object1', offsetX: drawn.x - plane.x, offsetY: drawn.y - plane.y };
    } else if (found.kind === 'beam') {
      const plane = toDropPlane(view, at);
      if (!plane) return;
      gesture = { kind: 'beam', target: 'beam', startY: plane.y, startHeightM: labStore.getState().rigHeightM, moved: false };
    } else {
      gesture = { kind: 'blade', start: at, last: at, travel: 0, hasCut: false, pressed: event };
      bladeTrail.add(at, event.timeStamp, true);
    }
    gestures.set(event.pointerId, gesture);
    if (gesture.kind !== 'blade') rigFocus.active.add(gesture.target);
    cameraControl.lock(reason(event.pointerId));
    event.stopPropagation();
    canvas.style.cursor = gesture.kind === 'blade' ? 'crosshair' : 'grabbing';
  };

  /** Lights up what lies under a resting mouse. */
  const hover = (event: PointerEvent): void => {
    if (event.pointerType === 'touch') return;
    if (event.target !== canvas || event.buttons !== 0) {
      rigFocus.hover = null;
      return;
    }
    const view = getViewport();
    const at = placeOf(event);
    rigFocus.hover = hoverTarget(view, at);
    const cursors = { object: 'grab', beam: 'ns-resize', blade: 'crosshair' } as const;
    const found = pick(view, at);
    canvas.style.cursor = found ? cursors[found.kind] : '';
  };

  /** Continues a gesture. */
  const onMove = (event: PointerEvent): void => {
    const gesture = gestures.get(event.pointerId);
    if (!gesture) {
      if (gestures.size === 0) hover(event);
      return;
    }
    if (gesture.kind === 'blade') {
      const samples = event.getCoalescedEvents();
      for (const sample of samples.length > 0 ? samples : [event]) slice(gesture, placeOf(sample), sample.timeStamp || event.timeStamp);
      return;
    }
    const plane = toDropPlane(getViewport(), placeOf(event));
    if (!plane) return;
    if (gesture.kind === 'object') {
      const { objectId } = labStore.getState().bodies[gesture.lane];
      const lowest = plane.y + gesture.offsetY - halfHeight(objectId, 0);
      hands.moveTo(gesture.lane, lowest / UNITS_PER_METRE, plane.x + gesture.offsetX);
    } else {
      const change = (plane.y - gesture.startY) / UNITS_PER_METRE;
      // A tap on the beam must not hang fallen objects back, nor may this drag once something has been dropped during it.
      gesture.moved ||= Math.abs(change) > 0.4;
      if (gesture.moved) hands.moveBeamTo(gesture.startHeightM + change, gesture);
    }
  };

  /** Ends the gesture of a pointer and gives the camera back. */
  const finish = (pointerId: number): void => {
    const gesture = gestures.get(pointerId);
    if (!gesture) return;
    gestures.delete(pointerId);
    if (gesture.kind === 'object') hands.letGo(gesture.lane);
    if (gesture.kind === 'blade') swipe.end();
    else rigFocus.active.delete(gesture.target);
    cameraControl.unlock(reason(pointerId));
    canvas.style.cursor = '';
  };
  /** The finger was lifted, or the system took it away. */
  const onUp = (event: PointerEvent): void => finish(event.pointerId);
  /** The mouse left the scene. */
  const onLeave = (): void => { rigFocus.hover = null; };

  const { touchAction } = canvas.style;
  canvas.style.touchAction = 'none';
  container.addEventListener('pointerdown', onDown, { capture: true });
  container.addEventListener('pointerleave', onLeave);
  window.addEventListener('pointermove', onMove, { capture: true });
  window.addEventListener('pointerup', onUp, { capture: true });
  window.addEventListener('pointercancel', onUp, { capture: true });
  return () => {
    [...gestures.keys()].forEach(finish);
    // A canvas that disappears under a resting mouse sends no "leave".
    rigFocus.hover = null;
    canvas.style.touchAction = touchAction;
    container.removeEventListener('pointerdown', onDown, { capture: true });
    container.removeEventListener('pointerleave', onLeave);
    window.removeEventListener('pointermove', onMove, { capture: true });
    window.removeEventListener('pointerup', onUp, { capture: true });
    window.removeEventListener('pointercancel', onUp, { capture: true });
  };
}

/** Connects the pointer to the rig while the scene is on the page. Draws nothing. */
export function RigPointer() {
  const canvas = useThree((state) => state.gl.domElement);
  const get = useThree((state) => state.get);
  useEffect(() => connectPointer(canvas, () => {
    const { camera, size } = get();
    return { camera, width: size.width, height: size.height };
  }), [canvas, get]);
  return null;
}
