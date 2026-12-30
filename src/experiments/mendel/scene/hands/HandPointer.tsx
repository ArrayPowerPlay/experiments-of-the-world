/**
 * Mouse, pen, and touch pointer interaction on the Mendel garden canvas:
 * - Click/tap either parent pea flower OR drag pollen from one flower toward the other
 *   to trigger `mendelStore.pollinate()`.
 * - Click/tap/swipe the suspended pea pod to split it open via `mendelStore.openPod()`.
 * - Locks camera orbit only while actively pressing/dragging on an interactive flower or pod.
 * - Two-finger touch gestures cleanly cancel any active press so pinch-zoom always works.
 */
import { useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import { cameraControl } from '../../../../scene/camera/cameraControl';
import { mendelStore } from '../../state/mendelStore';
import { type ScreenPoint, type Viewport } from '../screen';
import { hands, type MendelHoverTarget } from './hands';
import { pick } from './picking';

interface ActiveGrip {
  pointerId: number;
  target: Exclude<MendelHoverTarget, null>;
  startX: number;
  startY: number;
}

/** Cursor style matching each hovered garden control. */
function cursorFor(target: MendelHoverTarget): string {
  if (target === 'flowerA' || target === 'flowerB' || target === 'pod') return 'pointer';
  return '';
}

/** Attaches capture-phase pointer listeners to the WebGL canvas and returns cleanup. */
function connectPointer(canvas: HTMLCanvasElement, getViewport: () => Viewport): () => void {
  const container = canvas.parentElement ?? canvas;
  const activePointers = new Set<number>();
  let grip: ActiveGrip | null = null;
  const lockReason = (pointerId: number): string => `mendel-${pointerId}`;

  const placeOf = (event: PointerEvent): ScreenPoint => {
    const box = canvas.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };

  const cancelGrip = (): void => {
    if (!grip) return;
    const { pointerId } = grip;
    grip = null;
    cameraControl.unlock(lockReason(pointerId));
    canvas.style.cursor = cursorFor(hands.getHovered());
  };

  const onDown = (event: PointerEvent): void => {
    if (event.target !== canvas || (event.pointerType === 'mouse' && event.button !== 0)) return;
    activePointers.add(event.pointerId);

    // Two or more fingers cancel any active press so touch zoom/pan works smoothly.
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
    hands.setHover(target);
    canvas.style.cursor = 'pointer';
    cameraControl.lock(lockReason(event.pointerId));
    event.stopPropagation();
  };

  const onMove = (event: PointerEvent): void => {
    if (grip && grip.pointerId === event.pointerId) {
      if (event.pointerType === 'mouse' && event.buttons === 0) {
        finishPointer(event.pointerId, false);
        return;
      }
      const at = placeOf(event);
      // If brushing across from one flower to the other, trigger pollination immediately.
      if (grip.target === 'flowerA' || grip.target === 'flowerB') {
        const over = pick(getViewport(), at);
        if ((grip.target === 'flowerA' && over === 'flowerB') || (grip.target === 'flowerB' && over === 'flowerA')) {
          mendelStore.pollinate();
          cancelGrip();
          return;
        }
      }
      event.stopPropagation();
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
    if (activateTap) {
      if (target === 'flowerA' || target === 'flowerB') {
        mendelStore.pollinate();
      } else if (target === 'pod') {
        mendelStore.openPod();
      }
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

/** Connects pointer events to the Mendel garden flowers and pea pod. Draws nothing. */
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
