/** Checks that the table's surface lies where the scene asks for it, and that its size does not depend on that. */
import { describe, expect, it } from 'vitest';
import { TABLE, buildTable } from './tableGeometry';

describe('table', () => {
  it.each([-0.9, -4.2])('has its surface at %d', (topY) => {
    const table = buildTable(topY);
    table.computeBoundingBox();
    expect(table.boundingBox?.max.y).toBeCloseTo(topY, 5);
    expect(table.boundingBox?.min.y).toBeCloseTo(topY - TABLE.thickness, 5);
    expect(table.boundingBox?.max.x).toBeCloseTo(TABLE.length / 2, 1);
  });
});
