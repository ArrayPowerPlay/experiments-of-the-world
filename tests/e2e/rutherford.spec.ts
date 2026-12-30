/**
 * End-to-end tests of the Rutherford and the Gold Foil lesson:
 * loading the 3D scene, aiming near b = 0 and firing a backscatter >90°,
 * firing a burst, toggling inside-the-atom view, comparing with Thomson's
 * imagined plum-pudding model, switching to Vietnamese, and zero console errors.
 */
import { expect, test, type Page } from '@playwright/test';
import { RUTHERFORD_TEXTS } from '../../src/experiments/rutherford/texts';
import { STORY_TEXTS as RUTHERFORD_STORY_TEXTS } from '../../src/experiments/rutherford/story/texts';
import { en } from '../../src/i18n/en';
import { vi } from '../../src/i18n/vi';
import { collectProblems } from './support/lab';

test.describe.configure({ timeout: 240_000 });

const counters = (page: Page) => page.getByTestId('rutherford-counters');

async function openRutherford(page: Page) {
  await page.goto('./?e2e#/rutherford');
  await expect(page.getByRole('heading', { level: 1, name: RUTHERFORD_TEXTS.title.en })).toBeVisible({ timeout: 60_000 });
  await expect(page.locator('canvas')).toBeVisible({ timeout: 60_000 });
  // On narrow/short screens the guess sheet covers the tool bar until skipped or answered.
  const skip = page.getByRole('button', { name: RUTHERFORD_STORY_TEXTS.skip.en });
  if (await skip.isVisible()) {
    await skip.click();
    await expect(skip).toBeHidden();
  }
  await expect(counters(page)).toBeVisible({ timeout: 60_000 });
}

test('aim head-on to bounce back >90°, fire burst, zoom inside atom, switch to plum pudding, and toggle Vietnamese', async ({ page }) => {
  const problems = collectProblems(page);
  await openRutherford(page);

  // Aim head-on (b / d0 = 0) and fire 1 alpha particle -> must bounce back 180°!
  await page.getByTestId('rutherford-aim').fill('0');
  await page.getByTestId('rutherford-fire-one').click();
  await expect(page.getByTestId('rutherford-backscatter')).toHaveText('1');

  // Switch inside the atom view and fire a burst
  await page.getByTestId('rutherford-view-toggle').click();
  await page.getByTestId('rutherford-fire-burst').click();
  const straight = Number((await page.getByTestId('rutherford-straight').textContent())?.replace(/[,.\s]/g, ''));
  expect(straight).toBeGreaterThan(0);

  // Switch to imagined Thomson plum-pudding model
  await page.getByRole('radio', { name: new RegExp(RUTHERFORD_TEXTS.modelPlum.en, 'i') }).check({ force: true });
  await expect(page.locator('header')).toContainText(new RegExp(en['world.imagined'], 'i'));

  // Switch to Vietnamese
  await page.getByRole('button', { name: 'Tiếng Việt' }).click();
  await expect(page.getByRole('heading', { level: 1, name: RUTHERFORD_TEXTS.title.vi })).toBeVisible();
  await expect(page.locator('header')).toContainText(new RegExp(vi['world.imagined'], 'i'));

  expect(problems).toEqual([]);
});
