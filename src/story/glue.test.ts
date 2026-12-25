/** Tests that numbers stay glued to their units across line breaks while ordinary words do not. */
import { expect, test } from 'vitest';
import { glueUnits } from './glue';

test.each([
  ['0.5 g', '0.5\u00a0g'],
  ['40 m and 2.86 s', '40\u00a0m and 2.86\u00a0s'],
  ['1,2 N', '1,2\u00a0N'],
  ['30 feet (9 mét)', '30\u00a0feet (9\u00a0mét)'],
  ['4.1 minutes', '4.1\u00a0minutes'],
  ['250,000 stadia', '250,000\u00a0stadia'],
  ['40.008 km', '40.008\u00a0km'],
  ['nhân với 360° / α là ra', 'nhân với 360°\u00a0/\u00a0α là ra'],
  ['3 more, 2 s. Done.', '3 more, 2\u00a0s. Done.'],
])('glues %j', (text, expected) => {
  expect(glueUnits(text)).toBe(expected);
});
