/** Tests for numbers that stay with their units. */
import { expect, it } from 'vitest';
import { glueUnits } from './glue';

it.each([
  ['a feather (0.5 g) fell 40.0 m.', 'a feather (0.5\u00a0g) fell 40.0\u00a0m.'],
  ['9.81 m/s² and 1,225 kg/m³', '9.81\u00a0m/s² and 1,225\u00a0kg/m³'],
  ['mất 2,87 giây', 'mất 2,87\u00a0giây'],
  ['86 times, 3 more, 1586, Simon', '86 times, 3 more, 1586, Simon'],
])('%s', (text, expected) => {
  expect(glueUnits(text)).toBe(expected);
});
