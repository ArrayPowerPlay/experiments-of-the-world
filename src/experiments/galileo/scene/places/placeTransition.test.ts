/** Unit tests for the pop-up book place transition: staggered folding, air fade, radial wipe, chamber lift, reduced motion, and mid-way reversal. */
import { describe, expect, it } from 'vitest';
import {
  CHAMBER_LIFT_Y,
  MAX_WIPE_RADIUS,
  REDUCED_TRANSITION_S,
  TRANSITION_S,
  beginTransition,
  idleTransition,
  placePose,
  sampleTransition,
  stepTransition,
} from './placeTransition';

/** Advances `state` by `totalS` using realistic frame steps (<= 0.05 s each). */
function advance(initial: ReturnType<typeof idleTransition>, totalS: number) {
  let state = initial;
  const steps = Math.max(1, Math.ceil(totalS / 0.05));
  const dt = totalS / steps;
  for (let i = 0; i < steps; i += 1) state = stepTransition(state, dt);
  return state;
}

describe('placeTransition', () => {
  it('starts idle on earth with only earth mounted, wipe off, and full scale', () => {
    const state = idleTransition('earth');
    expect(state.active).toBe(false);
    expect(sampleTransition(state).skyBlend).toBe(1);
    const earth = placePose(state, 'earth');
    expect(earth.mounted).toBe(true);
    expect(earth.scaleY).toBe(1);
    expect(earth.secondaryScaleY).toBe(1);
    expect(earth.airOpacity).toBe(1);
    expect(earth.skyOpacity).toBe(1);
    expect(earth.wipeMode).toBe('off');
    expect(placePose(state, 'moon').mounted).toBe(false);
    expect(placePose(state, 'mars').mounted).toBe(false);
    expect(placePose(state, 'vacuum').mounted).toBe(false);
  });

  it('fades outgoing air out before the ground wipe begins', () => {
    let state = beginTransition(idleTransition('earth'), 'moon', false);
    expect(state.durationS).toBeCloseTo(TRANSITION_S, 3);
    expect(TRANSITION_S).toBeGreaterThanOrEqual(1.0);
    expect(TRANSITION_S).toBeLessThanOrEqual(1.2);

    // Sample densely across the full transition.
    for (let i = 0; i <= 100; i += 1) {
      const sample = sampleTransition({ ...state, elapsedS: (i / 100) * TRANSITION_S });
      if (sample.wipeRadius > 0) {
        expect(sample.outAir).toBe(0);
      }
      if (sample.inAir > 0) {
        expect(sample.wipeRadius).toBeCloseTo(MAX_WIPE_RADIUS, 2);
      }
    }
    state = advance(state, TRANSITION_S * 0.27);
    expect(placePose(state, 'earth').airOpacity).toBe(0);
  });

  it('folds outgoing props with stagger, wipes the ground cleanly, and rises incoming props with overshoot', () => {
    let state = beginTransition(idleTransition('earth'), 'moon', false);

    // Early: secondary props (trees) start folding before primary (tower).
    state = advance(state, TRANSITION_S * 0.14);
    const earlyEarth = placePose(state, 'earth');
    expect(earlyEarth.secondaryScaleY).toBeLessThan(earlyEarth.scaleY);
    expect(earlyEarth.skyOpacity).toBe(1);
    expect(placePose(state, 'moon').scaleY).toBe(0);
    expect(placePose(state, 'moon').secondaryScaleY).toBe(0);

    // Mid: ground wipe is travelling outwards from the mast, skies are crossing over.
    const midState = { ...beginTransition(idleTransition('earth'), 'moon', false), elapsedS: TRANSITION_S * 0.5 };
    const mid = sampleTransition(midState);
    expect(mid.wipeRadius).toBeGreaterThan(0.5);
    expect(mid.wipeRadius).toBeLessThan(MAX_WIPE_RADIUS - 0.5);
    expect(mid.skyBlend).toBeGreaterThan(0.2);
    expect(mid.skyBlend).toBeLessThan(0.8);
    expect(placePose(midState, 'earth').wipeMode).toBe('out');
    expect(placePose(midState, 'moon').wipeMode).toBe('in');
    // Both places share the exact same wipe radius so there is zero overlap or gap.
    expect(placePose(midState, 'earth').wipeRadius).toBeCloseTo(placePose(midState, 'moon').wipeRadius, 5);
    // Skies never squash.
    expect(placePose(midState, 'moon').skyOpacity).toBeGreaterThan(0.2);
    expect(placePose(midState, 'moon').skyOpacity).toBeLessThan(0.8);

    // Late: incoming primary rises before incoming secondary, both with subtle lively overshoot.
    const riseCheck = { ...beginTransition(idleTransition('earth'), 'moon', false), elapsedS: TRANSITION_S * 0.62 };
    const moonEarly = placePose(riseCheck, 'moon');
    expect(moonEarly.scaleY).toBeGreaterThan(0);
    expect(moonEarly.secondaryScaleY).toBe(0);

    let maxPrimary = 0;
    let maxSecondary = 0;
    let s = beginTransition(idleTransition('earth'), 'moon', false);
    for (let i = 0; i < 140; i += 1) {
      s = stepTransition(s, 0.01);
      const mp = placePose(s, 'moon');
      maxPrimary = Math.max(maxPrimary, mp.scaleY);
      maxSecondary = Math.max(maxSecondary, mp.secondaryScaleY);
    }
    expect(maxPrimary).toBeGreaterThan(1.01);
    expect(maxPrimary).toBeLessThan(1.12);
    expect(maxSecondary).toBeGreaterThan(1.01);
    expect(maxSecondary).toBeLessThan(1.12);
    expect(s.active).toBe(false);
    expect(placePose(s, 'moon').scaleY).toBe(1);
    expect(placePose(s, 'moon').secondaryScaleY).toBe(1);
    expect(placePose(s, 'moon').wipeMode).toBe('off');
    expect(placePose(s, 'earth').mounted).toBe(false);
  });

  it('keeps the earth standing and lowers or lifts the chamber between earth and vacuum', () => {
    let entering = beginTransition(idleTransition('earth'), 'vacuum', false);
    expect(entering.active).toBe(true);
    expect(placePose(entering, 'earth').scaleY).toBe(1);
    expect(placePose(entering, 'earth').secondaryScaleY).toBe(1);
    expect(placePose(entering, 'earth').airOpacity).toBe(1);
    expect(placePose(entering, 'earth').wipeMode).toBe('off');
    expect(placePose(entering, 'vacuum').mounted).toBe(true);
    expect(placePose(entering, 'vacuum').chamberY).toBeCloseTo(CHAMBER_LIFT_Y, 2);

    entering = advance(entering, 0.55);
    expect(placePose(entering, 'earth').scaleY).toBe(1);
    expect(placePose(entering, 'vacuum').chamberY).toBeGreaterThan(0);
    expect(placePose(entering, 'vacuum').chamberY).toBeLessThan(CHAMBER_LIFT_Y);

    entering = advance(entering, 0.7);
    expect(entering.active).toBe(false);
    expect(placePose(entering, 'vacuum').chamberY).toBe(0);

    // Leaving vacuum back to earth lifts the chamber up without folding Earth.
    let leaving = beginTransition(entering, 'earth', false);
    leaving = advance(leaving, 0.45);
    expect(placePose(leaving, 'earth').scaleY).toBe(1);
    expect(placePose(leaving, 'vacuum').chamberY).toBeGreaterThan(0);
    leaving = advance(leaving, 0.8);
    expect(leaving.active).toBe(false);
    expect(placePose(leaving, 'vacuum').mounted).toBe(false);
  });

  it('uses a short cross-fade when reduced motion is enabled', () => {
    let state = beginTransition(idleTransition('earth'), 'mars', true);
    expect(state.durationS).toBeCloseTo(REDUCED_TRANSITION_S, 3);
    state = advance(state, REDUCED_TRANSITION_S * 0.5);
    expect(placePose(state, 'earth').scaleY).toBe(1);
    expect(placePose(state, 'mars').scaleY).toBe(1);
    expect(placePose(state, 'earth').secondaryScaleY).toBe(1);
    expect(placePose(state, 'mars').secondaryScaleY).toBe(1);
    const mid = sampleTransition(state);
    expect(mid.skyBlend).toBeGreaterThan(0.2);
    expect(mid.skyBlend).toBeLessThan(0.8);
    expect(placePose(state, 'mars').opacity).toBeGreaterThan(0.2);
    expect(placePose(state, 'mars').opacity).toBeLessThan(0.8);
    state = advance(state, REDUCED_TRANSITION_S);
    expect(state.active).toBe(false);
    expect(placePose(state, 'mars').opacity).toBe(1);
    expect(placePose(state, 'earth').mounted).toBe(false);
  });

  it('handles a second change mid-transition smoothly from where it is', () => {
    let state = beginTransition(idleTransition('earth'), 'moon', false);
    state = advance(state, TRANSITION_S * 0.65);
    const beforeReverse = placePose(state, 'moon');
    const reversed = beginTransition(state, 'earth', false);
    expect(reversed.active).toBe(true);
    expect(reversed.from).toBe('moon');
    expect(reversed.to).toBe('earth');
    // Light and sky blend do not jump on reversal.
    const afterReverse = sampleTransition(reversed);
    expect(afterReverse.lightBlend).toBeCloseTo(0, 5);
    expect(afterReverse.skyBlend).toBeCloseTo(0, 5);
    // Outgoing moon starts from where its rise actually was, not popping to full height.
    expect(placePose(reversed, 'moon').scaleY).toBeCloseTo(Math.min(1, beforeReverse.scaleY), 3);
    expect(placePose(reversed, 'moon').secondaryScaleY).toBeCloseTo(Math.min(1, beforeReverse.secondaryScaleY), 3);

    // Switching to a third place (mars) mid-way keeps the current blend start continuous.
    const toThird = beginTransition(state, 'mars', false);
    expect(toThird.to).toBe('mars');
    expect(toThird.active).toBe(true);
    expect(placePose(toThird, 'moon').scaleY).toBeCloseTo(Math.min(1, beforeReverse.scaleY), 3);
  });

  it('is a pure function of elapsed time and does nothing when switching to the same settled place', () => {
    const settled = idleTransition('mars');
    const same = beginTransition(settled, 'mars', false);
    expect(same.active).toBe(false);
    expect(same.to).toBe('mars');
  });
});
