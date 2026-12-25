/** The back stage: the slices add up to the whole Earth, the flat world has the angles of the physics, nothing covers the sticks. */
import { describe, expect, it } from 'vitest';
import { BACK_STAGE, DISTANCE_RANGE, FLAT_STAGE, SUN_RANGE, THIRD_STADIA, placeOnEarth, stickTop } from '../../layout';
import { countAt, readingsOf } from '../../state/readings';
import { buildDisc } from './discShape';
import { FULL_AFTER_S } from './EarthDisc';
import { plateWords } from './countPlate';
import { FLAT_STICK, flatAngleRad, flatSunX, flatX, createFlatShapes } from './flatShape';
import { MAX_SLICES, POSE_SIZE, countShown, poseSlices } from './slices';
import { createSliceGeometry } from './sliceMaterial';
import { BOX, boardSunk, discShift, discSide, discSunk, flatShift, stageChange } from './stagePlace';

const TURN = 2 * Math.PI;
/** Poses of one moment. */
function posesAt(slices: number, total: number, angle: number): Float32Array {
  const poses = new Float32Array(MAX_SLICES * POSE_SIZE);
  poseSlices(poses, slices, total, angle);
  return poses;
}

describe('slices', () => {
  it.each([3000, 4300, 5000, 7000])('cover the circle exactly once at %i stadia, without gap or overlap', (distanceStadia) => {
    const { slices, differenceDeg } = readingsOf({ sunAngleDeg: 0, distanceStadia });
    const poses = posesAt(slices, slices, (differenceDeg * Math.PI) / 180);
    let end = 0;
    for (let i = 0; i < MAX_SLICES; i++) {
      const [from, width, lift] = [poses[i * 3]!, poses[i * 3 + 1]!, poses[i * 3 + 2]!];
      if (width === 0) continue;
      expect(from).toBeCloseTo(end, 5);
      expect(lift).toBe(0);
      end = from + width;
    }
    expect(end).toBeCloseTo(TURN, 5);
  });

  it('starts empty, and a copy begins where the slice before it lies', () => {
    expect(posesAt(0, 50, 0.1).filter((_, i) => i % 3 === 1).every((width) => width === 0)).toBe(true);
    const poses = posesAt(4.0001, 50, 0.1);
    expect(poses[4 * 3]!).toBeCloseTo(0.3, 3);
    expect(poses[4 * 3 + 2]!).toBeCloseTo(0, 2);
  });

  it('never jumps: a small step in time moves every slice only a little', () => {
    let last = posesAt(0, 50, TURN / 50);
    for (let t = 1.9; t < 5.2; t += 1 / 2000) {
      const next = posesAt(countAt(t, 50).slices, 50, TURN / 50);
      for (let i = 0; i < MAX_SLICES * 3; i += 3) if (last[i + 1]! > 0) expect(Math.abs(next[i]! - last[i]!)).toBeLessThan(0.02);
      last = next;
    }
  });

  it('counts whole slices, and the part only at the end', () => {
    expect([countShown(0.9, 50, false), countShown(1, 50, false), countShown(12.7, 50, false)]).toEqual([0, 1, 12]);
    expect(countShown(35.7, 250 / 7, true)).toBeCloseTo(35.714, 3);
  });
});

it('sends the gleam round exactly when the count is done', () => {
  expect(countAt(FULL_AFTER_S + 1e-6, 50).done).toBe(true);
  expect(countAt(FULL_AFTER_S - 0.01, 50).done).toBe(false);
});

