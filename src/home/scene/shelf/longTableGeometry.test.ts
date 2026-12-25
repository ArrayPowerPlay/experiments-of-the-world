/** Tests that the long walnut table geometry sits at TABLE_TOP_Y and spans every stop in the row. */
import { describe, expect, it } from 'vitest';
import { STOPS } from '../../catalogue';
import { TABLE_TOP_Y, stopX } from '../../layout';
import { buildLongTable, buildTableApron } from './longTableGeometry';
import { LONG_TABLE } from './shelfLayout';

describe('longTableGeometry', () => {
  it('places the table top exactly at TABLE_TOP_Y and spans the full row', () => {
    const geometry = buildLongTable();
    geometry.computeBoundingBox();
    const box = geometry.boundingBox!;

    expect(box.max.y).toBeCloseTo(TABLE_TOP_Y, 4);
    expect(box.min.y).toBeCloseTo(TABLE_TOP_Y - LONG_TABLE.thickness, 4);
    expect(box.min.x).toBeLessThan(stopX(0) - 18);
    expect(box.max.x).toBeGreaterThan(stopX(STOPS.length - 1) + 18);
    expect(box.max.z).toBeCloseTo(LONG_TABLE.frontZ, 1);
    expect(box.min.z).toBeCloseTo(LONG_TABLE.backZ, 1);
    expect(geometry.getAttribute('color')).toBeDefined();
    expect(geometry.getAttribute('uv')).toBeDefined();
    geometry.dispose();
  });

  it('builds a recessed apron directly beneath the table top', () => {
    const apron = buildTableApron();
    apron.computeBoundingBox();
    const box = apron.boundingBox!;

    expect(box.max.y).toBeCloseTo(TABLE_TOP_Y - LONG_TABLE.thickness, 3);
    expect(box.min.y).toBeLessThan(box.max.y);
    expect(box.max.z).toBeLessThan(LONG_TABLE.frontZ);
    apron.dispose();
  });
});
