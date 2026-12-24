/**
 * A critically damped spring, solved exactly for each step. It moves towards a goal without overshoot, with continuous
 * speed, and gives the same path at 20 or 120 frames per second.
 */

/** A moving value and its speed per second. */
export interface Spring {
  value: number;
  velocity: number;
}

/** A spring at rest at `value`. */
export function createSpring(value: number): Spring {
  return { value, velocity: 0 };
}

/** Puts the spring somewhere else, at rest. */
export function resetSpring(spring: Spring, value: number): void {
  spring.value = value;
  spring.velocity = 0;
}

/** Moves the spring `deltaS` seconds towards `goal`; a larger `smoothS` is softer. Returns the new value. */
export function stepSpring(spring: Spring, goal: number, smoothS: number, deltaS: number): number {
  const omega = 2 / smoothS;
  const offset = spring.value - goal;
  const pull = spring.velocity + omega * offset;
  const decay = Math.exp(-omega * deltaS);
  spring.value = goal + (offset + pull * deltaS) * decay;
  spring.velocity = (spring.velocity - omega * pull * deltaS) * decay;
  return spring.value;
}

/** Seconds by which the spring trails a steadily moving goal: aim this far ahead to stay on it. */
export function followLag(smoothS: number): number {
  return smoothS;
}

/** The goal that lets the spring glide to a natural stop from its present speed. */
export function coast(spring: Spring, smoothS: number): number {
  return spring.value + (spring.velocity * smoothS) / 2;
}
