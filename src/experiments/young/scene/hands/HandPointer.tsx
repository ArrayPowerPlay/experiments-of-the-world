/**
 * Mouse, pen, and touch pointer interaction on the Young double-slit canvas:
 * - Click or tap the left/right brass shutter to toggle that slit open or closed.
 * - Drag the front brass micrometer knob horizontally to adjust slit separation smoothly
 *   while locking camera orbit.
 * - Two-finger gestures cleanly cancel any active knob drag or shutter tap.
 */
import { useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import { cameraControl } from '../../../../scene/camera/cameraControl';
import { youngStore } from '../../state/youngStore';
import { type ScreenPoint, type Viewport } from '../screen';
import type { SlitHoverTarget } from '../slits';
import { hands } from './hands';
import { pick } from './picking';

interface ActiveGrip {
  target: Exclude<SlitHoverTarget, null>;
  startX: number;
  startY: number;
}

/** Cursor style matching each hovered control. */
function cursorFor(target: SlitHoverTarget): string {
  if (target === 'knob') return 'grab';
  if (target === 'left' || target === 'right') return 'pointer';
  return '';
}

/** Attaches capture-phase pointer listeners to the WebGL canvas and returns cleanup. */
function connectPointer(canvas: HTMLCanvasElement, getViewport: () => Viewport): () => void {
  const container = canvas.parentElement ?? canvas;
  const activePointers = new Set<number>();
  let grip: { pointerId: number } & ActiveGrip | null = null;
  const lockReason = (pointerId: number): string => `young-${pointerId}`;

  const placeOf = (event: PointerEvent): ScreenPoint => {
    const box = canvas.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };

  const cancelGrip = (): void => {
    if (!grip) return;
    const { pointerId, target } = grip;
    grip = null;
    if (target === 'knob') hands.letGoKnob();
    cameraControl.unlock(lockReason(pointerId));
    canvas.style.cursor = cursorFor(hands.getHovered());
  };

  const onDown = (event: PointerEvent): void => {
    if (event.target !== canvas || (event.pointerType === 'mouse' && event.button !== 0)) return;
    activePointers.add(event.pointerId);

    // Two or more fingers cancel any active knob drag or shutter tap so touch zoom works cleanly.
    if (activePointers.size > 1) {
      cancelGrip();
      return;
    }

    const at = placeOf(event);
    const target = pick(getViewport(), at);
    if (!target) return;

    grip = {
      pointerId: event.pointerId,
      target,
      startX: at.x,
      startY: at.y,
    };
    if (target === 'knob') {
      hands.grabKnob();
      canvas.style.cursor = 'grabbing';
    } else {
      hands.setHover(target);
      canvas.style.cursor = 'pointer';
    }
    cameraControl.lock(lockReason(event.pointerId));
    event.stopPropagation();
  };

  const onMove = (event: PointerEvent): void => {
    if (grip && grip.pointerId === event.pointerId) {
      if (event.pointerType === 'mouse' && event.buttons === 0) {
        finishPointer(event.pointerId, false);
        return;
      }
      if (grip.target === 'knob') {
        const at = placeOf(event);
        hands.moveKnobBy(at.x - grip.startX);
        event.stopPropagation();
      }
      return;
    }

    if (grip || event.pointerType === 'touch') return;
    const hover = event.target === canvas && event.buttons === 0 ? pick(getViewport(), placeOf(event)) : null;
    hands.setHover(hover);
    canvas.style.cursor = cursorFor(hover);
  };

  const finishPointer = (pointerId: number, activateTap: boolean): void => {
    activePointers.delete(pointerId);
    if (!grip || grip.pointerId !== pointerId) return;

    const { target } = grip;
    grip = null;
    if (target === 'knob') {
      hands.letGoKnob();
    } else if (activateTap) {
      const s = youngStore.getState();
      if (target === 'left') youngStore.setLeftOpen(!s.leftOpen);
      else youngStore.setRightOpen(!s.rightOpen);
    }
    cameraControl.unlock(lockReason(pointerId));
    canvas.style.cursor = cursorFor(hands.getHovered());
  };

  const onUp = (event: PointerEvent): void => finishPointer(event.pointerId, true);
  const onCancel = (event: PointerEvent): void => finishPointer(event.pointerId, false);
  const onBlur = (): void => {
    activePointers.clear();
    cancelGrip();
    hands.setHover(null);
  };
  const onLeave = (): void => {
    if (!grip) hands.setHover(null);
  };

  const { touchAction } = canvas.style;
  canvas.style.touchAction = 'none';
  container.addEventListener('pointerdown', onDown, { capture: true });
  container.addEventListener('pointerleave', onLeave);
  window.addEventListener('pointermove', onMove, { capture: true });
  window.addEventListener('pointerup', onUp, { capture: true });
  window.addEventListener('pointercancel', onCancel, { capture: true });
  window.addEventListener('blur', onBlur);

  return () => {
    onBlur();
    canvas.style.touchAction = touchAction;
    container.removeEventListener('pointerdown', onDown, { capture: true });
    container.removeEventListener('pointerleave', onLeave);
    window.removeEventListener('pointermove', onMove, { capture: true });
    window.removeEventListener('pointerup', onUp, { capture: true });
    window.removeEventListener('pointercancel', onCancel, { capture: true });
    window.removeEventListener('blur', onBlur);
  };
}

/** Connects pointer events to the Young double-slit shutters and micrometer knob. Draws nothing. */
export function HandPointer() {
  const canvas = useThree((state) => state.gl.domElement);
  const get = useThree((state) => state.get);

  useEffect(
    () =>
      connectPointer(canvas, () => {
        const { camera, size } = get();
        return { camera, width: size.width, height: size.height };
      }),
    [canvas, get],
  );

  return null;
}
