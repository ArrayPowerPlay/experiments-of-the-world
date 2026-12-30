/**
 * Mouse, pen and touch interaction on the Newton scene:
 * - drag the first prism around its centre to turn it (with weight, inertia, and friction);
 * - drag the aperture board up and down to pick the colour through its hole;
 * - everywhere else the camera orbits and zooms untouched.
 */
import { useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import { cameraControl } from '../../../../scene/camera/cameraControl';
import { LIGHT_NM } from '../../layout';
import { boardHoleY, prismPose, shownSetup } from '../../physics';
import { newtonStore } from '../../state/newtonStore';
import { toLightPlane, type ScreenPoint, type Viewport } from '../screen';
import { handFocus, hands, type HandTarget } from './hands';
import { pick } from './picking';

interface Grip {
  target: HandTarget;
  startAngleDeg: number;
  startTurnDeg: number;
  startBoardY: number;
  startBoardNm: number;
}

/** Computes the polar angle (degrees) of a point on z = 0 around the first prism centre. */
function angleAroundPrism(plane: { x: number; y: number }): number {
  const pose = prismPose({ glass: shownSetup.glass, prismTurnDeg: shownSetup.turnDeg });
  return (Math.atan2(plane.y - pose.y, plane.x - pose.x) * 180) / Math.PI;
}

/** Shortest signed angle difference in (-180, 180]. */
function angleDelta(fromDeg: number, toDeg: number): number {
  let d = toDeg - fromDeg;
  while (d > 180) d -= 360;
  while (d < -180) d += 360;
  return d;
}

/** Maps a vertical board displacement into wavelength change (higher hole -> shorter violet wavelength). */
function wavelengthForBoardY(targetY: number, startY: number, startNm: number): number {
  const s = newtonStore.getState();
  const yRed = boardHoleY({ glass: s.glass, prismTurnDeg: shownSetup.turnDeg, boardNm: LIGHT_NM.red });
  const yViolet = boardHoleY({ glass: s.glass, prismTurnDeg: shownSetup.turnDeg, boardNm: LIGHT_NM.violet });
  const spanY = yViolet - yRed;
  if (Math.abs(spanY) < 0.05) return startNm;
  const dy = targetY - startY;
  return startNm + (dy / spanY) * (LIGHT_NM.violet - LIGHT_NM.red);
}

/** Attaches capture-phase pointer listeners to the canvas; returns cleanup. */
function connectPointer(canvas: HTMLCanvasElement, getViewport: () => Viewport): () => void {
  const container = canvas.parentElement ?? canvas;
  const grips = new Map<number, Grip>();
  const reason = (pointerId: number): string => `newton-${pointerId}`;

  const placeOf = (event: PointerEvent): ScreenPoint => {
    const box = canvas.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };

  const onDown = (event: PointerEvent): void => {
    if (event.target !== canvas || (event.pointerType === 'mouse' && event.button !== 0)) return;
    const viewport = getViewport();
    const at = placeOf(event);
    const target = pick(viewport, at);
    const plane = target && toLightPlane(viewport, at);
    const taken = [...grips.values()].some((grip) => grip.target === target);
    if (!target || !plane || taken) {
      if (grips.size > 0) event.stopPropagation();
      return;
    }
    const startBoardY = boardHoleY({
      glass: shownSetup.glass,
      prismTurnDeg: shownSetup.turnDeg,
      boardNm: shownSetup.boardNm,
    });
    grips.set(event.pointerId, {
      target,
      startAngleDeg: angleAroundPrism(plane),
      startTurnDeg: shownSetup.turnDeg,
      startBoardY: plane.y,
      startBoardNm: shownSetup.boardNm + (startBoardY - startBoardY),
    });
    hands.grab(target);
    cameraControl.lock(reason(event.pointerId));
    event.stopPropagation();
    canvas.style.cursor = 'grabbing';
  };

  const onMove = (event: PointerEvent): void => {
    const grip = grips.get(event.pointerId);
    if (!grip) {
      if (grips.size > 0 || event.pointerType === 'touch') return;
      const hover = event.target === canvas && event.buttons === 0 ? pick(getViewport(), placeOf(event)) : null;
      handFocus.hover = hover;
      canvas.style.cursor = hover === 'prism' ? 'grab' : hover === 'board' ? 'ns-resize' : '';
      return;
    }
    if (event.pointerType === 'mouse' && event.buttons === 0) {
      finish(event.pointerId);
      return;
    }
    const plane = toLightPlane(getViewport(), placeOf(event));
    if (!plane) return;
    if (grip.target === 'prism') {
      const nextAngle = angleAroundPrism(plane);
      hands.moveTo('prism', grip.startTurnDeg + angleDelta(grip.startAngleDeg, nextAngle));
    } else {
      hands.moveTo('board', wavelengthForBoardY(plane.y, grip.startBoardY, grip.startBoardNm));
    }
  };

  const finish = (pointerId: number): void => {
    const grip = grips.get(pointerId);
    if (!grip) return;
    grips.delete(pointerId);
    hands.letGo(grip.target);
    cameraControl.unlock(reason(pointerId));
    canvas.style.cursor = handFocus.hover === 'prism' ? 'grab' : handFocus.hover === 'board' ? 'ns-resize' : '';
  };

  const onUp = (event: PointerEvent): void => finish(event.pointerId);
  const finishAll = (): void => [...grips.keys()].forEach(finish);
  const onLeave = (): void => {
    handFocus.hover = null;
  };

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

/** Connects pointer events to the Newton hands while mounted. Draws nothing. */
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
