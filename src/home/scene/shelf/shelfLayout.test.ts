/** Tests for the layout numbers of the long table, year plates and covered diorama bases. */
import { describe, expect, it } from 'vitest';
import { STOPS } from '../../catalogue';
import { STOP_SPACING, TABLE_TOP_Y, stopX } from '../../layout';
import { LONG_TABLE, MAX_COVERED_HEIGHT, MAX_COVERED_WIDTH, YEAR_PLATE, yearPlatePosition } from './shelfLayout';

describe('shelfLayout', () => {
  it('spans the whole row of stops with room at both ends and top at TABLE_TOP_Y', () => {
    expect(LONG_TABLE.topY).toBe(TABLE_TOP_Y);
    expect(LONG_TABLE.minX).toBeLessThan(stopX(0) - STOP_SPACING * 0.6);
    expect(LONG_TABLE.maxX).toBeGreaterThan(stopX(STOPS.length - 1) + STOP_SPACING * 0.6);
    expect(LONG_TABLE.maxX - LONG_TABLE.minX).toBeCloseTo(LONG_TABLE.length, 5);
    expect((LONG_TABLE.minX + LONG_TABLE.maxX) / 2).toBeCloseTo(LONG_TABLE.centerX, 5);
  });

  it('keeps covered stop limits inside the contract', () => {
    expect(MAX_COVERED_WIDTH).toBeLessThanOrEqual(14);
    expect(MAX_COVERED_HEIGHT).toBeLessThanOrEqual(12);
  });

  it('places every year plate on the front edge of the table at its stop', () => {
    for (let i = 0; i < STOPS.length; i++) {
      const pos = yearPlatePosition(i);
      expect(pos[0]).toBeCloseTo(stopX(i), 5);
      expect(pos[1]).toBeLessThanOrEqual(TABLE_TOP_Y + YEAR_PLATE.height);
      expect(pos[1]).toBeGreaterThan(TABLE_TOP_Y - LONG_TABLE.thickness - 0.5);
      expect(pos[2]).toBeGreaterThanOrEqual(LONG_TABLE.frontZ - 0.2);
    }
  });
});
