/**
 * A damped spring solved exactly (closed formula instead of small steps), so a long frame on a slow phone
 * can never make it explode, and the path is the same at any frame rate.
 */

/** Position and speed of one spring; changed in place. */
export interface SpringState {
  value: number;
  velocity: number;
}

/** From this damping on the spring is treated as critically damped (no overshoot). */
const CRITICAL = 0.999;

/**
 * Moves `state` towards `target` for `deltaS` seconds.
 * `omega` = stiffness (rad/s, higher is quicker); `damping` = 1 for no overshoot, lower for a small one (above 0).
 */
export function stepSpring(state: SpringState, target: number, omega: number, damping: number, deltaS: number): void {
  if (!(deltaS > 0)) return;
  const offset = state.value - target;
  if (damping >= CRITICAL) {
    const b = state.velocity + omega * offset;
    const fade = Math.exp(-omega * deltaS);
    state.value = target + (offset + b * deltaS) * fade;
    state.velocity = (b - omega * (offset + b * deltaS)) * fade;
    return;
  }
  const decay = omega * damping;
  const swing = omega * Math.sqrt(1 - damping * damping);
  const b = (state.velocity + decay * offset) / swing;
  const fade = Math.exp(-decay * deltaS);
  const cos = Math.cos(swing * deltaS);
  const sin = Math.sin(swing * deltaS);
  const next = fade * (offset * cos + b * sin);
  state.value = target + next;
  state.velocity = -decay * next + fade * swing * (b * cos - offset * sin);
}
