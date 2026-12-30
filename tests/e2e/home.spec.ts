/**
 * End-to-end tests of the home page: walking along the table with buttons, keys, wheel and swipe; stepping into an
 * experiment and coming back to stand in front of it; covered stops; missing WebGL; lazy download; and both languages.
 */
import { expect, test, type Page } from '@playwright/test';
import { STOPS } from '../../src/home/catalogue';
import { HOME_TEXTS } from '../../src/home/hud/texts';
import { en } from '../../src/i18n/en';
import { vi } from '../../src/i18n/vi';
import { looksDrawn, photographScene, readPixelStats } from './support/pixels';
import { swipe } from './support/pointer';

const ERATOSTHENES = STOPS[0]!;
const GALILEO = STOPS[1]!;
const NEWTON = STOPS[2]!;
const MENDEL = STOPS[4]!;

/** Opens the home page and waits for the 3D canvas and its stop tag. */
async function openHome(page: Page, path = './') {
  await page.goto(path);
  await expect(page.getByRole('heading', { level: 1, name: en['site.name'] })).toBeVisible();
  await expect(page.locator('canvas')).toBeVisible({ timeout: 60_000 });
  await expect(page.getByRole('heading', { level: 2 })).toBeVisible();
}

/** Returns the title currently shown on the central paper tag. */
const activeTitle = (page: Page) => page.getByRole('heading', { level: 2 });

test('opens the home page at /, #/ and unknown addresses without downloading Galileo', async ({ page }) => {
  const requested: string[] = [];
  page.on('request', (request) => requested.push(request.url()));

  for (const path of ['./', './#/', './#/no-such-page']) {
    await openHome(page, path);
    await expect(activeTitle(page)).toHaveText(ERATOSTHENES.title.en);
  }

  // The rig itself (rigCore) is allowed: the miniature on the table is built from it.
  expect(requested.filter((url) => /\/(GalileoPage|GalileoScene|NewtonPage|NewtonScene|YoungPage|YoungScene|MendelPage|MendelScene|RutherfordPage|RutherfordScene|Hud)-[^/]*\.js$/.test(url))).toEqual([]);
});

test('walks along the table with buttons, timeline pegs, and arrow keys', async ({ page }) => {
  await openHome(page);
  const next = page.getByRole('button', { name: HOME_TEXTS.next.en });
  const prev = page.getByRole('button', { name: HOME_TEXTS.previous.en });

  await expect(prev).toBeDisabled();
  await next.click();
  await expect(activeTitle(page)).toHaveText(GALILEO.title.en);

  await page.keyboard.press('ArrowRight');
  await expect(activeTitle(page)).toHaveText(NEWTON.title.en);

  await page.keyboard.press('ArrowLeft');
  await expect(activeTitle(page)).toHaveText(GALILEO.title.en);

  await prev.click();
  await expect(activeTitle(page)).toHaveText(ERATOSTHENES.title.en);
  await expect(prev).toBeDisabled();

  // Clicking a timeline peg jumps directly to that stop.
  const newtonPeg = page.getByRole('button', { name: new RegExp(NEWTON.title.en) });
  await newtonPeg.click();
  await expect(activeTitle(page)).toHaveText(NEWTON.title.en);
  await expect(newtonPeg).toHaveAttribute('aria-current', 'step');
});

test('walks along the table with wheel and swipe gestures', async ({ page, hasTouch }) => {
  await openHome(page);
  const { width, height } = page.viewportSize()!;
  const centerX = width / 2;
  const centerY = height * 0.45;

  await page.mouse.move(centerX, centerY);
  await page.mouse.wheel(0, 120);
  await expect(activeTitle(page)).toHaveText(GALILEO.title.en, { timeout: 15_000 });

  await swipe(
    page,
    [
      { x: width * 0.72, y: centerY },
      { x: width * 0.5, y: centerY },
      { x: width * 0.28, y: centerY },
    ],
    hasTouch,
  );
  await expect(activeTitle(page)).toHaveText(NEWTON.title.en, { timeout: 15_000 });
});

test('steps inside Galileo, arrives at a working scene, and comes back standing in front of it', async ({ page }) => {
  // The flight counts at most 0.1 s per frame, so it never skips. Drawn in software that alone can take a minute.
  test.setTimeout(300_000);
  await openHome(page);
  await page.getByRole('button', { name: HOME_TEXTS.next.en }).click();
  await expect(activeTitle(page)).toHaveText(GALILEO.title.en);

  await page.getByRole('button', { name: HOME_TEXTS.stepInside.en }).click();
  await expect(page.getByRole('heading', { level: 1, name: en['galileo.title'] })).toBeVisible({ timeout: 120_000 });
  await expect(page.locator('canvas')).toBeVisible({ timeout: 60_000 });
  await expect(async () => {
    const stats = await readPixelStats(page, await photographScene(page));
    expect(looksDrawn(stats), JSON.stringify(stats)).toBe(true);
  }).toPass({ timeout: 60_000 });

  await page.getByRole('link', { name: 'Home' }).click();
  await expect(page.getByRole('heading', { level: 1, name: en['site.name'] })).toBeVisible({ timeout: 60_000 });
  await expect(activeTitle(page)).toHaveText(GALILEO.title.en);
});

test('opens Mendel and Rutherford from the home page row', async ({ page }) => {
  await openHome(page);
  await page.getByRole('button', { name: new RegExp(MENDEL.title.en) }).click();
  await expect(activeTitle(page)).toHaveText(MENDEL.title.en);
  await expect(page.getByRole('button', { name: HOME_TEXTS.stepInside.en })).toBeEnabled();

  const RUTHERFORD = STOPS[5]!;
  await page.getByRole('button', { name: new RegExp(RUTHERFORD.title.en) }).click();
  await expect(activeTitle(page)).toHaveText(RUTHERFORD.title.en);
  await expect(page.getByRole('button', { name: HOME_TEXTS.stepInside.en })).toBeEnabled();
});

test('shows the full chronological text list when WebGL is unavailable', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto('./');
  await expect(page.getByRole('heading', { level: 1, name: en['site.name'] })).toBeVisible();
  await expect(page.locator('canvas')).toHaveCount(0);
  await expect(page.getByText(HOME_TEXTS.noWebGLIntro.en)).toBeVisible();

  const galileoLink = page.getByRole('link', { name: new RegExp(GALILEO.title.en) });
  await expect(galileoLink).toHaveAttribute('href', '#/galileo');
  await galileoLink.click();
  await expect(page.getByRole('heading', { level: 1, name: en['galileo.title'] })).toBeVisible();
});

test('works in Vietnamese and English', async ({ page }) => {
  await openHome(page);
  await page.getByRole('button', { name: 'Tiếng Việt' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
  await expect(page.getByRole('heading', { level: 1, name: vi['site.name'] })).toBeVisible();
  await expect(activeTitle(page)).toHaveText(ERATOSTHENES.title.vi);
  await expect(page.getByRole('button', { name: HOME_TEXTS.stepInside.vi })).toBeVisible();

  await page.getByRole('button', { name: HOME_TEXTS.next.vi }).click();
  await expect(activeTitle(page)).toHaveText(GALILEO.title.vi);

  await page.getByRole('button', { name: HOME_TEXTS.openList.vi }).click();
  await expect(page.getByRole('link', { name: new RegExp(GALILEO.title.vi) })).toBeVisible();
  await page.getByRole('button', { name: HOME_TEXTS.closeList.vi }).click();

  await page.getByRole('button', { name: 'English' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(activeTitle(page)).toHaveText(GALILEO.title.en);
});
