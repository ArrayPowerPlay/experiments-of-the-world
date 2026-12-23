/**
 * Shapes of a rope as pure functions of the lab time since it was cut. Nothing is remembered between frames, so slow
 * motion, pause and pictures of an exact moment all just work.
 * A shape is a chain of ROPE_POINTS points; every link has a fixed length and only its direction changes, so the rope
 * can bend but never stretch.
 */

/** Points along one piece of rope. */
export const ROPE_POINTS = 32;

/** Half the thickness of the rope, scene units. */
export const ROPE_RADIUS = 0.034;

/** Fades 0 -> 1 between `from` and `to`, with a soft start and end. */
export function smoothstep(from: number, to: number, value: number): number {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

/** Angle (rad) by which a loaded rope sways in the light breeze. A sum of unrelated waves: it never visibly repeats. */
export function swayAngle(lane: number, timeS: number): number {
  const shift = lane * 2.1;
  return 0.007 * Math.sin(timeS * 1.13 + shift) + 0.004 * Math.sin(timeS * 1.91 + shift * 1.7) + 0.002 * Math.sin(timeS * 3.37 + shift);
}

/** What the piece on the beam needs to know. */
export interface UpperRopeInput {
  /** Point where the rope leaves the beam. */
  x: number;
  y: number;
  length: number;
  sinceCutS: number;
  /** Direction the blade moved: +1 to the right, -1 to the left. */
  side: number;
  /** 1 = cut under full load, smaller = gently unhooked. */
  kick: number;
}

/** Writes the piece that stays on the beam: it recoils upwards, whips, swings out and calms down. Returns `out`. */
export function upperRope(out: Float32Array, input: UpperRopeInput): Float32Array {
  const { length, side, kick } = input;
  const t = Math.max(0, input.sinceCutS);
  const recoil = 4.4 * kick * Math.exp(-5.2 * t) * Math.sin(12.5 * t);
  const ripple = 0.75 * kick * Math.exp(-3.4 * t) * Math.sin(23 * t);
  const swing = 0.34 * Math.sqrt(kick) * Math.exp(-0.85 * t) * Math.sin(5.1 * t);
  const breeze = 0.03 * (1 - Math.exp(-t)) * Math.sin(1.7 * t + input.x);
  const turn = 0.5 * Math.sin(2.1 * t + input.x);
  const link = length / (ROPE_POINTS - 1);
  let x = input.x;
  let y = input.y;
  let z = 0;
  for (let i = 0; i < ROPE_POINTS; i++) {
    if (i > 0) {
      const u = (i - 0.5) / (ROPE_POINTS - 1);
      const angle = side * (recoil * u ** 1.6 + ripple * Math.sin(4.7 * u) + swing) + breeze;
      const out2d = Math.sin(angle) * link;
      x += out2d * Math.cos(turn);
      z += out2d * Math.sin(turn);
      y -= Math.cos(angle) * link;
    }
    out[i * 3] = x;
    out[i * 3 + 1] = y;
    out[i * 3 + 2] = z;
  }
  return out;
}

/** What the piece on the object needs to know. */
export interface LowerRopeInput {
  /** Middle of the object. */
  x: number;
  y: number;
  z: number;
  /** How far the object's top is turned from straight up, towards +x (rad). */
  tilt: number;
  length: number;
  /** Distance from the middle of the object to the knot; also the curve the rope lies down on. */
  radius: number;
  sinceCutS: number;
  /** Seconds since first contact with the ground; negative while falling. */
  sinceLandingS: number;
  side: number;
}

/** Writes the piece that falls with the object: it goes slack, trails in the wind, then drapes over the object and the ground. */
export function lowerRope(out: Float32Array, input: LowerRopeInput): Float32Array {
  const { tilt, length, radius, side, sinceLandingS } = input;
  const t = Math.max(0, input.sinceCutS);
  const slack = 1 - Math.exp(-7 * t);
  const settled = smoothstep(0, 0.45, sinceLandingS);
  const snap = 1.5 * Math.exp(-1.6 * t);
  const turn = 0.45 + 0.3 * Math.sin(1.3 * t);
  const cosTurn = Math.cos(turn * slack);
  const sinTurn = Math.sin(turn * slack);
  const link = length / (ROPE_POINTS - 1);
  let x = input.x + Math.sin(tilt) * radius;
  let y = input.y + Math.cos(tilt) * radius;
  let z = input.z;
  for (let i = 0; i < ROPE_POINTS; i++) {
    if (i > 0) {
      const u = (i - 0.5) / (ROPE_POINTS - 1);
      const along = u * length;
      const wave = snap * u * Math.sin(10 * t - 3.5 * u) + 0.4 * u * Math.sin(6.3 * t - 5 * u);
      const flying = tilt * (1 - u * slack) + side * slack * wave;
      // Leave the knot, bend flat, follow the round object, then hang straight down.
      const drape = tilt + side * (smoothstep(0, 0.12, along) * (Math.PI / 2) + Math.max(0, along - 0.08) / (radius + ROPE_RADIUS));
      const resting = side > 0 ? Math.min(drape, Math.PI) : Math.max(drape, -Math.PI);
      const angle = flying + (resting - flying) * settled;
      let down = Math.cos(angle) * link;
      let sideways = Math.sin(angle) * link;
      if (y + down < ROPE_RADIUS) {
        // The ground: lie down along it instead of going through.
        down = Math.max(-link, ROPE_RADIUS - y);
        sideways = side * Math.sqrt(Math.max(0, link * link - down * down));
      }
      x += sideways * cosTurn;
      z += sideways * sinTurn;
      y += down;
    }
    out[i * 3] = x;
    out[i * 3 + 1] = y;
    out[i * 3 + 2] = z;
  }
  return out;
}
