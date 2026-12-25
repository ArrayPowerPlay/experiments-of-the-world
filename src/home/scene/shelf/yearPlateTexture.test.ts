/** Tests that a year plate is written also after React has mounted it twice, and that a late font does not bring back an old text. */
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createYearPlateTextures } from './yearPlateTexture';

beforeEach(() => { Object.defineProperty(document, 'fonts', { configurable: true, value: { load: vi.fn(() => Promise.resolve([])) } }); });
afterEach(() => { Reflect.deleteProperty(document, 'fonts'); });

it('is written again after it was let go of, as in the double mounting of development', async () => {
  const plate = createYearPlateTextures();
  const early = plate.write('1590');
  plate.dispose();
  const before = plate.map.version;
  await early;
  expect(plate.map.version).toBe(before);
  await plate.write('1590');
  expect(plate.map.version).toBeGreaterThan(before);
});

it('keeps the last text when two are written quickly', async () => {
  const plate = createYearPlateTextures();
  const before = plate.map.version;
  await Promise.all([plate.write('about 1590'), plate.write('khoảng năm 1590')]);
  expect(plate.map.version).toBe(before + 1);
});
