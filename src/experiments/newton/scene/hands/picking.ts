/**
 * Screen-space hit-testing for the interactive objects in the Newton scene:
 * the first glass prism and its front brass turning knob (rotatable by drag),
 * and the aperture board (draggable vertically to pick a colour).
 */
import { BOARD, PRISM } from '../../layout';
import { boardHoleY, prismPose, shownSetup } from '../../physics';
import { knobPosition } from '../prism/prismStandLayout';
import { pixelsPerUnit, toScreen, type ScreenPoint, type Viewport } from '../screen';
import type { HandTarget } from './hands';

/** Generous touch-friendly hit radii in scene units. */
const PRISM_HIT_UNITS = PRISM.side * 0.85;
const KNOB_HIT_UNITS = 0.28;
const BOARD_HIT_WIDTH_UNITS = 0.55;
const BOARD_HIT_HALF_HEIGHT = BOARD.height * 0.58;
const MIN_HIT_PX = 30;

/** Returns the screen centre and pixel hit radius of the first prism. */
export function prismOnScreen(viewport: Viewport): ScreenPoint & { radius: number } {
  const pose = prismPose({ glass: shownSetup.glass, prismTurnDeg: shownSetup.turnDeg });
  const center = toScreen(viewport, [pose.x, pose.y, 0]);
  const radius = Math.max(MIN_HIT_PX, PRISM_HIT_UNITS * pixelsPerUnit(viewport, [pose.x, pose.y, 0]));
  return { ...center, radius };
}

/** Returns the screen centre and pixel hit radius of the first prism's front brass turning knob. */
export function knobOnScreen(viewport: Viewport): ScreenPoint & { radius: number } {
  const pose = prismPose({ glass: shownSetup.glass, prismTurnDeg: shownSetup.turnDeg });
  const knob = knobPosition(pose);
  const center = toScreen(viewport, [knob.x, knob.y, knob.z]);
  const radius = Math.max(MIN_HIT_PX * 0.85, KNOB_HIT_UNITS * pixelsPerUnit(viewport, [knob.x, knob.y, knob.z]));
  return { ...center, radius };
}

/** Returns the screen centre and pixel hit bounds of the aperture board hole. */
export function boardOnScreen(viewport: Viewport): ScreenPoint & { halfW: number; halfH: number } {
  const holeY = boardHoleY({
    glass: shownSetup.glass,
    prismTurnDeg: shownSetup.turnDeg,
    boardNm: shownSetup.boardNm,
  });
  const center = toScreen(viewport, [BOARD.x, holeY, 0]);
  const ppu = pixelsPerUnit(viewport, [BOARD.x, holeY, 0]);
  return {
    ...center,
    halfW: Math.max(MIN_HIT_PX * 0.9, BOARD_HIT_WIDTH_UNITS * ppu),
    halfH: Math.max(MIN_HIT_PX, BOARD_HIT_HALF_HEIGHT * ppu),
  };
}

/** Returns whichever interactive object lies under canvas pixel `at`, or null. */
export function pick(viewport: Viewport, at: ScreenPoint): HandTarget | null {
  const knob = knobOnScreen(viewport);
  if (Math.hypot(at.x - knob.x, at.y - knob.y) <= knob.radius) return 'prism';

  const prism = prismOnScreen(viewport);
  if (Math.hypot(at.x - prism.x, at.y - prism.y) <= prism.radius) return 'prism';

  if (shownSetup.board > 0.35) {
    const board = boardOnScreen(viewport);
    if (Math.abs(at.x - board.x) <= board.halfW && Math.abs(at.y - board.y) <= board.halfH) {
      return 'board';
    }
  }
  return null;
}
