/** Proves that the 3D scene is really drawn and photographed, and that this proof would notice an empty picture. */
import { expect, test } from '@playwright/test';
import { collectProblems, openLab } from './support/lab';
import { looksDrawn, photographScene, readPixelStats } from './support/pixels';

test('the 3D scene is drawn: its picture is neither black nor one flat colour', async ({ page }) => {
  const problems = collectProblems(page);
  await openLab(page);
  // The canvas exists before the first frame is drawn, so retry until the scene shows up.
  await expect(async () => {
    const stats = await readPixelStats(page, await photographScene(page));
    expect(looksDrawn(stats), JSON.stringify(stats)).toBe(true);
  }).toPass({ timeout: 90_000 });
  expect(problems).toEqual([]);
});

test('the check fails for a black and for a single-coloured canvas', async ({ page }) => {
  for (const colour of ['#000', '#8ab']) {
    await page.setContent(`<body style="margin:0"><canvas width="600" height="600"></canvas>`);
    await page.evaluate((fill) => {
      const context = document.querySelector('canvas')!.getContext('2d')!;
      context.fillStyle = fill;
      context.fillRect(0, 0, 600, 600);
    }, colour);
    const png = await page.locator('canvas').screenshot();
    expect(looksDrawn(await readPixelStats(page, png))).toBe(false);
  }
});
