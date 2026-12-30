/**
 * Generous screen-space hit-testing for the Mendel monastery garden flowers and pea pod.
 * Ensures every interactive target meets at least a 44 px diameter touch region regardless
 * of camera zoom distance.
 */
import { FLOWER_A_POS, FLOWER_B_POS, POD_POS } from '../../layout';
import { pixelsPerUnit, toScreen, type ScreenPoint, type Viewport } from '../screen';
import type { MendelHoverTarget } from './hands';

/** Circular screen-space hit region in CSS pixels. */
export interface CircleHit extends ScreenPoint {
  radius: number;
}

const MIN_HIT_RADIUS_PX = 26;

/** Builds a generous screen-space hit circle for a 3D target point. */
function circleFor(
  view: Viewport,
  pos: readonly [number, number, number],
  worldRadius: number,
): CircleHit {
  const center = toScreen(view, pos);
  const ppu = pixelsPerUnit(view, pos);
  return {
    x: center.x,
    y: center.y,
    radius: Math.max(MIN_HIT_RADIUS_PX, ppu * worldRadius),
  };
}

/** Screen-space hit circle for the left parent flower (`FLOWER_A_POS`). */
export function flowerAOnScreen(view: Viewport): CircleHit {
  return circleFor(view, FLOWER_A_POS, 0.48);
}

/** Screen-space hit circle for the right parent flower (`FLOWER_B_POS`). */
export function flowerBOnScreen(view: Viewport): CircleHit {
  return circleFor(view, FLOWER_B_POS, 0.48);
}

/** Screen-space hit circle for the interactive pea pod (`POD_POS`). */
export function podOnScreen(view: Viewport): CircleHit {
  return circleFor(view, POD_POS, 0.85);
}

/** Returns whichever interactive garden target lies under `at`, preferring the closest centre. */
export function pick(view: Viewport, at: ScreenPoint): MendelHoverTarget {
  const candidates: readonly { target: Exclude<MendelHoverTarget, null>; hit: CircleHit }[] = [
    { target: 'pod', hit: podOnScreen(view) },
    { target: 'flowerA', hit: flowerAOnScreen(view) },
    { target: 'flowerB', hit: flowerBOnScreen(view) },
  ];

  let best: Exclude<MendelHoverTarget, null> | null = null;
  let bestDist = Infinity;

  for (const c of candidates) {
    const dist = Math.hypot(at.x - c.hit.x, at.y - c.hit.y);
    if (dist <= c.hit.radius && dist < bestDist) {
      bestDist = dist;
      best = c.target;
    }
  }
  return best;
}
