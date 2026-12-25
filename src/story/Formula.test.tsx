/** Tests that Greek letters reach the page as plain letters, which every font can draw, and other letters stay as they were. */
import { render } from '@testing-library/react';
import { expect, test } from 'vitest';
import { Formula, mi, row } from './Formula';

test.each([['ρ', 'normal'], ['α', 'normal'], ['m', null], ['tan', null]])('writes %s with mathvariant %s', (letter, variant) => {
  const { container } = render(<Formula lines={[row(mi(letter))]} />);
  const drawn = container.querySelector('mi')!;
  expect(drawn).toHaveTextContent(letter);
  expect(drawn.getAttribute('mathvariant')).toBe(variant);
});
