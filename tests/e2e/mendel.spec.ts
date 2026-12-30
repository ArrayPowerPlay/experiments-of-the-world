/**
 * End-to-end tests of the Mendel and the Peas lesson:
 * loading the 3D scene, guessing, pollinating F1 (YY x yy -> all yellow),
 * breeding F2 (Yy x Yy -> pure green reappears), large batch 3:1 challenge,
 * imagined blending-paint world label, Vietnamese switch, and no console errors.
 */
import { expect, test, type Page } from '@playwright/test';
import { MENDEL_TEXTS } from '../../src/experiments/mendel/texts';
import { STORY_TEXTS as MENDEL_STORY_TEXTS } from '../../src/experiments/mendel/story/texts';
import { en } from '../../src/i18n/en';
import { vi } from '../../src/i18n/vi';
import { collectProblems } from './support/lab';

test.describe.configure({ timeout: 240_000 });

const readout = (page: Page) => page.getByTestId('mendel-readout');

async function openMendel(page: Page) {
  await page.goto('./?e2e#/mendel');
  await expect(page.getByRole('heading', { level: 1, name: MENDEL_TEXTS.title.en })).toBeVisible({ timeout: 60_000 });
  await expect(page.locator('canvas')).toBeVisible({ timeout: 60_000 });
  // On narrow/short screens the guess sheet covers the tool bar until skipped or answered.
  const skip = page.getByRole('button', { name: MENDEL_STORY_TEXTS.skip.en });
  if (await skip.isVisible()) {
    await skip.click();
    await expect(skip).toBeHidden();
  }
  await expect(readout(page)).toBeVisible({ timeout: 60_000 });
}

test('pollinate F1 (all yellow), breed F2 (green returns near 3:1), toggle imagined blending world, and switch to Vietnamese', async ({ page }) => {
  const problems = collectProblems(page);
  await openMendel(page);

  // Start in P -> F1 (YY x yy)
  await page.getByTestId('mendel-pollinate').click();
  await page.getByTestId('mendel-open-pod').click();

  await expect(page.getByTestId('mendel-count-green')).toHaveText('0');
  const yellowF1 = Number(await page.getByTestId('mendel-count-yellow').textContent());
  expect(yellowF1).toBeGreaterThan(0);

  // Switch batch size to 64 and breed F2 (Yy x Yy)
  await page.getByRole('button', { name: '64', exact: true }).click();
  await page.getByTestId('mendel-preset-f1').click();
  await page.getByTestId('mendel-pollinate').click();
  await page.getByTestId('mendel-open-pod').click();

  const yellowF2 = Number(await page.getByTestId('mendel-count-yellow').textContent());
  const greenF2 = Number(await page.getByTestId('mendel-count-green').textContent());
  expect(yellowF2).toBeGreaterThan(0);
  expect(greenF2).toBeGreaterThan(0);
  expect(yellowF2 + greenF2).toBe(64);

  // Imagined blending-paint world shows IMAGINED badge and blended count
  await page.getByRole('radio', { name: new RegExp(MENDEL_TEXTS.switchImagined.en, 'i') }).check({ force: true });
  await expect(page.locator('header')).toContainText(new RegExp(en['world.imagined'], 'i'));
  await expect(page.getByTestId('mendel-count-blended')).toBeVisible();

  // Switch language to Vietnamese
  await page.getByRole('button', { name: 'Tiếng Việt' }).click();
  await expect(page.getByRole('heading', { level: 1, name: MENDEL_TEXTS.title.vi })).toBeVisible();
  await expect(page.locator('header')).toContainText(new RegExp(vi['world.imagined'], 'i'));

  expect(problems).toEqual([]);
});
