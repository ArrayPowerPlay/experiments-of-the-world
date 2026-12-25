/**
 * Real pointer input on the canvas of the published build: one swipe across both ropes, by mouse on the desktop and by
 * finger on the phone. `?e2e` switches on `window.__lab`, which is used only to find the ropes and read the state;
 * the ropes are cut by the pointer alone.
 */
import { expect, test, type Page } from '@playwright/test';
import { expectedTime, hasHandle, openLab, openLabWithHandle, readBodies, skipStory, skipToLanding, tools, type HandleWindow, type Point } from './support/lab';
import { swipe } from './support/pointer';

/** Middle of both ropes, in pixels of the page. */
async function ropeMiddles(page: Page): Promise<[Point, Point]> {
  return page.evaluate(() => {
    const { ropeScreen } = (window as unknown as HandleWindow).__lab;
    /** Middle of one rope. */
    const middle = (lane: 0 | 1) => {
      const rope = ropeScreen(lane);
      if (!rope) throw new Error(`Rope ${lane} is not on screen`);
      return { x: (rope.top.x + rope.bottom.x) / 2, y: (rope.top.y + rope.bottom.y) / 2 };
    };
    return [middle(0), middle(1)];
  });
}

test('one swipe across both ropes drops both objects at once, and they land when the physics says', async ({ page, hasTouch }) => {
  await openLabWithHandle(page);
  const [left, right] = await ropeMiddles(page);
  const middle = { x: (left.x + right.x) / 2, y: (left.y + right.y) / 2 };
  await swipe(page, [{ x: left.x - 40, y: left.y }, middle, { x: right.x + 40, y: right.y }], hasTouch);

  await expect.poll(async () => (await readBodies(page)).map((body) => body.mode)).toEqual(['released', 'released']);
  const [first, second] = await readBodies(page);
  expect(second!.releasedAtS).toBe(first!.releasedAtS);

  await skipToLanding(page);
  const lab = tools(page);
  await expect(lab.fallTimeOf(0)).toHaveText(expectedTime('cannonball', 40));
  await expect(lab.fallTimeOf(1)).toHaveText(expectedTime('musketBall', 40));
});

test('the test handle exists only when the address asks for it', async ({ page }) => {
  await openLabWithHandle(page);
  expect(await hasHandle(page)).toBe(true);
  await openLab(page, './#/galileo');
  await skipStory(page);
  // Proof that the scene is running, so the handle would be there by now: the clock moves a falling object.
  await tools(page).cut.click();
  await expect(tools(page).heightOf(0)).not.toHaveText('40.0 m');
  expect(await hasHandle(page)).toBe(false);
});
