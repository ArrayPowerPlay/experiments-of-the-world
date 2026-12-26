/**
 * Pure state machine and easing curves for switching between Galileo's four places like a pop-up book.
 * - Skies, stars, small planet, clouds, birds and dust never fold.
 * - Outgoing air fades out before the ground changes.
 * - Ground changes with a clean radial wipe expanding from the mast (no overlap, no z-fighting).
 * - Only props standing on the base fold into their ground, staggered, with a subtle lively pop-up overshoot.
 * - Driven strictly by real time (so slow motion and pause never freeze the transition).
 * No React or Three.js imports.
 */
import type { PlaceId } from '../../types';

/** Total duration of a normal pop-up book place switch, real seconds. */
export const TRANSITION_S = 1.15;
/** Duration of the short cross-fade used when reduced motion is enabled, real seconds. */
export const REDUCED_TRANSITION_S = 0.25;
/** Starting height above the diorama when the glass vacuum chamber lowers/lifts, scene units. */
export const CHAMBER_LIFT_Y = 18;
/** Radius from the mast that fully clears every point of the round diorama base and its cut edge. */
export const MAX_WIPE_RADIUS = 14.0;
/** Longest single frame step accepted, so tab switches never jump the animation. */
const MAX_STEP_S = 0.1;

/** Clamps a number to 0..1. */
function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/** Smooth 0..1 interpolation between two edges. */
function smoothstep(from: number, to: number, value: number): number {
  const t = clamp01((value - from) / (to - from));
  return t * t * (3 - 2 * t);
}

/** Gentle ease-in cubic for folding outgoing pieces down. */
function easeInCubic(t: number): number {
  const u = clamp01(t);
  return u * u * u;
}

/** Ease-out with a small lively pop-up overshoot (~1.06) at the end before settling at 1. */
function easeOutPopUp(t: number): number {
  const u = clamp01(t);
  const c1 = 1.3;
  const c3 = c1 + 1;
  const v = u - 1;
  return 1 + c3 * v * v * v + c1 * v * v;
}

/** Ease-in-out cubic for the glass chamber lowering and lifting and the ground wipe. */
function easeInOutCubic(t: number): number {
  const u = clamp01(t);
  return u < 0.5 ? 4 * u * u * u : 1 - ((-2 * u + 2) ** 3) / 2;
}

/** Snapshot of an in-progress or idle place transition. */
export interface TransitionState {
  readonly from: PlaceId;
  readonly to: PlaceId;
  readonly elapsedS: number;
  readonly durationS: number;
  readonly active: boolean;
  readonly reduced: boolean;
  /** Primary prop height scale at the moment this transition began (for smooth mid-way interruption). */
  readonly fromStartScale: number;
  /** Secondary prop height scale at the moment this transition began (for smooth mid-way interruption). */
  readonly fromStartSecondary: number;
  /** Chamber height at the moment this transition began (for smooth mid-way interruption). */
  readonly startChamberY: number;
  /** True when both outgoing and incoming places share the Earth base (Earth <-> Vacuum). */
  readonly keepEarth: boolean;
}

