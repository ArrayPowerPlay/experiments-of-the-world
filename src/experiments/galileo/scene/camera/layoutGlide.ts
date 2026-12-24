/**
 * Moves the free part of the screen softly when the story opens or folds and when the imagined world comes or goes.
 * Everything the camera derives from the layout (picture shift, start view, room for the follow shot) reads this one
 * moving state, so these movements always run together and cannot fight each other. No React, no Three.js.
 */
import type { Insets } from './framing';
import { createSpring, resetSpring, stepSpring, type Spring } from './spring';

/** Softness in real seconds: 90 % of the way after about twice this time. */
const INSETS_SMOOTH_S = 0.42;
const IMAGINED_SMOOTH_S = 0.6;
/** Closer than this, and slower than this per second, counts as arrived: pixels, and share of the imagined world. */
const INSETS_SETTLED = 0.05;
const IMAGINED_SETTLED = 0.0002;

const EDGES = ['top', 'right', 'bottom', 'left'] as const;

/** Moves a spring one step; stops it exactly on the goal when it is practically there. Returns whether it moved. */
function glideTo(spring: Spring, goal: number, smoothS: number, settled: number, deltaS: number): boolean {
  if (spring.value === goal && spring.velocity === 0) return false;
  stepSpring(spring, goal, smoothS, deltaS);
  if (Math.abs(spring.value - goal) < settled && Math.abs(spring.velocity) < settled) resetSpring(spring, goal);
  return true;
}

/** The moving layout: covered screen edges, and how far the imagined world has come into view. */
export class LayoutGlide {
  /** Covered edges at this moment. The object is reused; do not keep it. */
  readonly insets: Insets;
  private goal: Insets;
  private goalImagined: number;
  private readonly edges: Record<keyof Insets, Spring>;
  private readonly mix: Spring;

  /** Starts at rest in the given layout. */
  constructor(insets: Insets, imagined: boolean) {
    this.insets = { ...insets };
    this.goal = { ...insets };
    this.edges = {
      top: createSpring(insets.top),
      right: createSpring(insets.right),
      bottom: createSpring(insets.bottom),
      left: createSpring(insets.left),
    };
    this.goalImagined = imagined ? 1 : 0;
    this.mix = createSpring(this.goalImagined);
  }

  /** 0 = only the real world is framed, 1 = the scroll of the imagined world too. */
  get imagined(): number {
    return this.mix.value;
  }

  /** Chooses where to glide. Calling it again with the same layout changes nothing. */
  aim(insets: Insets, imagined: boolean): void {
    this.goal = insets;
    this.goalImagined = imagined ? 1 : 0;
  }

  /** One frame. Returns true while something moves. */
  step(deltaS: number): boolean {
    let moved = glideTo(this.mix, this.goalImagined, IMAGINED_SMOOTH_S, IMAGINED_SETTLED, deltaS);
    for (const edge of EDGES) {
      if (glideTo(this.edges[edge], this.goal[edge], INSETS_SMOOTH_S, INSETS_SETTLED, deltaS)) moved = true;
      this.insets[edge] = this.edges[edge].value;
    }
    return moved;
  }

  /** Arrives at once: for visitors who asked for less motion. Returns true when that changed something. */
  finish(): boolean {
    let moved = this.mix.value !== this.goalImagined;
    resetSpring(this.mix, this.goalImagined);
    for (const edge of EDGES) {
      moved ||= this.edges[edge].value !== this.goal[edge];
      resetSpring(this.edges[edge], this.goal[edge]);
      this.insets[edge] = this.goal[edge];
    }
    return moved;
  }
}
