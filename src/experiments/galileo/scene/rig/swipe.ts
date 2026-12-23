/**
 * The blade: decides which ropes a pointer movement crosses and when the cut happens.
 * Works on screen positions and timestamps only, so it needs no scene and no browser.
 */
import type { Lane } from '../../types';

/** A place on the screen, CSS pixels. */
export interface ScreenPoint {
  x: number;
  y: number;
}

/** After the first rope is crossed, wait this long for the second, so both can fall at the same lab instant. */
export const SWIPE_WAIT_MS = 120;

/** Half the thickness of a rope for the blade, px. A movement that stops this close has touched it. */
const ROPE_TOUCH_PX = 4;

/** Limits a value to 0..1. */
function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/** Tests one straight movement against one straight rope; see `crossRope`. */
function crossSegment(from: ScreenPoint, to: ScreenPoint, top: ScreenPoint, bottom: ScreenPoint): number | null {
  const moveX = to.x - from.x;
  const moveY = to.y - from.y;
  const ropeX = bottom.x - top.x;
  const ropeY = bottom.y - top.y;
  const cross = moveX * ropeY - moveY * ropeX;
  if (Math.abs(cross) > 1e-9) {
    const gapX = top.x - from.x;
    const gapY = top.y - from.y;
    const alongMove = (gapX * ropeY - gapY * ropeX) / cross;
    const alongRope = (gapX * moveY - gapY * moveX) / cross;
    if (alongMove >= 0 && alongMove <= 1 && alongRope >= 0 && alongRope <= 1) return alongRope;
  }
  // No clean crossing: did the movement end on the rope, or graze its rounded side?
  const ropeSquared = ropeX * ropeX + ropeY * ropeY;
  const onRope = ropeSquared > 0 ? clamp01(((to.x - top.x) * ropeX + (to.y - top.y) * ropeY) / ropeSquared) : 0;
  const distance = Math.hypot(top.x + onRope * ropeX - to.x, top.y + onRope * ropeY - to.y);
  if (distance <= ROPE_TOUCH_PX) return onRope;
  const moveSquared = moveX * moveX + moveY * moveY;
  if (ropeSquared === 0 && moveSquared > 0) {
    const t = clamp01(((top.x - from.x) * moveX + (top.y - from.y) * moveY) / moveSquared);
    if (Math.hypot(from.x + t * moveX - top.x, from.y + t * moveY - top.y) <= ROPE_TOUCH_PX) return 0;
  }
  return null;
}

/**
 * Tests the straight movement `from` -> `to` between two pointer samples against the rope `top` -> `bottom`.
 * Because the whole segment is tested, a fast swipe whose samples lie far apart cannot jump over a rope.
 * `reach` = pixels by which the blade may miss the rope above or below its ends.
 * Returns where the rope is crossed (0 = top, 1 = bottom), or null.
 */
export function crossRope(from: ScreenPoint, to: ScreenPoint, top: ScreenPoint, bottom: ScreenPoint, reach = 0): number | null {
  const length = Math.hypot(bottom.x - top.x, bottom.y - top.y);
  if (reach <= 0 || length === 0) return crossSegment(from, to, top, bottom);
  const x = ((bottom.x - top.x) / length) * reach;
  const y = ((bottom.y - top.y) / length) * reach;
  const where = crossSegment(from, to, { x: top.x - x, y: top.y - y }, { x: bottom.x + x, y: bottom.y + y });
  return where === null ? null : clamp01((where * (length + 2 * reach) - reach) / length);
}

/** Collects the ropes crossed by one swipe and cuts them together. */
export interface Swipe {
  /** A rope was crossed at `atMs`; `hangingCount` = how many ropes were still uncut just before, this one included. */
  cross: (lane: Lane, atMs: number, hangingCount: number) => void;
  /** Lets time pass: carries out a waiting cut whose time is up. */
  tick: (nowMs: number) => void;
  /** The finger was lifted: nothing more can be crossed, so cut now. */
  end: () => void;
  /** True while this rope is crossed but the cut still waits for the other rope. */
  isPending: (lane: Lane) => boolean;
}

/** Creates the collector of one swipe. `cut` is called once per group of ropes. */
export function createSwipe(cut: (lanes: readonly Lane[]) => void): Swipe {
  let lanes: Lane[] = [];
  let firstAtMs = 0;

  /** Cuts everything collected so far. */
  const flush = (): void => {
    if (lanes.length === 0) return;
    const group = lanes;
    lanes = [];
    cut(group);
  };
  /** Cuts when the wait since the first crossing is over. */
  const tick = (nowMs: number): void => {
    if (lanes.length > 0 && nowMs - firstAtMs >= SWIPE_WAIT_MS) flush();
  };

  return {
    cross(lane, atMs, hangingCount) {
      tick(atMs);
      if (lanes.includes(lane)) return;
      if (lanes.length === 0) firstAtMs = atMs;
      lanes.push(lane);
      if (lanes.length >= hangingCount) flush();
    },
    tick,
    end: flush,
    isPending: (lane) => lanes.includes(lane),
  };
}