/** Global blend values sampled from a transition state. */
export interface TransitionSample {
  /** Normalized progress 0..1. */
  readonly progress: number;
  /** 0 = outgoing sky/backdrop, 1 = incoming sky/backdrop. */
  readonly skyBlend: number;
  /** 0 = outgoing lighting (including environmentIntensity), 1 = incoming lighting. */
  readonly lightBlend: number;
  /** Expanding radial wipe radius from the mast (0 .. MAX_WIPE_RADIUS). */
  readonly wipeRadius: number;
  /** Opacity of outgoing air (Earth clouds/birds/dust; Mars drifting dust/dust devil). 0 before wipe begins. */
  readonly outAir: number;
  /** Opacity of incoming air. 0 until wipe finishes. */
  readonly inAir: number;
  /** Scale for outgoing primary structure (tower, braces, lander, Mars rover). */
  readonly outScale: number;
  /** Scale for outgoing secondary props (trees/grass, Moon rover/boulders, Mars rocks). */
  readonly outSecondary: number;
  /** Scale for incoming primary structure (0 -> ~1.06 -> 1). */
  readonly inScale: number;
  /** Scale for incoming secondary props (0 -> ~1.06 -> 1). */
  readonly inSecondary: number;
  /** Opacity for reduced-motion cross-fade of outgoing place (1 -> 0). */
  readonly outOpacity: number;
  /** Opacity for reduced-motion cross-fade of incoming place (0 -> 1). */
  readonly inOpacity: number;
  /** Vertical offset of the vacuum chamber when active (0 = seated on the ground). */
  readonly chamberY: number;
  /** Opacity of the vacuum chamber when reduced motion fades it. */
  readonly chamberOpacity: number;
}

/** Visual pose of one specific place at the current moment of the transition. */
export interface PlacePose {
  readonly mounted: boolean;
  /** Height scale of primary props (tower, braces, lander, Mars rover). */
  readonly scaleY: number;
  /** Height scale of secondary props (trees/grass, Moon rover/boulders, Mars rocks). */
  readonly secondaryScaleY: number;
  /** Opacity of clouds, birds, dust in the air (never scaled). */
  readonly airOpacity: number;
  /** Opacity of sky dome, stars, and small planet (never scaled). */
  readonly skyOpacity: number;
  /** Radial ground wipe radius from the mast. */
  readonly wipeRadius: number;
  /** Whether the ground keeps pixels outside ('out'), inside ('in'), or all ('off'). */
  readonly wipeMode: 'off' | 'in' | 'out';
  /** Opacity used during reduced-motion fades. */
  readonly opacity: number;
  readonly chamberY: number;
  readonly chamberOpacity: number;
}

/** True when `place` shows the Earth diorama base (tower, lawn, trees, paving, braces). */
export function usesEarthBase(place: PlaceId): boolean {
  return place === 'earth' || place === 'vacuum';
}

/** Returns an idle, settled state sitting on `place`. */
export function idleTransition(place: PlaceId): TransitionState {
  return {
    from: place,
    to: place,
    elapsedS: TRANSITION_S,
    durationS: TRANSITION_S,
    active: false,
    reduced: false,
    fromStartScale: 1,
    fromStartSecondary: 1,
    startChamberY: 0,
    keepEarth: false,
  };
}