describe('plateWords', () => {
  const isSame = (a: number, b: number) => Math.abs(a - b) < 1e-6;
  const makeFormat = (lang: 'en' | 'vi') => {
    const tenth = (v: number) => (Math.round(v * 10) / 10 + 0).toLocaleString(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    const whole = (v: number) => Math.round(v).toLocaleString(lang);
    return {
      whole,
      slicesInSum: (value: number) => ({
        slices: isSame(value, Math.round(value)) ? whole(value) : tenth(value),
        equals: isSame(value * 10, Math.round(value * 10)) ? '=' : '≈',
      }),
    };
  };

  it('shows exact decimal 62.5 without ≈ at 4,000 stadia in English and Vietnamese', () => {
    const en = plateWords(62.5, true, 4000, 250_000, makeFormat('en'), 'stadia');
    expect(en).toEqual({ count: '62.5', stadia: '250,000', unit: 'stadia' });
    const vi = plateWords(62.5, true, 4000, 250_000, makeFormat('vi'), 'stadion');
    expect(vi).toEqual({ count: '62,5', stadia: '250.000', unit: 'stadion' });
  });

  it('shows whole 50 without ≈ at 5,000 stadia in both languages', () => {
    const en = plateWords(50, true, 5000, 250_000, makeFormat('en'), 'stadia');
    expect(en).toEqual({ count: '50', stadia: '250,000', unit: 'stadia' });
    const vi = plateWords(50, true, 5000, 250_000, makeFormat('vi'), 'stadion');
    expect(vi).toEqual({ count: '50', stadia: '250.000', unit: 'stadion' });
  });

  it('shows ≈ only when the shown number is genuinely rounded at 1 decimal', () => {
    const en3 = plateWords(250 / 3, true, 3000, 250_000, makeFormat('en'), 'stadia');
    expect(en3.count).toBe('≈ 83.3');
    const vi3 = plateWords(250 / 3, true, 3000, 250_000, makeFormat('vi'), 'stadion');
    expect(vi3.count).toBe('≈ 83,3');

    const en7 = plateWords(250 / 7, true, 7000, 250_000, makeFormat('en'), 'stadia');
    expect(en7.count).toBe('≈ 35.7');
    const vi7 = plateWords(250 / 7, true, 7000, 250_000, makeFormat('vi'), 'stadion');
    expect(vi7.count).toBe('≈ 35,7');
  });

  it('shows ? when empty and plain whole counts while counting', () => {
    expect(plateWords(0, false, 4000, 250_000, makeFormat('en'), 'stadia')).toEqual({ count: '?', stadia: '', unit: '' });
    expect(plateWords(12, false, 4000, 250_000, makeFormat('en'), 'stadia')).toEqual({ count: '12', stadia: '48,000', unit: 'stadia' });
  });
});

describe('flat world', () => {
  it('draws exactly the angles of the physics', () => {
    for (let sunAngleDeg = SUN_RANGE.min; sunAngleDeg <= SUN_RANGE.max; sunAngleDeg += 2) {
      const readings = readingsOf({ sunAngleDeg, distanceStadia: 5000 });
      const drawn = [0, 5000, THIRD_STADIA].map((stadia) => (flatAngleRad(flatX(stadia), flatSunX(sunAngleDeg)) * 180) / Math.PI);
      expect(drawn[0]).toBeCloseTo(readings.syeneDeg, 6);
      expect(drawn[1]).toBeCloseTo(readings.flatAlexandriaDeg, 3);
      expect(drawn[2]).toBeCloseTo(readings.flatThirdDeg, 3);
    }
  });
});

describe('places', () => {
  /** Sideways place in the plane of the sticks that the start view (26 units away) sees at the same spot as x on the stage. */
  const seen = (x: number) => x * (26.2 / (26.2 + 4.3)) + 0.42;

  it('keeps the disc off the sticks at every distance where it can rest', () => {
    for (let distance: number = DISTANCE_RANGE.min; distance <= DISTANCE_RANGE.max; distance += 100) {
      const middle = BACK_STAGE.discCenter.x + discShift(discSide(distance), 0);
      const [left, right] = [seen(middle - BACK_STAGE.discRadius), seen(middle + BACK_STAGE.discRadius)];
      const { x } = placeOnEarth(distance);
      const top = stickTop(placeOnEarth(distance))[0];
      // In the short stretch where the stick passes from one side to the other the rim may touch it.
      const allowed = distance > 3100 && distance < 4200 ? 0.75 : 0;
      expect(Math.min(right, x) - Math.max(left, top)).toBeLessThanOrEqual(allowed);
      expect(right).toBeLessThan(3.5 - 0.5);
    }
  });

  it('hides everything in the box, and the box is wide enough', () => {
    expect(BACK_STAGE.discCenter.y + BACK_STAGE.discRadius + 0.56 - discSunk(0)).toBeLessThan(BOX.topY);
    expect(FLAT_STAGE.groundY + FLAT_STICK.height - boardSunk(0)).toBeLessThan(BOX.topY);
    for (const [side, third] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) {
      const middle = BACK_STAGE.discCenter.x + discShift(side, third);
      expect(middle - BACK_STAGE.discRadius).toBeGreaterThan(BOX.xMin);
      expect(middle + BACK_STAGE.discRadius).toBeLessThan(BOX.xMax);
      expect(FLAT_STAGE.syeneX - 5.2 + flatShift(third)).toBeGreaterThan(BOX.xMin);
    }
  });

  it('puts the risen disc exactly where the layout says', () => {
    expect(discSunk(1)).toBe(0);
  });

  it('never shows disc and board together: they pass each other behind the slab', () => {
    const change = { disc: 0, board: 0, sun: 0, ink: 0 };
    for (let flat = 0; flat <= 1; flat += 0.01) {
      stageChange(flat, change);
      const discTop = BACK_STAGE.discCenter.y + BACK_STAGE.discRadius - discSunk(change.disc);
      const stickTops = FLAT_STAGE.groundY + FLAT_STICK.height - boardSunk(change.board);
      expect(Math.min(discTop, stickTops)).toBeLessThan(0.3);
    }
    expect(change.sun).toBeCloseTo(1, 1);
  });
});

it('stays under 40,000 triangles', () => {
  const shapes = [...Object.values(buildDisc()), createSliceGeometry(), ...Object.values(createFlatShapes())];
  const triangles = shapes.reduce((sum, shape) => sum + (shape.index?.count ?? shape.getAttribute('position').count) / 3, 0);
  expect(triangles).toBeLessThan(40_000);
});
