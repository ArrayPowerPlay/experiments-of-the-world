/** Tests for the quiet idle motion of the caravan: pure function, independent rhythms, calm scaling, and no feet drift. */
import { describe, expect, it } from 'vitest';
import { buildCaravan, buildCaravanParts, caravanMotionAt, createCaravanMotion, type CaravanMotion } from './caravan';

/** Largest absolute angle difference between two motion snapshots. */
function maxDiff(a: CaravanMotion, b: CaravanMotion): number {
  let worst = 0;
  for (let i = 0; i < a.camels.length; i++) {
    const ca = a.camels[i]!;
    const cb = b.camels[i]!;
    worst = Math.max(
      worst,
      Math.abs(ca.headPitch - cb.headPitch),
      Math.abs(ca.headYaw - cb.headYaw),
      Math.abs(ca.tailSway - cb.tailSway),
      Math.abs(ca.loadRoll - cb.loadRoll),
    );
  }
  return worst;
}

describe('caravanMotionAt', () => {
  it('writes into the given object without allocating a new one', () => {
    const out = createCaravanMotion();
    const first = out.camels[0];
    const returned = caravanMotionAt(12.3, false, out);
    expect(returned).toBe(out);
    expect(out.camels[0]).toBe(first);
  });

  it('gives each of the three camels its own rhythm that never stays in step', () => {
    const m = createCaravanMotion();
    const seen: [number, number, number] = [0, 0, 0];
    for (let t = 0; t < 40; t += 0.5) {
      caravanMotionAt(t, false, m);
      if (Math.abs(m.camels[0].headPitch - m.camels[1].headPitch) > 0.01) seen[0]++;
      if (Math.abs(m.camels[1].headPitch - m.camels[2].headPitch) > 0.01) seen[1]++;
      if (Math.abs(m.camels[0].headPitch - m.camels[2].headPitch) > 0.01) seen[2]++;
    }
    expect(seen[0]).toBeGreaterThan(20);
    expect(seen[1]).toBeGreaterThan(20);
    expect(seen[2]).toBeGreaterThan(20);
  });

  it('moves heads, tails, and loads smoothly and without jumps', () => {
    const a = createCaravanMotion();
    const b = createCaravanMotion();
    const ranges = { headPitch: 0, headYaw: 0, tailSway: 0, loadRoll: 0 };
    for (let t = 0; t < 120; t += 0.05) {
      caravanMotionAt(t, false, a);
      caravanMotionAt(t + 0.05, false, b);
      expect(maxDiff(a, b)).toBeLessThan(0.03);
      for (const c of a.camels) {
        ranges.headPitch = Math.max(ranges.headPitch, Math.abs(c.headPitch));
        ranges.headYaw = Math.max(ranges.headYaw, Math.abs(c.headYaw));
        ranges.tailSway = Math.max(ranges.tailSway, Math.abs(c.tailSway));
        ranges.loadRoll = Math.max(ranges.loadRoll, Math.abs(c.loadRoll));
      }
    }
    // Visible quiet life, but restrained so nobody stares at it before the lesson.
    expect(ranges.headPitch).toBeGreaterThan(0.04);
    expect(ranges.headPitch).toBeLessThan(0.25);
    expect(ranges.headYaw).toBeGreaterThan(0.01);
    expect(ranges.headYaw).toBeLessThan(0.15);
    expect(ranges.tailSway).toBeGreaterThan(0.08);
    expect(ranges.tailSway).toBeLessThan(0.45);
    expect(ranges.loadRoll).toBeGreaterThan(0.01);
    expect(ranges.loadRoll).toBeLessThan(0.08);
  });

  it('scales every movement to exactly a quarter when reduced motion is requested', () => {
    const full = createCaravanMotion();
    const calm = createCaravanMotion();
    for (const t of [0, 3.7, 17.2, 41.9, 95.4]) {
      caravanMotionAt(t, false, full);
      caravanMotionAt(t, true, calm);
      for (let i = 0; i < 3; i++) {
        expect(calm.camels[i]!.headPitch).toBeCloseTo(full.camels[i]!.headPitch * 0.25, 10);
        expect(calm.camels[i]!.headYaw).toBeCloseTo(full.camels[i]!.headYaw * 0.25, 10);
        expect(calm.camels[i]!.tailSway).toBeCloseTo(full.camels[i]!.tailSway * 0.25, 10);
        expect(calm.camels[i]!.loadRoll).toBeCloseTo(full.camels[i]!.loadRoll * 0.25, 10);
      }
    }
  });

  it('keeps the resting feet on the ground and matches the combined caravan bounds', () => {
    const parts = buildCaravanParts();
    parts.body.computeBoundingBox();
    expect(parts.camels).toHaveLength(3);
    // Feet live in the static body mesh and sit slightly embedded/at y = 0.
    expect(parts.body.boundingBox!.min.y).toBeLessThanOrEqual(0);
    expect(parts.body.boundingBox!.min.y).toBeGreaterThan(-0.02);
    const whole = buildCaravan();
    whole.computeBoundingBox();
    expect(whole.boundingBox!.min.y).toBeCloseTo(parts.body.boundingBox!.min.y, 5);
    parts.body.dispose();
    for (const camel of parts.camels) {
      camel.head.dispose();
      camel.tail.dispose();
      camel.load.dispose();
    }
    whole.dispose();
  });
});