/** Samples all curves of a transition state. */
export function sampleTransition(state: TransitionState): TransitionSample {
  if (!state.active) {
    return {
      progress: 1,
      skyBlend: 1,
      lightBlend: 1,
      wipeRadius: MAX_WIPE_RADIUS,
      outAir: 0,
      inAir: 1,
      outScale: 0,
      outSecondary: 0,
      inScale: 1,
      inSecondary: 1,
      outOpacity: 0,
      inOpacity: 1,
      chamberY: 0,
      chamberOpacity: state.to === 'vacuum' ? 1 : 0,
    };
  }

  const progress = clamp01(state.elapsedS / Math.max(0.001, state.durationS));

  if (state.reduced) {
    const fade = smoothstep(0, 1, progress);
    return {
      progress,
      skyBlend: fade,
      lightBlend: fade,
      wipeRadius: progress < 0.5 ? 0 : MAX_WIPE_RADIUS,
      outAir: 1 - fade,
      inAir: fade,
      outScale: 1,
      outSecondary: 1,
      inScale: 1,
      inSecondary: 1,
      outOpacity: 1 - fade,
      inOpacity: fade,
      chamberY: 0,
      chamberOpacity: state.to === 'vacuum' ? fade : 1 - fade,
    };
  }

  // Earth <-> Vacuum keeps Earth completely still and only moves the glass chamber.
  if (state.keepEarth) {
    const chamberT = easeInOutCubic(progress);
    const chamberY =
      state.to === 'vacuum'
        ? state.startChamberY * (1 - chamberT)
        : state.startChamberY + (CHAMBER_LIFT_Y - state.startChamberY) * chamberT;
    return {
      progress,
      skyBlend: 1,
      lightBlend: 1,
      wipeRadius: MAX_WIPE_RADIUS,
      outAir: 1,
      inAir: 1,
      outScale: 1,
      outSecondary: 1,
      inScale: 1,
      inSecondary: 1,
      outOpacity: 1,
      inOpacity: 1,
      chamberY,
      chamberOpacity: 1,
    };
  }

  // 1. Outgoing air (clouds, birds, dust) fades out BEFORE the ground wipe begins at 0.28.
  const outAir = 1 - smoothstep(0.0, 0.26, progress);

  // 2. Outgoing props fold down into their own ground, staggered (secondary slightly before primary).
  const outSecondary = state.fromStartSecondary * (1 - easeInCubic(progress / 0.28));
  const outScale = state.fromStartScale * (1 - easeInCubic((progress - 0.08) / 0.28));

  // 3. Skies and lights cross-fade smoothly across the middle.
  const skyBlend = smoothstep(0.22, 0.72, progress);
  const lightBlend = smoothstep(0.22, 0.78, progress);

  // 4. Ground switches with one clean expanding radial edge from the mast (0.28 .. 0.72).
  const wipeT = progress <= 0.28 ? 0 : progress >= 0.72 ? 1 : (progress - 0.28) / 0.44;
  const wipeRadius = easeInOutCubic(wipeT) * MAX_WIPE_RADIUS;

  // 5. Incoming props rise out of their ground, staggered with subtle lively pop-up overshoot.
  const inScale = progress <= 0.54 ? 0 : easeOutPopUp((progress - 0.54) / 0.36);
  const inSecondary = progress <= 0.64 ? 0 : easeOutPopUp((progress - 0.64) / 0.36);

  // 6. Incoming air fades in after the ground wipe completes at 0.72.
  const inAir = smoothstep(0.74, 1.0, progress);

  let chamberY = 0;
  if (state.to === 'vacuum') {
    const dropT = clamp01((progress - 0.54) / 0.46);
    chamberY = state.startChamberY * (1 - easeInOutCubic(dropT));
  } else if (state.from === 'vacuum') {
    const liftT = clamp01(progress / 0.34);
    chamberY = state.startChamberY + (CHAMBER_LIFT_Y - state.startChamberY) * easeInOutCubic(liftT);
  }

  return {
    progress,
    skyBlend,
    lightBlend,
    wipeRadius,
    outAir,
    inAir,
    outScale,
    outSecondary,
    inScale,
    inSecondary,
    outOpacity: 1,
    inOpacity: 1,
    chamberY,
    chamberOpacity: 1,
  };
}

/** Starts a transition to `next`, preserving current prop scales and chamber height if interrupted mid-way. */
export function beginTransition(current: TransitionState, next: PlaceId, reduced: boolean): TransitionState {
  if (!current.active && current.to === next) return current;
  if (current.active && current.to === next) return current;

  const sample = sampleTransition(current);
  const previousTo = current.to;
  const keepEarth = usesEarthBase(previousTo) && usesEarthBase(next);
  const fromStartScale = current.active ? (keepEarth ? 1 : clamp01(sample.inScale)) : 1;
  const fromStartSecondary = current.active ? (keepEarth ? 1 : clamp01(sample.inSecondary)) : 1;

  let startChamberY = 0;
  if (next === 'vacuum') {
    startChamberY = current.active && (current.from === 'vacuum' || current.to === 'vacuum') ? sample.chamberY : CHAMBER_LIFT_Y;
  } else if (previousTo === 'vacuum') {
    startChamberY = current.active ? sample.chamberY : 0;
  }

  return {
    from: previousTo,
    to: next,
    elapsedS: 0,
    durationS: reduced ? REDUCED_TRANSITION_S : TRANSITION_S,
    active: true,
    reduced,
    fromStartScale,
    fromStartSecondary,
    startChamberY,
    keepEarth,
  };
}

