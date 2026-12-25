/** Pure rules that turn wheel, trackpad and drag into stops of the row. No DOM. Places and speeds are in stops. */

/** Wheel pixels that make a gesture; a notch of a mouse wheel is about 100. */
const WHEEL_START_PX = 24;
/** A pause this long ends a wheel gesture. */
const WHEEL_PAUSE_MS = 160;
/** After a step nothing counts for this long, so the tail of a swipe is not a second one. */
const WHEEL_REST_MS = 420;
/** While somebody goes on turning the wheel with the same strength, the next stop comes after this time. */
const WHEEL_REPEAT_MS = 620;
/** Share of the strongest movement that still counts as "the same strength"; inertia fades below it. */
const WHEEL_STEADY = 0.7;
/** A new push inside the tail: this many times stronger than the weakest moment since the step, and this many pixels more. */
const WHEEL_PUSH = { times: 1.8, pixels: 8 } as const;

/** Lets one wheel or trackpad gesture through as one step, however many events it sends. */
export class WheelGate {
  private lastMs = -Infinity;
  private steppedMs = -Infinity;
  /** Direction of the last step, 0 when this gesture has not made one. */
  private direction = 0;
  private sum = 0;
  private strongest = 0;
  private weakest = Infinity;

  /** Takes one event (pixels, positive = towards newer experiments) and returns -1, 0 or 1 stop. */
  push(pixels: number, nowMs: number): number {
    const size = Math.abs(pixels);
    if (size === 0) return 0;
    const turnedBack = this.direction !== 0 && Math.sign(pixels) !== this.direction && size > 4;
    if (nowMs - this.lastMs > WHEEL_PAUSE_MS || turnedBack) this.restart();
    this.lastMs = nowMs;
    this.strongest = Math.max(this.strongest, size);
    if (this.direction !== 0) {
      this.weakest = Math.min(this.weakest, size);
      const restedMs = nowMs - this.steppedMs;
      const pushedAgain = restedMs > WHEEL_REST_MS && size > WHEEL_PUSH.times * this.weakest + WHEEL_PUSH.pixels;
      const goesOn = restedMs > WHEEL_REPEAT_MS && size >= WHEEL_STEADY * this.strongest;
      return pushedAgain || goesOn ? this.stepTo(pixels, nowMs, size) : 0;
    }
    this.sum += pixels;
    return Math.abs(this.sum) >= WHEEL_START_PX ? this.stepTo(this.sum, nowMs, size) : 0;
  }

  /** Makes a step and begins to wait for the next push. */
  private stepTo(pixels: number, nowMs: number, size: number): number {
    this.direction = Math.sign(pixels);
    this.steppedMs = nowMs;
    this.weakest = size;
    return this.direction;
  }

  /** A new gesture. */
  private restart(): void {
    this.direction = 0;
    this.sum = 0;
    this.strongest = 0;
    this.weakest = Infinity;
  }
}

/** A drag this far leads to the next stop, and so does a swipe this fast (stops per second). */
const DRAG_FAR = 0.16;
const DRAG_FAST = 0.45;
/** A moving row counts as this many seconds farther, but by at most half a stop: one swipe across a phone is one stop. */
const DRAG_LOOK_AHEAD_S = 0.12;
const LOOK_AHEAD_MOST = 0.5;

/** A finished drag. */
export interface Drag {
  /** The stop the row stood at or was walking to when it was taken. */
  goal: number;
  /** Where the row was when it was taken, and where the hand has pulled it. */
  from: number;
  to: number;
  /** Speed of the row, stops per second. */
  speed: number;
}

/**
 * The stop to walk to when the hand lets go. `last` is the newest stop of the row. A clear pull always leads past the old goal in
 * its own direction, so quick swipes add up even if the walk of the first one has hardly begun.
 */
export function stopAfterDrag({ goal, from, to, speed }: Drag, last: number): number {
  const moved = to - from;
  const isFast = Math.abs(speed) > DRAG_FAST;
  const isClear = isFast ? Math.sign(speed) === Math.sign(moved) : Math.abs(moved) > DRAG_FAR;
  const ahead = Math.max(-LOOK_AHEAD_MOST, Math.min(LOOK_AHEAD_MOST, speed * DRAG_LOOK_AHEAD_S));
  const reached = Math.round(to + ahead);
  let stop = goal;
  if (isClear) stop = moved > 0 ? Math.max(reached, goal + 1) : Math.min(reached, goal - 1);
  else if (Math.abs(moved) > 0.5) stop = reached;
  return Math.min(last, Math.max(0, stop));
}

/** How far the row gives way beyond its ends. */
const GIVE = 0.22;

/** Where the row goes when a hand asks for `place`: freely inside, against growing resistance beyond the ends. */
export function handPlace(place: number, last: number): number {
  const beyond = place < 0 ? place : Math.max(0, place - last);
  if (beyond === 0) return place;
  return place - beyond + Math.sign(beyond) * GIVE * (1 - Math.exp(-Math.abs(beyond) / GIVE));
}
