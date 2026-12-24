/** Checks that the scroll stands clear of the real experiment and of the trees, and that its height scale is true. */
import { describe, expect, it } from 'vitest';
import { BEAM_END_X, HEIGHT_MAX_M, ROPE_LENGTH, metresToUnits } from '../../layout';
import { OBJECTS } from '../../physics';
import { CYPRESS_SPOTS, PINE_SPOTS } from '../life/trees';
import { COPY_X, COPY_Z, DRAWING_AREA, FRAME, IMAGINED_BOX, linkFade, PEG_Y, ROLLER, scaleMarks, SHEET, SIGN, WORDS_AREA } from './places';

const largest = Math.max(...Object.values(OBJECTS).map((object) => object.displayRadius));

describe('place of the imagined world', () => {
  it('leaves the real beam free', () => {
    expect(IMAGINED_BOX.min[0]).toBeGreaterThan(BEAM_END_X + 0.4);
  });

  it('keeps even the two largest copies apart, on the parchment and in front of it', () => {
    expect(COPY_X[1] - COPY_X[0]).toBeGreaterThan(2 * largest);
    expect(COPY_X[0] - largest).toBeGreaterThan(SHEET.x - SHEET.halfWidth);
    expect(COPY_X[1] + largest).toBeLessThan(SHEET.x + SHEET.halfWidth);
    expect(COPY_Z - SHEET.z).toBeGreaterThan(largest + 0.05);
  });

  it('hangs the threads above the highest copy', () => {
    expect(PEG_Y).toBeGreaterThan(metresToUnits(HEIGHT_MAX_M) + 2 * largest + ROPE_LENGTH * 0.5);
    expect(ROLLER.y).toBeLessThan(FRAME.railY);
  });

  it('does not touch a tree, crown and swaying included', () => {
    /** Distance of a tree from the frame seen from above, minus the radius of its crown. */
    const gap = ([x, z, scale]: readonly number[], crown: number): number => {
      const dx = Math.max(IMAGINED_BOX.min[0] - x!, 0, x! - IMAGINED_BOX.max[0]);
      const dz = Math.max(IMAGINED_BOX.min[2] - z!, 0, z! - IMAGINED_BOX.max[2]);
      return Math.hypot(dx, dz) - crown * scale!;
    };
    for (const spot of PINE_SPOTS) expect(gap(spot, 1.9)).toBeGreaterThan(0);
    for (const spot of CYPRESS_SPOTS) expect(gap(spot, 1.1)).toBeGreaterThan(0);
  });
});

describe('things to read', () => {
  it('has the sign on the rail, above the arms that carry the threads, and inside the box', () => {
    expect(SIGN.y - SIGN.height / 2).toBeGreaterThan(FRAME.railY + 0.02);
    expect(SIGN.y + SIGN.height / 2).toBeLessThanOrEqual(IMAGINED_BOX.max[1]);
    expect(SIGN.x + SIGN.width / 2).toBeLessThanOrEqual(IMAGINED_BOX.max[0]);
  });

  it('never lets the dashed link run through words or drawing', () => {
    for (const { x, y } of [WORDS_AREA, DRAWING_AREA]) {
      expect(linkFade((x[0] + x[1]) / 2, (y[0] + y[1]) / 2)).toBe(0);
      expect(linkFade(x[0], y[1])).toBe(0);
    }
    expect(linkFade(COPY_X[1], 10)).toBe(1);
    expect(linkFade(3, 1)).toBe(1);
  });

  it('fades the link instead of cutting it', () => {
    for (let y = 0; y < 12; y += 0.02) expect(Math.abs(linkFade(5.3, y + 0.02) - linkFade(5.3, y))).toBeLessThan(0.12);
  });
});

describe('height scale', () => {
  it('puts every metre at its true height', () => {
    const marks = scaleMarks(0.4, 11.3);
    expect(marks[0]).toEqual({ metres: 2, y: 0.5, size: 'short' });
    expect(marks.at(-1)?.metres).toBe(45);
    for (const mark of marks) expect(mark.y).toBeCloseTo(metresToUnits(mark.metres));
  });

  it('makes tens long and fives middle', () => {
    const sizes = Object.fromEntries(scaleMarks(1, 5).map((mark) => [mark.metres, mark.size]));
    expect([sizes[4], sizes[5], sizes[10], sizes[15], sizes[20]]).toEqual(['short', 'middle', 'long', 'middle', 'long']);
  });
});