/** Advances a transition by `realDeltaS` seconds and settles it cleanly at the end. */
export function stepTransition(state: TransitionState, realDeltaS: number): TransitionState {
  if (!state.active) return state;
  const dt = Math.min(Math.max(0, realDeltaS), MAX_STEP_S);
  const elapsedS = state.elapsedS + dt;
  if (elapsedS >= state.durationS) return idleTransition(state.to);
  return { ...state, elapsedS };
}

/** Returns whether a specific place should be mounted and how every layer of it should be posed. */
export function placePose(state: TransitionState, place: PlaceId): PlacePose {
  const sample = sampleTransition(state);
  if (place === 'vacuum') {
    const active = state.to === 'vacuum' || (state.active && state.from === 'vacuum');
    return {
      mounted: active,
      scaleY: 1,
      secondaryScaleY: 1,
      airOpacity: 1,
      skyOpacity: 1,
      wipeRadius: MAX_WIPE_RADIUS,
      wipeMode: 'off',
      opacity: active ? sample.chamberOpacity : 0,
      chamberY: active ? sample.chamberY : CHAMBER_LIFT_Y,
      chamberOpacity: active ? sample.chamberOpacity : 0,
    };
  }

  if (!state.active) {
    const isCurrent = state.to === place || (place === 'earth' && state.to === 'vacuum');
    return {
      mounted: isCurrent,
      scaleY: isCurrent ? 1 : 0,
      secondaryScaleY: isCurrent ? 1 : 0,
      airOpacity: isCurrent ? 1 : 0,
      skyOpacity: isCurrent ? 1 : 0,
      wipeRadius: MAX_WIPE_RADIUS,
      wipeMode: 'off',
      opacity: isCurrent ? 1 : 0,
      chamberY: 0,
      chamberOpacity: 0,
    };
  }

  const fromBase: PlaceId = usesEarthBase(state.from) ? 'earth' : state.from;
  const toBase: PlaceId = usesEarthBase(state.to) ? 'earth' : state.to;

  if (state.keepEarth && place === 'earth') {
    return {
      mounted: true,
      scaleY: 1,
      secondaryScaleY: 1,
      airOpacity: 1,
      skyOpacity: 1,
      wipeRadius: MAX_WIPE_RADIUS,
      wipeMode: 'off',
      opacity: 1,
      chamberY: 0,
      chamberOpacity: 0,
    };
  }

  if (place === toBase) {
    return {
      mounted: true,
      scaleY: sample.inScale,
      secondaryScaleY: sample.inSecondary,
      airOpacity: sample.inAir,
      skyOpacity: sample.skyBlend,
      wipeRadius: sample.wipeRadius,
      wipeMode: state.reduced ? 'off' : 'in',
      opacity: sample.inOpacity,
      chamberY: 0,
      chamberOpacity: 0,
    };
  }

  if (place === fromBase) {
    return {
      mounted: true,
      scaleY: sample.outScale,
      secondaryScaleY: sample.outSecondary,
      airOpacity: sample.outAir,
      skyOpacity: 1 - sample.skyBlend,
      wipeRadius: sample.wipeRadius,
      wipeMode: state.reduced ? 'off' : 'out',
      opacity: sample.outOpacity,
      chamberY: 0,
      chamberOpacity: 0,
    };
  }

  return {
    mounted: false,
    scaleY: 0,
    secondaryScaleY: 0,
    airOpacity: 0,
    skyOpacity: 0,
    wipeRadius: 0,
    wipeMode: 'off',
    opacity: 0,
    chamberY: 0,
    chamberOpacity: 0,
  };
}
