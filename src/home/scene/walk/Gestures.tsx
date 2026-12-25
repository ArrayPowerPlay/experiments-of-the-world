/**
 * Hands on the row: drag with mouse or finger, wheel and trackpad, keys, and a click on a diorama. They only move the journey and
 * the store; the rules behind them are in gestureRules.ts. The buttons of the page do the same through the store.
 */
import { useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import { Raycaster, Vector2, type Camera } from 'three';
import { FOV_DEG } from '../../../scene/camera/framing';
import { STOPS } from '../../catalogue';
import { homeStore } from '../../homeStore';
import { STOP_SPACING, stopX } from '../../layout';
import { WheelGate, handPlace, stopAfterDrag } from './gestureRules';
import { useSession, type HomeSession } from './session';

const LAST = STOPS.length - 1;
/** Pointer path in pixels below which a press is a click: a mouse, and a finger, which rolls a little. */
const CLICK_PX = { mouse: 5, touch: 10 } as const;
/** One full width of a narrow screen moves the row by at least this many stops, so that a thumb can reach the neighbour. */
const STOPS_PER_WIDTH = 1;
/** Height of a line and of a page, for wheels that count in those. */
const LINE_PX = 16;
/** Space around the middle line of a stop that belongs to its diorama. */
const HIT = { half: 10.5, low: -1.5, high: 16.5 } as const;

const caster = new Raycaster();
const spot = new Vector2();

/** The stop whose diorama is seen at a place of the canvas, or -1. */
export function stopAt(camera: Camera, width: number, height: number, x: number, y: number): number {
  spot.set((x / width) * 2 - 1, 1 - (y / height) * 2);
  caster.setFromCamera(spot, camera);
  const { origin, direction } = caster.ray;
  if (direction.z >= 0) return -1;
  // The front half of the bases counts too: tested on the upright plane through the middle, then on one in front of it.
  for (const z of [0, 6]) {
    const t = (z - origin.z) / direction.z;
    const [atX, atY] = [origin.x + t * direction.x, origin.y + t * direction.y];
    const stop = Math.round(atX / STOP_SPACING);
    if (stop >= 0 && stop <= LAST && Math.abs(atX - stopX(stop)) < HIT.half && atY > HIT.low && atY < HIT.high) return stop;
  }
  return -1;
}

/** What a click on a stop means: go inside when it is in the middle, otherwise walk there. */
function choose(stop: number): void {
  if (stop < 0) return;
  if (stop === homeStore.getState().stop) homeStore.enter();
  else homeStore.goTo(stop);
}

/** Connects the pointer. Returns the function that disconnects it. */
function listenToPointer(canvas: HTMLCanvasElement, session: HomeSession, getCamera: () => Camera): () => void {
  /** The press in progress. `from` and `to`: the row when it was taken, and where the hand has pulled it. */
  let press: { id: number; x: number; y: number; from: number; to: number; stop: number; dragging: boolean; limit: number } | null = null;

  /** The stop under a pointer. */
  const under = (event: PointerEvent): number => {
    const box = canvas.getBoundingClientRect();
    return stopAt(getCamera(), box.width, box.height, event.clientX - box.left, event.clientY - box.top);
  };
  /** Stops per pixel: the row stays under the hand, on narrow screens it runs a little ahead of it. */
  const perPixel = (): number => {
    const distance = session.view?.distance ?? 50;
    const unitsPerPixel = (2 * distance * Math.tan((FOV_DEG * Math.PI) / 360)) / canvas.clientHeight;
    return Math.max(unitsPerPixel / STOP_SPACING, STOPS_PER_WIDTH / canvas.clientWidth);
  };
  /** Shows what a press here would do. */
  const hover = (stop: number): void => {
    session.hoveredStop = stop;
    const canPress = stop >= 0 && (stop !== homeStore.getState().stop || STOPS[stop]!.opens !== null);
    canvas.style.cursor = press?.dragging ? 'grabbing' : canPress ? 'pointer' : 'grab';
  };

  const down = (event: PointerEvent): void => {
    if (press || event.button !== 0 || homeStore.getState().entering !== null) return;
    const { stop } = homeStore.getState();
    const { position } = session.journey;
    press = {
      id: event.pointerId, x: event.clientX, y: event.clientY, from: position, to: position, stop, dragging: false,
      limit: event.pointerType === 'mouse' ? CLICK_PX.mouse : CLICK_PX.touch,
    };
    canvas.setPointerCapture(event.pointerId);
  };
  const move = (event: PointerEvent): void => {
    if (!press) {
      if (event.pointerType === 'mouse') hover(under(event));
      return;
    }
    if (event.pointerId !== press.id) return;
    const moved = event.clientX - press.x;
    if (!press.dragging) {
      if (Math.hypot(moved, event.clientY - press.y) < press.limit) return;
      press.dragging = true;
      // The row starts from where it is now, and without the few pixels that told a drag from a click.
      press.x += Math.sign(moved) * Math.min(Math.abs(moved), press.limit);
      press.from = session.journey.position;
      hover(-1);
    }
    press.to = handPlace(press.from - (event.clientX - press.x) * perPixel(), LAST);
    session.journey.hold(press.to);
  };
  const up = (event: PointerEvent): void => {
    if (event.pointerId !== press?.id) return;
    const { dragging, stop, from, to } = press;
    press = null;
    if (dragging) {
      // `to`, not the place of the row: it follows the hand softly, and on a slow device a quick swipe ends before it has moved.
      homeStore.goTo(stopAfterDrag({ goal: stop, from, to, speed: session.journey.speed }, LAST));
      session.journey.letGo();
    } else if (event.type === 'pointerup') {
      choose(under(event));
    }
    if (event.pointerType === 'mouse') hover(under(event));
  };
  const leave = (): void => { session.hoveredStop = -1; };

  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('pointerleave', leave);
  canvas.style.touchAction = 'none';
  canvas.style.cursor = 'grab';
  return () => {
    canvas.removeEventListener('pointerdown', down);
    canvas.removeEventListener('pointermove', move);
    canvas.removeEventListener('pointerup', up);
    canvas.removeEventListener('pointercancel', up);
    canvas.removeEventListener('pointerleave', leave);
    canvas.style.cursor = '';
  };
}

/** True when an event belongs to something open over the row, or to a field. */
function isElsewhere(event: Event): boolean {
  return event.target instanceof Element && event.target.closest('[role="dialog"], dialog, input, select, textarea') !== null;
}

/** Connects the wheel, anywhere on the page except in an open list. */
function listenToWheel(): () => void {
  const gate = new WheelGate();
  const wheel = (event: WheelEvent): void => {
    // With Ctrl it is the browser's zoom, also when two fingers spread on a trackpad.
    if (event.ctrlKey || isElsewhere(event)) return;
    event.preventDefault();
    const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
    const unit = event.deltaMode === WheelEvent.DOM_DELTA_PIXEL ? 1 : event.deltaMode === WheelEvent.DOM_DELTA_LINE ? LINE_PX : window.innerHeight;
    const step = gate.push(delta * unit, event.timeStamp);
    if (step !== 0) homeStore.goTo(homeStore.getState().stop + step);
  };
  window.addEventListener('wheel', wheel, { passive: false });
  return () => window.removeEventListener('wheel', wheel);
}

/** Connects the keys: arrows, page keys, Home and End walk; Enter goes inside unless a button or link has the focus. */
function listenToKeys(): () => void {
  const press = (event: KeyboardEvent): void => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || isElsewhere(event)) return;
    if (document.querySelector('[role="dialog"]')) return;
    const { stop } = homeStore.getState();
    const goals: Partial<Record<string, number>> = {
      ArrowRight: stop + 1, ArrowDown: stop + 1, PageDown: stop + 1, ArrowLeft: stop - 1, ArrowUp: stop - 1, PageUp: stop - 1, Home: 0, End: LAST,
    };
    const goal = goals[event.key];
    if (goal !== undefined) homeStore.goTo(goal);
    else if (event.key === 'Enter' && !(event.target instanceof Element && event.target.closest('button, a'))) homeStore.enter();
    else return;
    event.preventDefault();
  };
  window.addEventListener('keydown', press);
  return () => window.removeEventListener('keydown', press);
}

/** All ways to walk along the row with the hands. Draws nothing. */
export function Gestures() {
  const session = useSession();
  const get = useThree((state) => state.get);
  useEffect(() => {
    const stops = [listenToPointer(get().gl.domElement, session, () => get().camera), listenToWheel(), listenToKeys()];
    return () => stops.forEach((stop) => stop());
  }, [get, session]);
  return null;
}
