/** The bright trail behind the blade: remembers the last pointer places of a swipe, in real time. */
import type { ScreenPoint } from './swipe';

/** How long a piece of the trail stays visible, ms. */
export const TRAIL_LIFE_MS = 220;
/** Most points kept. */
export const TRAIL_POINTS = 28;

/** One remembered pointer place. */
interface TrailPoint extends ScreenPoint {
  atMs: number;
  /** True for the first point of a stroke: no ribbon is drawn towards the point before it. */
  starts: boolean;
}

const points: TrailPoint[] = [];

/** The trail shared by the pointer code (writes) and BladeTrail (draws). */
export const bladeTrail = {
  /** Adds a place in canvas pixels. */
  add(at: ScreenPoint, atMs: number, starts: boolean): void {
    points.push({ x: at.x, y: at.y, atMs, starts });
    if (points.length > TRAIL_POINTS) points.shift();
  },
  /** Points still visible at `nowMs`, oldest first. */
  visible(nowMs: number): readonly TrailPoint[] {
    while (points.length > 0 && nowMs - points[0]!.atMs > TRAIL_LIFE_MS) points.shift();
    return points;
  },
};
