/**
 * Mouse, pen and touch on sun and city. Where a press starts decides who owns it: on the sun ball or on Alexandria's floor it is ours,
 * everywhere else the camera gets it untouched. Listens before everybody else (capture phase) and keeps what it owns.
 * A grip ends with the finger lifted, taken away by the system, the window losing the focus, or the page being left.
 */
import { useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import { cameraControl } from '../../../../scene/camera/cameraControl';
import { distanceAt, sunAngleAt } from '../../layout';
import { toStickPlane, type ScreenPoint, type Viewport } from '../screen';
import { handFocus, hands, view, type HandTarget } from './hands';
import { pick } from './picking';

/** One finger (or the mouse) that holds something. `offset` keeps the thing where it was taken instead of centring it. */
interface Grip {
  target: HandTarget;
  offset: number;
}

/** The value of a thing that belongs to a point of the plane in which the sticks stand: degrees or stadia. */
function valueAt(target: HandTarget, { x, y }: { x: number; y: number }): number {
  return target === 'sun' ? sunAngleAt(x, y) : distanceAt(x, y);
}

/** The value drawn now. */
function drawnValue(target: HandTarget): number {
  return target === 'sun' ? view.sunAngleDeg : view.distanceStadia;
}

/** Attaches all pointer listeners to `canvas`; returns the function that removes them. */
function connectPointer(canvas: HTMLCanvasElement, getViewport: () => Viewport): () => void {
  const container = canvas.parentElement ?? canvas;
  const grips = new Map<number, Grip>();
  /** Name of the camera lock of one pointer. */
  const reason = (pointerId: number): string => `era-${pointerId}`;

  /** Pointer place in canvas pixels. */
  const placeOf = (event: PointerEvent): ScreenPoint => {
    const box = canvas.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };

  /** Takes what lies under the press, or leaves the press to the camera. */
  const onDown = (event: PointerEvent): void => {
    if (event.target !== canvas || (event.pointerType === 'mouse' && event.button !== 0)) return;
    const viewport = getViewport();
    const at = placeOf(event);
    const target = pick(viewport, at);
    const plane = target && toStickPlane(viewport, at);
    const isTaken = [...grips.values()].some((grip) => grip.target === target);
    if (!target || !plane || isTaken) {
      // A second finger beside a hand that holds something does nothing, instead of zooming under it.
      if (grips.size > 0) event.stopPropagation();
      return;
    }
    grips.set(event.pointerId, { target, offset: drawnValue(target) - valueAt(target, plane) });
    hands.grab(target);
    cameraControl.lock(reason(event.pointerId));
    event.stopPropagation();
    canvas.style.cursor = 'grabbing';
  };

  /** Moves what this pointer holds; a resting mouse lights up what it could take. */
  const onMove = (event: PointerEvent): void => {
    const grip = grips.get(event.pointerId);
    if (!grip) {
      if (grips.size > 0 || event.pointerType === 'touch') return;
      handFocus.hover = event.target === canvas && event.buttons === 0 ? pick(getViewport(), placeOf(event)) : null;
      canvas.style.cursor = handFocus.hover ? 'grab' : '';
      return;
    }
    if (event.pointerType === 'mouse' && event.buttons === 0) {
      // The button was released where this page could not hear it.
      finish(event.pointerId);
      return;
    }
    const plane = toStickPlane(getViewport(), placeOf(event));
    if (plane) hands.moveTo(grip.target, valueAt(grip.target, plane) + grip.offset);
  };

  /** Opens the hand of one pointer and gives the camera back. */
  const finish = (pointerId: number): void => {
    const grip = grips.get(pointerId);
    if (!grip) return;
    grips.delete(pointerId);
    hands.letGo(grip.target);
    cameraControl.unlock(reason(pointerId));
    // The mouse still lies on what it has let go. A finger never hovers.
    canvas.style.cursor = handFocus.hover ? 'grab' : '';
  };
  const onUp = (event: PointerEvent): void => finish(event.pointerId);
  /** The window lost the focus: no "up" may ever come. */
  const finishAll = (): void => [...grips.keys()].forEach(finish);
  const onLeave = (): void => { handFocus.hover = null; };

  const { touchAction } = canvas.style;
  canvas.style.touchAction = 'none';
  container.addEventListener('pointerdown', onDown, { capture: true });
  container.addEventListener('pointerleave', onLeave);
  window.addEventListener('pointermove', onMove, { capture: true });
  window.addEventListener('pointerup', onUp, { capture: true });
  window.addEventListener('pointercancel', onUp, { capture: true });
  window.addEventListener('blur', finishAll);
  return () => {
    finishAll();
    // A canvas that disappears under a resting mouse sends no "leave".
    handFocus.hover = null;
    canvas.style.touchAction = touchAction;
    container.removeEventListener('pointerdown', onDown, { capture: true });
    container.removeEventListener('pointerleave', onLeave);
    window.removeEventListener('pointermove', onMove, { capture: true });
    window.removeEventListener('pointerup', onUp, { capture: true });
    window.removeEventListener('pointercancel', onUp, { capture: true });
    window.removeEventListener('blur', finishAll);
  };
}

/** Connects the pointer to the hands while the scene is on the page. Draws nothing. */
export function HandPointer() {
  const canvas = useThree((state) => state.gl.domElement);
  const get = useThree((state) => state.get);
  useEffect(() => connectPointer(canvas, () => {
    const { camera, size } = get();
    return { camera, width: size.width, height: size.height };
  }), [canvas, get]);
  return null;
}
