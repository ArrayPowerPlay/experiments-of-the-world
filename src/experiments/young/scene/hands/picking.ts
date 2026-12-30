/**
 * Screen-space hit-testing for the interactive parts of the Young double-slit plate:
 * the left and right sliding brass shutters (tap/click to toggle) and the front brass
 * micrometer knob (drag horizontally to adjust slit separation).
 */
import { shownSetup } from '../../physics';
import { pixelsPerUnit, toScreen, type ScreenPoint, type Viewport } from '../screen';
import {
  SLIT_HAND_LAYOUT,
  knobWorldPos,
  shutterWorldPos,
  type SlitHoverTarget,
} from '../slits';

/** Minimum generous touch-friendly hit extents in CSS pixels (>= 44 px diameter/span). */
const MIN_KNOB_RADIUS_PX = 22;
const MIN_SHUTTER_HALF_W_PX = 22;
const MIN_SHUTTER_HALF_H_PX = 24;

/** Screen-space hit area for a circular control. */
export interface CircleHit extends ScreenPoint {
  radius: number;
}

/** Screen-space hit area for a rectangular shutter control. */
export interface BoxHit extends ScreenPoint {
  halfW: number;
  halfH: number;
}

/** Projects the front brass micrometer knob and returns its screen-space hit circle. */
export function knobOnScreen(viewport: Viewport): CircleHit {
  const pos = knobWorldPos();
  const center = toScreen(viewport, pos);
  const ppu = pixelsPerUnit(viewport, pos);
  return {
    ...center,
    radius: Math.max(MIN_KNOB_RADIUS_PX, SLIT_HAND_LAYOUT.knobRadius * 1.45 * ppu),
  };
}

/** Projects the left or right sliding brass shutter tab and returns its screen-space hit box. */
export function shutterOnScreen(viewport: Viewport, side: 'left' | 'right'): BoxHit {
  const openness = side === 'left' ? shownSetup.leftOpenness : shownSetup.rightOpenness;
  const pos = shutterWorldPos(side, openness, shownSetup.slitSeparationUm);
  const center = toScreen(viewport, pos);
  const ppu = pixelsPerUnit(viewport, pos);
  return {
    ...center,
    halfW: Math.max(MIN_SHUTTER_HALF_W_PX, 0.28 * ppu),
    halfH: Math.max(MIN_SHUTTER_HALF_H_PX, SLIT_HAND_LAYOUT.shutterHeight * 0.48 * ppu),
  };
}

/** Returns whichever interactive control lies under canvas pixel `at`, or `null`. */
export function pick(viewport: Viewport, at: ScreenPoint): SlitHoverTarget {
  const knob = knobOnScreen(viewport);
  const left = shutterOnScreen(viewport, 'left');
  const right = shutterOnScreen(viewport, 'right');

  const dKnob = Math.hypot(at.x - knob.x, at.y - knob.y);
  const hitKnob = dKnob <= knob.radius;
  const hitLeft = Math.abs(at.x - left.x) <= left.halfW && Math.abs(at.y - left.y) <= left.halfH;
  const hitRight = Math.abs(at.x - right.x) <= right.halfW && Math.abs(at.y - right.y) <= right.halfH;

  if (!hitKnob && !hitLeft && !hitRight) return null;

  // Choose the closest matching target so compact mobile hit areas never steal taps from each other.
  let best: SlitHoverTarget = null;
  let bestDist = Infinity;
  if (hitKnob && dKnob < bestDist) {
    best = 'knob';
    bestDist = dKnob;
  }
  if (hitLeft) {
    const dLeft = Math.hypot(at.x - left.x, at.y - left.y);
    if (dLeft < bestDist) {
      best = 'left';
      bestDist = dLeft;
    }
  }
  if (hitRight) {
    const dRight = Math.hypot(at.x - right.x, at.y - right.y);
    if (dRight < bestDist) {
      best = 'right';
    }
  }
  return best;
}
