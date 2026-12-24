/** Real mouse and finger movements for the tests. */
import type { Page } from '@playwright/test';
import type { Point } from './lab';

/** Moves a pressed mouse or a finger along the points. Moves are sent at once, as in a quick real swipe. */
export async function swipe(page: Page, points: Point[], touch: boolean) {
  const [start, ...rest] = points as [Point, ...Point[]];
  if (!touch) {
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await Promise.all(rest.map(({ x, y }) => page.mouse.move(x, y)));
    await page.mouse.up();
    return;
  }
  const client = await page.context().newCDPSession(page);
  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [start] });
  await Promise.all(rest.map((point) => client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [point] })));
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}
